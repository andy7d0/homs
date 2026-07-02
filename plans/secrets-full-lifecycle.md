# Complete Picture: Secrets, Key Materials, Debug, Deploy, Team Work

## 1. Full Inventory of All Secret/Key Material in HOMS

### 1.1 Server-Side Secrets (currently in PHP source, committed to git)

| Secret | Location | Value Status | Used By | Purpose |
|---|---|---|---|---|
| `GOOGLE_CLIENT_ID` | [`oauth-settings.php:8`](../src/app/ext/oauth-settings.php:8) | Real, public | `login.entry.php`, `callback.entry.php` | OAuth client identification |
| `GOOGLE_CLIENT_SECRET` | [`oauth-settings.php:9`](../src/app/ext/oauth-settings.php:9) | **Real, LEAKED** | `callback.entry.php:139` | OAuth code exchange |
| `YANDEX_CLIENT_ID` | [`oauth-settings.php:12`](../src/app/ext/oauth-settings.php:12) | Empty | `login.entry.php`, `callback.entry.php` | OAuth (not yet configured) |
| `YANDEX_CLIENT_SECRET` | [`oauth-settings.php:13`](../src/app/ext/oauth-settings.php:13) | Empty | `callback.entry.php:152` | OAuth (not yet configured) |
| `VK_CLIENT_ID` | [`oauth-settings.php:16`](../src/app/ext/oauth-settings.php:16) | Empty | `login.entry.php`, `callback.entry.php` | OAuth (not yet configured) |
| `VK_CLIENT_SECRET` | [`oauth-settings.php:17`](../src/app/ext/oauth-settings.php:17) | Empty | `callback.entry.php:163` | OAuth (not yet configured) |
| `FACEBOOK_CLIENT_ID` | [`oauth-settings.php:20`](../src/app/ext/oauth-settings.php:20) | Empty | `login.entry.php`, `callback.entry.php` | OAuth (not yet configured) |
| `FACEBOOK_CLIENT_SECRET` | [`oauth-settings.php:21`](../src/app/ext/oauth-settings.php:21) | Empty | `callback.entry.php:175` | OAuth (not yet configured) |
| `TELEGRAM_BOT_TOKEN` | [`oauth-settings.php:27`](../src/app/ext/oauth-settings.php:27) | **Real, LEAKED** | `callback.entry.php:71`, `telegram-miniapp.entry.php:47` | Telegram HMAC verification |
| `TELEGRAM_BOT_ID` | [`oauth-settings.php:28`](../src/app/ext/oauth-settings.php:28) | Real, public | `login.entry.php:65` | Telegram login widget |

### 1.2 App Infrastructure Secrets (in [`settings.php`](../src/app/ext/settings.php))

| Secret | Location | Value Status | Used By | Purpose |
|---|---|---|---|---|
| `COOKIE_KEY` | [`settings.php:22`](../src/app/ext/settings.php:22) | Real, semi-secret | [`access.php:76,85`](../src/app/az4/access.php:76) `encode()`/`decode()` | AES-128-CFB encryption of auth tokens (sinfo) and oauth_state cookies |
| `INTERNAL_KEY` | [`settings.php:23`](../src/app/ext/settings.php:23) | Real, semi-secret | [`app-main.php:124`](../src/app/az4/app-main.php:124) | Protects `/internal/` API paths |
| `GLOBAL_PRIV` | [`settings.php:46`](../src/app/ext/settings.php:46) | Empty | [`access.php:127,137`](../src/app/az4/access.php:127) | RSA private key for signing (not yet in use) |

### 1.3 Client-Side Key Material (in browser IndexedDB — not part of this plan)

| Key | Storage | Purpose |
|---|---|---|
| `peerCode` | `keyval['ids']` | 32 random bytes, persistent browser ID |
| `ukey` | `keyval['login-state']` | AES-GCM CryptoKey for client-side encryption |
| `authorization` | `keyval['login-state']` | Bearer token |

