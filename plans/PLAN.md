# Plan: Remove Secrets from Git

## Problem

Secrets are committed to git in PHP source files and travel through the entire build pipeline in plaintext.

### Leaked Secrets

| Secret | File | Line | Status |
|---|---|---|---|
| Google Client Secret | [`oauth-settings.php`](../src/app/ext/oauth-settings.php) | 9 | **Real, leaked in git history** |
| Telegram Bot Token | [`oauth-settings.php`](../src/app/ext/oauth-settings.php) | 27 | **Real, leaked in git history** |
| COOKIE_KEY | [`settings.php`](../src/app/ext/settings.php) | 22 | Real, semi-secret |
| INTERNAL_KEY | [`settings.php`](../src/app/ext/settings.php) | 23 | Real, semi-secret |

### How Secrets Flow Today (BROKEN)

```
oauth-settings.php (secrets in git)
        ↓
app_builder rsync src/app → dist/app (secrets in dist)
        ↓
build.sh -deploy rsync dist/ → server (secrets deployed in source)
        ↓
ext_app container loads PHP files (secrets in plaintext on server disk)
```

---

## Solution: Environment Variables

**Secrets live in `.env` on the server, never in git. Code reads them via `getenv()`.**

### After the Fix

```
oauth-settings.php (getenv calls, NO secrets in git)
settings.php (getenv calls, NO secrets in git)
        ↓
app_builder rsync → dist/app (NO secrets in dist)
        ↓
build.sh -deploy → server (NO secrets deployed)
        ↓
ext_app container: env_file loads .env → getenv() picks up at startup
```

### Why Not Encryption?

An encrypted-file variant (secrets encrypted in git, master key on server) would:
- Protect against git repo leaks (encrypted blob is useless without key)
- Auto-deploy secrets with rsync
- But: master key still lives on server in `.env` — server compromise = total exposure
- Adds: CLI encrypt/decrypt tool, crypto complexity, key-loss risk

**For this project** (small team, private repo, well-isolated OAuth code): env vars are sufficient. Encryption is an option if the repo goes public.

---

## Lifecycle After the Fix

### Development — Zero Manual Setup

```
Clone repo → runx up
  → compose.sh auto-generates .env with random COOKIE_KEY, INTERNAL_KEY
  → all OAuth vars empty → mock provider available
  → everything works immediately, no .env copying, no manual intervention
```

The [`compose.sh`](../dev/scripts/compose.sh) script checks for `.env` before starting containers. If missing, it auto-creates one with:
- Random `HOMS_COOKIE_KEY` (`openssl rand -base64 32`)
- Random `HOMS_INTERNAL_KEY` (`openssl rand -hex 32`)
- All OAuth vars empty (mock provider handles auth)
- `OAUTH_REDIRECT_URI=http://localhost:3000/app/ext/user/oauth/callback`

No per-developer OAuth apps. No `.env.example` copying. Clone and `runx up` — done.

### Mock Provider (dev-only)

A special `mock` provider that lets developers test the full auth flow — multiple logins, rejected attempts — without any real OAuth credentials.

**How it works:**

```mermaid
sequenceDiagram
    participant FE as Frontend LoginPage
    participant BE as Backend mock-login endpoint
    participant App as App

    FE->>FE: User enters login ID in mock input field
    FE->>BE: POST /app/ext/user/oauth/mock-login~auth { loginId }
    alt loginId matches regex (starts with capital letter)
        BE->>BE: Create fake user: id, name=loginId, email=loginId@fake.org
        BE->>BE: Build Bearer token (same as real providers)
        BE->>FE: 200 { authorization, uinfo }
        FE->>App: setAuthToken(auth) → navigate home
    else loginId does NOT match
        BE->>FE: 403 { message: "mock: invalid login id" }
        FE->>FE: Show error "Login must start with capital letter"
    end
```

**Backend:** New file [`src/app/ext/user/oauth/mock-login.entry.php`](../src/app/ext/user/oauth/mock-login.entry.php)

