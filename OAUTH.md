# Подключение OAuth-провайдеров

Серверная логика всех провайдеров уже включена. Для работы нужно только:
1. Зарегистрировать приложение в консоли провайдера
2. Вписать ключи в `src/app/ext/oauth-settings.php`
3. Перезапустить Swoole

Email ни у одного провайдера не запрашивается. Логин = ID пользователя у провайдера (`sub`/`id`).

---

## Redirect URI (один на всех)

```
http://<host>/app/ext/user/oauth/callback
```

где `<host>`:
- продакшен: `homs.teramibit.fun`
- dev: `localhost:3000`

---

## Таблица провайдеров

| Провайдер | Консоль | Scope на странице согласия |
|-----------|---------|----------------------------|
| Google  | https://console.cloud.google.com/apis/credentials | `openid profile` |
| Яндекс  | https://oauth.yandex.ru/client/new | имя + аватар |
| VK      | https://id.vk.com/about/business/go | — |
| Facebook | https://developers.facebook.com/apps | `public_profile` |

---

## 1. Google

**Консоль:** https://console.cloud.google.com/apis/credentials

1. Создать проект
2. **OAuth consent screen** → External → scope `openid profile`
3. **Credentials → Create OAuth client ID → Web application**
   - Authorized redirect URIs:
     - `http://localhost:3000/app/ext/user/oauth/callback`
     - `http://homs.teramibit.fun/app/ext/user/oauth/callback`
4. Скопировать **Client ID** и **Client secret**

```php
// src/app/ext/oauth-settings.php
define('GOOGLE_CLIENT_ID',     '<Client ID>');
define('GOOGLE_CLIENT_SECRET', '<Client secret>');
```

---

## 2. Яндекс

**Консоль:** https://oauth.yandex.ru/client/new

1. **Создать приложение**
   - Платформа: **Веб-сервисы**
   - Redirect URI: `http://localhost:3000/app/ext/user/oauth/callback` и `http://homs.teramibit.fun/app/ext/user/oauth/callback`
   - Доступ к данным: `Доступ к имени пользователя и аватару`
2. Скопировать **ID** и **Пароль** (это client_secret)

```php
// src/app/ext/oauth-settings.php
define('YANDEX_CLIENT_ID',     '<ID>');
define('YANDEX_CLIENT_SECRET', '<Пароль>');
```

**Нюанс:** Яндекс не возвращает id_token. После обмена кода сервер шлёт GET на `https://login.yandex.ru/info?format=json` с заголовком `Authorization: OAuth <access_token>`. Из ответа читаются поля `id` (→ login) и `real_name`/`display_name` (→ display name).

---

## 3. VK

**Консоль:** https://id.vk.com/about/business/go

1. **Создать приложение**
   - Тип: **Веб-сайт**
   - Базовая домен: `homs.teramibit.fun`
   - Доверенный redirect URL: `http://homs.teramibit.fun/app/ext/user/oauth/callback`
   - Для dev можно добавить `http://localhost:3000`
2. Скопировать **App ID** и **Защищённый ключ** (client_secret)

```php
// src/app/ext/oauth-settings.php
define('VK_CLIENT_ID',     '<App ID>');
define('VK_CLIENT_SECRET', '<Защищённый ключ>');
```

**Нюанс:** VK возвращает id_token (JWT). Парсится так же, как Google — из payload читается `sub` (→ login) и `name`.

---

## 4. Facebook

**Консоль:** https://developers.facebook.com/apps

1. **Создать приложение**
   - Тип: **Authenticate and request data from users with Facebook Login**
2. **Dashboard → App ID** и **App secret**
3. **Facebook Login → Settings**
   - Valid OAuth Redirect URIs:
     - `http://localhost:3000/app/ext/user/oauth/callback`
     - `http://homs.teramibit.fun/app/ext/user/oauth/callback`
4. **App Review** — пока приложение в dev-режиме, тестировать можно только пользователей с ролью в приложении. Для прода нужно пройти ревью.

```php
// src/app/ext/oauth-settings.php
define('FACEBOOK_CLIENT_ID',     '<App ID>');
define('FACEBOOK_CLIENT_SECRET', '<App secret>');
```

**Нюанс:** Facebook token exchange — GET, не POST. После обмена кода сервер дёргает `GET /me?fields=id,name` Graph API. Из ответа читаются `id` (→ login) и `name`.

---

## 5. Telegram

**Документация:** https://core.telegram.org/widgets/login

1. Создать бота через [@BotFather](https://t.me/botfather), получить токен (вида `123456:ABC-DEF1234`)
2. В @BotFather ввести `/setdomain`, выбрать бота, указать домен `homs.teramibit.fun`
3. Из токена взять числовой ID (часть до двоеточия)

```php
// src/app/ext/oauth-settings.php
define('TELEGRAM_BOT_TOKEN', '<токен от @BotFather>');
define('TELEGRAM_BOT_ID',    '<числовой ID бота>');
```

**Нюанс:** Telegram не использует code exchange. После авторизации пользователь перенаправляется на callback с параметрами `id`, `first_name`, `last_name`, `username`, `photo_url`, `auth_date`, `hash`. Сервер верифицирует hash через HMAC-SHA256 с ключом SHA256(bot_token).

---

## 6. Telegram Mini App

См. [`TELEGRAM-MINI-APP.md`](TELEGRAM-MINI-APP.md).

---

## Быстрый старт

```bash
# 1. Заполнить ключи
$EDITOR src/app/ext/oauth-settings.php

# 2. Перезапустить Swoole
curl http://localhost:9580/app/ext/reload
# или рестарт контейнера docker-compose restart app
```

Если провайдер не нужен — оставить его Client ID пустым. Он будет падать с ошибкой при попытке входа через него, не влияя на остальных.