These are per-user, generated at runtime, never on the server.

### 1.4 Secret Classification

```
                    ALL SECRETS IN HOMS
                          |
        +-----------------+-------------------+
        |                 |                   |
   OAuth Secrets     App Secrets        RSA Key Material
   (per-provider)    (per-deploy)       (future, empty now)
        |                 |
   +----+----+       +----+----+
   |         |       |         |
 Public    Secret  COOKIE_   INTERNAL_
 IDs       values  KEY       KEY
           |
    CLIENT_SECRETs
    BOT_TOKEN
```

---

## 2. How Secrets Flow Through the System Today (BROKEN)

```mermaid
graph TB
    subgraph "Git Repository — CURRENT STATE BROKEN"
        OS["oauth-settings.php<br/>with REAL secrets"]
        ST["settings.php<br/>with COOKIE_KEY, INTERNAL_KEY"]
    end

    subgraph "Build Pipeline"
        AB["app_builder container<br/>rsync src/app to dist/app"]
        BS["build.sh -deploy<br/>rsync dist/ to server"]
    end

    subgraph "Server"
        DC["docker compose up"]
        EA["ext_app container<br/>reads /dist/app"]
        PHP["PHP-Swoole<br/>loads oauth-settings.php<br/>via settings.php require_once"]
    end

    subgraph "Runtime"
        L["login.entry.php<br/>uses CLIENT_IDs"]
        CB["callback.entry.php<br/>uses CLIENT_SECRETs, BOT_TOKEN"]
        TM["telegram-miniapp.entry.php<br/>uses BOT_TOKEN"]
        AC["access.php<br/>uses COOKIE_KEY for encode/decode"]
        AM["app-main.php:124<br/>uses INTERNAL_KEY for /internal/"]
    end

    OS --> AB
    ST --> AB
    AB --> BS
    BS --> DC
    DC --> EA
    EA --> PHP
    PHP --> L
    PHP --> CB
    PHP --> TM
    PHP --> AC
    PHP --> AM
```

**The problem:** Secrets travel through the entire pipeline in plaintext — committed to git, synced to `dist/`, deployed to server. Anyone with repo access has all secrets.

---

## 3. The Complete Lifecycle: What Needs to Work

### 3.1 Development — Local

```mermaid
graph LR
    subgraph "New Developer Onboarding"
        N1["Clone repo"] --> N2["Copy .env.example to .env.local"]
        N2 --> N3["Fill in dev secrets<br/>or leave empty for stubs"]
        N3 --> N4["runx up — containers start"]
        N4 --> N5["OAuth works with dev creds<br/>or stubs return stub auth"]
    end
```

**Needs:**
- `.env.example` committed to git documents all required vars
- Developer creates `.env.local` (gitignored) with their own dev values
- Empty secrets = OAuth endpoints return graceful error, app still runs
- `COOKIE_KEY` has a dev fallback so auth works locally without configuration
- No real production secrets ever needed on a dev machine

### 3.2 Development — Debugging OAuth Locally

```mermaid
graph LR
    subgraph "Debugging OAuth Flow"
        D1["Need real OAuth?"] -->|Yes| D2["Register own app in provider console<br/>e.g. own Google OAuth client"]
        D2 --> D3["Set redirect URI to localhost:3000"]
        D3 --> D4["Put own client_id/secret in .env.local"]
        D4 --> D5["Test full OAuth flow locally"]
        D1 -->|No| D6["Leave secrets empty<br/>login endpoint returns error<br/>stub auth still works"]
    end
```

**Needs:**
- Each developer can use their own OAuth app credentials for testing
- Or skip OAuth entirely and use stub auth (current `login()` returns `true`)
- Redirect URIs are per-developer (localhost:3000)

