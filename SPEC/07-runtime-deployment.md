# 07 — Runtime и деплой

## Dev-стек

`docker-compose-dev.yml` (включаемые compose-файлы):

| Сервис | Источник | Порт (host) | Назначение |
|---|---|---|---|
| `bun` | image `oven/bun:1.3-alpine` | `127.1.4.1:3000` | rspack dev-сервер (HMR) |
| `web` | `src/app/common/servers/web-compose.yml` | через `app_builder`/`bun` | nginx, отдаёт web + проксирует `/app/*` на `ext_app:9580` |
| `ext_app` | `src/app/ext/servers/app/app-php-compose.yml` | internal:9580 | PHP-Swoole (`SUBSYSTEM=ext`) |
| `app_builder` | `dev/compile/app-builder/app-builder-compose.yml` | — | собирает `dist/app` из `src/app` |
| `curl` | `alpine/curl` | — | утилитарный |

БД `main_db` закомментирована (TODO).

### Команды

Глобального `bun` нет. Пакетные команды выполняются внутри dev-контейнера `bun` через [`dev/scripts/bun.sh`](../../dev/scripts/bun.sh). Равнозначные вызовы через `runx` (глобальный скрипт, ставится [`init-project.sh`](../../dev/scripts/init-project.sh)):

```sh
# init: создаёт .git/hooks/post-checkout и ставит runx в ~/.local/bin
./dev/scripts/init-project.sh

# поднять весь стек
./dev/scripts/bun.sh up            # = ./dev/scripts/compose.sh up
                                   # (= docker compose -f docker-compose-dev.yml up)
runx up                            # после init-project.sh

# dev-фронт с HMR
./dev/scripts/bun.sh dev           # = rspack dev (внутри контейнера bun)
runx dev

# одноразовый запуск в контейнере ext_app
./dev/scripts/php.sh               # = ./dev/scripts/compose.sh run --remove-orphans ...
runx php

# линт
./dev/scripts/bun.sh lint          # = oxlint
runx lint
```

### Compose-обёртка

`dev/scripts/compose.sh`:

- Экспортирует `S_UID`/`S_GID`/`S_ZONE` (= basename `$PWD`).
- Если есть `./dev-conf` — `DIST=./dist`, `WORKAREA=./workarea`; иначе — `DIST=.`, `WORKAREA=../workarea`.
- Создаёт:
  - `${WORKAREA}/sockets/{web,app,main_db}`
  - `${WORKAREA}/migration/dumps`
  - `${WORKAREA}/cache/{ext,int,par}`
  - `${WORKAREA}/modules/{ext,int,par}`
  - `${WORKAREA}/data/{games,state,aviable}`
- При `SRC_OR_DIST=./src` создаёт `dist/...` (dev-режим).
- Выбирает `docker-compose-prod.yml` если есть, иначе `docker-compose-dev.yml`.

## Прод

`src/docker-compose-prod.yml` (TODO — структура не дописана, см. [07-план](#todo)).

`src/install.sh` — продакшен-установщик (TODO).

## Сборка

`./dev/scripts/bun.sh build` = `./dev/scripts/build.sh`:

1. `rspack build` → `dist/web/`.
2. `docker compose run --rm app_builder ./build.sh` → собирает PHP-приложение → `dist/app/`.
3. Копирует `compose.sh`, `install.sh`, `docker-compose-prod.yml` в `dist/`.
4. Флаги:
   - `-images` → `docker save` всех образов в `dist/docker-images/all.tar`.
   - `-deploy` → rsync на хост из `deploy.conf` + запуск `install.sh` по ssh.

`deploy.conf`:

```
DEPLOY_USER=root
DEPLOY_HOST=homs.teramibit.fun
DEPLOY_DIR=/var/www/homs
```

## Серверные настройки (settings.php)

| Константа | Значение | Смысл |
|---|---|---|
| `SERVER_PORT` | 9580 | HTTP-порт Swoole |
| `MAX_COROUTINE` | 3000 | per-worker |
| `WORKER_NUM` | 2 (TODO) | воркеры |
| `MAX_CONNECTION` | 1000 (TODO) | соединений |
| `PACKAGE_MAX_LENGTH` | 10 000 000 | макс. размер пакета |
| `MAX_WAIT_TIME` | 0.1 | dev — короткое ожидание |
| `ADMIN_SERVER` | 0.0.0.0:9582 | Swoole admin |
| `MAX_CONCURRENCY` | 1 000 000 | глобально |
| `WORKER_MAX_CONCURRENCY` | 10 000 | per-worker |
| `AUTHENTICATED_URLS` | `semistaff\|staff\|sysop\|admin` | regex-префикс пути |
| `AUTH_TTL` | 5 мин | (план) TTL токена |
| `COOKIE_KEY` | (рандом) | (план) |
| `INTERNAL_KEY` | (рандом) | для `/internal/...` |
| `STORAGE` | `/var/homs` | корень данных |
| `STORAGE_PS` | `/var/homs_ps` | (план) |
| `GLOBAL_PRIV` | `''` | (план) |

## nginx

`src/app/common/servers/web-compose.yml` — конфиг не показан полностью, но:

- В dev: `bun:3000` отдаёт web, проксирует `/app/*` на `ext_app:9580` (внутри docker-сети).
- В dev rspack-dev-server имеет `proxy: [{ context: ['/app'], target: 'http://web:9980' }]` (см. `rspack.config.mjs`).

## Volumes

В dev:
- `.:/app` (bun), `${WORKAREA}/data:/var/homs` (ext_app).
- `${WORKAREA}/sockets/...` — Unix-сокеты.
- `${WORKAREA}/cache/...` и `modules/...` — кэши/модули приложения.

В прод:
- `dist/app:/dist/app` (read-only код), `/var/homs` (данные).

## runx

[`dev/scripts/init-project.sh`](../../dev/scripts/init-project.sh) копирует [`dev/scripts/runx.sh`](../../dev/scripts/runx.sh) в `~/.local/bin/runx`. Скрипт поднимается по дереву каталогов до корня проекта (где есть `package.json` + `dev/scripts`) и вызывает `dev/scripts/<cmd>.sh`. Таким образом, из любой подпапки проекта работают:

```sh
runx up
runx dev
runx build
runx lint
runx php
runx db init main
```

## TODO

- Дописать `src/docker-compose-prod.yml` (структура зон, репликация).
- Реальная auth (loginOnlineUser, выдача токенов, ukey).
- `x-sa` проверка на сервере.
- Подключение PostgreSQL (main_db, миграции, дампы через `dev/scripts/db.sh`).
- Поднять `int`/`par` зоны.
- CI/CD: перенести в `compose.sh run` только нужные контейнеры, тесты oxlint в `./dev/scripts/bun.sh lint` / `runx lint`.
- Иконки `homs-gem.svg`, `homs.svg` и пр. — лежат в `src/web/assets/`, бандлятся rspack.
