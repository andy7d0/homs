# Pragmatic Plan: Remove Secrets from Git

## Problem

[`oauth-settings.php`](../src/app/ext/oauth-settings.php) has real secrets committed to git. [`settings.php`](../src/app/ext/settings.php) has `COOKIE_KEY` and `INTERNAL_KEY`. All ride through the build pipeline into `dist/` and onto the server in plaintext PHP source.

## What This Project Actually Is

- Small team (possibly solo developer)
- OAuth code is ~350 lines across 3 files, well-isolated, rarely debugged
- Single production server (`homs.teramibit.fun`)
- Deploy via `build.sh -deploy` (rsync + SSH install)
- Dev uses Docker containers with hot reload

## The Pragmatic Solution: Env Vars

### Core Principle

**Secrets live in `.env` on the server, never in git. Code reads them via `getenv()`.**

That's it. No encrypted files, no crypto tooling, no per-developer OAuth apps.

### What Changes

```mermaid
graph TB
    subgraph "Before — BROKEN"
        B1["oauth-settings.php<br/>with REAL secrets in git"]
        B2["settings.php<br/>with COOKIE_KEY, INTERNAL_KEY in git"]
        B1 --> B3["rsync to dist/"]
        B2 --> B3
        B3 --> B4["deploy to server<br/>secrets in source files"]
    end

    subgraph "After — CLEAN"
        A1["oauth-settings.php<br/>reads from getenv — no secrets"]
        A2["settings.php<br/>reads from getenv — no secrets"]
        A1 --> A3["rsync to dist/ — NO secrets"]
        A2 --> A3
        A3 --> A4["deploy to server"]
        A5[".env on server<br/>created once, persists"]
        A5 --> A6["docker compose env_file<br/>loads into container env"]
        A4 --> A6
        A6 --> A7["PHP getenv picks up<br/>at container startup"]
    end
```

### Dev Workflow — Simple

```mermaid
graph LR
    D1["Clone repo"] --> D2{"Need to test OAuth locally?"}
    D2 -->|Rarely| D3["Use stub auth<br/>login returns true<br/>skip OAuth entirely"]
    D2 -->|Yes, occasionally| D4["Get .env values via<br/>secure channel from team<br/>put in .env.local"]
    D3 --> D5["runx up — done"]
    D4 --> D5
```

**No per-developer OAuth apps.** If you need to test OAuth locally, use the same prod credentials (redirect URI already includes `localhost:3000` in provider console). Most of the time, stub auth is enough — the OAuth code is small and stable.

### Production Deploy — Simple

```mermaid
sequenceDiagram
    participant Dev
    participant Server

    Note over Dev,Server: One-time setup
    Dev->>Server: SSH: create .env with all secrets

    Note over Dev,Server: Every deploy
    Dev->>Server: build.sh -deploy
    Note right of Server: rsync dist/ — code only, no secrets
    Note right of Server: .env persists, not touched by deploy
    Server->>Server: docker compose up
    Note right of Server: env_file loads .env into ext_app
```

### Secret Rotation — Simple

```
SSH to server → edit .env → docker compose restart ext_app → done
```

No git commit, no deploy, no build.

### Where Secrets Are Kept

| Location | What | Format |
|---|---|---|
| **Server** `/var/www/homs/.env` | All production secrets | Plaintext, file perms 600 |
| **Password manager / `pass`** | Backup copy of `.env` contents | Encrypted by password manager |
| **Git** `.env.example` | Var names only, no values | Template |

### What About Encryption?

Encryption (Variant B from earlier analysis) would mean:
- Encrypted `secrets.enc` committed to git
- A master key on the server to decrypt
- A CLI tool to encrypt/decrypt
- Auto-deploys with rsync

**But:** the master key still lives on the server in `.env`. If the server is compromised, the attacker gets the master key and decrypts everything. So encryption only protects against **git repo leaks**, not server compromise.

For this project: if the git repo is private and access-controlled, env vars are sufficient. If the repo might go public, encryption adds value. **Your call.**

---

## Complete Secret Inventory and Env Var Mapping

