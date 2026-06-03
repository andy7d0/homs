# ХОМС — детективчики

Кооперативная детективная игра-расследование. Команда игроков изучает улики, сбрасывает лишние карты и отвечает на вопросы по делу. Игры описываются в Markdown-файлах.

## Стек

- **Фронт** — React 19, React Router 7, rspack 2 (SWC), Workbox (Service Worker, PWA)
- **Хранилище** — IndexedDB (`idb`, `idb-keyval`), `immer`
- **Бэк** — PHP + Swoole (контейнеры `ext`/`int`/`par`)
- **БД** — PostgreSQL
- **Линт** — oxlint
- **Орк.** — Docker Compose

## Структура

```
homs/
├── src/
│   ├── web/                # клиент (React)
│   │   ├── gamer/          # экраны игры (мастер/игрок)
│   │   ├── user/           # профиль, авторизация
│   │   ├── cmn/            # общие компоненты
│   │   └── assets/         # статика (картинки, шрифты)
│   ├── app/                # бэкенд (PHP + Swoole)
│   │   ├── ext/ int/ par/  # зоны доступности
│   │   └── common/
│   ├── azlib/              # общие JS-модули
│   ├── install.sh
│   └── docker-compose-prod.yml
├── dev/
│   ├── scripts/            # build.sh, compose.sh, db.sh, ...
│   └── compile/
├── workarea/               # рантайм-данные (сокеты, кэши, дампы)
├── dist/                   # сборка
├── rspack.config.mjs
├── docker-compose-dev.yml
├── GAME-SPEC.md            # формат описания игры
└── deploy.conf             # параметры деплоя
```

## Требования

- Docker + Docker Compose
- Bun (для запуска dev-сервера вне контейнера — опционально)
- Node.js 18+ (если запускать rspack напрямую)

## Установка

```sh
./dev/scripts/init-project.sh
```

Создаёт git-хук `post-checkout`.

## Разработка

```sh
# поднять dev-окружение (postgres, swoole, nginx, bun)
bun run up

# только frontend dev-сервер с HMR (порт 3000)
bun run dev

# линт
bun run lint
```

Дев-стек стартует через `dev/scripts/compose.sh` (обёртка над `docker compose -f docker-compose-dev.yml`).
Поддерживаются переменные окружения в `dev-conf` (например, `HOST_LOOPBACK_IP`).

## Сборка

```sh
bun run build              # фронт (rspack) + docker-сборка
bun run build -images      # дополнительно сохранит docker-образы в dist/docker-images/
bun run build -deploy      # rsync на хост из deploy.conf и удалённый install.sh
```

`deploy.conf`:

```
DEPLOY_USER=root
DEPLOY_HOST=homs.teramibit.fun
DEPLOY_DIR=/var/www/homs
```

## База данных

```sh
./dev/scripts/db.sh init    <db>     # поднять БД и залить src/dumps/<db>-server.sql
./dev/scripts/db.sh dump    <db>     # снять дамп в src/dumps/
./dev/scripts/db.sh migrate <db>     # применить define.sql
./dev/scripts/db.sh psql    <db>     # открыть psql
```

## Формат игры

Одна игра — один `.md` файл в каталоге данных, иконка (`{game_type}.svg`/`.png`/`.jpg`) рядом. Подробнее — [GAME-SPEC.md](./GAME-SPEC.md). Краткая структура:

```markdown
---
title: Убийство в особняке
info: Классический детектив в викторианском особняке
difficulty: 4
---

## Description
...

## Questions
### Q1
Какой яд нашли в пузырьке?
- Цианид
- correct: Аконит
- Мышьяк

## Cards
### Card 1 (red)
**Граф Дракула**
...
```

## Геймплей

Колода — **25 карт** улик. На линии лежат **5 карт**; каждый ход команда сбрасывает одну лишнюю (`extra`), затем приходит новая. После розыгрыша — **10 вопросов** по делу.

| Действие | Очки |
|---|---|
| Правильный ответ | +2 |
| Верно сброшена лишняя карта | +1 |
| Неверно сброшена нужная карта | −1 |

Максимум — **25 очков**. Подробнее — [GAMEPLAY.md](./src/web/GAMEPLAY.md).

## Деплой

```sh
bun run build -deploy
```

Скрипт собирает фронт, docker-образы, копирует `dist/` на хост через `rsync` и запускает удалённо `install.sh`.

## Скрипты package.json

| Скрипт | Действие |
|---|---|
| `dev` | rspack dev-сервер |
| `up` | `docker compose up` (через `dev/scripts/compose.sh`) |
| `build` | продакшен-сборка |
| `lint` | oxlint |
| `compose` | проброс в compose.sh |
| `php` | одноразовый запуск контейнера |
