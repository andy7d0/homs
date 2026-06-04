# Подключение OAuth-провайдеров

## Таблица быстрого доступа

| Провайдер | Консоль | URI авторизации |
|-----------|---------|-----------------|
| Google  | https://console.cloud.google.com/apis/credentials | `https://accounts.google.com/o/oauth2/v2/auth` |
| Яндекс  | https://oauth.yandex.ru/client/new | `https://oauth.yandex.ru/authorize` |
| VK      | https://id.vk.com/about/business/go | `https://id.vk.com/authorize` |
| Facebook | https://developers.facebook.com/apps | `https://www.facebook.com/v19.0/dialog/oauth` |

---

## Redirect URI (один на всех)

```
http://<host>/app/ext/user/oauth/callback
```

где `<host>`:
- продакшен: `homs.teramibit.fun`
- dev: `localhost:3000`

---

## 1. Google

**Консоль:** https://console.cloud.google.com/apis/credentials

1. Создать проект (или выбрать существующий)
2. **OAuth consent screen** → External → добавить scope:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - Тестовые пользователи: добавить свой Google-аккаунт
3. **Credentials → Create OAuth client ID → Web application**
   - Authorized redirect URIs:
     - `http://localhost:3000/app/ext/user/oauth/callback`
     - `http://homs.teramibit.fun/app/ext/user/oauth/callback`
4. Скопировать **Client ID** и **Client secret**

**В коде:**

```php
// src/app/ext/oauth-settings.php
define('GOOGLE_CLIENT_ID',     '<Client ID>');
define('GOOGLE_CLIENT_SECRET', '<Client secret>');
```

**Проверка scope'ов:** в `login.entry.php` параметр `scope = openid email profile`.

---

## 2. Яндекс

**Консоль:** https://oauth.yandex.ru/client/new

1. **Создать приложение**
   - Платформа: **Веб-сервисы**
   - Redirect URI: `http://localhost:3000/app/ext/user/oauth/callback` и `http://homs.teramibit.fun/app/ext/user/oauth/callback`
   - Доступ к данным: `Доступ к email` + `Доступ к имени пользователя и аватару`
2. Скопировать **ID** и **Пароль** (это client_secret)

**В коде:**

```php
// src/app/ext/oauth-settings.php
define('YANDEX_CLIENT_ID',     '<ID>');
define('YANDEX_CLIENT_SECRET', '<Пароль>');
```

**Раскомментировать в entry-файлах:**

В `login.entry.php`:
```php
case 'yandex':
    $url = 'https://oauth.yandex.ru/authorize?' . http_build_query([
        'client_id'    => YANDEX_CLIENT_ID,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'state'        => $state,
    ]);
    break;
```

В `callback.entry.php`:
```php
case 'yandex':
    $tokenUrl = 'https://oauth.yandex.ru/token';
    $tokenBody = [
        'code'          => $code,
        'client_id'     => YANDEX_CLIENT_ID,
        'client_secret' => YANDEX_CLIENT_SECRET,
        'redirect_uri'  => $redirectUri,
        'grant_type'    => 'authorization_code',
    ];
    break;
```

**На фронтенде** — убрать `disabled: true` у провайдера `yandex` в `LoginPage.jsx`:

```js
{ id: 'yandex', label: 'Яндекс' },  // disabled больше не нужен
```

**Замечание:** Яндекс возвращает access_token, а не id_token. Нужно заменить парсинг id_token на вызов `GET https://login.yandex.ru/info?format=json` с заголовком `Authorization: OAuth <access_token>`. Полю `sub` соответствует `id`, полю `email` — `default_email`.

---

## 3. VK

**Консоль:** https://id.vk.com/about/business/go

1. **Создать приложение**
   - Тип: **Веб-сайт**
   - Базовая домен: `homs.teramibit.fun`
   - Доверенный redirect URL: `http://homs.teramibit.fun/app/ext/user/oauth/callback`
   - Для dev можно добавить `http://localhost:3000`
2. Скопировать **App ID** и **Защищённый ключ** (client_secret)

**В коде:**

```php
// src/app/ext/oauth-settings.php
define('VK_CLIENT_ID',     '<App ID>');
define('VK_CLIENT_SECRET', '<Защищённый ключ>');
```

**Раскомментировать в entry-файлах:**

