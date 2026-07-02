<?php

/**
 * OAuth login initiation
 *
 * GET /app/ext/user/oauth/login?provider=google
 *
 * Redirects to the OAuth provider's consent page.
 */

define_route(function ($request, $response) {
    $provider = @$request->get['provider'] ?? 'google';

    // anti-CSRF state + сохраняем имя провайдера для callback
    $state = bin2hex(random_bytes(16));
    $response->cookie('oauth_state', \az\access\encode(json_encode([
        'state'    => $state,
        'provider' => $provider,
    ])), time() + 300, '/');

    // mock provider: redirect to frontend mock login form (no external OAuth)
    if ($provider === 'mock') {
        if (!\az\settings\oauth_provider_configured('mock')) {
            $response->status(403, 'mock provider not available');
            return;
        }
        $response->header('Location', TELEGRAM_OAUTH_ORIGIN . '/login/mock');
        $response->status(302);
        return;
    }

    // verify provider is configured before redirecting
    if (!\az\settings\oauth_provider_configured($provider)) {
        $response->status(403, 'oauth provider not configured: ' . $provider);
        return;
    }

    $redirectUri = OAUTH_REDIRECT_URI;

    switch ($provider) {
        case 'google':
            $url = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
                'client_id'     => GOOGLE_CLIENT_ID,
                'redirect_uri'  => $redirectUri,
                'response_type' => 'code',
                'scope'         => 'openid profile',
                'state'         => $state,
            ]);
            break;

        case 'yandex':
            $url = 'https://oauth.yandex.ru/authorize?' . http_build_query([
                'client_id'    => YANDEX_CLIENT_ID,
                'redirect_uri' => $redirectUri,
                'response_type' => 'code',
                'state'        => $state,
            ]);
            break;

        case 'vk':
            $url = 'https://id.vk.com/authorize?' . http_build_query([
                'client_id'    => VK_CLIENT_ID,
                'redirect_uri' => $redirectUri,
                'response_type' => 'code',
                'state'        => $state,
            ]);
            break;

        case 'facebook':
            $url = 'https://www.facebook.com/v19.0/dialog/oauth?' . http_build_query([
                'client_id'    => FACEBOOK_CLIENT_ID,
                'redirect_uri' => $redirectUri,
                'response_type' => 'code',
                'state'        => $state,
                'scope'        => 'public_profile',
            ]);
            break;

        case 'telegram':
            $origin = TELEGRAM_OAUTH_ORIGIN;
            $url = 'https://oauth.telegram.org/auth?' . http_build_query([
                'bot_id'       => TELEGRAM_BOT_ID,
                'origin'       => $origin,
                'redirect_uri' => $redirectUri,
            ]);
            break;

        default:
            $response->status(400, 'unknown provider');
            return;
    }

    $response->header('Location', $url);
    $response->status(302);
}, __FILE__);
