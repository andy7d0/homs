# 05 — Идентификация

## Сущности

| Имя | Что это | Где живёт |
|---|---|---|
| `peerCode` | устойчивый ID браузера (32 случайных байта, base64url) | IndexedDB `keyval['ids']` |
| `windowId` | счётчик вкладок в пределах peer (1, 2, …) | там же |
| `Authorization` | токен авторизации (`Bearer: …`) | IndexedDB `keyval['login-state']` |
| `uinfo.login` | имя пользователя | там же |
| `uinfo.ukey` | CryptoKey для AES-GCM (экспортируется/импортируется как JSON-Web-Key) | там же |
| `serverTime` | смещение часов клиента относительно сервера | in-memory (`azlib/date.mjs`) |

## Инициализация peer

`initPeerAndID()` в `src/azlib/common.mjs`:

```js
loginState = await getKV('login-state', await customStore());
await updateKV('ids', codes => {
  if (!codes) codes = { peerCode: <random 32B base64url>, winId: 0 };
  ++codes.winId;
  peerCode = codes.peerCode;
  windowId = codes.winId;
  return codes;
}, await customStore());
currentBranch = await branch_from_header();  // HEAD /
```

`peerCode` одинаков во всех вкладках одного браузера. `windowId` — уникален в пределах peer.

## `getGlobalUniqueCode`

```js
{ time: toServerTime(now), inc, win: windowId, peer: peerCode }
// → "<ms>.<inc>.<win>.<peer>"
```

Используется как `version` при CAS-сохранении состояния игры. Монотонно по серверному времени.

## API-параметры (`getAPIparams`)

```js
{
  integrity: HMAC-SHA256(token, peer) || '',
  token: authorization,
  peer: peerCode
}
```

`integrity` используется для подписи `X-SA`. Сейчас сервер её не проверяет.

## Авторизация (текущее состояние)

`src/app/ext/settings.php::login` — заглушка `return true;`. `access.php::loginOnlineUser` — резолвит пользователя по токену. Реального механизма выдачи токенов пока нет.

`src/web/user/LoginPage.jsx` — UI-форма, формирует `Bearer: <token>` (сейчас `token` не приходит — `{}`):

```js
const {ukey, token} = {}
await setAuthToken({
  authorization: `Bearer: ${token}`,
  uinfo: { login, ukey }
});
```

См. [06](./06-data-and-storage.md) — `ukey` это `CryptoKey`, для AES-GCM используется в `ukeyEncode/ukeyDecode` (пока не вызываются из UI).

## Роли

`settings.php::roles($uinfo)`:

| `sysrole` | Выдаваемые роли |
|---|---|
| `admin` | admin, sysop, staff, semistaff, user |
| `sysop` | sysop, staff, semistaff, user |
| `staff` | staff, semistaff, user |
| `semistaff` | semistaff, user |
| (нет) | user |

`AUTHENTICATED_URLS = 'semistaff|staff|sysop|admin'` (см. settings.php). Т.е. простые `user` сейчас не требуют auth по этому пути, но путь `/user/...` (login и пр.) формально требует хотя бы `semistaff`. На практике пока работает без сервера (заглушка `loginOnlineUser`).

## Шифрование `ukey`

`azlib/common.mjs`:

- `ukeyEncode(data)` → JSON.stringify → AES-GCM (random 12-byte IV) → `${ivHex}~${cipherB64}`.
- `ukeyDecode(data)` → обратно.

Используется для шифрования локальных данных, привязанных к пользователю. Ключ не покидает браузер.

## Анонимные запросы

Любой путь `/app/ext/anonymous/...` — клиент НЕ шлёт `Authorization`/`X-PEER` (`api_fetch_json` определяет по `url.pathname.match(/^[/]app[/]ext[/]anonymous[/]/)`).

На сервере роутер всё равно проверит `AUTHENTICATED_URLS` если путь матчит — в этом случае будет 403 (т.к. токена нет). Поэтому анонимные пути не должны попадать под `user|semistaff|staff|sysop|admin`.

## Broadcast канал

`BroadcastChannel('bc-main')` синхронизирует между вкладками:

- `auth` — смена токена (`setAuthToken` → `broadcast('auth', ...)`).
- `master-active-game` — активная игра мастера.

`broadcast(code, data)` = вызывает локального подписчика + шлёт в канал. `broadcastOthers` — только в канал.

## Время

`azlib/date.mjs`:

- `serverTime()` — `Date.now() + offset` (offset синхронизируется из `Date` и `X-Local-Time` ответа).
- `setServerNow(dateMs, xLocalMs)` — корректирует offset.
- `toServerTime(ms)` — клиентское `Date.now()` → серверное время.
