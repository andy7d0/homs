# 00 — Общая картина

## Зоны доступности

В коде фигурируют три зоны, определяемые каталогом контейнера:

| Зона | Где | Доступ |
|---|---|---|
| `ext` | `src/app/ext/` | внешняя — клиенты из браузера |
| `int` | `src/app/int/` | внутренняя — интеграции (TODO) |
| `par` | `src/app/par/` | партнёрская — внешние системы (TODO) |

Зона определяется первым сегментом пути (`/app/ext/...`, `/app/int/...`, `/app/par/...`). В Swoole-роутере это видно в `app-main.php`:

```php
if(!preg_match('#^/app/'.SUBSYSTEM.'/#', $path)) {
    $response->status(404, 'subsystem');
    return;
}
$path = preg_replace('#^/app/(ext|int|par)/#', '/', $path);
```

`SUBSYSTEM` задаётся при запуске контейнера (`command: php ./az4/app-main.php ext`).

`common/` — общий код, физически тот же, что и у зон, но на клиенте выбор зоны идёт по текущему URL (`api_url()` в `azlib/common.mjs`).

## Контейнеры dev-стека

`docker-compose-dev.yml` включает:

- `bun` (rspack dev-server, порт 3000 на host loopback `127.1.4.1`)
- `web` (nginx из `src/app/common/servers/web-compose.yml`)
- `ext_app` (PHP-Swoole из `src/app/ext/servers/app/app-php-compose.yml`)
- `curl` (утилитарный)
- `app_builder` (сборка приложения в `dist/`, см. `dev/compile/app-builder/`)

БД `main_db` закомментирована в dev (TODO).

## Поток HTTP-запроса

```
Browser
  │  /app/ext/...
  ▼
nginx (web)
  │  proxy_pass http://ext_app:9580  (внутри docker-сети)
  ▼
Swoole (ext_app, az4/app-main.php)
  │  parse URL → match route → invoke handler
  ▼
PHP-handler (entry.php)
  │  читает/пишет storage, отдаёт JSON
  ▼
Response JSON
```

На клиенте:

```
React component
  │  api_get / api_post
  ▼
azlib/api.mjs (encode + headers + fetch)
  │  Authorization, X-PEER, X-TS, X-SA
  ▼
fetch → /app/... → ...
```

## Главные роли модулей

- `src/azlib/*` — общие JS-утилиты клиента: API, время, IndexedDB-обёртки, шифрование по `ukey`.
- `src/web/*` — UI: `gamer/` (игра), `user/` (логин, игры), `cmn/` (общие компоненты).
- `src/app/az4/*` — ядро Swoole-роутера (`app-main.php`, `common.php`, `access.php`).
- `src/app/ext/*` — эндпоинты `ext`-зоны.
- `src/app/ext/storage/` — файловое хранилище состояний/игр.
- `src/app/ext/user/games-defaults/*.php` — дефолты конкретных игр.

## Существующие эндпоинты (краткий каталог)

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/app/ext/user/aviable-games~list` | список доступных игр |
| GET | `/app/ext/user/aviable-games~my` | мои игры (пока stub) |
| POST | `/app/ext/user/game~start` | создать игру по `game_type` |
| GET | `/app/ext/gamer/game-op~read` | прочитать состояние игры |
| POST | `/app/ext/gamer/game-op~save` | CAS-сохранение состояния (только мастер) |
| POST | `/app/ext/gamer/game-op~join` | присоединиться к игре |
| POST | `/app/ext/gamer/game-check~check` | проверка ответов + подсчёт очков |

Полные сигнатуры — в [04-protocol.md](./04-protocol.md).
