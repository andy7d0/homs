---
---

# ХОМС — Детективчики · Project Guide

> **Кооперативная детективная игра-расследование.**  
> Команда игроков изучает улики, сбрасывает лишние карты и отвечает на вопросы по делу.  
> Игры описываются в Markdown-файлах. Бэкенд на PHP+Swoole, фронтенд на React 19.


## 1. Project Overview

### Purpose
ХОМС is a cooperative detective board game implemented as a web application (PWA). A game master creates a session, shares a link, and the team works together to examine clues (cards), discard irrelevant "extra" cards, and answer questions about the case. The game supports multiple concurrent game sessions with file-based state and optimistic concurrency control.

### Key Technologies

| Stack | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, React Router 7 | UI components, client-side routing |
| **Bundler** | Rspack 2 + SWC | Fast builds, HMR dev server |
| **Styling** | Native CSS (`experiments.css: true`) | Victorian-themed styles |
| **PWA** | Workbox (`InjectManifest`) | Service Worker, precaching, offline support |
| **Client Storage** | IndexedDB (`idb`, `idb-keyval`) | Peer identity, auth state, master game tracking |
| **Immutability** | Immer (`use-immer`) | Predictable state updates |
| **Backend** | PHP 8.4 + Swoole 6.1 | Coroutine-based HTTP server |
| **Server Data** | JSON files (currently) + PostgreSQL (planned) | Game state, defaults, published games |
| **Linter** | oxlint (Rust) | Extremely fast JS/TS/JSX linting |
| **Orchestration** | Docker Compose | Dev & prod environments |

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│  Browser (PWA)                                                      │
│  ┌─────────────────────┐    ┌─────────────────────────────────────┐ │
│  │ React App            │    │ Service Worker (workbox)            │ │
│  │  ┌────────────────┐  │    │  - Precaches all build assets       │ │
│  │  │ gamer/ (game)  │  │    │  - Navigation routing (SPA)        │ │
│  │  │ user/ (auth)   │  │    └─────────────────────────────────────┘ │
│  │  │ cmn/ (shared)  │  │                                            │
│  │  └────────────────┘  │                                            │
│  │  ┌────────────────┐  │                                            │
│  │  │ azlib/         │  │  ← Shared JS: API client, time sync,     │
│  │  │ (shared libs)  │  │    crypto, IndexedDB wrappers             │
│  │  └────────────────┘  │                                            │
│  └──────────┬───────────┘                                            │
│             │  HTTP/JSON  │  /app/ext/...                            │
│             ▼             ▼                                           │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ nginx (web container)                                        │   │
│  │  - Serves static files from dist/web/                        │   │
│  │  - Proxies /app/* → Swoole (ext_app:9580)                    │   │
│  └──────────────────────┬───────────────────────────────────────┘   │
│                         │ proxy_pass                                │
│                         ▼                                            │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ Swoole HTTP Server (PHP 8.4)                                 │   │
│  │  - Router (app-main.php) → matches .entry.php + ~action      │   │
│  │  - Handlers (entry.php files) → JSON in/out                  │   │
│  │  - File-based storage (states, games, aviable)                │   │
│  │  - CAS compare-and-swap for game state mutations             │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

**Availability Zones** (determined by URL path segment):
- `ext` — External (browser clients) — **currently active and implemented**
- `int` — Internal integrations (TODO)
- `par` — Partner/external systems (TODO)

---

## 2. Getting Started

### Prerequisites

- **Docker + Docker Compose** (mandatory for backend and full stack)
- **Bash** (for dev scripts and `runx`)
- **Git** (for version control hooks)

### Quick Install

```bash
# 1. Clone the repository
git clone <repository-url> homs
cd homs

# 2. Initialize project (creates git hooks and installs runx)
./dev/scripts/init-project.sh

# 3. Start full dev environment
./dev/scripts/bun.sh up
# or, after init-project.sh, from anywhere in the project:
# runx up
```

### Development Commands

| Command | Action |
|---|---|
| `./dev/scripts/bun.sh up` / `runx up` | Start full dev stack (Docker Compose: nginx, Swoole, Bun HMR, app_builder) |
| `./dev/scripts/bun.sh dev` / `runx dev` | Frontend-only dev server with HMR (port 3000) |
| `./dev/scripts/bun.sh lint` / `runx lint` | Run oxlint across the codebase |
| `./dev/scripts/bun.sh build` / `runx build` | Production build (rspack + Docker app builder) |
| `./dev/scripts/bun.sh build -images` / `runx build -images` | Build + save Docker images to `dist/docker-images/` |
| `./dev/scripts/bun.sh build -deploy` / `runx build -deploy` | Build + rsync to remote host + remote install |
| `./dev/scripts/php.sh <cmd>` / `runx php <cmd>` | Run a one-off PHP command in the Swoole container |
| `./dev/scripts/compose.sh ...` | Raw Docker Compose wrapper (with env setup) |
| `./dev/scripts/db.sh init <db>` | Initialize PostgreSQL database |
| `./dev/scripts/db.sh psql <db>` | Open psql shell |

### Playing a Game (Quick Start)

1. Open `http://127.1.4.1:3000` (or `http://localhost:3000`)
2. Browse available games at `/aviable`
3. Click on a game → see details → click **"Играть"** to start (you become the **master**)
4. Share the game URL with other players
5. Master clicks **"Все в сборе"** (All assembled) → read case file → **"Взять дело"**
6. Investigate: examine 5 cards on the line, tap one to view, discard the "extra" one
7. After all 25 cards: answer 10 questions
8. See results and rating

### Running Tests

Currently **no formal test suite** exists. Quality is maintained through:
- `./dev/scripts/bun.sh lint` / `runx lint` — oxlint (configured in `.oxlintrc.json`)
- Manual playtesting via the dev server
- Browser DevTools for debugging API calls and IndexedDB state

---

## 3. Project Structure

```
homs/                                    # Project root
├── .continue/
│   └── rules/
│       └── CONTINUE.md                  # ← This file
│
├── src/                                 # Main source code
│   ├── web/                             # React frontend (client)
│   │   ├── main.jsx                     # Entry point: SW registration, peer init, render
│   │   ├── App.jsx                      # Root component, routing, page transitions
│   │   ├── index.html                   # HTML template
│   │   ├── sw.js                        # Service Worker source (Workbox InjectManifest)
│   │   ├── App.css / index.css / reset.css / colors.css  # Styles
│   │   │
│   │   ├── gamer/                       # Game screens & components
│   │   │   ├── game.jsx                 # Game lifecycle, CAS logic, state machine
│   │   │   ├── GamePlay.jsx             # Main investigation phase UI
│   │   │   ├── Questions.jsx            # Answering phase (10 questions)
│   │   │   ├── WaitingRoom.jsx          # Pre-game lobby
│   │   │   ├── splash.jsx               # Video splash screen
│   │   │   ├── LateScreen.jsx           # "You're late" screen
│   │   │   ├── CardModal.jsx            # Card detail modal (with swipe)
│   │   │   ├── playersPopup.jsx         # Player list popup
│   │   │   ├── rules.jsx                # Game rules popup
│   │   │   ├── case.jsx                 # Case file icon/button
│   │   │   └── gameAssets.jsx           # Shared visual assets for game
│   │   │
│   │   ├── user/                        # User/profile & game management
│   │   │   ├── user-page.jsx            # Sub-route definitions for user area
│   │   │   ├── aviable.jsx              # Available games grid
│   │   │   ├── GameCard.jsx             # Individual game card/details
│   │   │   ├── GameUpload.jsx           # Upload custom game UI
│   │   │   ├── LoginPage.jsx            # Auth page + OAuth callback handlers
│   │   │   ├── ActiveGameBanner.jsx     # Resume active game banner
│   │   │   ├── masterGameStore.mjs      # IndexedDB store for master game tracking
│   │   │   └── DoorSvg.jsx             # Decorative SVG component
│   │   │
│   │   ├── cmn/                         # Common/shared components
│   │   │   ├── button.jsx + .css        # Victorian-themed button component
│   │   │   ├── icons.jsx                # Shared icons (DEFAULT_ICON, etc.)
│   │   │   ├── Stars.jsx                # Difficulty star rating
│   │   │   ├── PlayerList.jsx           # Generic player list
│   │   │   ├── parseGameMd.js           # Markdown game file parser
│   │   │   └── useSwipe.js              # Touch swipe gesture hook
│   │   │
│   │   ├── assets/                      # Static assets (images, video, fonts)
│   │   │   ├── homs.svg / homs.png      # Mascot/logo
│   │   │   ├── homs-gem.svg             # Gem icon
│   │   │   ├── london.jpg               # Background image
│   │   │   ├── homses/                  # Rating avatars (1–6)
│   │   │   └── splash-*.mp4             # Intro/outro videos
│   │   │
│   │   └── public/                      # Copied verbatim to dist root
│   │       ├── favicon.ico
│   │       └── manifest/                # PWA manifest & icons
│   │
│   ├── app/                             # PHP backend
│   │   ├── az4/                         # Swoole core / framework
│   │   │   ├── app-main.php             # Server config, router, error handling, define_api_route
│   │   │   ├── common.php               # Constants (SUBSYSTEM, __ROOTDIR__), utilities
│   │   │   └── access.php               # Auth header check, user resolution (stub)
│   │   │
│   │   ├── ext/                         # External zone: all currently active endpoints
│   │   │   ├── settings.php             # Server constants (ports, concurrency, storage paths)
│   │   │   ├── oauth-settings.php       # OAuth provider credentials (Google, Yandex, VK, FB, TG)
│   │   │   ├── storage/
│   │   │   │   └── storage.php          # File-based CRUD with CAS for game states
│   │   │   ├── user/
│   │   │   │   ├── aviable-games.entry.php     # GET ~list, ~my
│   │   │   │   ├── game.entry.php              # POST ~start
│   │   │   │   ├── upload-game.entry.php       # POST ~save (publish custom game)
│   │   │   │   ├── games-defaults.php          # Default game JSON loader
│   │   │   │   ├── games-defaults.json         # Bundled default games catalog
│   │   │   │   └── oauth/
│   │   │   │       ├── login.entry.php         # OAuth redirect
│   │   │   │       ├── callback.entry.php      # OAuth callback handler
│   │   │   │       └── telegram-miniapp.entry.php  # Telegram Mini App auth
│   │   │   ├── gamer/
│   │   │   │   ├── game-op.entry.php           # ~read, ~save (CAS), ~join
│   │   │   │   └── game-check.entry.php        # ~check (answer validation + scoring)
│   │   │   ├── anonymous/
│   │   │   │   └── upload-game.entry.php       # Anonymous game upload
│   │   │   └── servers/
│   │   │       └── app/
│   │   │           ├── app-php-compose.yml     # Docker Compose service definition
│   │   │           └── php/Dockerfile          # PHP 8.4 + Swoole 6.1 image
│   │   │
│   │   ├── int/                        # Internal zone (TODO)
│   │   ├── par/                        # Partner zone (TODO)
│   │   └── common/
│   │       └── servers/web/            # nginx config
│   │           ├── web-compose.yml
│   │           └── etc/nginx/          # app.conf, nginx.conf, fastcgi_php, etc.
│   │
│   └── azlib/                          # Shared JavaScript library (runs in browser)
│       ├── api.mjs                     # API client: fetch wrappers, HMAC signing, compact URL encoding
│       ├── common.mjs                  # Peer identity, auth state, IndexedDB, BroadcastChannel
│       ├── b64.mjs                     # Base64 URL-safe encoding
│       ├── globals.mjs                 # Global polyfills
│       ├── helpers.mjs                 # Utility functions (letIn, later, defer, classes, range, DBG, etc.)
│       ├── date.mjs                    # Server time sync (offset calculation)
│       ├── local-db-item.mjs          # Local data sync primitives (TODO)
│       ├── schema-checker.mjs         # Schema validation (TODO)
│       ├── ui-helpers.mjs             # UI utility functions
│       └── components/                # Shared React components
│           ├── modals.jsx + .module.css   # Global modal system
│           ├── controls.jsx           # confirm dialog, etc.
│           ├── form.jsx + .module.css # Form components
│           ├── cache-controls.jsx     # Cache management UI
│           ├── calendar.jsx           # Calendar component
│           └── classifier-choose.jsx  # Classifier picker
│
├── dev/                                # Development tools & scripts
│   ├── scripts/
│   │   ├── build.sh                    # Production build orchestrator
│   │   ├── compose.sh                  # Docker Compose wrapper (env setup, dir creation)
│   │   ├── db.sh                       # Database management (init, dump, migrate, psql)
│   │   ├── init-project.sh             # Project init (git hooks)
│   │   └── common.inc                  # Shared shell functions
│   └── compile/
│       ├── app-builder/                # Docker-based PHP app builder
│       ├── build-api-entries/          # Rust tool for building JSX→PHP entry points
│       └── oxlint-rspack-plugin/       # Custom Rspack plugin for oxlint
│
├── SPEC/                               # Technical specification (authoritative docs)
│   ├── 00-overview.md                  # Architecture overview, zones, request flow
│   ├── 01-client.md                    # Client design (routing, stores, API client)
│   ├── 02-server.md                    # Server design (Swoole, router, error handling)
│   ├── 03-game-domain.md               # Game model, state machine, CAS, scoring
│   ├── 04-protocol.md                  # API protocol (endpoints, headers, encoding)
│   ├── 05-auth-identity.md             # Auth & identity (peerCode, tokens, ukey, roles)
│   ├── 06-data-and-storage.md          # Data layout (server files, IndexedDB)
│   └── 07-runtime-deployment.md        # Dev/prod stacks, ports, build, deploy
│
├── GAME-SPEC.md                        # Game file format specification (Markdown)
├── GAME-TEMPLATE.md                    # Template for creating new games
├── OAUTH.md                            # OAuth provider setup guide (Google, Yandex, VK, FB, TG)
├── TELEGRAM-MINI-APP.md                # Telegram Mini App integration guide
├── deploy.conf                         # Deployment target configuration
├── docker-compose-dev.yml              # Dev Docker Compose (includes all services)
├── rspack.config.mjs                   # Rspack bundler configuration
├── package.json                        # Node.js dependencies & scripts
├── .oxlintrc.json                      # oxlint linter configuration
├── .gitignore                          # Git ignore rules
└── bun.lock                            # Bun lockfile
```

### Key Configuration Files

| File | Purpose |
|---|---|
| `rspack.config.mjs` | Bundler config: entry, output, loaders (SWC, CSS, SVG, fonts), plugins (Workbox, HTML, Provide), dev server proxy|
| `docker-compose-dev.yml` | Dev services: bun, web (nginx), ext_app (Swoole), curl, app_builder, ssh-tunnel |
| `deploy.conf` | Remote deploy target: `DEPLOY_USER`, `DEPLOY_HOST`, `DEPLOY_DIR` |
| `src/app/ext/settings.php` | Server constants: ports, concurrency limits, storage paths, auth config |
| `src/app/ext/oauth-settings.php` | OAuth client credentials (Google, Yandex, VK, Facebook, Telegram) |
| `package.json` | NPM scripts (`dev`, `build`, `lint`, `up`), dependencies, security overrides |
| `.oxlintrc.json` | Linter rules: correctness=error, suspicious=warn, plugins for react/typescript/unicorn |

---

## 4. Development Workflow

### Coding Standards

#### JavaScript / React (`.jsx`, `.mjs`)
- **React 19** with **automatic JSX runtime** — no `import React` needed
- **React Router 7** with `<BrowserRouter>`, nested routes, and `useOutletContext` for shared state
- **Immer** via `use-immer` for immutable state patterns
- **Native CSS** (`experiments.css: true`) — no CSS-in-JS; use `.css` files with class names
- **PascalCase** for React components, **camelCase** for utilities
- **.jsx** for components, **.mjs** for ES modules with side effects
- **Globals** provided by Rspack's `ProvidePlugin` (available without import):
  - `API` — template literal helper for API calls: `` API.GET`/ext/...`({...}) ``
  - `letIn`, `later`, `defer` — async flow utilities
  - `classes`, `applyEx`, `range`, `DBG`, `setter`, `cmp`, `isPlainObject` — helpers from `azlib/helpers.mjs`
- **Service Worker** loaded via Workbox `InjectManifest`; auto-update on new version

#### PHP (`.php`)
- **Namespace**: `az\*` (e.g., `az\storage`, `az\settings`)
- **Entry points**: `.entry.php` files with `define_api_route()` calls
- **Route registration**: `define_api_route(callable $handler, string $name, ?string $method)`
- **Error handling**: Custom exceptions (`ResourceError`, `MalformedRequest`, `ResourceNotFound`, `ResourceForbidden`)
- **Request context**: `getRequestContext()` → coroutine-scoped request/response
- **JSON encoding**: Always `JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT`

#### Linting (oxlint)
- Config: `.oxlintrc.json` with plugins for `unicorn`, `typescript`, `oxc`, `react`, `jsx-a11y`, `react-perf`, `promise`, `import`
- Run: `./dev/scripts/bun.sh lint` / `runx lint`
- Severity: `correctness` → error, `suspicious` → warn, `pedantic` → off
- Tuned globals: `API`, `letIn`, `later`, `defer`, `classes`, `applyEx`, `range`, `DBG`, `setter`, `cmp`, `isPlainObject`
- Ignored: `rspack.config.mjs`, `dev/**`, `experiments/**`, `node_modules/**`

### Testing Approach
- **No formal test framework** at present
- Primary quality gate: `./dev/scripts/bun.sh lint` / `runx lint` (oxlint runs on every build)
- Manual playtesting through the full game cycle
- Browser DevTools: Network tab for API debugging, Application tab for IndexedDB inspection

### Build & Deployment Pipeline

```
./dev/scripts/bun.sh build
# or: runx build
   │
   ├─ 1. rspack build          → dist/web/    (frontend bundle + SW)
   │
   ├─ 2. docker compose run
   │      app_builder ./build.sh → dist/app/  (PHP app, compiled JSX entries)
   │
   ├─ 3. Copy scripts:
   │      compose.sh, install.sh,
   │      docker-compose-prod.yml → dist/
   │
   └─ Flags:
        -images  → docker save → dist/docker-images/all.tar
        -deploy  → rsync to ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_DIR}/dist/
                    then SSH remote: cd dist && ./install.sh
```

**Deployment target** (`deploy.conf`): `root@homs.teramibit.fun:/var/www/homs`

### Contribution Guidelines

1. **Branch**: Create feature branches from `main`
2. **Lint**: `./dev/scripts/bun.sh lint` / `runx lint` must pass before committing
3. **Specs**: If changing API behavior, update relevant `SPEC/` files
4. **Game format**: If modifying game structure, update `GAME-SPEC.md` and `GAME-TEMPLATE.md`
5. **Docker**: Keep `docker-compose-dev.yml` and prod configs in sync
6. **CAS safety**: All state mutations must use the CAS pattern via `mutateWithCAS`
7. **Auth**: New endpoints should define auth requirements; anonymous paths go under `/app/ext/anonymous/`

---

## 5. Key Concepts

### Game Domain & State Machine

A game session progresses through these states, all controlled by the **master** (game creator):

```
            ┌──────────┐
   start →  │ waiting  │   ← Master clicks "Все в сборе" (All assembled)
            └────┬─────┘
                 ▼
            ┌────────────┐
            │ description│   ← Case file shown; Master clicks "Взять дело"
            └─────┬──────┘
                 ▼
       ┌────────────────┐
       │ investigation  │   ← 5 cards on line; discard extra; repeat 5 times
       │  ↺ discard →   │
       │  refill line   │
       └───────┬────────┘
               │ Master clicks "К вопросам"
               ▼
          ┌──────────┐
          │ answering│   ← 10 questions, navigate prev/next, answer each
          │  ↺ answer │
          └─────┬────┘
                │ Master clicks "Завершить"
                ▼
          ┌──────────┐
          │   done   │   ← Results, rating, revelation modal
          └──────────┘
```

**Scoring**:
| Action | Points |
|---|---|
| Correct answer | +2 |
| Correctly discarded extra card | +1 |
| Incorrectly discarded needed card | -1 |
| **Maximum** | **25** |

**Rating levels**: 23+ Великий Хомс → ≤4 Хомс Тугодум (6 levels with avatar images)

### CAS (Compare-And-Swap) Pattern

The game state is a single JSON file. To handle concurrent access:

1. Client reads the current state (with its `version` field)
2. Client constructs the new state with a globally-unique version: `getGlobalUniqueCode()` = `<serverTimeMs>.<inc>.<windowId>.<peerCode>`
3. Client sends `POST /app/ext/gamer/game-op~save` with `{ new_state, old_version }`
4. Server compares `old_version` to current `version`:
   - **Match**: Writes and returns the new state
   - **Mismatch**: Returns current state **without writing** — client must rebase
5. Client retries with the fresh state (the `mutateWithCAS` loop in `game.jsx` handles this automatically)

The CAS loop also maintains a local history (up to 50 steps) for the `window.step_back()` undo feature.

### Peer Identity & Auth

- **peerCode**: 32 random bytes (base64url), generated once per browser, stored in IndexedDB — identifies the browser instance
- **windowId**: Monotonic counter within a peer (for multi-tab support)
- **Authorization**: `Bearer: <token>` stored in IndexedDB `login-state`
- **ukey**: AES-GCM CryptoKey for encrypting user-specific data (client-side only, never sent to server)
- **BroadcastChannel('bc-main')**: Cross-tab sync for auth state and master active game
- **Anonymous paths**: `/app/ext/anonymous/...` — client sends no auth headers
- **Auth status**: Currently stub/simplified; `settings.php::login()` returns `true` (TODO: real auth)

### API Protocol

- **URL format**: `/app/<zone>/<path>.entry.php~<action>`
- **Methods**: GET for reads (compact URL encoding), POST for mutations (JSON body)
- **Headers**: `Authorization`, `X-PEER`, `X-TS`, `X-SA` (HMAC-256 signature — reserved for future)
- **Responses**: Always `application/json` with `JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT`
- **Compact GET encoding**: Custom format that avoids `[]{}":` in query strings — e.g., `{"a":1,"b":[1,2]}` → `a=1&b=~*1*2.*`
- **Error classes**: `MalformedRequest` (400), `ResourceNotFound` (404), `ResourceForbidden` (403), `ResourceError` (general)

### Game File Format

Each game is described in a Markdown file (`.md`) with:
- **YAML frontmatter**: `title`, `info`, `difficulty`
- **Sections**: `## Описание`, `## Разгадка`, `## Вопросы`, `## Карты`
- **Questions**: `### Q1`...`Q5`, each with 4 options (correct marked `- верно: `)
- **Cards**: 25 cards grouped in 5 rounds (`### Ход 1`...`5`), 1 "extra" per round marked `(лишняя)`
- **Icon**: Separate `{game_type}.svg`/`.png`/`.jpg` file alongside the `.md`

See `GAME-SPEC.md` and `GAME-TEMPLATE.md` for full details.

### Service Worker (PWA)

- **Strategy**: Workbox `InjectManifest` — all build assets are precached
- **Navigation routing**: All non-`/app/` paths redirect to `/` with query param preservation (for SPA routing)
- **Auto-update**: On new SW detected → `messageSkipWaiting()` → page reloads (forces users to latest version)

### Telegram Mini App Integration

The app supports running inside Telegram as a Mini App with automatic authorization:
- Client detects `window.Telegram.WebApp.initDataUnsafe`
- Sends `initData` to `POST /app/ext/user/oauth/telegram-miniapp~auth`
- Server verifies HMAC hash against `TELEGRAM_BOT_TOKEN`
- Returns auth token on success

See `TELEGRAM-MINI-APP.md` and `OAUTH.md` for setup details.

---

## 6. Common Tasks

### Creating a New Game (Content)

1. Create a `.md` file following `GAME-TEMPLATE.md`
2. Ensure it has: YAML frontmatter, description, 5 questions (4 options each), 25 cards (1 extra per round)
3. Upload via the web UI at `/upload` (or place the `.md` + icon directly in `workarea/data/aviable/`)
4. Test by starting a game session from `/aviable`

### Adding a New API Endpoint (Backend)

1. Create a new `.entry.php` file in the appropriate directory under `src/app/ext/`:
```php
<?php
\define_api_route(function($param1, $param2) {
    // ... handler logic ...
    return $result;  // automatically JSON-encoded
}, __FILE__ . "~action_name");
```

2. If reading query params, use GET (compact encoding); if writing, use POST (JSON body)
3. Update `SPEC/04-protocol.md` with the new endpoint signature
4. Call from the client:
```js
const result = await API.GET`/ext/zone/file.entry.php`({ param1: value });
// or for mutations:
const result = await API.POST`/ext/zone/file.entry.php`({ param1: value });
```

### Debugging the Server

- **Hot reload**: `curl http://localhost:9580/app/ext/reload` → Swoole shuts down gracefully (Docker auto-restarts)
- **Logs**: `docker compose logs -f ext_app` (or `docker compose logs -f web`)
- **Container shell**: `./dev/scripts/php.sh bash` or `runx php bash`
- **Direct API test**: `docker compose run --rm curl curl http://ext_app:9580/app/ext/gamer/game-op~read?game_id=...`
- **Error format**: 500s with `Accept: application/json` return JSON `{ code, message, trace }`

### Debugging the Client

- **HMR dev server**: `http://127.1.4.1:3000` with hot module replacement
- **Service Worker**: In DevTools → Application → Service Workers — unregister or "Skip waiting" during development
- **IndexedDB**: DevTools → Application → IndexedDB → `${branch}.app/keyval`
- **API calls**: Network tab — look for compact GET URLs (e.g., `?game_id=...`)
- **CAS flow**: Console logs from `mutateWithCAS` show success/failure
- **Peer identity**: Console: `getPeerCode()`, `getWindowId()`, `getGlobalUniqueCode()`
- **Cross-tab sync**: Monitor `BroadcastChannel('bc-main')` messages

### Setting Up OAuth

See `OAUTH.md` for full provider-specific instructions. General flow:

1. Register app in provider's console (Google, Yandex, VK, Facebook, Telegram)
2. Add redirect URI: `http://<host>/app/ext/user/oauth/callback`
3. Set credentials in `src/app/ext/oauth-settings.php`
4. Restart Swoole: `curl http://localhost:9580/app/ext/reload`
5. Leave provider Client ID empty to disable it

### Database Operations

```bash
# Initialize (create + load schema)
./dev/scripts/db.sh init main_db

# Create a dump
./dev/scripts/db.sh dump main_db

# Run migrations from define.sql
./dev/scripts/db.sh migrate main_db

# Interactive psql
./dev/scripts/db.sh psql main_db
```

### Creating Game Defaults (Bundled Content)

1. Create `src/app/ext/user/games-defaults/<game_type>.php` returning an object with:
   - `title`, `info`, `difficulty`, `description`, `revelation`, `extra` (int[]), `cards` (array), `questions` (array)
2. Add to `src/app/ext/user/games-defaults.json` for the aviable list
3. Rebuild the app container: `./dev/scripts/bun.sh build` / `runx build` (or just restart Swoole if in dev)

---

## 7. Troubleshooting

### Common Issues & Solutions

| Issue | Likely Cause | Solution |
|---|---|---|
| `./dev/scripts/bun.sh up` / `runx up` fails | Docker not running, ports in use, or missing volumes | Check Docker; ensure `127.1.4.1:3000` free; run `docker compose down` first |
| Dev server can't connect | Bun container not running | `docker compose ps` to check `bun` status |
| API returns 404 | Swoole container not running or route file path wrong | Check `ext_app` container; verify `.entry.php` path and `~action` suffix |
| API returns 403 "only master" | Wrong `X-PEER` header or not the game creator | Ensure you created the game; check `state.master` vs your `peerCode` |
| CAS loop never succeeds | Version mismatch, high-frequency saves | The loop auto-retries; check network latency; may need to slow down polls |
| Styles broken | CSS not rebuilt | `./dev/scripts/bun.sh dev` / `runx dev` handles HMR; try full `./dev/scripts/bun.sh build` / `runx build` if needed |
| SW caches old version | SkipWaiting hasn't triggered | Hard reload (Cmd+Shift+R) or unregister SW in DevTools |
| Game stuck in "waiting" | Join failed or master didn't advance | Check players list in WaitingRoom; master must click "Все в сборе" |
| OAuth callback fails | Wrong redirect URI or credentials | Verify `oauth-settings.php` and provider console; check redirect URI matches exactly |
| Lint errors on globals | oxlint globals section missing a provided global | Add missing globals to `.oxlintrc.json` `globals` section |
| Docker build slow | No cache or large images | Use layer caching; avoid `--no-cache` unless necessary |
| Telegram Mini App auth fails | Invalid bot token or domain mismatch | Check `TELEGRAM_BOT_TOKEN` in settings; verify domain in BotFather |

### Debugging Tips

1. **Enable verbose server logging**: Add `error_log(var_export($var, true))` in PHP handlers
2. **Check IndexedDB state**: DevTools → Application → IndexedDB → inspect `ids`, `login-state`, `master-active-game`
3. **Test APIs directly** using the `curl` Docker service:
   ```bash
   docker compose run --rm curl curl http://ext_app:9580/app/ext/gamer/game-op~read?game_id=test_abc123
   ```
4. **Simulate network conditions**: DevTools → Network → Throttling
5. **Verify time sync**: `serverTime()` in console should be close to actual server time
6. **Inspect CAS history**: `historyRef.current` in `GamePage` shows last 50 state versions
7. **Check WebSocket/SSE**: No real-time transport used — polling every 2 seconds via `setInterval`

---

## 8. References

### Internal Documentation

| Resource | File | Description |
|---|---|---|
| Architecture Overview | `SPEC/00-overview.md` | Zones, containers, request flow |
| Client Spec | `SPEC/01-client.md` | React app, routing, IndexedDB, API client, screens |
| Server Spec | `SPEC/02-server.md` | Swoole config, router, entry points, auth |
| Game Domain | `SPEC/03-game-domain.md` | State machine, CAS algorithm, scoring |
| Protocol Spec | `SPEC/04-protocol.md` | Endpoints, headers, encoding, examples |
| Auth & Identity | `SPEC/05-auth-identity.md` | peerCode, tokens, ukey, roles, broadcast |
| Data & Storage | `SPEC/06-data-and-storage.md` | Server file layout, IndexedDB stores |
| Runtime & Deploy | `SPEC/07-runtime-deployment.md` | Dev/prod stacks, build, deploy process |
| Game Format | `GAME-SPEC.md` | Markdown game file specification |
| Game Template | `GAME-TEMPLATE.md` | Template for creating new games |
| OAuth Setup | `OAUTH.md` | OAuth provider configuration (Google, Yandex, VK, FB, TG) |
| Telegram Mini App | `TELEGRAM-MINI-APP.md` | Telegram Mini App integration |
| Gameplay Rules | `src/web/GAMEPLAY.md` | Rules displayed to players in-game |

### Key Architectural Decisions

1. **CAS-based state concurrency** — Optimistic locking with automatic rebase; no distributed locks needed; simple file-based storage works
2. **Single master mutator** — Only the game creator can change state; players observe via polling — eliminates write conflicts
3. **Peer-based identity** — Browser fingerprint via IndexedDB (no cookies, no login required to play); enables multi-tab sync via BroadcastChannel
4. **File-based storage** (current) — Simple JSON files; PostgreSQL migration planned for production scaling
5. **Compact URL encoding** — Custom query string format keeps URLs short and parseable on the server
6. **Auto-update SW** — Forces all players to the latest version on new deploy; prevents stale-client issues
7. **PHP+Swoole** — Coroutine-based PHP server for high concurrency without the complexity of Node.js or Go

### External Tools & Libraries

| Tool | Purpose | Link |
|---|---|---|
| React 19 | UI framework | https://react.dev/ |
| React Router 7 | Client-side routing | https://reactrouter.com/ |
| Rspack 2 | Rust-based bundler | https://rspack.dev/ |
| SWC | JS/TS compiler | https://swc.rs/ |
| Swoole 6 | PHP coroutine HTTP server | https://www.swoole.co.uk/ |
| Workbox | Service Worker toolkit | https://developer.chrome.com/docs/workbox/ |
| oxlint | Rust-based JS/TS linter | https://oxc.rs/ |
| Immer | Immutable state utilities | https://immerjs.github.io/immer/ |
| idb + idb-keyval | IndexedDB wrappers | https://github.com/jakearchibald/idb |
| js-sha256 | SHA-256 & HMAC | https://github.com/emn178/js-sha256 |
| Lucide React | Icon library | https://lucide.dev/ |
| React Markdown | Markdown rendering | https://remarkjs.github.io/react-markdown/ |
| Fontsource | Self-hosted fonts (Cinzel, Cormorant Garamond, Libre Baskerville) | https://fontsource.org/ |

### Quick Reference: Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/app/ext/user/aviable-games~list` | List available games (with icons) |
| GET | `/app/ext/user/aviable-games~my` | List user's games (stub) |
| POST | `/app/ext/user/game~start` | Create a new game session |
| GET | `/app/ext/gamer/game-op~read` | Read current game state |
| POST | `/app/ext/gamer/game-op~save` | CAS-save game state (master only) |
| POST | `/app/ext/gamer/game-op~join` | Join a game in waiting state |
| POST | `/app/ext/gamer/game-check~check` | Validate answers and calculate score |
| POST | `/app/ext/user/oauth/telegram-miniapp~auth` | Telegram Mini App authentication |

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `HOST_LOOPBACK_IP` | `127.1.4.1` | Dev server bind IP (set in `dev-conf` file) |
| `S_UID` | `id -u` | User ID for Docker volume permissions |
| `S_GID` | `id -g` | Group ID for Docker volume permissions |
| `S_ZONE` | basename of PWD | Zone identifier for compose |
| `NODE_ENV` | (auto) | `development` for HMR, production for builds |

---

> **⚠️ Note:** This guide was generated from codebase analysis. Some areas (notably authentication, production Docker Compose, PostgreSQL integration, and `int`/`par` zones) are works in progress. See `SPEC/` files for authoritative design documentation.
