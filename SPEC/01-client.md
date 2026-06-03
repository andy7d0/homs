# 01 — Клиент (web)

Исходники: `src/web/`, `src/azlib/`. Сборка: rspack 2 + SWC (`rspack.config.mjs`).

## Точка входа

`src/web/main.jsx`:

1. Импортирует `azlib/globals.mjs`, `azlib/helpers.mjs`, `azlib/date.mjs` — глобальные полифиллы/хелперы.
2. Регистрирует Service Worker через Workbox (`sw.js` сгенерирован `InjectManifest`).
3. `initPeerAndID()` — инициализация `peerCode` (32 случайных байта, base64url) и `windowId` в IndexedDB-сторе `ids` (через `idb-keyval`).
4. Сохраняет `window.initialHash` (фрагмент URL, не теряется при редиректе в dev-сервере).
5. Если открыли корень с query — редиректит на `?…` (только для dev — rspack `setupMiddlewares`).
6. Рендерит `<App>` в `<StrictMode>` обёрнутый `<GlobalModals>`.

## Роутинг (React Router 7)

`src/web/App.jsx`:

```
/                    → InitIndex  (splash, кнопки: Игры / Вход / Создать профиль)
/g/:b                → SpashPage  (видео-заставка)
/g/:b/go             → GamePage   (игра)
/*                   → InitLayout → InitPage (user/*)
```

`InitPage` (`src/web/user/user-page.jsx`) даёт саб-роуты:

```
/login
/register
/register/:link
/aviable
/aviable/:id
```

`InitLayout` (в `App.jsx`) — обёртка с контекстом: `auth`, `games`, `myGames`, `activeGame`. Авторизованного пользователя встречает список «ваших игр» (по `myGames`). Гостя — splash-меню.

## Хранилища (IndexedDB)

Имя БД: `${prefix||''}/${branch}.app`, версия 1. Сторы:

- `keyval` — основной KV (`login-state`, `ids`, `master-active-game`).
- `keygen` — автоинкремент (TODO).

`DB(prefix)` в `azlib/common.mjs`. `customStore(prefix)` — обёртка, возвращает функцию `(txMode, callback) => callback(store)`.

`prefix` = `loginState?.uinfo?.login ?? ''` (через `userStore()`), то есть личное состояние пользователя отделено от общего.

`branch` — `getCurrentBranch()`: `'debug' | 'production' | currentBranch`. `currentBranch` берётся из заголовка `Req-Magic-Switch` ответа на `HEAD /`.

### Ключи

| Ключ | Где | Смысл |
|---|---|---|
| `login-state` | `customStore()` | `{ authorization, uinfo: { login, ukey } }` (см. [05](./05-auth-identity.md)) |
| `ids` | `customStore()` | `{ peerCode, winId }` — локальный peer |
| `master-active-game` | `customStore()` | `{ gameId, gameType, savedAt }` — последняя незакрытая игра мастера |

## API-клиент

`src/azlib/api.mjs`:

- Шаблонные литералы: `` API.GET`/path/file.entry.php` `` → вызов `GET /app/.../file.entry.php~get`.
- `JsonToParams(obj)` + `encodeValue(v)` — компактное URL-кодирование для GET (см. [04](./04-protocol.md)).
- `api_fetch_json(url, values, params)`:
  - Подмешивает `Authorization`, `X-PEER`, `X-TS` из `getAPIparams()`.
  - Если URL начинается с `/app/ext/anonymous/` — заголовки auth не отправляются.
  - GET/HEAD: значения сериализуются в query-string + подпись `X-SA = HMAC-SHA256(value, ts+':'+integrity)`.
  - Иначе: `JSON.stringify(values)` в body + `X-SA` по телу.
  - Возвращает `Response`. Сериализует запросы через цепочку `seqPromise` (чтобы не упираться в race-condition на `Date`).
- `setServerNow(dateHeader, xLocalTime)` — синхронизация серверного времени (см. `azlib/date.mjs`).
- Если ответ содержит `Authorization` — обновляет токен (`setAuthToken`).

`api_get/api_post/api_put/api_patch/api_delete` — тонкие обёртки.

## Состояние клиента

### Аутентификация

`getLoggedState()` возвращает in-memory копию. `setAuthToken(auth)` — запись/удаление в `keyval['login-state']` + `broadcast('auth', auth)`.

Подписки через `subscribe(code, fn)` / `broadcast(code, data)` + `BroadcastChannel('bc-main')` (между вкладками одного peer).

### Активная игра мастера

`src/web/user/masterGameStore.mjs`:

