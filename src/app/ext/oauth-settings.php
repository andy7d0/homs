<?php namespace az\settings;

/* ═══════════════════════════════════════════════
   OAuth — провайдеры
   ═══════════════════════════════════════════════ */

/* Google OAuth 2.0 — https://console.cloud.google.com/apis/credentials */
define('GOOGLE_CLIENT_ID',     '330879428952-86cif28s0lo0bfksbfn33flfv73cmecv.apps.googleusercontent.com');     // ← вставить Client ID
define('GOOGLE_CLIENT_SECRET', 'REDACTED-GOOGLE-CLIENT-SECRET');     // ← вставить Client secret

/* Яндекс OAuth — https://oauth.yandex.ru/client/new */
define('YANDEX_CLIENT_ID',     '');     // ← вставить ID
define('YANDEX_CLIENT_SECRET', '');     // ← вставить пароль

/* VK ID — https://id.vk.com/about/business/go */
define('VK_CLIENT_ID',         '');     // ← вставить App ID
define('VK_CLIENT_SECRET',     '');     // ← вставить Защищённый ключ

/* Facebook — https://developers.facebook.com/apps */
define('FACEBOOK_CLIENT_ID',     '');    // ← вставить App ID
define('FACEBOOK_CLIENT_SECRET', '');    // ← вставить App secret

/* Telegram Login — https://core.telegram.org/widgets/login */
/* 1. Создать бота через @BotFather, получить токен
 * 2. В @BotFather ввести /setdomain, выбрать бота, указать домен
 * 3. BOT_ID — число из токена до двоеточия */
define('TELEGRAM_BOT_TOKEN', 'REDACTED-TELEGRAM-BOT-TOKEN');     // ← вставить токен от @BotFather
define('TELEGRAM_BOT_ID',    '8559473028');     // ← числовой ID бота