### 3.3 Production Deploy

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Git as Git Repo
    participant Server as Production Server

    Note over Dev,Server: One-time server setup
    Dev->>Server: SSH: create /var/www/homs/.env with prod secrets
    Note right of Server: .env contains ALL secret values<br/>GOOGLE_CLIENT_SECRET, BOT_TOKEN,<br/>COOKIE_KEY, INTERNAL_KEY, etc.

    Note over Dev,Server: Each deploy
    Dev->>Git: git push (code only, NO secrets)
    Dev->>Server: ./dev/scripts/build.sh -deploy
    Note left of Dev: rsync dist/ to server<br/>dist/ has NO secrets
    Server->>Server: install.sh runs docker compose up
    Server->>Server: ext_app reads .env via env_file
    Note right of Server: PHP getenv() picks up all secrets<br/>at container startup
```

**Needs:**
- `.env` on server created once, updated only when secrets change (rare)
- `build.sh -deploy` does NOT touch `.env` — it persists across deploys
- Code in `dist/` has zero secrets — safe to rsync, safe if backup leaks
- Docker Compose `env_file` directive loads `.env` into container environment

### 3.4 Secret Rotation

```mermaid
graph LR
    R1["Need to rotate a secret?"] --> R2["Generate new value<br/>e.g. new Google secret in console"]
    R2 --> R3["SSH to server"]
    R3 --> R4["Edit .env on server<br/>replace the one value"]
    R4 --> R5["docker compose restart ext_app"]
    R5 --> R6["Done — no git commit needed"]
```

**Needs:**
- Rotation is a server-only operation, no code change, no deploy
- If using encrypted-file variant, also re-encrypt and commit + deploy

### 3.5 Team Collaboration

```mermaid
graph TB
    subgraph "Shared in Git — visible to all team members"
        G1[".env.example — template with var names"]
        G2["oauth-settings.php — reads from getenv"]
        G3["settings.php — reads from getenv"]
        G4["docker-compose files — env_file directive"]
        G5["Documentation — OAUTH.md, README"]
    end

    subgraph "NOT in Git — per environment"
        P1[".env on production server — REAL secrets"]
        D1[".env.local on dev machine — dev secrets or empty"]
    end

    subgraph "Team Communication"
        T1["New developer: clone + copy .env.example"]
        T2["Secret sharing: via secure channel<br/>1Password, pass, Signal, NOT git/chat"]
        T3["Rotation: one person SSHes to server"]
    end

    G1 --> T1
    P1 --> T3
```

**Needs:**
- No secrets ever shared via git, Slack, email, or chat
- Production secrets shared via password manager or direct SSH access
- Onboarding is: clone repo, copy template, optionally configure own dev OAuth
- Multiple developers can work without needing production secrets

### 3.6 Multiple Environments (dev vs. prod)

```mermaid
graph LR
    subgraph "Dev Environment"
        DEV1[".env.local on dev machine<br/>or dev server"]
        DEV2["IS_DEV = true<br/>via HOST_LOOPBACK_IP env var"]
        DEV3["Dev OAuth redirect: localhost:3000"]
        DEV4["Dev Telegram bot: separate test bot"]
    end

    subgraph "Prod Environment"
        PROD1[".env on production server"]
        PROD2["IS_DEV = false"]
        PROD3["Prod OAuth redirect: homs.teramibit.fun"]
        PROD4["Prod Telegram bot: real bot"]
    end
