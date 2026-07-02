<?php

namespace az\settings;

/* ═══════════════════════════════════════════════════════════════
   OAuth — провайдеры
   ═══════════════════════════════════════════════════════════════

   Все секреты читаются из env vars. Файл НЕ содержит значений
   в git. Реальные значения — в .env на сервере (см. .env.example).

   В dev: .env автогенерируется dev/scripts/compose.sh, OAuth vars
          пустые → mock provider обрабатывает аутентификацию.
   В prod: /var/www/homs/.env с реальными значениями, chmod 600.
*/

/* Google OAuth 2.0 — https://console.cloud.google.com/apis/credentials
   Scope: openid profile. Redirect URI: OAUTH_REDIRECT_URI. */

define('GOOGLE_CLIENT_ID',     getenv('OAUTH_GOOGLE_CLIENT_ID') ?: '');
define('GOOGLE_CLIENT_SECRET', getenv('OAUTH_GOOGLE_CLIENT_SECRET') ?: '');

/* Яндекс OAuth — https://oauth.yandex.ru/client/new
   Платформа: Веб-сервисы. Доступ: имя + аватар. */
define('YANDEX_CLIENT_ID',     getenv('OAUTH_YANDEX_CLIENT_ID') ?: '');
define('YANDEX_CLIENT_SECRET', getenv('OAUTH_YANDEX_CLIENT_SECRET') ?: '');

/* VK ID — https://id.vk.com/about/business/go
   Тип: Веб-сайт. */
define('VK_CLIENT_ID',     getenv('OAUTH_VK_CLIENT_ID') ?: '');
define('VK_CLIENT_SECRET', getenv('OAUTH_VK_CLIENT_SECRET') ?: '');

/* Facebook — https://developers.facebook.com/apps
   Scope: public_profile. */
define('FACEBOOK_CLIENT_ID',     getenv('OAUTH_FACEBOOK_CLIENT_ID') ?: '');
define('FACEBOOK_CLIENT_SECRET', getenv('OAUTH_FACEBOOK_CLIENT_SECRET') ?: '');

/* Telegram Login — https://core.telegram.org/widgets/login
   1. Создать бота через @BotFather, получить токен
   2. /setdomain → зарегистрировать домен
   3. BOT_ID — число из токена до двоеточия */
define('TELEGRAM_BOT_TOKEN', getenv('OAUTH_TELEGRAM_BOT_TOKEN') ?: '');
define('TELEGRAM_BOT_ID',    getenv('OAUTH_TELEGRAM_BOT_ID') ?: '');

/* ─── Helper: проверка, сконфигурирован ли провайдер ───
   Используется login.entry.php / callback.entry.php / mock-login.entry.php
   для graceful degradation, если ключи не заданы. */
function oauth_provider_configured($provider): bool
{
   switch ($provider) {
      case 'google':
         return GOOGLE_CLIENT_ID !== '' && GOOGLE_CLIENT_SECRET !== '';
      case 'yandex':
         return YANDEX_CLIENT_ID !== '' && YANDEX_CLIENT_SECRET !== '';
      case 'vk':
         return VK_CLIENT_ID !== '' && VK_CLIENT_SECRET !== '';
      case 'facebook':
         return FACEBOOK_CLIENT_ID !== '' && FACEBOOK_CLIENT_SECRET !== '';
      case 'telegram':
         return TELEGRAM_BOT_TOKEN !== '' && TELEGRAM_BOT_ID !== '';
      case 'mock':
         return IS_DEV === true; // mock only in dev
      default:
         return false;
   }
}