- Endpoint: `POST /app/ext/user/oauth/mock-login~auth`
- Body: `{ "loginId": "Sherlock" }`
- Acceptance rule: login ID must match `/^[A-Z]/` (starts with capital letter)
- On accept: generates fake internal ID (`mock_<sha256-prefix>`), name = login ID, email = `<loginId>@fake.org`
- Builds Bearer token using same [`access.php encode()`](../src/app/az4/access.php) pattern as real providers
- Returns same JSON structure as [`telegram-miniapp.entry.php`](../src/app/ext/user/oauth/telegram-miniapp.entry.php)
- On reject: throws `MalformedRequest` (400) or `ResourceForbidden` (403)
- Only available when `IS_DEV` is true (checked in endpoint)

**Frontend:** Update [`LoginPage.jsx`](../src/web/user/LoginPage.jsx)

- Add mock provider to `providers` array: `{ id: 'mock', label: 'Mock' }`
- When `mock` provider is clicked (or detected as dev), show a simple text input + "Login" button instead of redirect
- On submit: `POST /app/ext/user/oauth/mock-login~auth` with `{ loginId }`
- On success: `setAuthToken(auth)` → navigate home (same as Telegram Mini App flow)
- On error: show error message
- Mock UI only shown when `isDevServer()` is true (already exists in [`common.mjs:163`](../src/azlib/common.mjs:163))

### Production Deploy

```
One-time: SSH to server, create /var/www/homs/.env with all secrets, chmod 600
Each deploy: build.sh -deploy (rsync dist/ — code only, no secrets)
  → .env persists on server, not touched by deploy
  → docker compose up → env_file loads .env into ext_app
```

### Secret Rotation

```
SSH to server → edit .env → docker compose restart ext_app → done
No git commit, no deploy, no build.
```

### Where Secrets Live

| Location | What | Format |
|---|---|---|
| Server `/var/www/homs/.env` | All production secrets | Plaintext, file perms 600 |
| Password manager / `pass` | Backup copy of .env contents | Encrypted by password manager |
| Git `.env.example` | Variable names only | Template, no values |

### Disaster Recovery

- **Server lost:** Deploy code via `build.sh -deploy`, restore `.env` from password manager backup, `docker compose up`
- **Secret compromised:** Rotate at provider, update `.env` on server, restart container
- **Git repo leaked:** No secrets in current code (Step 1 scrubbed history). Existing secret values are unchanged since they never leaked externally.

---

## Secret → Env Var Mapping

| Current constant | File:line | New env var | Dev fallback |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | oauth-settings.php:8 | `OAUTH_GOOGLE_CLIENT_ID` | `''` |
| `GOOGLE_CLIENT_SECRET` | oauth-settings.php:9 | `OAUTH_GOOGLE_CLIENT_SECRET` | `''` |
| `YANDEX_CLIENT_ID` | oauth-settings.php:12 | `OAUTH_YANDEX_CLIENT_ID` | `''` |
| `YANDEX_CLIENT_SECRET` | oauth-settings.php:13 | `OAUTH_YANDEX_CLIENT_SECRET` | `''` |
| `VK_CLIENT_ID` | oauth-settings.php:16 | `OAUTH_VK_CLIENT_ID` | `''` |
| `VK_CLIENT_SECRET` | oauth-settings.php:17 | `OAUTH_VK_CLIENT_SECRET` | `''` |
| `FACEBOOK_CLIENT_ID` | oauth-settings.php:20 | `OAUTH_FACEBOOK_CLIENT_ID` | `''` |
| `FACEBOOK_CLIENT_SECRET` | oauth-settings.php:21 | `OAUTH_FACEBOOK_CLIENT_SECRET` | `''` |
| `TELEGRAM_BOT_TOKEN` | oauth-settings.php:27 | `OAUTH_TELEGRAM_BOT_TOKEN` | `''` |
| `TELEGRAM_BOT_ID` | oauth-settings.php:28 | `OAUTH_TELEGRAM_BOT_ID` | `''` |
| `COOKIE_KEY` | settings.php:22 | `HOMS_COOKIE_KEY` | `'dev-cookie-key-change-me'` |
| `INTERNAL_KEY` | settings.php:23 | `HOMS_INTERNAL_KEY` | `'dev-internal-key-change-me'` |
| `GLOBAL_PRIV` | settings.php:46 | `HOMS_GLOBAL_PRIV` | `''` |
| *(new)* hardcoded redirect URIs | login.entry.php:21, callback.entry.php:128 | `OAUTH_REDIRECT_URI` | IS_DEV auto-detection |

