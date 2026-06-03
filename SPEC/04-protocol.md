# 04 — Протокол

## URL-схема

Все API-пути начинаются с `/app/<subsystem>/`, где `subsystem ∈ {ext, int, par}`.

Файл маршрута: `<path>.entry.php`. Суффикс-оператор: `~<item>`. Полный URL:

```
/app/<subsystem>/<dirs>/<file>.entry.php~<item>[?…]
```

Пример: `/app/ext/gamer/game-op.entry.php~read`.

## Заголовки

| Заголовок | Откуда | Смысл |
|---|---|---|
| `Authorization` | клиент | `Bearer: <token>` (если не анонимный путь) |
| `X-PEER` | клиент | `peerCode` (base64url 32 байт) |
| `X-TS` | клиент | `serverTime()` (мс, для подписи) |
| `X-SA` | клиент | `HMAC-SHA256(value, ts+':'+integrity)` — подпись, опц. |
| `internal-key` | клиент | `INTERNAL_KEY` (для `/internal/...`) |
| `Accept` | клиент | `application/json` (для JSON-ошибок 500) |
| `Content-Type` | клиент | `application/json` (для не-GET) |
| `Date` | сервер | (HTTP-стандарт) — клиент читает, синкает время |
| `X-Local-Time` | сервер | серверное «локальное» время (мс) |
| `Authorization` | сервер | новый токен (если нужно обновить) |
| `X-Cc` | сервер | (TODO) |

Анонимный путь: `/app/ext/anonymous/...` — клиент не шлёт `Authorization`/`X-PEER` (`api_fetch_json` определяет по префиксу).

## HTTP-методы

`define_api_route($func, $name, $method = null)`. `null` — любой. Сейчас все `ext` маршруты идут без `method` (POST с JSON body для всех операций кроме `~read`).

| Метод | Пример |
|---|---|
| GET (query) | `~read` (использует `api_get` → GET с URL-кодированием) |
| POST (JSON body) | `~save`, `~join`, `~check`, `~start` |
| PUT/PATCH/DELETE | в обёртках есть, но в `ext` сейчас не используются |

## Тело запроса

JSON: `json_decode($request->getContent())` → объект → `(array)$params` → spread в `$func(...$params)`.

GET: `reparse_get($request->get)` декодирует компактный формат (см. ниже) и тоже spread.

## GET-кодирование (компактный формат)

Цель: короткий URL-friendly query, без `[]/{}"/:`.

`JsonToParams(obj)`:
- `undefined` пропускается.
- `null` → `key=` (пустое значение).
- Остальное — `encodeValue(v)`.

`encodeValue(v)`:

1. `JSON.stringify(v, (_, x) => escapeGetStr(x))` — `*` → `%2A`, `~` → `%7E`, ведущие/конечные `-`/`.` → `%2D`/`%2E`.
2. `"prop":` → `prop~` (для безопасных имён свойств).
3. `"":` → `-~` (ключ массива).
4. `"строка"` → `.строка` (строки начинаются с `.`).
5. Замены:
   - `{` → `~`
   - `}` → `.~`
   - `[` → `~*`
   - `]` → `.*`
   - `,` → `*`

Пример:

```
JSON:    {"a": 1, "b": [1,2], "c": {"d": "x"}}
Query:   a=1&b=~*1*2.*&c=~d.x.~
```

Декодирование (`parse_get_value` в `app-main.php`):

```
-~     →  "":
prop~  →  "prop":
~*     →  [
.*     →  ]
.~     →  }
~      →  {
*      →  ,
.str   →  "str"
```

## Тело ответа

Всегда `application/json` + `JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT`.

## Коды ответов

| Код | Когда |
|---|---|
| 200 | OK (включая CAS-конфликт — тело содержит текущее состояние) |
| 400 | Невалидный запрос (`MalformedRequest`, «dir?», «dir is not a file») |
| 403 | Нет прав (`ResourceForbidden` — не мастер, неверный `internal-key`, join после старта) |
| 404 | Маршрут не найден, игра не найдена |
| 405 | Неверный метод (если `method` задан) |
| 500 | Неперехваченное исключение |
| 409 | (резерв) конфликт CAS без auto-rebase |
| 412 | (резерв) `X-SA` не сошёлся |
| 428 | (резерв) требуется precondition |

