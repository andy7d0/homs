# AGENTS.md — HOMS

Project guide for AI coding agents. Read this before making changes.

## What is HOMS

A multiplayer detective investigation game. One player (master) creates a case, others join via link. Players examine clue cards, discard irrelevant ones, answer questions, and get a rating. Built as a Telegram Mini App with SPA web client.

## Tech Stack

| Layer | Technology |
|---|---|
| Client | React 19, React Router 7, rspack 2 + SWC, IndexedDB (idb-keyval) |
| Server | PHP 8.4 + Swoole 6.1 (coroutine HTTP server) |
| Proxy | nginx |
| Container | Docker Compose (dev), docker-compose-prod.yml (prod) |
| Lint | oxlint |
| Package manager | bun (inside devcontainer only) |

## Architecture Overview

### Zones (access scopes)

Defined by the first path segment under `/app/`:

| Zone | Directory | Purpose |
|---|---|---|
| `ext` | `src/app/ext/` | External — browser clients |
| `int` | `src/app/int/` | Internal integrations (TODO) |
| `par` | `src/app/par/` | Partner systems (TODO) |

Only `ext` is implemented. Zone is set at container startup: `php ./az4/app-main.php ext`.

### Request Flow

```
Browser → nginx (web:9980) → Swoole (ext_app:9580) → PHP handler → JSON response
         ↑ rspack dev-server (bun:3000) proxies /app/* to web:9980
```

Client-side:
```
React component → api_get/api_post → azlib/api.mjs (headers + fetch) → /app/ext/...
```

### Dev Containers (`docker-compose-dev.yml`)

| Service | Role | Port |
|---|---|---|
| `bun` | rspack dev-server (HMR) | `127.1.4.1:3000` |
| `web` | nginx (static + proxy) | internal 9980 |
| `ext_app` | PHP-Swoole | internal 9580 |
| `app_builder` | Builds `dist/app` from `src/app` | — |
| `curl` | Utility | — |

## Directory Map

```
src/
├── azlib/                  # Shared JS utilities (client-side)
│   ├── api.mjs             # API client: fetch wrappers, auth headers, X-SA signing
│   ├── common.mjs          # IndexedDB, peerCode, ukeyEncode/Decode, userStore
│   ├── date.mjs            # Server time sync (offset-based)
│   ├── globals.mjs         # Global polyfills
│   ├── helpers.mjs         # letIn, later, defer, classes, DBG, setter, cmp, range
│   ├── b64.mjs             # Base64url encode/decode
│   ├── build-xml.mjs       # XML builder
│   ├── schema-checker.mjs  # Schema validation
│   ├── local-db-item.mjs   # IndexedDB item wrapper
│   ├── ui-helpers.mjs      # UI utilities
│   └── components/         # Shared React components (form, modals, calendar, etc.)
├── web/                    # React SPA
│   ├── main.jsx            # Entry point: init peer, SW, render <App>
│   ├── App.jsx             # Router: /, /g/:b, /g/:b/go, /* → InitLayout
│   ├── index.html          # HTML template
│   ├── sw.js               # Service worker (Workbox InjectManifest)
│   ├── cmn/                # Common UI: Button, Icons, PlayerList, Stars, useSwipe, parseGameMd
│   ├── gamer/              # Game screens: GamePage, GamePlay, Questions, WaitingRoom, etc.
│   ├── user/               # User screens: LoginPage, AviablePage, GameCard, GameUpload, etc.
│   └── assets/             # Images, videos, fonts
├── app/
│   ├── az4/                # Swoole core
│   │   ├── app-main.php    # HTTP server, router, error classes, request handler
│   │   ├── common.php      # SUBSYSTEM, constants, helpers
│   │   └── access.php      # Auth: check_headers, loginOnlineUser
│   ├── ext/                # External zone endpoints
│   │   ├── user/           # aviable-games, game~start, games-defaults/
│   │   ├── gamer/          # game-op~read/save/join, game-check~check
│   │   ├── anonymous/      # upload-game (no auth required)
│   │   ├── storage/        # File-based storage: read/save state, create game
│   │   └── settings.php    # Constants: ports, storage paths, auth stubs
│   └── common/servers/     # nginx config, web compose
SPEC/                       # Detailed specs (00–07) — read these for deep dives
dev/
├── scripts/                # compose.sh, build.sh, db.sh, init-project.sh, bun.sh, php.sh, runx.sh
└── compile/                # app-builder (PHP build), oxlint-rspack-plugin, build-api-entries
GAME-SPEC.md                # Game authoring format (markdown → game defaults)
GAME-TEMPLATE.md            # Template for creating new games
```

## Key Conventions

### Routing

- API paths: `/app/<zone>/<path>.entry.php~<method>`
- `~method` suffix selects the handler (e.g., `~read`, `~save`, `~list`)
- `define_api_route(callable, name, ?method)` registers handlers
- Parameters: GET uses compact URL encoding (`reparse_get`), POST uses JSON body
- All responses are `application/json` with `JSON_UNESCAPED_* | JSON_PRETTY_PRINT`

### Error Classes (in `app-main.php`)

- `ResourceError` — base (status + message)
- `MalformedRequest` → 400
- `ResourceNotFound` → 404
- `ResourceForbidden` → 403
- Reserved: 409 Conflict, 412 Precondition Failed, 428 Precondition Required

### Client API (`azlib/api.mjs`)

- Template literals: `` API.GET`/path/file.entry.php` `` → `GET /app/ext/path/file.entry.php~get`
- `api_get` / `api_post` / `api_put` / `api_patch` / `api_delete` thin wrappers
- Auto-adds `Authorization`, `X-PEER`, `X-TS`, `X-SA` headers
- Anonymous paths (`/app/ext/anonymous/...`) skip auth headers
- Requests serialized through `seqPromise` to avoid Date race conditions
- Server time sync via `Date` + `X-Local-Time` response headers