| Current constant | Current location | New env var | Dev fallback |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | `oauth-settings.php:8` | `OAUTH_GOOGLE_CLIENT_ID` | `''` |
| `GOOGLE_CLIENT_SECRET` | `oauth-settings.php:9` | `OAUTH_GOOGLE_CLIENT_SECRET` | `''` |
| `YANDEX_CLIENT_ID` | `oauth-settings.php:12` | `OAUTH_YANDEX_CLIENT_ID` | `''` |
| `YANDEX_CLIENT_SECRET` | `oauth-settings.php:13` | `OAUTH_YANDEX_CLIENT_SECRET` | `''` |
| `VK_CLIENT_ID` | `oauth-settings.php:16` | `OAUTH_VK_CLIENT_ID` | `''` |
| `VK_CLIENT_SECRET` | `oauth-settings.php:17` | `OAUTH_VK_CLIENT_SECRET` | `''` |
| `FACEBOOK_CLIENT_ID` | `oauth-settings.php:20` | `OAUTH_FACEBOOK_CLIENT_ID` | `''` |
| `FACEBOOK_CLIENT_SECRET` | `oauth-settings.php:21` | `OAUTH_FACEBOOK_CLIENT_SECRET` | `''` |
| `TELEGRAM_BOT_TOKEN` | `oauth-settings.php:27` | `OAUTH_TELEGRAM_BOT_TOKEN` | `''` |
| `TELEGRAM_BOT_ID` | `oauth-settings.php:28` | `OAUTH_TELEGRAM_BOT_ID` | `''` |
| `COOKIE_KEY` | `settings.php:22` | `HOMS_COOKIE_KEY` | `'dev-cookie-key-change-me'` |
| `INTERNAL_KEY` | `settings.php:23` | `HOMS_INTERNAL_KEY` | `'dev-internal-key-change-me'` |
| `GLOBAL_PRIV` | `settings.php:46` | `HOMS_GLOBAL_PRIV` | `''` |
| *(new)* hardcoded redirect URIs | `login.entry.php:21`, `callback.entry.php:128` | `OAUTH_REDIRECT_URI` | IS_DEV-based auto |

---

## Implementation Steps

### Step 1: Rotate Leaked Secrets
- [ ] Revoke Google Client Secret in Google Cloud Console
- [ ] Revoke Telegram Bot Token via @BotFather `/revoke`
- [ ] Generate new `COOKIE_KEY`: `openssl rand -base64 32`
- [ ] Generate new `INTERNAL_KEY`: `openssl rand -hex 32`

### Step 2: Create `.env.example` and update `.gitignore`
- [ ] Create `/.env.example` with all env var names (see mapping above)
- [ ] Add `.env`, `.env.local`, `.env.production` to [`.gitignore`](../.gitignore)

### Step 3: Refactor `oauth-settings.php`
- [ ] Replace all `define()` with `getenv()` + empty string fallback
- [ ] Keep provider documentation comments

### Step 4: Refactor `settings.php`
- [ ] Replace `COOKIE_KEY`, `INTERNAL_KEY` with `getenv()` + dev fallbacks
- [ ] Replace `GLOBAL_PRIV` with `getenv()` + empty fallback
- [ ] Add `OAUTH_REDIRECT_URI` constant with IS_DEV auto-detection

### Step 5: Fix hardcoded redirect URIs
- [ ] Update [`login.entry.php:21`](../src/app/ext/user/oauth/login.entry.php:21) to use `\az\settings\OAUTH_REDIRECT_URI`
- [ ] Update [`callback.entry.php:128`](../src/app/ext/user/oauth/callback.entry.php:128) to use `\az\settings\OAUTH_REDIRECT_URI`

### Step 6: Update Docker Compose
- [ ] Add `env_file` to [`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml)
- [ ] Ensure path uses `${WORKAREA}/.env` or similar

### Step 7: Create production `.env` on server
- [ ] SSH to `homs.teramibit.fun`
- [ ] Create `/var/www/homs/.env` with all production secrets (rotated values from Step 1)
- [ ] `chmod 600 /var/www/homs/.env`

### Step 8: Update documentation
- [ ] Update [`OAUTH.md`](../OAUTH.md): new setup with env vars instead of editing PHP
- [ ] Update [`AGENTS.md`](../AGENTS.md): mention secrets are in env vars

### Step 9: Git history cleanup (optional)
- [ ] Consider BFG Repo-Cleaner to scrub leaked secrets from history
- [ ] Or accept rotation is sufficient (secrets are already changed)
