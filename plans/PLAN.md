# Plan: Remove Secrets from Git

> **Status: ✅ All 11 implementation steps completed in commit [`9c103be`](../).**
> Plan kept as reference for what was done and why. See `AGENTS.md` "Secrets Management" for the current state.

## What Was Done

Secrets (Google Client Secret, Telegram Bot Token, `COOKIE_KEY`, `INTERNAL_KEY`) were committed to git in PHP source files and traveled through the build pipeline in plaintext. They have been:

1. Removed from current code (all secrets now via `getenv()`)
2. Removed from git history (git-filter-repo replaced both real secret values across all 203 commits)
3. Moved to `.env` files (dev: auto-generated, prod: local `.env.production` ready to scp)
4. Replaced with a dev-only mock provider for testing the auth flow

## Implementation Steps (All Completed)

- [x] **Step 1: Scrub secrets from local git history** — Used `git-filter-repo` via Python venv. Replaced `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` → `REDACTED-GOOGLE-CLIENT-SECRET` and `8559473028:AAH1k7fVhWb7ypQfRVe7yyzR5Teje7sO3ro` → `REDACTED-TELEGRAM-BOT-TOKEN` across all 203 commits. Final verification: 0 occurrences of real secret values in any commit. Pre-scrub bundle preserved at `/tmp/homs-before-scrub.bundle` for safety.
- [x] **Step 2: Rotate infrastructure keys** — Generated fresh `HOMS_COOKIE_KEY` (`openssl rand -base64 32`) and `HOMS_INTERNAL_KEY` (`openssl rand -hex 32`). Dev: written to `workarea/.env` (chmod 600). Prod: written to `.env.production` (chmod 600) for scp to server.
- [x] **Step 3: Create `.env.example`** — Template with all env var names and comments, no values. Added `.env`, `.env.local`, `.env.production`, `.env.development` to [`.gitignore`](../.gitignore).
- [x] **Step 4: Refactor [`oauth-settings.php`](../src/app/ext/oauth-settings.php)** — All `define()` replaced with `getenv() ?: ''`. Added `oauth_provider_configured($provider)` helper for graceful degradation.
- [x] **Step 5: Refactor [`settings.php`](../src/app/ext/settings.php)** — `COOKIE_KEY`, `INTERNAL_KEY`, `GLOBAL_PRIV` via `define()`+`getenv()` with dev fallbacks. Added `OAUTH_REDIRECT_URI` and `TELEGRAM_OAUTH_ORIGIN` constants (auto-detect from `IS_DEV`).
- [x] **Step 6: Fix hardcoded redirect URIs** — [`login.entry.php`](../src/app/ext/user/oauth/login.entry.php) and [`callback.entry.php`](../src/app/ext/user/oauth/callback.entry.php) now use `\az\settings\OAUTH_REDIRECT_URI` and `TELEGRAM_OAUTH_ORIGIN`. All 25 hardcoded `homs.teramibit.fun` URLs replaced (verified zero remain).
- [x] **Step 7: Update Docker Compose** — Added `env_file: ${WORKAREA}/.env` to [`app-php-compose.yml`](../src/app/ext/servers/app/app-php-compose.yml).
- [x] **Step 8: Auto-generate dev `.env` in [`compose.sh`](../dev/scripts/compose.sh)** — If `${WORKAREA}/.env` does not exist, auto-create it with random `HOMS_COOKIE_KEY`/`HOMS_INTERNAL_KEY`, empty OAuth vars, `OAUTH_REDIRECT_URI=http://localhost:3000/app/ext/user/oauth/callback`, `chmod 600`. Zero manual setup.
- [x] **Step 9: Create production `.env`** — Created local [`.env.production`](../.env.production) with real OAuth secrets + rotated keys, `chmod 600`. Ready to scp to server.
- [x] **Step 10: Create mock provider backend** — New [`src/app/ext/user/oauth/mock-login.entry.php`](../src/app/ext/user/oauth/mock-login.entry.php): `POST ~auth` endpoint, validates `/^[A-Z][A-Za-z0-9_-]{0,31}$/`, creates fake user (id, name, email), builds Bearer token via `access.php encode()`, `IS_DEV` guard.
- [x] **Step 11: Add mock provider to frontend** — New [`src/web/user/MockLoginPage.jsx`](../src/web/user/MockLoginPage.jsx): mock login form. Route at `/login/mock` in [`App.jsx`](../src/web/App.jsx). "Mock" door in [`LoginPage.jsx`](../src/web/user/LoginPage.jsx) providers list. Only visible when `isDevServer()`.
- [x] **Step 12: Update documentation** — Rewrote [`OAUTH.md`](../OAUTH.md) for env var approach + mock provider docs. Added "Secrets Management" section to [`AGENTS.md`](../AGENTS.md) covering: where secrets live, env var table, mock provider, dev zero-setup, prod setup, secret rotation.

## Files Changed (14 in commit 9c103be)

**New (3):**
- `.env.example` — env var template
- `src/app/ext/user/oauth/mock-login.entry.php` — mock backend
- `src/web/user/MockLoginPage.jsx` — mock UI

**Modified (11):**
- `.gitignore` — `.env*` rules
- `AGENTS.md` — Secrets Management section
- `OAUTH.md` — rewritten
- `dev/scripts/compose.sh` — auto-generate `.env`
- `src/app/ext/oauth-settings.php` — `getenv()` everywhere
- `src/app/ext/servers/app/app-php-compose.yml` — `env_file:`
- `src/app/ext/settings.php` — `getenv()` + constants
- `src/app/ext/user/oauth/callback.entry.php` — no hardcoded URIs
- `src/app/ext/user/oauth/login.entry.php` — uses constants + mock case
- `src/web/App.jsx` — `/login/mock` route
- `src/web/user/LoginPage.jsx` — mock door

## Operator Actions Remaining (You Do These)

### 1. Push to GitHub
```bash
git push origin master --force-with-lease
```
This rewrites the remote history (it's still on the old history with secrets). After this, anyone with a clone needs to re-clone.

### 2. Deploy the production env
```bash
scp .env.production root@homs.teramibit.fun:/var/www/homs/.env \
  && ssh root@homs.teramibit.fun 'chmod 600 /var/www/homs/.env'
```
Must be done before the next `build.sh -deploy` so the container can start.

### 3. (Optional) Future OAuth secret rotation
After the first successful deploy, rotate the Google secret and Telegram token at their providers (since they were in old git history). Update `.env.production` (locally) and re-scp. No code change, no git commit.
