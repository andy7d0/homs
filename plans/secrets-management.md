# Plan: Eliminate Secrets from `oauth-settings.php`

## Problem Statement

[`oauth-settings.php`](../src/app/ext/oauth-settings.php) contains real secrets committed to git:
- `GOOGLE_CLIENT_SECRET` (line 9) — **real, leaked**
- `TELEGRAM_BOT_TOKEN` (line 27) — **real, leaked**
- `GOOGLE_CLIENT_ID`, `TELEGRAM_BOT_ID` — public, but shouldn't be hardcoded either

Additionally [`settings.php`](../src/app/ext/settings.php) has:
- `COOKIE_KEY` (line 22) — encryption key for auth tokens
- `INTERNAL_KEY` (line 23) — internal signing key

These are all currently PHP `define()` constants consumed by:
- [`login.entry.php`](../src/app/ext/user/oauth/login.entry.php) — reads `GOOGLE_CLIENT_ID`, `YANDEX_CLIENT_ID`, `VK_CLIENT_ID`, `FACEBOOK_CLIENT_ID`, `TELEGRAM_BOT_ID`
- [`callback.entry.php`](../src/app/ext/user/oauth/callback.entry.php) — reads `*_CLIENT_SECRET`, `*_CLIENT_ID`, `TELEGRAM_BOT_TOKEN`
- [`telegram-miniapp.entry.php`](../src/app/ext/user/oauth/telegram-miniapp.entry.php) — reads `TELEGRAM_BOT_TOKEN`
- [`access.php`](../src/app/az4/access.php) — reads `COOKIE_KEY` via `encode()`/`decode()`

## Deployment Topology

```mermaid
graph LR
    A[Developer Machine] -->|rsync over SSH| B[Remote Server]
    B --> C[docker compose up]
    C --> D[ext_app container]
    C --> E[web container]
    D -->|reads /dist/app| F[PHP-Swoole]
    D -->|env vars or mounted files| F
```

- Single production server: `homs.teramibit.fun` (from [`deploy.conf`](../deploy.conf))
- Deploy via [`build.sh`](../dev/scripts/build.sh) → rsync `dist/` → SSH `install.sh`
- [`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml) supports `environment:` and `volumes:`
- [`common.php`](../src/app/az4/common.php) already has `IS_DEV` via `getenv('HOST_LOOPBACK_IP')`

---

## Viable Variants

### Variant A: Environment Variables (Recommended — simplest, standard)

**Concept:** Replace `define()` with `getenv()`. Secrets live in a `.env` file on the server, never in git.

**How it works:**

1. `oauth-settings.php` becomes a **template** (committed, no secrets):
   ```php
   define('GOOGLE_CLIENT_ID',     getenv('OAUTH_GOOGLE_CLIENT_ID') ?: '');
   define('GOOGLE_CLIENT_SECRET', getenv('OAUTH_GOOGLE_CLIENT_SECRET') ?: '');
   // ... etc for all providers
   define('TELEGRAM_BOT_TOKEN',   getenv('OAUTH_TELEGRAM_BOT_TOKEN') ?: '');
   define('TELEGRAM_BOT_ID',      getenv('OAUTH_TELEGRAM_BOT_ID') ?: '');
   ```

2. `settings.php` same treatment:
   ```php
   const COOKIE_KEY = getenv('HOMS_COOKIE_KEY') ?: 'dev-fallback-key-change-me';
   const INTERNAL_KEY = getenv('HOMS_INTERNAL_KEY') ?: 'dev-fallback-internal-key';
   ```

3. A **`.env` file** is placed on the server at `/var/www/homs/.env` (or `${WORKAREA}/.env`), gitignored.

4. [`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml) loads it:
   ```yaml
   ext_app:
     env_file:
       - ${WORKAREA}/.env
     # OR
     environment:
       - OAUTH_GOOGLE_CLIENT_SECRET=${OAUTH_GOOGLE_CLIENT_SECRET}
   ```

5. A **`.env.example`** is committed to git as documentation:
   ```env
   OAUTH_GOOGLE_CLIENT_ID=
   OAUTH_GOOGLE_CLIENT_SECRET=
   OAUTH_TELEGRAM_BOT_TOKEN=
   OAUTH_TELEGRAM_BOT_ID=
   HOMS_COOKIE_KEY=
   HOMS_INTERNAL_KEY=
   ```