```

**Needs:**
- Same code, different `.env` — no code branching for secrets
- `IS_DEV` already exists in [`common.php:15`](../src/app/az4/common.php:15) via `getenv('HOST_LOOPBACK_IP')`
- OAuth redirect URIs are hardcoded in [`login.entry.php:21`](../src/app/ext/user/oauth/login.entry.php:21) and [`callback.entry.php:128`](../src/app/ext/user/oauth/callback.entry.php:128) — should also come from env or `IS_DEV` check
- Different Telegram bots for dev vs. prod (different tokens)

### 3.7 Debugging on Production

```mermaid
graph LR
    DB1["Secret not loading?"] --> DB2["Check: docker exec ext_app env<br/>— see if env vars are present"]
    DB2 -->|Missing| DB3["Check .env file on server<br/>Check env_file path in compose"]
    DB2 -->|Present| DB4["Check PHP getenv call<br/>Check typo in var name"]
    DB4 --> DB5["Add temporary error_log<br/>do NOT echo secrets to response"]
    DB5 --> DB6["Check Swoole logs<br/>docker compose logs ext_app"]
```

**Needs:**
- `docker exec ext_app env` to verify env vars are loaded
- Never log secret values — log only presence/absence: `error_log('GOOGLE_SECRET: ' . (GOOGLE_CLIENT_SECRET ? 'set' : 'EMPTY'))`
- Error messages to client should be generic ("provider not configured") not "secret is X"
- Startup health check: if critical secrets missing, log warning but don't crash (graceful degradation)

### 3.8 Disaster Recovery

```mermaid
graph LR
    subgraph "Server Lost / Rebuilt"
        DR1["New server provisioned"] --> DR2["Deploy code: build.sh -deploy"]
        DR2 --> DR3["Restore .env from secure backup<br/>password manager / pass / 1Password"]
        DR3 --> DR4["docker compose up"]
        DR4 --> DR5["All secrets restored"]
    end

    subgraph "Secret Compromised"
        SC1["Secret leaked?"] --> SC2["Rotate at provider<br/>new Google secret, new bot token"]
        SC2 --> SC3["Update .env on server"]
        SC3 --> SC4["Restart container"]
        SC4 --> SC5["Old secret now useless"]
    end

    subgraph "Git History Leak"
        GH1["Repo made public?"] --> GH2["All committed secrets are exposed"]
        GH2 --> GH3["Rotate ALL secrets at providers"]
        GH3 --> GH4["BFG/filter-branch to scrub history"]
        GH4 --> GH5["Force push + notify all clones"]
    end
```

**Needs:**
- `.env` contents must be backed up somewhere secure (not in git!)
- Password manager entry or `pass` store for all production secrets
- Rotation procedure documented
- If git history contains secrets (current situation!), they must be rotated regardless

---

## 4. Current Gaps in the Codebase

### 4.1 Hardcoded Redirect URIs

[`login.entry.php:21`](../src/app/ext/user/oauth/login.entry.php:21):
```php
$redirectUri = 'https://homs.teramibit.fun/app/ext/user/oauth/callback';
```

[`callback.entry.php:128`](../src/app/ext/user/oauth/callback.entry.php:128):
```php
$redirectUri = 'https://homs.teramibit.fun/app/ext/user/oauth/callback';
```

These are environment-specific but hardcoded. Should be configurable via env var or `IS_DEV` check.

### 4.2 `IS_DEV` Detection

[`common.php:15`](../src/app/az4/common.php:15):
```php
define('IS_DEV', (bool)getenv('HOST_LOOPBACK_IP'));
```

This is fragile — `HOST_LOOPBACK_IP` is set in [`app-php-compose.yml:15`](../src/app/ext/servers/app/app-php-compose.yml:15) for dev. But it conflates "dev container" with "dev environment". A proper `APP_ENV=dev|prod` env var would be clearer.

### 4.3 `COOKIE_KEY` Length

[`access.php:72`](../src/app/az4/access.php:72): `const cipher = "aes-128-cfb"` — needs a 128-bit (16-byte) key. Current `COOKIE_KEY` is `'D2fq9No9pzsEb12rRX'` (18 chars). This works because PHP truncates/pads, but a proper 16-byte or 32-byte key would be cleaner. If moving to env vars, should specify exact length in `.env.example`.

### 4.4 No Graceful Degradation

Currently if a secret is empty/missing, the OAuth endpoints will silently produce broken URLs or failed token exchanges. Should have explicit checks:
```php
if (!GOOGLE_CLIENT_SECRET) {
    $response->redirect('...?error=' . urlencode('google: not configured'));
    return;
}
```

### 4.5 Git History Already Contains Leaked Secrets

Even after refactoring, git history still has:
- `REDACTED-GOOGLE-CLIENT-SECRET` (Google secret)
- `REDACTED-TELEGRAM-BOT-TOKEN` (Telegram token)

These MUST be rotated at the provider. Optionally scrub from history with BFG.

---

## 5. Recommended Solution: Unified Env Var Approach

### 5.1 All Secrets via Environment Variables

Every secret becomes an env var, loaded via Docker Compose `env_file`:

```php
// oauth-settings.php — committed, NO secrets
<?php namespace az\settings;