- `setMasterActiveGame(gameId, gameType)` сохраняет в `keyval['master-active-game']` и публикует событие.
- `getMasterActiveGame()` читает.
- `clearMasterActiveGame()` удаляет.

Баннер `ActiveGameBanner.jsx` слушает событие и предлагает вернуться/закрыть дело.

## Экраны

### InitIndex
Главное меню: кнопки на `/aviable`, `/login`, `/register`. Фон — `london.jpg`, шрифты Cinzel/Cormorant Garamond/Libre Baskerville.

### AviablePage (`aviable.jsx`)
Сетка «папок дел» с иконкой, заголовком, инфо, сложностью. Каждая карточка имеет детерминированный рандомный сдвиг/поворот. Hover — выпрямляется. `Link` ведёт на `/aviable/:id`.

### GameCard (`GameCard.jsx`)
Описание игры + кнопки «Играть» (старт) / «К списку». По клику «Играть» — `POST /app/ext/user/game~start` с `game_type`, получаем `game_id`, редирект `/g/:gameId`.

### SpashPage (`splash.jsx`)
Видео-заставка, «Play» → моргание → outro-видео → `navigate('/g/:b/go')`.

### GamePage (`game.jsx`)
Жизненный цикл игры, см. [03](./03-game-domain.md). Управляет:
- `loading`, `late`, `gameData`.
- CAS-цикл: `mutateWithCAS(route, buildNewState, startFrom)`.
- Периодический poll (2 c) `game-op~read`.
- `step_back` через `window.step_back` (откат к предыдущему state из локальной истории, до 50 шагов).
- Сохранение/очистка `master-active-game` в IndexedDB.

### GamePlay (`GamePlay.jsx`)
Фазы `investigation` и `done`:

- `investigation`: «линия» из 5 карт, остальные в `deck`. Игрок тапает карту → модалка. «Сбросить» → анимация перелёта (`flyingCards`) с измерением rect-ов DOM, после `onFlyEnd` вызывается `onCommitTrash(index)`. На сервере это CAS-`game-op~save` с перераздачей: убранная карта в `trash`, остальные в `table`, первые 5 из `deck` → в `line`, остаток → в `deck`.
- `done`: рейтинг, очки, модалка «Ответы», модалка «А на самом деле…» (revelation).

### Questions (`Questions.jsx`)
Фаза `answering`: 10 вопросов, по одному экрану, навигация prev/next, dots-прогресс, ответы сохраняются в стейт (`onAnswer`), на финальном — `onFinish` (отправляет ответы в `game-check~check` и пишет результат в `game-op~save` со стейтом `done`).

### WaitingRoom (`WaitingRoom.jsx`)
Список игроков, мастер видит кнопки «Копировать ссылку» и «Все в сборе» (старт дела).

### LateScreen, CardModal, playersPopup, rules, case
Сопутствующие компоненты для «опоздавших» игроков, модалок карт, попапа игроков, правил, иконки дела.

## BroadcastChannel

`bc-main` — канал между вкладками одного браузера. Сейчас используется для:
- `auth` (смена токена).
- `master-active-game` (синхронизация активной игры между вкладками).

## Service Worker

`InjectManifest` (workbox-rspack-plugin) собирает `sw.js` из `src/web/sw.js`. На клиенте — Workbox runtime (`new Workbox('/sw.js')`). При `waiting` — `messageSkipWaiting()` (форсированное обновление, см. `main.jsx`).

## Сборка

- `rspack build` (через `dev/scripts/build.sh`).
- CSS — нативный CSS (rspack `experiments.css: true`).
- `.md` — `asset/source` (импортируется как строка).
- `.svg` — через `@svgr/webpack` (React-компонент), `?url` → URL.
- `.woff2` — в `static/fonts/`.
- Видео/изображения — `asset/resource` / `asset`.
- Шрифты — `@fontsource/*` (CSS-импорты).

## Поток пользователя (user flow)

1. Открыть `/` → splash (`InitIndex`).
2. `/aviable` — список игр.
3. `/aviable/:id` — карточка, «Играть» → `POST /app/ext/user/game~start` → `gameId`.
4. `/g/:gameId` — splash-видео.
5. `/g/:gameId/go` — игра (GamePage):
   - Если `state=waiting` и `alreadyIn=false` — попытка `join` через CAS.
   - Если `state≠waiting` и не в `players` — `LateScreen`.
   - Иначе рендер по `state`.
6. Мастер жмёт «Все в сборе» → `state=description` → «Взять дело» → `state=investigation` → сбросы → «К вопросам» → `state=answering` → `onFinish` → `state=done` с результатом.
7. `onNavigate('/')` — на главную.
