# 02 — Сервер (app)

Исходники: `src/app/`. Runtime: PHP 8.4 + Swoole 6.1 (Dockerfile `src/app/ext/servers/app/php/Dockerfile`).

## Запуск

`src/app/ext/servers/app/app-php-compose.yml`:

```yaml
command: php ./az4/app-main.php ext
```

`SUBSYSTEM` берётся из `argv[1]` (см. `common.php`). `WORKAREA`/тома:

- `/dist/app` — код (`${DIST}/app`).
- `/var/homs` — игровые стейты/игры/авиейбл (`${WORKAREA}/data`).

## Конфигурация Swoole

`src/app/az4/app-main.php`:

| Параметр | Значение (settings.php) | Смысл |
|---|---|---|
| `max_coroutine` | 3000 | лимит корутин на воркер |
| `worker_num` | 2 (dev) | TODO: поднять в проде |
| `max_connection` | 1000 (dev) | TODO: прод |
| `max_concurrency` | 1 000 000 | общая по серверу |
| `worker_max_concurrency` | 10 000 | на воркер |
| `max_request` | 1000 | перезапуск воркера |
| `package_max_length` | 10 МБ | максимум тела |
| `max_wait_time` | 0.1 с | dev — мало, прод — больше |
| `enable_deadlock_check` | true | для дева |
| `hook_flags` | `SWOOLE_HOOK_ALL` | перехват sleep/file/curl в корутинах |
| `admin_server` | 0.0.0.0:9582 | админ-сервер Swoole |
| `http_compression` | false | gzip на nginx |

См. `src/app/ext/settings.php` для констант (`SERVER_PORT = 9580`).

## Роутер

`app-main.php`, обработчик `request`:

1. Если путь `/app/<subsystem>/reload` — `$http->shutdown()`.
2. Если оканчивается на `/` — 400 «dir?».
3. Если путь не под `/app/<subsystem>/` — 404 «subsystem».
4. Префикс `/app/(ext|int|par)/` снимается → остаётся относительный путь.
5. Если под `/internal/...` — проверка `X-Internal-Key === INTERNAL_KEY`, иначе 403.
6. Если путь матчит `AUTHENTICATED_URLS` (`user|semistaff|staff|sysop|admin` — см. settings.php, сейчас `semistaff|staff|sysop|admin`) — вызов `az\access\check_headers()` и `az\access\loginOnlineUser()`.
7. `api_index` — из суффикса пути `#~([0-9a-zA-Z_]+)$#`. Например, `/foo.entry.php~read` → `api_index=read`, путь `/foo.entry.php`.
8. Если путь с расширением, но не api-маршрут — 400.
9. Перебор родительских каталогов в поисках `.entry.php` или `.jsx.done`:
   - `.entry.php` — файл с маршрутами (вызывает `define_api_route`).
   - `.jsx.done` — сгенерированный PHP из JSX-блоков `API.GET`…`` ` (через `API_ITEMS`).
10. Если маршрут не найден — 404.
11. Контекст корутины (`Swoole\Coroutine::getContext()`) сохраняет `request`/`response` для хендлеров (доступ через `getRequestContext()`).
12. `try { $route($request, $response) }` с перехватом:
    - `ResourceError` → статус из исключения.
    - `\Throwable` → 500, в JSON если `Accept: application/json` (с `code/message/trace`), иначе plain text.

## Классы ошибок

`app-main.php` объявляет:

- `ResourceError extends \Exception` (конструктор: статус, сообщение).
- `MalformedRequest` → 400.
- `ResourceNotFound` → 404.
- `ResourceForbidden` → 403.

В комментариях: `412 Precondition Failed` (для `x-sa`, `x-ts`), `423 Locked`, `428 Precondition Required`, `409 Conflict` — зарезервированы.

## Auth

`src/app/az4/access.php`:

- `check_headers($headers, $body)` — проверка подписи/заголовков (пока stub — `settings.php::check_headers()` пустой).
- `loginOnlineUser($request, $response)` — резолвит текущего пользователя по токену из `Authorization`.

В `settings.php` `login($login, $pass, &$decoded, &$personTag)` — заглушка `return true;` (TODO: реальная аутентификация). `roles($uinfo)` строит массив ролей по `sysrole` (`admin` ⊇ `sysop` ⊇ `staff` ⊇ `semistaff` ⊇ `user`).

Текущий код UI (`src/web/user/LoginPage.jsx`) формирует заголовок `Bearer: …`, но `loginOnlineUser()` пока не реализован.

## `define_api_route` / `define_route`

```php
function define_api_route(callable $func, string $name, ?string $method = null) {
    define_route(function($request, $response) use($func, $method) {
        if($method && $method !== $request->getMethod()) {
            $response->status(405);
            return;
        }
        $params = @$request->get ? reparse_get($request->get)
                                 : json_decode($request->getContent());
        $ret = $func(...(array)$params);
        $response->header('Content-Type', 'application/json', false);
        $response->end(json_encode($ret, JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT));
    }, $name);
}
```

Параметры берутся из query (`$request->get`) либо из тела (JSON). Всегда отдаётся JSON с флагами `JSON_UNESCAPED_*` + `JSON_PRETTY_PRINT`.

`reparse_get` декодирует компактный URL-формат (см. [04-protocol.md](./04-protocol.md)).

## Текущие handlers в `ext`

| Файл | Маршруты | Поведение |
|---|---|---|
| `user/aviable-games.entry.php` | `~list`, `~my` | список игр (из `${STORAGE}/aviable/*.game.json` или из `games-defaults/`) / stub |
| `user/game.entry.php` | `~start` | создать игру через `az\storage\create_game` |
| `gamer/game-op.entry.php` | `~read`, `~save`, `~join` | чтение/CAS-сохранение/вход |
| `gamer/game-check.entry.php` | `~check` | проверка ответов + подсчёт |

## Хранилище

`src/app/ext/storage/storage.php` — файловое:

- `read_game_state($game_id)` → `${STORAGE}/state/<urlencode($game_id)>.json` или `null`.
- `save_game_state_with_cas($game_id, $new_state, $old_version, $master_check=true)`:
  - `master_check=true` → проверяет `X-PEER` против `$current_state->master` (403 если не мастер).
  - CAS: если `(string)$old_version !== (string)$current_version` — возвращает текущее состояние **без записи** (клиент перебазируется).
  - Иначе: `file_put_contents(...)` + вернуть новое.
- `create_game($game_type)`:
  - `game_id = "<game_type>_" + bin2hex(random_bytes(16))`.
  - `games/<id>.json` — копия дефолтов игры (но `questions` очищены от `correct`).
  - Изначальный `state` (см. [03](./03-game-domain.md)).
- `strip_correct_answers($questions)` — клон каждого вопроса без `correct`.
- `normFileName($s)` = `urlencode($s)` (для безопасных имён файлов).

## Логирование / shutdown

- `error_log("\n------- app started ----------")` при старте.
- Все ошибки пишутся в Swoole-лог.
- `/app/<subsystem>/reload` — graceful shutdown (можно использовать в dev).

## Что в разработке

- Реальная auth (сейчас заглушки в `settings.php`).
- Проверка `X-SA` (HMAC-подпись) — зарезервировано (412/428/409).
- Production-grade Swoole-настройки (`worker_num`, `max_connection`, `max_wait_time`).
- Подключение PostgreSQL (стейт сейчас в файлах).
- `int`/`par` зоны (только `ext` реально работает).
