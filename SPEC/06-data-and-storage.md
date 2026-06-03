# 06 — Данные и хранилища

## Сервер: файловая система

Корень данных сервера: `${STORAGE}` (= `/var/homs` в контейнере, `${WORKAREA}/data` на хосте).

```
${STORAGE}/
├── aviable/
│   ├── ubiystvo-v-osobyake.game.json   # опубликованная игра (опц.)
│   ├── ubiystvo-v-osobyake.svg          # иконка (svg | png | jpg)
│   └── ...
├── games/
│   └── <game_id>.json                   # дефолты + очищенные questions
└── state/
    └── <urlencode(game_id)>.json        # текущий state сессии
```

Источник дефолтов: `src/app/ext/user/games-defaults/*.php` (зашит в образ). Используется если в `${STORAGE}/aviable/` нет `<key>.game.json`.

### `aviable/*.game.json`

Публикуется оператором (TODO скриптом). Содержит тот же объект, что и `*.php` defaults (кроме `cards`/`questions` — их можно не публиковать, нужны для старта).

### `games/<id>.json`

Создаётся при `POST /app/ext/user/game~start`:

```jsonc
{
  "title": "...",
  "info": "...",
  "difficulty": 4,
  "description": "...",
  "revelation": "...",
  "extra": [...],
  "cards": [...],
  "questions": [{ "text": "...", "options": [...] }],  // correct удалены
  "game_type": "ubiystvo-v-osobyake"
}
```

Используется `game-check~check` — ищет дефолты по `game_type` через `game_id` (fallback).

### `state/<id>.json`

Стейт текущей сессии (см. [03](./03-game-domain.md)). Перезаписывается при `game-op~save` (CAS).

## Клиент: IndexedDB

Имя БД: `${prefix||''}/${branch}.app` (1 версия, store `keyval`).

| prefix | Когда | Назначение |
|---|---|---|
| `''` (пусто) | всегда | глобальное состояние peer (`ids`, `login-state`, `master-active-game`) |
| `login` | авторизован | личные данные пользователя (TODO) |

### Глобальные ключи

- `ids` — `{ peerCode, winId }`.
- `login-state` — `{ authorization, uinfo: { login, ukey } }`.
- `master-active-game` — `{ gameId, gameType, savedAt }` (только у мастера, последняя незакрытая игра).

## Связь клиент ↔ сервер

```
   client                                       server
   ──────                                       ──────
   IndexedDB(keyval.ids.peerCode)  ──X-PEER──▶  check master / peer
                                                  │
   IndexedDB(keyval.login-state)  ──Auth──▶   ◀──(resolve user)
                                                  │
   api_get / api_post              ──body+SA─▶ handler
                                                  │
                                                  ├─ ${STORAGE}/state/<id>.json   (read/write)
                                                  ├─ ${STORAGE}/games/<id>.json   (read)
                                                  └─ ${STORAGE}/aviable/*.json   (list)
```

## Доступ к `ukey` в IndexedDB

`ukey` хранится в `login-state.uinfo.ukey` как `CryptoKey` (JWK-импортируется/экспортируется автоматически). `userStore()` даёт `customStore(login)` — отдельная БД для каждого логина, чтобы личные данные не пересекались.

`ukeyEncode/ukeyDecode` — обёртки для AES-GCM, лежат в `azlib/common.mjs`. Пока не используются из UI, готовы для шифрования локальных заметок/историй.

## Локальный peer и мультивкладочность

`peerCode` общий, `windowId` — уникальный в окне. `BroadcastChannel('bc-main')` синхронизирует `auth` и `master-active-game` между вкладками. Например, баннер активной игры появляется во всех вкладках одного peer.

## Файловые права

`STORAGE = /var/homs` создаётся compose-скриптом (`dev/scripts/compose.sh`) с правами `${S_UID}:${S_GID}` (текущий пользователь хоста). В проде — `root` (см. `deploy.conf`).

## Что не персистится на клиенте

- История CAS-операций (`historyRef` в `GamePage`) — в памяти, до 50 шагов.
- Стейт игры — только на сервере; клиент всегда заново его получает.
- Игровая сессия не привязана к peer надёжно: если peerCode очищен (новая БД браузера) — он не сможет вернуться в игру. На сервере peer хранится в `state.players[i].id`/`state.master`.