define('GOOGLE_CLIENT_ID',     getenv('OAUTH_GOOGLE_CLIENT_ID') ?: '');
define('GOOGLE_CLIENT_SECRET', getenv('OAUTH_GOOGLE_CLIENT_SECRET') ?: '');
define('YANDEX_CLIENT_ID',     getenv('OAUTH_YANDEX_CLIENT_ID') ?: '');
define('YANDEX_CLIENT_SECRET', getenv('OAUTH_YANDEX_CLIENT_SECRET') ?: '');
define('VK_CLIENT_ID',         getenv('OAUTH_VK_CLIENT_ID') ?: '');
define('VK_CLIENT_SECRET',     getenv('OAUTH_VK_CLIENT_SECRET') ?: '');
define('FACEBOOK_CLIENT_ID',   getenv('OAUTH_FACEBOOK_CLIENT_ID') ?: '');
define('FACEBOOK_CLIENT_SECRET',getenv('OAUTH_FACEBOOK_CLIENT_SECRET') ?: '');
define('TELEGRAM_BOT_TOKEN',   getenv('OAUTH_TELEGRAM_BOT_TOKEN') ?: '');
define('TELEGRAM_BOT_ID',      getenv('OAUTH_TELEGRAM_BOT_ID') ?: '');
```

```php
// settings.php — committed, NO secrets
const COOKIE_KEY   = getenv('HOMS_COOKIE_KEY')   ?: 'dev-cookie-key-change-in-prod';
const INTERNAL_KEY = getenv('HOMS_INTERNAL_KEY') ?: 'dev-internal-key-change-in-prod';
const GLOBAL_PRIV  = getenv('HOMS_GLOBAL_PRIV')  ?: '';

const OAUTH_REDIRECT_URI = getenv('OAUTH_REDIRECT_URI') ?: 
    (IS_DEV ? 'http://localhost:3000/app/ext/user/oauth/callback' 
            : 'https://homs.teramibit.fun/app/ext/user/oauth/callback');
```

### 5.2 `.env.example` — committed to git

```env
# ─── App Environment ───
APP_ENV=dev

# ─── OAuth Redirect URI ───
# Dev: http://localhost:3000/app/ext/user/oauth/callback
# Prod: https://homs.teramibit.fun/app/ext/user/oauth/callback
OAUTH_REDIRECT_URI=

# ─── Google OAuth ───
OAUTH_GOOGLE_CLIENT_ID=
OAUTH_GOOGLE_CLIENT_SECRET=

# ─── Yandex OAuth ───
OAUTH_YANDEX_CLIENT_ID=
OAUTH_YANDEX_CLIENT_SECRET=

# ─── VK OAuth ───
OAUTH_VK_CLIENT_ID=
OAUTH_VK_CLIENT_SECRET=

# ─── Facebook OAuth ───
OAUTH_FACEBOOK_CLIENT_ID=
OAUTH_FACEBOOK_CLIENT_SECRET=

# ─── Telegram ───
OAUTH_TELEGRAM_BOT_TOKEN=
OAUTH_TELEGRAM_BOT_ID=