## Конкретные эндпоинты

### `GET /app/ext/user/aviable-games~list`

Без параметров.

**Resp 200:**
```json
{
  "ubiystvo-v-osobyake": {
    "title": "Убийство в особняке",
    "info": "Классический детектив…",
    "difficulty": 4,
    "icon": "data:image/svg+xml;base64,…"
  },
  ...
}
```

Источник: `${STORAGE}/aviable/*.game.json` (если есть) → иначе `games-defaults/*.php`. Иконка: `<key>.{svg,png,jpg}` в той же папке, встраивается как `data:` URL.

### `GET /app/ext/user/aviable-games~my`

**Resp 200:** `{}` (заглушка).

### `POST /app/ext/user/game~start`

**Req:** `{ "game_type": "<key>" }`

**Resp 200:**
```json
{
  "game_id": "ubiystvo-v-osobyake_3f2a…",
  "state": { /* initial state см. 03 */ }
}
```

### `GET /app/ext/gamer/game-op~read`

**Req:** `{ "game_id": "<id>" }` (в query: `game_id=…`)

**Resp 200:** полный `state` или `null` → клиент получит `null` (json decode `null`).

### `POST /app/ext/gamer/game-op~save`

**Req:**
```json
{
  "game_id": "<id>",
  "new_state": { /* полный state, с version */ },
  "old_version": "<version>"
}
```

**Проверки:** игра существует; `x-peer === state.master` (иначе 403).

**Resp 200 (успех CAS):** новый `state` (с новой `version`).
**Resp 200 (CAS conflict):** текущий `state` (без записи) — клиент обязан перебазироваться.
**Resp 403:** не мастер. **Resp 404:** игра не найдена.

### `POST /app/ext/gamer/game-op~join`

**Req:**
```json
{
  "game_id": "<id>",
  "new_state": { /* с players += {id: x-peer} */ },
  "old_version": "<version>"
}
```

**Проверки:** `x-peer` присутствует; игра в `waiting`; peer ещё не в `players`. Если уже есть — возвращается текущее состояние (no-op).

**Resp 200:** текущий `state`.
**Resp 400:** нет `x-peer`. **Resp 403:** игра уже стартовала. **Resp 404:** игра не найдена.

### `POST /app/ext/gamer/game-check~check`

**Req:** `{ "game_id": "<id>", "answers": [0, 2, null, 1, …] }` (10 элементов или меньше).

**Resp 200:** см. [03-game-domain.md](./03-game-domain.md#проверка-и-подсчёт-очков).

**Resp 400:** нет `game_type`. **Resp 404:** игра или дефолты не найдены.

## Подпись `X-SA` (зарезервировано)

Клиент формирует `HMAC-SHA256(value, ts+':'+integrity)`, где `value` — query-string (для GET) или body (для остальных), `integrity = HMAC-SHA256(token, peer)`.

Серверная проверка пока не реализована (см. комментарии `412 Precondition Failed` в `app-main.php`).

## Пример цепочки

1. Мастер открывает `/aviable/ubiystvo-v-osobyake`, жмёт «Играть»:
   ```
   POST /app/ext/user/game~start
   body: {"game_type": "ubiystvo-v-osobyake"}
   → { game_id, state (waiting) }
   ```
2. Переходит на `/g/<game_id>` → splash → `/g/<game_id>/go`.
3. `GamePage` грузит:
   ```
   GET /app/ext/gamer/game-op~read?game_id=…
   ```
4. Присоединяется сам (если нужно — `game-op~join`).
5. Игроки по той же ссылке — `join` → poll → видят `waiting` → ждут.
6. Мастер «Все в сборе» → `game-op~save`, `state: description`.
7. Мастер «Взять дело» → `game-op~save`, `state: investigation`, `line=deck[0:5]`.
8. Мастер сбрасывает карту → `game-op~save`, перераздача.
9. Мастер «К вопросам» → `state: answering`, `currentQuestion: 0`.
10. Каждый ответ → `game-op~save`, `answers[i]=opt`.
11. «Завершить» → `game-check~check` → `game-op~save`, `state: done`.
