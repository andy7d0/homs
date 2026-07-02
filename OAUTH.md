# Подключение OAuth-провайдеров

Серверная логика всех провайдеров уже включена. Секреты **не хранятся в коде** — они задаются через переменные окружения (см. [`.env.example`](.env.example)). В dev `.env` автогенерируется при первом `runx up` (см. [`dev/scripts/compose.sh`](dev/scripts/compose.sh)).

Email ни у одного провайдера не запрашивается. Логин = ID пользователя у провайдера (`sub`/`id`).

## Quick start

1. Скопируйте [`.env.example`](.env.example) → `.env` (или `runx up` сделает это автоматически)
2. Заполните `OAUTH_*` значения для нужных провайдеров
3. `runx up` (dev) или `docker compose up` (prod)

В dev без заполненных OAuth credentials работает **Mock provider** — вход произвольным login ID, начинающимся с заглавной буквы. Подробности ниже.

---

## Redirect URI (один на всех)

```
http://<host>/app/ext/user/oauth/callback
```

`<host>` берётся из переменной окружения `OAUTH_REDIRECT_URI` (см. [.env.example](.env.example)):
- продакшен: `https://homs.teramibit.fun`
- dev: `http://localhost:3000`

---

## Таблица провайдеров

| Провайдер | Консоль | Env vars | Scope на странице согласия |
|-----------|---------|----------|----------------------------|
| Google  | https://console.cloud.google.com/apis/credentials | `OAUTH_GOOGLE_CLIENT_ID` / `OAUTH_GOOGLE_CLIENT_SECRET` | `openid profile` |
| Яндекс  | https://oauth.yandex.ru/client/new | `OAUTH_YANDEX_CLIENT_ID` / `OAUTH_YANDEX_CLIENT_SECRET` | имя + аватар |
| VK      | https://id.vk.com/about/business/go | `OAUTH_VK_CLIENT_ID` / `OAUTH_VK_CLIENT_SECRET` | — |
| Facebook | https://developers.facebook.com/apps | `OAUTH_FACEBOOK_CLIENT_ID` / `OAUTH_FACEBOOK_CLIENT_SECRET` | `public_profile` |
| Telegram | [@BotFather](https://t.me/botfather) | `OAUTH_TELEGRAM_BOT_TOKEN` / `OAUTH_TELEGRAM_BOT_ID` | (Login Widget) |
| **Mock** | (нет) | (не требуются) | dev only |

---

## Mock provider (dev only)

Специальный провайдер, доступный только в dev. Позволяет тестировать полный flow аутентификации — несколько разных пользователей, отказы входа — без регистрации в реальных OAuth-сервисах.

**Как использовать:**

1. На странице логина нажмите дверь «Mock» (видна только в dev, проверка через [`isDevServer()`](src/azlib/common.mjs))
2. Введите любой login ID, начинающийся с заглавной латинской буквы
3. Допустимы: латиница, цифры, `_`, `-`. Макс. 32 символа.
4. Нажмите «Войти»

**Примеры валидных ID:** `Sherlock`, `Dr_Watson`, `Alice-2`, `Bob`

**Примеры невалидных ID:** `sherlock` (строчная), `123` (цифра в начале), `Mr Holmes` (пробел)

**Что происходит под капотом:**

- Backend: `POST /app/ext/user/oauth/mock-login~auth` ([`mock-login.entry.php`](src/app/ext/user/oauth/mock-login.entry.php))
- Валидация: `^[A-Z][A-Za-z0-9_-]{0,31}$`
- На accept: создаётся фейковый пользователь:
  - `id` = `mock_` + `sha1(loginId)[:12]`
  - `login` / `name` = `loginId`
  - `email` = `loginId@fake.org`
  - `picture` = пусто
- Формируется Bearer-токен в том же формате, что и для реальных провайдеров
- Возвращается `setAuthToken`-совместимый JSON
- На reject: HTTP 400 с понятным сообщением

**Безопасность:**
- Эндпоинт имеет `IS_DEV` guard — в prod возвращает HTTP 403, даже если вызвать
- В login page провайдер добавляется только при `isDevServer() === true`
- Никаких внешних запросов, никаких реальных данных

**Когда полезен:**
- Разработка новых фич, требующих логина
- Демонстрация проекта без настройки OAuth
- Тестирование мультиплеера — каждый разработчик/участник заходит под своим ID
- Отладка отказов входа (невалидный ID → 400)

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

```env
OAUTH_GOOGLE_CLIENT_ID=<Client ID>
OAUTH_GOOGLE_CLIENT_SECRET=<Client secret>
```

---

## 2. Яндекс

**Консоль:** https://oauth.yandex.ru/client/new

1. **Создать приложение**
   - Платформа: **Веб-сервисы**
   - Redirect URI: `http://localhost:3000/app/ext/user/oauth/callback` и `http://homs.teramibit.fun/app/ext/user/oauth/callback`
   - Доступ к данным: `Доступ к имени пользователя и аватару`
2. Скопировать **ID** и **Пароль** (это client_secret)

```env
OAUTH_YANDEX_CLIENT_ID=<ID>
OAUTH_YANDEX_CLIENT_SECRET=<Пароль>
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

```env
OAUTH_VK_CLIENT_ID=<App ID>
OAUTH_VK_CLIENT_SECRET=<Защищённый ключ>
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

```env
OAUTH_FACEBOOK_CLIENT_ID=<App ID>
OAUTH_FACEBOOK_CLIENT_SECRET=<App secret>
```

**Нюанс:** Facebook token exchange — GET, не POST. После обмена кода сервер дёргает `GET /me?fields=id,name` Graph API. Из ответа читаются `id` (→ login) и `name`.

---

## 5. Telegram

**Документация:** https://core.telegram.org/widgets/login

1. Создать бота через [@BotFather](https://t.me/botfather), получить токен (вида `123456:ABC-DEF1234`)
2. В @BotFather ввести `/setdomain`, выбрать бота, указать домен `homs.teramibit.fun`
3. Из токена взять числовой ID (часть до двоеточия)

```env
OAUTH_TELEGRAM_BOT_TOKEN=<токен от @BotFather>
OAUTH_TELEGRAM_BOT_ID=<числовой ID бота>
```

**Нюанс:** Telegram не использует code exchange. После авторизации пользователь перенаправляется на callback с параметрами `id`, `first_name`, `last_name`, `username`, `photo_url`, `auth_date`, `hash`. Сервер верифицирует hash через HMAC-SHA256 с ключом SHA256(bot_token).

---

## 6. Telegram Mini App

См. [`TELEGRAM-MINI-APP.md`](TELEGRAM-MINI-APP.md).

---

## Управление секретами

### Где живут секреты

| Расположение | Что | Формат |
|---|---|---|
| `.env.example` в git | Шаблон со списком переменных | Без значений |
| `${WORKAREA}/.env` (dev) | Реальные значения для dev | auto-generated, `chmod 600`, gitignored |
| `/var/www/homs/.env` (prod) | Реальные значения для prod | Создаётся вручную на сервере, `chmod 600`, gitignored |
| Password manager / `pass` | Бэкап prod `.env` | Зашифрован паролем менеджера |

### Ротация

```bash
# на prod-сервере:
$EDITOR /var/www/homs/.env     # обновить нужное значение
docker compose restart ext_app
```

Никаких git-коммитов, никаких деплоев. Все активные сессии (если ротировали `HOMS_COOKIE_KEY`) инвалидируются — пользователям нужно войти заново.

### Dev — zero setup

```bash
git clone <repo>
cd homs
./dev/scripts/compose.sh up    # или runx up
```

`compose.sh` автоматически:
- создаст `workarea/.env` если его нет
- сгенерирует случайные `HOMS_COOKIE_KEY` и `HOMS_INTERNAL_KEY`
- оставит пустыми все `OAUTH_*` (для mock-провайдера)
- `chmod 600` на файл

Чтобы использовать реальный OAuth в dev — отредактируйте `workarea/.env`, заполните нужные `OAUTH_*` значения, перезапустите контейнер:

```bash
$EDITOR workarea/.env
./dev/scripts/compose.sh restart ext_app
```