### Global Helpers (injected via rspack ProvidePlugin)

`API`, `letIn`, `later`, `defer`, `classes`, `applyEx`, `range`, `DBG`, `setter`, `cmp`, `isPlainObject` — available globally without import.

### CSS

Native CSS via rspack `experiments.css: true`. No CSS-in-JS, no preprocessors.

### File Naming

- `.entry.php` — server endpoint with route definitions
- `.jsx` — React components
- `.mjs` — ES modules (utilities)
- `.module.css` — CSS modules

## Game Domain Model

### Game Phases (State Machine)

```
waiting → description → investigation → answering → done
```

- **waiting**: Players join. Master sees "All here" button.
- **description**: Case briefing shown. Master clicks "Take case".
- **investigation**: 5 cards on "line", rest in deck. Master discards one per round (trash), remaining go to table, 5 new from deck to line. 5 rounds total.
- **answering**: 5 questions, one at a time. Master selects answers.
- **done**: Results, score, rating, revelation.

### State (JSON on server at `${STORAGE}/state/<id>.json`)

Key fields: `state`, `master` (peerCode), `players[]`, `version` (CAS token), `deck`, `line`, `table`, `trash`, `questions[]` (without `correct`), `answers[]`, `checkResults`, `totalScore`, `revelation`.

### CAS (Compare-And-Swap)

All state mutations use CAS via `version` field:
1. Client sends `old_version` + `new_state` (with new `version`)
2. Server: if `old_version === current.version` → write, return new state
3. Else → return current state without writing (client must rebase and retry)

`version` format: `<serverTimeMs>.<inc>.<windowId>.<peerCode>` (from `getGlobalUniqueCode()`).

Only the master can mutate state (checked via `X-PEER` header). Exception: `join` adds player to `players[]` while `state === 'waiting'`.

### Game Defaults

Defined in `src/app/ext/user/games-defaults/<game_type>.php`. Returns object with: `title`, `info`, `difficulty`, `description`, `revelation`, `extra` (indices of extra cards), `cards[]` (25+), `questions[]` (with `correct` indices).

`correct` is stripped before sending to client.

### Scoring

- Questions: +2 per correct answer
- Trash: +1 per correctly discarded extra card, -1 per incorrectly discarded
- Rating: Великий Хомс (23+) → Смышленый (19–22) → Проницательный (15–18) → Старательный (10–14) → Рассеянный (5–9) → Тугодум (≤4)

## Auth & Identity

- `peerCode`: 32 random bytes (base64url), persistent in IndexedDB `keyval['ids']`, same across tabs
- `windowId`: incrementing counter per peer window
- `Authorization: Bearer: <token>`: auth token (stub — real auth TODO)
- `uinfo.ukey`: CryptoKey (AES-GCM) for client-side encryption, stored in IndexedDB
- `BroadcastChannel('bc-main')`: cross-tab sync for auth and master-active-game
- Anonymous paths: `/app/ext/anonymous/...` — no auth headers sent

## Storage

### Server (`${STORAGE} = /var/homs`)

```
/var/homs/
├── aviable/       # Published game metadata (*.game.json + icon)
├── games/         # Game defaults per instance (<game_id>.json)
└── state/         # Session state (<urlencode(game_id)>.json)
```

### Client (IndexedDB)

DB name: `{prefix||''}/{branch}.app`, store `keyval`.

| Key | Content |
|---|---|
| `ids` | `{ peerCode, winId }` |
| `login-state` | `{ authorization, uinfo: { login, ukey } }` |
| `master-active-game` | `{ gameId, gameType, savedAt }` |

## Commands

There is no globally installed `bun`. Package-manager-like commands run inside the devcontainer via [`./dev/scripts/bun.sh`](dev/scripts/bun.sh):

```sh
./dev/scripts/compose.sh up              # Start all dev containers
./dev/scripts/bun.sh rspack dev             # rspack dev-server with HMR (rarely needed)
./dev/scripts/build.sh           # Production build (web + app)
./dev/scripts/bun.sh oxlint            # oxlint
```

Other helpers:

```sh
./dev/scripts/compose.sh up          # docker compose wrapper
./dev/scripts/php.sh                 # One-off PHP in ext_app container
./dev/scripts/db.sh init|dump|migrate|psql <db>
```

After [`init-project.sh`](dev/scripts/init-project.sh) installs a global `runx` script, you can call any `dev/scripts/<cmd>.sh` from anywhere inside the project as `runx <cmd> [args...]` (e.g. `runx dev`).

## Current State / TODO

- Auth is stubbed (`settings.php::login` returns `true`), real OAuth/Telegram auth pending
- `X-SA` (HMAC signature) check not implemented on server
- PostgreSQL not connected (state is file-based)
- `int`/`par` zones not implemented
- Production Swoole config not tuned
- `docker-compose-prod.yml` incomplete

## SPEC Reference

For detailed specifications, see `SPEC/README.md` which indexes:
- `00-overview.md` — Zones, containers, request flow
- `01-client.md` — Client routing, IndexedDB, API client, screens
- `02-server.md` — Swoole config, router, handlers, storage
- `03-game-domain.md` — Game model, phases, CAS, scoring
- `04-protocol.md` — Endpoints, headers, encoding, error codes
- `05-auth-identity.md` — Peer, token, roles, ukey, time sync
- `06-data-and-storage.md` — File layout, IndexedDB keys, data flow
- `07-runtime-deployment.md` — Dev/prod stack, build, deploy