**Deployment flow:**
```mermaid
sequenceDiagram
    participant Dev
    participant Server
    Dev->>Server: rsync dist/ (no secrets)
    Dev->>Server: scp .env (one-time, or manual edit on server)
    Server->>Server: docker compose up (reads .env)
```

**Pros:**
- Industry standard (12-factor app)
- Zero crypto overhead — secrets are plaintext on server only
- `.env` is a single file, easy to manage
- Docker Compose `env_file` is native, well-documented
- Dev can use `.env.local` (gitignored) for local testing

**Cons:**
- `.env` file on server is plaintext — if server compromised, secrets exposed
- Must manually create/update `.env` on server (but this is a feature, not a bug — secrets shouldn't auto-deploy)
- Need to coordinate: first deploy creates `.env`, subsequent deploys don't overwrite it

**Effort:** Minimal — change ~15 lines of PHP, add `.env.example`, add `env_file` to compose.

---

### Variant B: Encrypted Secrets File (Deployed via Git)

**Concept:** Secrets are encrypted at rest, committed to git as ciphertext. Server has a decryption key (one master secret) that unlocks everything.

**How it works:**

1. Secrets stored in `secrets.enc` (committed, encrypted blob):
   ```
   base64( AES-256-GCM( JSON{all secrets}, master_key ) )
   ```

2. A **single master key** lives on the server only (via env var or file):
   ```
   HOMS_SECRETS_KEY=<32-byte hex key>
   ```

3. [`oauth-settings.php`](../src/app/ext/oauth-settings.php) loads and decrypts at startup:
   ```php
   $enc = file_get_contents(__DIR__ . '/secrets.enc');
   $key = getenv('HOMS_SECRETS_KEY');
   $secrets = json_decode(decrypt_secrets($enc, $key), true);
   define('GOOGLE_CLIENT_SECRET', $secrets['google_secret'] ?? '');
   // ...
   ```

4. A CLI tool `secrets-tool.sh` (or PHP script) for encrypt/decrypt:
   ```bash
   ./dev/scripts/secrets.sh encrypt   # reads secrets.json → writes secrets.enc
   ./dev/scripts/secrets.sh decrypt   # reads secrets.enc → writes secrets.json (with key)
   ```

**Deployment flow:**
```mermaid
sequenceDiagram
    participant Dev
    participant Server
    Dev->>Dev: Edit secrets.json (gitignored)
    Dev->>Dev: ./secrets.sh encrypt → secrets.enc (committed)
    Dev->>Server: rsync dist/ (includes secrets.enc)
    Server->>Server: docker compose up (HOMS_SECRETS_KEY from .env)
    Server->>Server: PHP decrypts secrets.enc at startup
```

**Pros:**
- Secrets **can** be deployed via git/rsync (encrypted)
- Only one master key to manage on server
- Audit trail: encrypted secrets in git history show when they changed
- Existing [`access.php`](../src/app/az4/access.php) `encode()`/`decode()` can be adapted (though it uses AES-128-CFB; should upgrade to AES-256-GCM)

**Cons:**
- Still need one master key on server (same chicken-and-egg as Variant A)
- More complexity: encrypt/decrypt tooling, key management
- Master key in env = if server compromised, all secrets exposed anyway
- Crypto must be correct — bugs in encrypt/decrypt = secrets unreachable

**Effort:** Moderate — new crypto functions, CLI tool, PHP loader, key deployment.

---

### Variant C: Hybrid — Env Vars + Encrypted Backup

**Concept:** Use env vars (Variant A) as the primary mechanism, but also store an encrypted copy in git (Variant B) as a backup/recovery mechanism.

**How it works:**

1. **Primary path:** env vars in `.env` on server (same as Variant A).
2. **Backup path:** `secrets.enc` committed to git. If `.env` is lost, can be restored from git + master key.
3. PHP loader tries env vars first, falls back to encrypted file:
   ```php
   $val = getenv('OAUTH_GOOGLE_CLIENT_SECRET');
   if (!$val && file_exists(__DIR__ . '/secrets.enc')) {
       $secrets = load_encrypted_secrets();
       $val = $secrets['google_secret'] ?? '';
   }
   define('GOOGLE_CLIENT_SECRET', $val);
   ```

**Pros:**
- Best of both worlds: simple primary, recoverable backup
- Secrets can be redeployed from git if server is rebuilt

**Cons:**
- Most complexity (two mechanisms to maintain)
- Master key still needed on server

**Effort:** High — combines both variants.

---

### Variant D: Docker Secrets / Mounted File

**Concept:** Use Docker's native secrets mechanism. Secrets live in a file on the host, mounted read-only into the container.

**How it works:**

1. On server, create `/var/www/homs/secrets/oauth-secrets.json`:
   ```json
   {
     "google_client_id": "...",
     "google_client_secret": "...",
     "telegram_bot_token": "..."
   }
   ```

2. [`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml) mounts it:
   ```yaml
   ext_app:
     volumes:
       - /var/www/homs/secrets:/run/secrets:ro
   ```

3. PHP reads the JSON file at startup:
   ```php
   $secrets = json_decode(file_get_contents('/run/secrets/oauth-secrets.json'), true);
   define('GOOGLE_CLIENT_SECRET', $secrets['google_secret'] ?? '');
   ```

**Pros:**
- Secrets never in env (not visible in `docker inspect` or `/proc/PID/environ`)
- File permissions can restrict access
- Standard Docker pattern

**Cons:**
- Secrets file is plaintext on server host
- Manual placement on server (same as `.env`)
- File must be kept in sync if multiple servers

**Effort:** Low-moderate — PHP reads JSON, compose mounts volume.

---

## Recommendation

**Variant A (Environment Variables)** is recommended because:

1. **Simplicity** — minimal code changes, no crypto tooling
2. **Standard** — 12-factor app pattern, well understood
3. **Docker native** — `env_file` is built into Compose
4. **Lowest risk** — fewer moving parts = fewer failure modes
5. **Sufficient** — the threat model is "secrets in git", not "protect against server compromise" (if server is compromised, all approaches fail equally since the decryption key/env vars are on the server too)

The "KEEP them somewhere (maybe encrypted?)" requirement is addressed by the fact that:
- `.env` on the server IS the secure storage
- Optionally, a local encrypted backup (e.g., `pass`, `age`, or a KeePass database) can store the `.env` contents off-server
- The `.env.example` template in git documents what keys are needed

If encrypted-at-rest-in-git is a hard requirement, **Variant B** is the way to go, but the master key still needs to be deployed to the server somehow.

---

## Implementation Plan (Variant A)

### Step 1: Rotate Leaked Secrets
- [ ] Revoke/regenerate Google Client Secret in Google Cloud Console
- [ ] Regenerate Telegram Bot Token via @BotFather (`/revoke`)
- [ ] Generate new `COOKIE_KEY` (18+ random chars) and `INTERNAL_KEY`

### Step 2: Create `.env.example` Template
- [ ] Create `/.env.example` with all env var names and empty values
- [ ] Add `/.env` and `/.env.local` to [`.gitignore`](../.gitignore)

### Step 3: Refactor `oauth-settings.php`
- [ ] Replace all `define()` with `getenv()` calls
- [ ] Keep file structure and comments for documentation
- [ ] Default to empty string if env var missing

### Step 4: Refactor `settings.php`
- [ ] Replace `COOKIE_KEY` and `INTERNAL_KEY` constants with `getenv()` calls
- [ ] Add dev fallback values for local development

### Step 5: Update Docker Compose
- [ ] Add `env_file` to [`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml)
- [ ] Ensure env file path uses `${WORKAREA}` variable

### Step 6: Update Deployment Scripts
- [ ] Add `.env` sync step to [`build.sh`](../dev/scripts/build.sh) (or document manual step)
- [ ] Update [`OAUTH.md`](../OAUTH.md) with new instructions
- [ ] Update [`install.sh`](../src/install.sh) to check for `.env` existence

### Step 7: Git History Cleanup
- [ ] Consider `git filter-branch` or BFG to remove secrets from history
- [ ] Or accept that secrets are leaked and rely on rotation (Step 1)

### Step 8: Local Dev Setup
- [ ] Create `.env.local` for dev with dev-appropriate values
- [ ] Document in README how to set up local secrets