В `login.entry.php`:
```php
case 'vk':
    $url = 'https://id.vk.com/authorize?' . http_build_query([
        'client_id'    => VK_CLIENT_ID,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'state'        => $state,
        'scope'        => 'email',
    ]);
    break;
```

В `callback.entry.php`:
```php
case 'vk':
    $tokenUrl = 'https://id.vk.com/oauth2/auth';
    $tokenBody = [
        'code'          => $code,
        'client_id'     => VK_CLIENT_ID,
        'client_secret' => VK_CLIENT_SECRET,
        'redirect_uri'  => $redirectUri,
        'grant_type'    => 'authorization_code',
    ];
    break;
```

**На фронтенде** — убрать `disabled: true` у провайдера `vk` в `LoginPage.jsx`:

```js
{ id: 'vk', label: 'VK' },  // disabled больше не нужен
```

**Замечание:** VK возвращает access_token + id_token (JWT). Парсить так же, как Google — payload id_token содержит `sub` (VK ID пользователя) и `email`.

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
4. **App Review → Make public?** — пока приложение в dev-режиме тестировать можно только с ролями в приложении. Для прода нужно пройти ревью.

**В коде:**

```php
// src/app/ext/oauth-settings.php
define('FACEBOOK_CLIENT_ID',     '<App ID>');
define('FACEBOOK_CLIENT_SECRET', '<App secret>');
```

**Раскомментировать в entry-файлах:**

В `login.entry.php`:
```php
case 'facebook':
    $url = 'https://www.facebook.com/v19.0/dialog/oauth?' . http_build_query([
        'client_id'    => FACEBOOK_CLIENT_ID,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'state'        => $state,
        'scope'        => 'email,public_profile',
    ]);
    break;
```

В `callback.entry.php` — не только case для tokenUrl, но и секция resolve user info:

```php
// token exchange
case 'facebook':
    $tokenUrl = 'https://graph.facebook.com/v19.0/oauth/access_token';
    $tokenQuery = http_build_query([
        'client_id'     => FACEBOOK_CLIENT_ID,
        'redirect_uri'  => $redirectUri,
        'client_secret' => FACEBOOK_CLIENT_SECRET,
        'code'          => $code,
    ]);
    break;

// resolve user info
case 'facebook':
    $accessToken = @$tokenData->access_token;
    $graphResp = @file_get_contents(
        'https://graph.facebook.com/me?fields=id,name,email&access_token=' . urlencode($accessToken)
    );
    $graphData = json_decode($graphResp);
    $providerId = @$graphData->id;
    $email      = @$graphData->email;
    $name       = @$graphData->name ?? '';
    break;
```

**На фронтенде** — убрать `disabled: true` у провайдера `facebook` в `LoginPage.jsx`:

```js
{ id: 'facebook', label: 'Facebook' },  // disabled больше не нужен
```

**Замечание:** Facebook token exchange — GET, не POST. В `callback.entry.php` добавлена заглушка, которая шлёт GET если POST упал. В продакшене оба case должны быть раскомментированы, а GET-путь должен быть основным для Facebook.

---

## Общие шаги после заполнения настроек

1. Вписать ключи в `src/app/ext/oauth-settings.php`
2. Для Яндекса, VK и Facebook — раскомментировать соответствующие `case` в `login.entry.php` и `callback.entry.php` (токен + resolve user info)
3. Для Яндекса и Facebook — заменить логику парсинга ответа (см. «Замечания» выше)
4. На фронтенде (`LoginPage.jsx`) — убрать `disabled: true` у добавленного провайдера
5. Перезапустить Swoole: `GET /app/ext/reload` или рестарт контейнера

## Детект провайдера в callback

В `callback.entry.php` строка `$provider = 'google'` захардкожена. При добавлении нескольких провайдеров нужно передавать имя провайдера через state или отдельную cookie.

Рекомендуется хранить в подписанной cookie имя провайдера вместе с state при инициализации:

```php
// в login.entry.php
$response->cookie('oauth_state', \az\access\encode(json_encode([
    'state'    => $state,
    'provider' => $provider,
])), time() + 300, '/');

// в callback.entry.php
$stored = json_decode(\az\access\decode($storedState));
$decodedState = $stored->state;
$provider     = $stored->provider;
```
