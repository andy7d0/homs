# Telegram Mini App

**Документация:** https://core.telegram.org/bots/webapps

Telegram Mini App позволяет открывать приложение напрямую в Telegram, с автоматической авторизацией через данные пользователя Telegram.

---

## Настройка бота

1. В [@BotFather](https://t.me/botfather) создать бота (или выбрать существующего)
2. Отправить команду `/newapp` или `/setmenubutton`
3. Указать URL приложения, например `https://homs.teramibit.fun`
4. Бот отправляет ссылку вида `https://t.me/<bot_username>/app`

---

## Как это работает

1. Пользователь открывает `https://t.me/<bot_username>/app` в Telegram
2. Telegram открывает WebView с нашим приложением
3. В `window.Telegram.WebApp.initData` автоматически содержится строка с данными пользователя
4. Фронтенд детектирует Telegram Mini App и отправляет `initData` на сервер
5. Сервер верифицирует hash и возвращает токен авторизации

---

## Backend endpoint

```
POST /app/ext/user/oauth/telegram-miniapp~auth
Content-Type: application/json

{ "initData": "<query_string from Telegram>" }

→ 200 { "authorization": "Bearer:...", "uinfo": {...} }
→ 400 { "message": "telegram: missing initData" }
→ 403 { "message": "telegram: hash mismatch" }
```

Реализация: [`src/app/ext/user/oauth/telegram-miniapp.entry.php`](src/app/ext/user/oauth/telegram-miniapp.entry.php)

---

## Frontend

- [`src/web/user/LoginPage.jsx`](src/web/user/LoginPage.jsx) — при обнаружении Telegram Mini App автоматически запускает авторизацию; при ошибке показывает кнопку повторной попытки
- [`src/web/App.jsx`](src/web/App.jsx) — `InitIndex` также пытается авторизоваться через Telegram Mini App, если пользователь не залогинен

Логика везде одна:

```js
function isTelegramMiniApp() {
    return !!(window.Telegram?.WebApp?.initDataUnsafe);
}

async function telegramMiniAppLogin() {
    const tg = window.Telegram.WebApp;
    const initData = tg.initData;
    const resp = await fetch('/app/ext/user/oauth/telegram-miniapp~auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
    });
    if (!resp.ok) throw new Error((await resp.json()).message);
    return await resp.json();
}
```

---

## Требования

- Бот должен быть создан в [@BotFather](https://t.me/botfather)
- В `oauth-settings.php` должен быть заполнен `TELEGRAM_BOT_TOKEN`
- Домен в BotFather (`/setdomain`) должен совпадать с доменом приложения
