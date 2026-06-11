---
---

# ХОМС — Детективчики Project Guide

> **Кооперативная детективная игра-расследование.** Команда игроков изучает улики, сбрасывает лишние карты и отвечает на вопросы по делу. Игры описываются в Markdown-файлах.

## 1. Project Overview

### Purpose
ХОМС — a cooperative detective board game implemented as a web application. Players work together to solve detective cases by examining clues (cards), discarding irrelevant ones, and answering questions about the case. The game master (organizer) controls the flow, while all players collaborate on decisions.

### Key Technologies

| Stack | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, React Router 7 | UI components, routing |
| **Bundler** | Rspack 2 (with SWC) | Fast build & dev server with HMR |
| **Styling** | Native CSS (`experiments.css: true`) | Component styling |
| **Service Worker** | Workbox (InjectManifest) | PWA, offline caching |
| **Client Storage** | IndexedDB via `idb` + `idb-keyval` | Peer IDs, auth state, local data |
| **State Management** | Immer (via `use-immer`) | Immutable state utilities |
| **Backend** | PHP 8.4 + Swoole 6.1 | HTTP/API server, coroutine-based |
| **Database** | PostgreSQL (planned, currently file-based) | Game state, user data |
| **Linting** | oxlint | Fast Rust-based JS/TS linter |
| **Orchestration** | Docker Compose | Dev & production environments |
| **Build** | Custom shell scripts (`dev/scripts/build.sh`) | Asset bundling, Docker images, deploy |

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser (PWA)                                                  │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐ │
│  │ React App            │  │ Service Worker (workbox)         │ │
│  │  ┌────────────────┐  │  │  - Precaching                    │ │
│  │  │ Game (gamer/)  │  │  │  - Runtime caching               │ │
│  │  │ User (user/)   │  │  │  - Background sync (TODO)        │ │
│  │  │ Common (cmn/)  │  │  └──────────────────────────────────┘ │
│  │  └────────────────┘  │                                       │
│  │  ┌────────────────┐  │                                       │
│  │  │ azlib/         │  │  ← Shared JS libs (API client,       │
│  │  │                │  │     time sync, crypto, DB wrappers)   │
│  │  └────────────────┘  │                                       │
│  └──────────┬───────────┘                                       │
│             │ HTTP (JSON API)                                   │
│             │ /app/ext/...                                      │
│             ▼                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ nginx (web container)                                   │    │
│  │  - Serves static files (dist/web/)                      │    │
│  │  - Proxies /app/* → Swoole backends                     │    │
│  └────────────────────┬────────────────────────────────────┘    │
│                       │ proxy_pass                              │
│                       ▼                                         │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Swoole HTTP Server (PHP 8.4)                            │    │
│  │  - Router (app-main.php)                                │    │
│  │  - Entry point handlers (entry.php files)               │    │
│  │  - File-based storage (states, games, aviable)          │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

**Zones (Availability Areas):**
- `ext` — External (browser clients) — **currently active**
- `int` — Internal integrations (TODO)
- `par` — Partner external systems (TODO)

---

## 2. Getting Started

### Prerequisites

- **Docker + Docker Compose** (required for backend and full stack)
- **Bun** (v1.x) — for running dev server outside container (optional but recommended)
- **Node.js 18+** — if running Rspack directly
- **Git** — for version control hooks

### Installation

```bash
# 1. Clone the repository
git clone <repository-url> homs
cd homs

# 2. Initialize project (creates git hooks)
./dev/scripts/init-project.sh

# 3. Start the full dev environment
bun run up
```

### Development Commands

```bash
# Start full dev stack (Postgres, Swoole, nginx, Bun HMR)
bun run up

# Frontend-only dev server with HMR (port 3000)
bun run dev

# Lint codebase
bun run lint

# Production build
bun run build

# Build + save Docker images
bun run build -images

# Build + deploy (rsync to remote host)
bun run build -deploy

# Run a one-off PHP command in the app container
bun run php <command>

# Database operations
./dev/scripts/db.sh init    <db>     # Initialize DB
./dev/scripts/db.sh dump    <db>     # Dump DB
./dev/scripts/db.sh migrate <db>     # Run migrations
./dev/scripts/db.sh psql    <db>     # Open psql shell
```

### Quick Start (Playing a Game)

1. Open `http://127.1.4.1:3000` (or `http://localhost:3000`)
2. Browse available games at `/aviable`
3. Click on a game to see details
4. Click "Играть" (Play) to start — you become the **master**
5. Share the game URL with other players
6. Master clicks "Все в сборе" (All assembled) to begin
7. Play through the investigation → answer questions → see results

### Running Tests

Currently, there is no formal test suite. Linting is the primary quality gate:

```bash
bun run lint
```

The project uses **oxlint** with rules configured in `.oxlintrc.json`.

---

## 3. Project Structure

```
homs/
├── .continue/                    # Continue AI configuration
│   └── rules/
│       └── CONTINUE.md           # ← This file
│
├── src/                          # Main source code
│   ├── web/                      # React frontend (client)
│   │   ├── main.jsx              # Entry point (SW registration, init)
│   │   ├── App.jsx               # Root component + routing
│   │   ├── index.html            # HTML template
│   │   ├── index.css             # Global styles
│   │   ├── App.css               # App-level styles
│   │   ├── colors.css            # Color theme variables
│   │   ├── reset.css             # CSS reset
│   │   ├── sw.js                 # Service Worker source
│   │   │
│   │   ├── gamer/                # Game screens & components
│   │   │   ├── game.jsx          # Game lifecycle, CAS logic, routing
│   │   │   ├── GamePlay.jsx      # Main game UI (investigation phase)
│   │   │   ├── Questions.jsx     # Answering phase UI
│   │   │   ├── WaitingRoom.jsx   # Pre-game lobby
│   │   │   ├── splash.jsx        # Video splash screen
│   │   │   ├── LateScreen.jsx    # "You're late" screen
│   │   │   ├── CardModal.jsx     # Card detail modal
│   │   │   ├── playersPopup.jsx  # Player list popup
│   │   │   ├── rules.jsx         # Game rules popup
│   │   │   ├── case.jsx          # Case file button/icon
│   │   │   ├── gameAssets.jsx    # Shared game visual assets
│   │   │   ├── game.css          # Game layout styles
│   │   │   ├── case.css          # Case file styles
│   │   │   ├── questions.css     # Questions phase styles
│   │   │   ├── playersPopup.css  # Player popup styles
│   │   │   └── rules.css         # Rules popup styles
│   │   │
│   │   ├── user/                 # User/profile & game management
│   │   │   ├── user-page.jsx     # Sub-routes for user pages
│   │   │   ├── aviable.jsx       # Available games list (grid)
│   │   │   ├── GameCard.jsx      # Individual game card/details
│   │   │   ├── GameUpload.jsx    # Upload custom game UI
│   │   │   ├── LoginPage.jsx     # Auth page + OAuth callback
│   │   │   ├── ActiveGameBanner.jsx  # Resume active game banner
│   │   │   ├── masterGameStore.mjs   # IndexedDB store for master game
│   │   │   └── DoorSvg.jsx       # Decorative door SVG component
│   │   │
│   │   ├── cmn/                  # Common/shared components
│   │   │   ├── button.jsx        # Victorian-themed button
│   │   │   ├── button.css        # Button styles
│   │   │   ├── icons.jsx         # Shared icon components
│   │   │   ├── Stars.jsx         # Difficulty stars component
│   │   │   ├── PlayerList.jsx    # Generic player list
│   │   │   ├── parseGameMd.js    # Markdown game parser
│   │   │   └── useSwipe.js       # Swipe gesture hook
│   │   │
│   │   ├── assets/               # Static assets
│   │   │   ├── homs.svg/png      # Logo/mascot
│   │   │   ├── homs-gem.svg      # Gem icon
│   │   │   ├── london.jpg        # Background image
│   │   │   ├── homses/           # Rating avatar images (1-6)
│   │   │   └── *.mp4             # Splash videos
│   │   │
│   │   ├── public/               # Copied as-is to dist root
│   │   │   ├── favicon.ico       # Favicon
│   │   │   └── manifest/         # PWA manifest & icons
│   │   │
│   │   └── GAMEPLAY.md           # Game rules documentation
│   │
│   ├── app/                      # PHP backend
│   │   ├── az4/                  # Swoole core
│   │   │   ├── app-main.php      # Swoole router, server config, error handling
│   │   │   ├── common.php        # Constants, utility functions (LRU, safe_require)
│   │   │   └── access.php        # Auth headers check, user resolution (stub)
│   │   │
│   │   ├── ext/                  # External zone handlers
│   │   │   ├── settings.php      # Server configuration constants
│   │   │   ├── oauth-settings.php # OAuth provider credentials
│   │   │   ├── storage/
│   │   │   │   └── storage.php   # File-based game state CRUD with CAS
│   │   │   ├── user/
│   │   │   │   ├── aviable-games.entry.php  # List available games
│   │   │   │   ├── game.entry.php           # Start game
│   │   │   │   ├── upload-game.entry.php    # Upload custom game
│   │   │   │   ├── games-defaults.php       # Default game data loader
│   │   │   │   ├── games-defaults.json      # Bundled default games
│   │   │   │   └── oauth/                   # OAuth callbacks
│   │   │   │       ├── login.entry.php      # OAuth login redirect
│   │   │   │       └── callback.entry.php   # OAuth callback handler
│   │   │   ├── gamer/
│   │   │   │   ├── game-op.entry.php        # Game state read/save/join
│   │   │   │   └── game-check.entry.php     # Answer checking & scoring
│   │   │   ├── anonymous/
│   │   │   │   └── upload-game.entry.php    # Anonymous game upload
│   │   │   └── servers/                     # Docker deploy configs
│   │   │       └── app/
│   │   │           └── app-php-compose.yml  # Swoole container definition
│   │   │
│   │   ├── int/                  # Internal zone (TODO)
│   │   ├── par/                  # Partner zone (TODO)
│   │   └── common/               # Shared backend configs
│   │       └── servers/web/      # nginx configs
│   │           ├── web-compose.yml
│   │           └── etc/nginx/    # nginx config files (app.conf, nginx.conf)
│   │
│   └── azlib/                    # Shared JS library modules
│       ├── api.mjs               # API client (fetch wrappers, HMAC signing)
│       ├── common.mjs            # Peer identity, auth state, DB, BroadcastChannel
│       ├── b64.mjs               # Base64 URL-safe encoding
│       ├── globals.mjs           # Global polyfills
│       ├── helpers.mjs           # Utility functions (letIn, later, defer, etc.)
│       ├── date.mjs              # Server time sync utilities
│       ├── local-db-item.mjs     # Local DB item management (TODO)
│       ├── schema-checker.mjs    # Schema validation (TODO)
│       ├── ui-helpers.mjs        # UI helper functions
│       └── components/           # Shared React components (modals, forms, calendar)
│           ├── modals.jsx        # Global modal system
│           ├── controls.jsx      # UI controls (confirm dialog, etc.)
│           ├── form.jsx          # Form components
│           ├── cache-controls.jsx
│           ├── calendar.jsx
│           └── classifier-choose.jsx
│
├── dev/                          # Development tools & scripts
│   ├── scripts/
│   │   ├── build.sh              # Production build script
│   │   ├── compose.sh            # Docker Compose wrapper
│   │   ├── db.sh                 # Database management
│   │   ├── init-project.sh       # Project initialization (hooks)
│   │   └── common.inc            # Shared script functions
│   └── compile/
│       ├── app-builder/          # PHP app builder (Docker build)
│       ├── build-api-entries/    # Rust tool for building API entry points
│       └── oxlint-rspack-plugin/ # Custom oxlint Rspack plugin
│
├── SPEC/                         # Technical specification docs
│   ├── 00-overview.md            # Overall architecture
│   ├── 01-client.md              # Client design
│   ├── 02-server.md              # Server design
│   ├── 03-game-domain.md         # Game domain model
│   ├── 04-protocol.md            # API protocol specification
│   ├── 05-auth-identity.md       # Authentication & identity
│   ├── 06-data-and-storage.md    # Data & storage details
│   └── 07-runtime-deployment.md  # Runtime & deployment
│
├── GAME-SPEC.md                  # Game file format specification
├── GAME-TEMPLATE.md              # Template for creating games
├── OAUTH.md                      # OAuth provider setup guide
├── deploy.conf                   # Deployment target configuration
├── docker-compose-dev.yml        # Dev Docker Compose (includes all services)
├── rspack.config.mjs             # Rspack bundler configuration
├── package.json                  # Node.js dependencies & scripts
├── .oxlintrc.json                # oxlint linter configuration
├── .gitignore                    # Git ignore rules
└── bun.lock                      # Bun lockfile
```

### Key Configuration Files

| File | Purpose |
|---|---|
| `rspack.config.mjs` | Rspack bundler config: entry, output, loaders, plugins, dev server |
| `docker-compose-dev.yml` | Dev environment: nginx, Swoole, Bun, DB services |
| `deploy.conf` | Remote deployment target (user, host, dir) |
| `src/app/ext/settings.php` | Server constants (ports, concurrency, storage paths, auth) |
| `src/app/ext/oauth-settings.php` | OAuth client credentials for Google, Yandex, VK, Facebook, Telegram |
| `package.json` | NPM dependencies, scripts, overrides |
| `.oxlintrc.json` | Linter rules and configuration |
| `src/web/sw.js` | Service Worker source (precaching, routing) |

---

## 4. Development Workflow

### Coding Standards & Conventions

#### JavaScript/React
- **Environment**: React 19 with automatic JSX runtime (no `import React`)
- **Routing**: React Router 7 with `BrowserRouter` and nested routes
- **State**: Immer for immutable updates (`use-immer`)
- **Styling**: Native CSS modules (`experiments.css: true` in Rspack)
- **Component naming**: PascalCase for components, camelCase for utilities
- **File naming**: `.jsx` for React components, `.mjs` for ES modules
- **Global imports**: Several helpers are webpack-provided globals (see `rspack.config.mjs` `ProvidePlugin`):
  - `API` — API template literal helper
  - `letIn`, `later`, `defer` — async/flow utilities
  - `classes`, `applyEx`, `range`, `DBG`, `setter`, `cmp`, `isPlainObject`

#### PHP
- **Namespace style**: `az\*` namespace for all backend code
- **File structure**: Entry points are `.entry.php` files with `define_api_route()` calls; classes in `az4/` and `common/`
- **Error handling**: Custom exception classes (`ResourceError`, `MalformedRequest`, `ResourceNotFound`, `ResourceForbidden`)
- **CAS pattern**: Compare-and-swap for game state mutations (optimistic concurrency)

#### Linting
- **Tool**: oxlint (Rust-based, very fast)
- **Config**: `.oxlintrc.json` with plugins for react, typescript, unicorn, import, jsx-a11y
- **Run**: `bun run lint`
- **Ignore patterns**: `rspack.config.mjs`, `dev/**`, `experiments/**`, `node_modules/**`

### Testing Approach
- **No formal test framework** currently exists
- Linting is the primary automated quality check
- Manual testing via the dev server at `http://127.1.4.1:3000`
- Game logic can be tested by playing through a full game cycle

### Build & Deployment Process

```
┌─────────────────────────────────────────────────────────┐
│                      Build Pipeline                      │
│                                                          │
│  bun run build                                           │
│      │                                                   │
│      ├─ 1. rspack build → dist/web/ (frontend bundle)    │
│      │                                                   │
│      ├─ 2. docker compose run app_builder → dist/app/    │
│      │   (copies PHP files, compiles JSX→PHP entries)    │
│      │                                                   │
│      ├─ 3. Copy compose.sh, install.sh,                  │
│      │      docker-compose-prod.yml → dist/              │
│      │                                                   │
│      └─ Flags:                                           │
│          -images → docker save all images → dist/images  │
│          -deploy → rsync → remote host → install.sh      │
└─────────────────────────────────────────────────────────┘
```

**Deployment Target** (configured in `deploy.conf`):
```
DEPLOY_USER=root
DEPLOY_HOST=homs.teramibit.fun
DEPLOY_DIR=/var/www/homs
```

### Contribution Guidelines

1. **Branch**: Create feature branches from `main`
2. **Code quality**: Ensure `bun run lint` passes with no errors
3. **Specs**: If changing API behavior, update the relevant `SPEC/` files
4. **Game format**: If modifying game structure, update `GAME-SPEC.md` and `GAME-TEMPLATE.md`
5. **Docker**: Keep Docker Compose files in sync between dev and prod
6. **CAS safety**: Any new state mutation must use the CAS pattern
7. **Auth**: New endpoints should define their auth requirements explicitly

---

## 5. Key Concepts

### Game Domain

#### Game States (State Machine)

```
┌──────────┐    master: "Все в сборе"
│ waiting  │ ──────────────────────────► ┌────────────┐
│ (lobby)  │                              │description │
└──────────┘                              │ (case file)│
     ▲                                    └─────┬──────┘
     │                                          │ master: "Взять дело"
     │                                          ▼
     │                                   ┌────────────────┐
     │                                   │ investigation  │
     │                                   │ (5 cards/line) │
     │                                   │   ↺ discard →  │
     │                                   │   refill line  │
     │                                   └───────┬────────┘
     │                                           │ master: "К вопросам"
     │                                           ▼
     │                                   ┌────────────────┐
     │                                   │  answering     │
     │                                   │  (10 questions)│
     │                                   │   ↺ answer Qs  │
     │                                   └───────┬────────┘
     │                                           │ master: "Завершить"
     │                                           ▼
     │                                   ┌────────────────┐
     └───────────────────────────────────│     done       │
        (back to menu)                   │ (results +     │
                                         │  revelation)   │
                                         └────────────────┘
```

#### CAS (Compare-And-Swap) Pattern

The game state is a single JSON file on the server. To prevent conflicts:

1. Client reads current state (with `version`)
2. Client builds new state, assigning a new globally-unique `version`
3. Client sends `POST game-op~save` with `{ new_state, old_version }`
4. Server compares `old_version` with current `version`:
   - **Match**: Writes new state, returns it
   - **Mismatch**: Returns current state **without writing** (client must rebase)
5. Client retries with fresh state

The `mutateWithCAS` function in `game.jsx` implements this loop automatically.

#### Scoring

| Action | Points |
|---|---|
| Correct answer | +2 |
| Correctly discarded extra card | +1 |
| Incorrectly discarded needed card | -1 |
| **Maximum** | **25** = 20 (questions) + 5 (trash) |

Rating levels (client-side):
- 23+: Великий Хомс (Great Holmes)
- 19-22: Смышленый Хомс (Clever Holmes)
- 15-18: Проницательный Хомс (Perceptive Holmes)
- 10-14: Старательный Хомс (Diligent Holmes)
- 5-9: Рассеянный Хомс (Absent-minded Holmes)
- ≤4: Хомс Тугодум (Slow-witted Holmes)

### API Protocol

- **Base path**: `/app/<subsystem>/<path>.entry.php~<item>`
- **Methods**: GET for reads (compact URL encoding), POST for mutations (JSON body)
- **Auth headers**: `Authorization`, `X-PEER`, `X-TS`, `X-SA` (HMAC signature, reserved)
- **Responses**: Always `application/json` with `JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT`
- **Compact GET encoding**: Custom format that avoids `[]{}":` in query strings (see `SPEC/04-protocol.md`)

### Peer Identity

- **peerCode**: 32 random bytes, base64url, stored in IndexedDB — identifies a browser instance
- **windowId**: Monotonic counter per tab within a peer
- **ukey**: CryptoKey (AES-GCM) for encrypting user-specific data (future use)
- **BroadcastChannel('bc-main')**: Cross-tab sync for auth state and active game

### Service Worker (PWA)

- **Strategy**: `InjectManifest` (Workbox) — precaches all build assets
- **Navigation routing**: All non-`/app/` paths redirect to `/` with query parameter preservation
- **Update policy**: On new SW detection → `messageSkipWaiting()` → page reload (auto-update)

---

## 6. Common Tasks

### Creating a New Game

1. Create a Markdown file following `GAME-TEMPLATE.md`:
   ```markdown
   ---
   title: My Detective Case
   info: A thrilling mystery in old London
   difficulty: 3
   ---
   ## Описание
   ...
   ```

2. Save to the aviable storage directory and test via the upload form (`/upload`)

3. **Game file specification** (see `GAME-SPEC.md`):
   - 25 cards across 5 rounds (5 cards per round)
   - 1 "extra" card per round (the red herring to discard)
   - 5 questions with 4 options each
   - Correct answers marked with `- верно: `

### Adding a New API Endpoint

1. Create a new `.entry.php` file in the appropriate zone directory under `src/app/ext/`

2. Register routes using `define_api_route()`:
   ```php
   \define_api_route(function($param1, $param2) {
       // handler logic
       return $result; // JSON-serializable
   }, __FILE__ . "~action_name");
   ```

3. Update `SPEC/04-protocol.md` with the new endpoint signature

4. On the client, call it using the `API` template helper:
   ```js
   const result = await API.GET`/ext/zone/file.entry.php`({ param1: value });
   // or for POST:
   const result = await API.POST`/ext/zone/file.entry.php`({ param1: value });
   ```

### Debugging the Server

- **Hot reload**: Hit `/app/ext/reload` to trigger Swoole shutdown (auto-restart by Docker)
- **Logs**: `docker compose logs -f app` (or `ext_app` in dev)
- **Direct container access**: `bun run php bash` for a shell in the Swoole container
- **Error responses**: If `Accept: application/json` is set, 500 errors include `code/message/trace` in JSON

### Debugging the Client

- **Dev server**: HMR on `http://127.1.4.1:3000`
- **Service Worker**: Check `Application > Service Workers` in DevTools; the SW may cache old assets — use "Skip waiting" or unregister during development
- **IndexedDB**: `Application > IndexedDB` — inspect `*.app/keyval` store
- **BroadcastChannel**: Monitor cross-tab communication
- **API calls**: Network tab shows compact GET URLs; use `DBG()` (provided global) for logging

### Database Operations

```bash
# Initialize a database
./dev/scripts/db.sh init main_db

# Create a dump
./dev/scripts/db.sh dump main_db

# Run migrations
./dev/scripts/db.sh migrate main_db

# Open psql
./dev/scripts/db.sh psql main_db
```

### Custom OAuth Provider Setup

See `OAUTH.md` for detailed instructions. General steps:

1. Register app in provider's console
2. Add redirect URI: `http://<host>/app/ext/user/oauth/callback`
3. Set credentials in `src/app/ext/oauth-settings.php`
4. Restart Swoole: `curl http://localhost:9580/app/ext/reload`

Providers supported: Google, Yandex, VK, Facebook, Telegram

---

## 7. Troubleshooting

### Common Issues

| Issue | Likely Cause | Solution |
|---|---|---|
| `bun run up` fails | Docker not running or ports in use | Ensure Docker is running; check `127.1.4.1:3000` isn't taken |
| Dev server shows "can't connect" | Bun container not started or port mapped | Run `docker compose ps` to check `bun` service status |
| API returns 404 on `/app/ext/...` | Swoole container not running or route not found | Check `ext_app` container; verify `.entry.php` file path |
| API returns 403 "only master" | Wrong `X-PEER` header for state mutation | Ensure you're the game master (creator) |
| CAS save always conflicts | Version mismatch; high-frequency saves | The CAS loop auto-retries; check network latency |
| Styles look broken | CSS not rebuilt after changes | `bun run dev` should HMR; try full rebuild with `bun run build` |
| Service Worker caches old app | SkipWaiting triggers on new SW install | Hard reload (Cmd+Shift+R) or unregister SW in DevTools |
| Game state stuck in "waiting" | Join failed or master didn't advance | Check players list; Master must click "Все в сборе" |
| OAuth callback fails | Wrong redirect URI or credentials | Verify `oauth-settings.php` and provider console settings |
| `bun run lint` errors on globals | oxlint doesn't recognize provided globals | Check `.oxlintrc.json` `globals` section; add missing ones |
| Docker build slow | No cache or large image builds | Use `docker compose build --no-cache` sparingly; leverage layer caching |

### Debugging Tips

1. **Enable verbose logging**: Add `error_log()` statements in PHP handlers
2. **Inspect CAS flow**: The `mutateWithCAS` function logs on success/failure; check browser console
3. **Check IndexedDB state**: Use DevTools > Application > IndexedDB to verify `login-state` and `ids`
4. **Test API directly**: Use the `curl` service in docker-compose:
   ```bash
   docker compose run --rm curl curl http://ext_app:9580/app/ext/gamer/game-op~read?game_id=test
   ```
5. **Simulate network issues**: Browser DevTools > Network > Throttling
6. **Verify peer identity**: `getPeerCode()` and `getWindowId()` in console

---

## 8. References

### Internal Documentation

| Resource | Location | Description |
|---|---|---|
| Architecture Overview | `SPEC/00-overview.md` | High-level architecture, zones, request flow |
| Client Spec | `SPEC/01-client.md` | Frontend design, routing, stores, API client |
| Server Spec | `SPEC/02-server.md` | Backend design, Swoole config, router, error handling |
| Game Domain | `SPEC/03-game-domain.md` | Game model, state machine, CAS, scoring |
| Protocol Spec | `SPEC/04-protocol.md` | API endpoints, headers, encoding, examples |
| Auth & Identity | `SPEC/05-auth-identity.md` | peerCode, tokens, ukey, roles, broadcast |
| Data & Storage | `SPEC/06-data-and-storage.md` | File layout, IndexedDB stores, relationships |
| Runtime & Deploy | `SPEC/07-runtime-deployment.md` | Dev/prod stacks, ports, build, deploy |
| Game Format Spec | `GAME-SPEC.md` | Markdown game file structure and rules |
| Game Template | `GAME-TEMPLATE.md` | Template for creating new games |
| OAuth Setup | `OAUTH.md` | OAuth provider configuration guide |
| Gameplay Rules | `src/web/GAMEPLAY.md` | Game rules displayed to players |

### External Tools & Libraries

| Tool | Purpose |
|---|---|
| [React 19](https://react.dev/) | UI framework |
| [React Router 7](https://reactrouter.com/) | Client-side routing |
| [Rspack 2](https://rspack.dev/) | Fast Rust-based bundler |
| [SWC](https://swc.rs/) | JavaScript/TypeScript compiler |
| [Swoole 6](https://www.swoole.co.uk/) | Coroutine-based PHP HTTP server |
| [Workbox](https://developer.chrome.com/docs/workbox/) | Service Worker toolkit |
| [oxlint](https://oxc.rs/) | Rust-based linter |
| [Immer](https://immerjs.github.io/immer/) | Immutable state management |
| [idb](https://github.com/jakearchibald/idb) | IndexedDB wrapper |
| [idb-keyval](https://www.npmjs.com/package/idb-keyval) | Simple key-value IndexedDB |
| [js-sha256](https://github.com/emn178/js-sha256) | SHA-256 & HMAC utilities |
| [Lucide React](https://lucide.dev/) | Icon library |
| [React Markdown](https://remarkjs.github.io/react-markdown/) | Markdown rendering |

### Key Architectural Decisions

1. **CAS-based state management**: Optimistic concurrency with automatic rebase — no locks needed, handles conflicts gracefully
2. **File-based storage**: Currently JSON files on disk; PostgreSQL integration is planned (see `SPEC/07-runtime-deployment.md`)
3. **Single master model**: Only the game creator can mutate state; other players observe via polling — simplifies consistency
4. **Compact URL encoding**: Custom GET encoding keeps URLs short and readable for API calls
5. **Peer identity via IndexedDB**: Browser fingerprint without cookies or login; enables multi-tab sync
6. **Service Worker auto-update**: Forces refresh when new version is available — ensures all players run the same code

---

> **Note**: This guide was generated from codebase analysis. Some sections (notably auth and production deployment) are works in progress. See `SPEC/` files for authoritative design documentation.