# ─── App Infrastructure ───
# COOKIE_KEY: 16 or 32 random bytes, base64 or hex encoded
# Generate: openssl rand -base64 32
HOMS_COOKIE_KEY=
# INTERNAL_KEY: random string
# Generate: openssl rand -hex 32
HOMS_INTERNAL_KEY=
# GLOBAL_PRIV: RSA private key PEM (future use, leave empty)
HOMS_GLOBAL_PRIV=
```

### 5.3 Docker Compose Change

[`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml) — add `env_file`:

```yaml
services:
  ext_app:
    # ... existing config ...
    env_file:
      - ${WORKAREA}/.env
    environment:
      - TZ=Europe/Moscow
      - HOST_LOOPBACK_IP=${HOST_LOOPBACK_IP}
```

For dev, [`compose.sh`](../dev/scripts/compose.sh) would load `.env.local` if present:
```sh
# In compose.sh, before docker compose:
if [ -f ./.env.local ]; then
    export $(grep -v '^#' ./.env.local | xargs)
fi
```

Or simply set `WORKAREA` to point to a dir containing `.env`.

### 5.4 `.gitignore` Updates

```gitignore
# Secrets
.env
.env.local
.env.production
```

### 5.5 Redirect URI Fix

Replace hardcoded URIs in [`login.entry.php`](../src/app/ext/user/oauth/login.entry.php) and [`callback.entry.php`](../src/app/ext/user/oauth/callback.entry.php) with the `OAUTH_REDIRECT_URI` constant from `settings.php`.

---

## 6. Implementation Steps

### Step 1: Rotate Leaked Secrets
- Revoke Google Client Secret in Google Cloud Console, generate new one
- Revoke Telegram Bot Token via @BotFather `/revoke`, get new token
- Generate new `COOKIE_KEY`: `openssl rand -base64 32`
- Generate new `INTERNAL_KEY`: `openssl rand -hex 32`

### Step 2: Create `.env.example`
- Create `/.env.example` with all env var names and comments
- Add `.env`, `.env.local`, `.env.production` to `.gitignore`

### Step 3: Refactor `oauth-settings.php`
- Replace all `define()` with `getenv()` calls, default to empty string
- Keep comments/documentation for each provider

### Step 4: Refactor `settings.php`
- Replace `COOKIE_KEY`, `INTERNAL_KEY` with `getenv()` + dev fallbacks
- Add `OAUTH_REDIRECT_URI` constant with IS_DEV logic
- Keep `GLOBAL_PRIV` as `getenv()` with empty fallback

### Step 5: Fix hardcoded redirect URIs
- Update `login.entry.php` to use `OAUTH_REDIRECT_URI` constant
- Update `callback.entry.php` to use `OAUTH_REDIRECT_URI` constant

### Step 6: Update Docker Compose
- Add `env_file: ${WORKAREA}/.env` to `app-php-compose.yml`
- Update `compose.sh` for dev `.env.local` loading

### Step 7: Add graceful degradation
- In `login.entry.php`: check if provider configured, return error if not
- In `callback.entry.php`: check if provider configured, return error if not
- Add startup warning in `oauth-settings.php` if critical secrets missing

### Step 8: Create production `.env` on server
- SSH to server, create `/var/www/homs/.env` with all production secrets
- This is a one-time manual step

### Step 9: Update documentation
- Update [`OAUTH.md`](../OAUTH.md): new setup instructions with env vars
- Update [`README.md`](../README.md): secrets management section
- Update [`AGENTS.md`](../AGENTS.md): mention env var approach

### Step 10: Git history cleanup (optional but recommended)
- Use BFG Repo-Cleaner to scrub old secrets from history
- Force push
- All developers re-clone

### Step 11: Local dev setup
- Create `.env.local` for dev with dev-appropriate values (or empty)
- Document in README how to set up local OAuth testing
