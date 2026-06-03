# SPEC — ХОМС

Спецификации клиента (web) и сервера (app) и их взаимодействия.

## Состав

| Файл | Описание |
|---|---|
| [00-overview.md](./00-overview.md) | Общая картина: зоны, контейнеры, поток запроса |
| [01-client.md](./01-client.md) | Клиент (`src/web/`, `src/azlib/`): роутинг, API-клиент, IndexedDB, состояние |
| [02-server.md](./02-server.md) | Сервер (`src/app/`, Swoole): роутинг, auth, ошибки |
| [03-game-domain.md](./03-game-domain.md) | Игровая модель: игры, состояния, CAS, чек |
| [04-protocol.md](./04-protocol.md) | Протокол: эндпоинты, методы, заголовки, тела, кодирование |
| [05-auth-identity.md](./05-auth-identity.md) | Идентификация: peer, токен, роли, ukey |
| [06-data-and-storage.md](./06-data-and-storage.md) | Где что лежит: aviable/games/state, IndexedDB |
| [07-runtime-deployment.md](./07-runtime-deployment.md) | Дев/prod стек, порты, build, deploy |

## Соглашения

- `ext`/`int`/`par` — суффиксы зон доступности серверов (см. `00-overview.md`).
- CAS — compare-and-swap на стейте игры по `version`.
- «Анонимный» запрос — без `Authorization`/`X-PEER`, путь `/app/ext/anonymous/…`.
- Swoole-контекст корутины — основное хранилище per-request (см. `getRequestContext()`).