---

## Implementation Steps

- [ ] **Step 1: Scrub secrets from local git history** — Use BFG Repo-Cleaner or `git filter-repo` to remove secret values from all historical commits. Secrets have not leaked externally, so no provider rotation needed for OAuth — just clean the history.
- [ ] **Step 2: Rotate infrastructure keys** — Generate new `COOKIE_KEY` (`openssl rand -base64 32`) and `INTERNAL_KEY` (`openssl rand -hex 32`). These are app-internal keys, good to rotate regardless of leak status. Old values become invalid, all existing auth tokens invalidated (acceptable — users re-login).
- [ ] **Step 3: Create `.env.example`** — All env var names with comments, no values. Add `.env`, `.env.local`, `.env.production` to [`.gitignore`](../.gitignore)
- [ ] **Step 4: Refactor [`oauth-settings.php`](../src/app/ext/oauth-settings.php)** — Replace all `define()` with `getenv()` + empty string fallback. Keep provider documentation comments.
- [ ] **Step 5: Refactor [`settings.php`](../src/app/ext/settings.php)** — Replace `COOKIE_KEY`, `INTERNAL_KEY`, `GLOBAL_PRIV` with `getenv()` + dev fallbacks. Add `OAUTH_REDIRECT_URI` constant with IS_DEV auto-detection.
- [ ] **Step 6: Fix hardcoded redirect URIs** — Update [`login.entry.php:21`](../src/app/ext/user/oauth/login.entry.php:21) and [`callback.entry.php:128`](../src/app/ext/user/oauth/callback.entry.php:128) to use `\az\settings\OAUTH_REDIRECT_URI`
- [ ] **Step 7: Update Docker Compose** — Add `env_file` to [`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml), path `${WORKAREA}/.env`
- [ ] **Step 8: Auto-generate dev `.env` in [`compose.sh`](../dev/scripts/compose.sh)** — Before `docker compose up`, if `.env` does not exist, auto-create it with: random `HOMS_COOKIE_KEY` (`openssl rand -base64 32`), random `HOMS_INTERNAL_KEY` (`openssl rand -hex 32`), all OAuth vars empty, `OAUTH_REDIRECT_URI=http://localhost:3000/app/ext/user/oauth/callback`. Zero manual setup for dev team — clone, `runx up`, mock provider works immediately.
- [ ] **Step 9: Create production `.env` on server** — SSH to `homs.teramibit.fun`, create `/var/www/homs/.env` with real OAuth secrets + rotated `COOKIE_KEY`/`INTERNAL_KEY`, `chmod 600`
- [ ] **Step 10: Create mock provider backend** — New file `src/app/ext/user/oauth/mock-login.entry.php`: `POST ~auth` endpoint, accepts `{ loginId }`, validates `/^[A-Z]/`, creates fake user (id, name, email), builds Bearer token via `access.php encode()`, returns same JSON as telegram-miniapp. Guard with `IS_DEV` check.
- [ ] **Step 11: Add mock provider to frontend** — Update [`LoginPage.jsx`](../src/web/user/LoginPage.jsx): add `mock` provider, show text input + login button when mock selected, POST to mock endpoint, handle success/error. Only show mock UI when `isDevServer()` is true.
- [ ] **Step 12: Update documentation** — Update [`OAUTH.md`](../OAUTH.md) and [`AGENTS.md`](../AGENTS.md) with new env var approach + mock provider docs + auto-generated dev .env
