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

    // anti-CSRF state
    $state = bin2hex(random_bytes(16));
    $response->cookie('oauth_state', \az\access\encode($state), time() + 300, '/');

    // наш callback — сам этот файл, но с путём callback
    $redirectUri = 'http://' . $request->header['host'] . '/app/ext/user/oauth/callback';

    switch ($provider) {
        case 'google':
            $url = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
                'client_id'     => GOOGLE_CLIENT_ID,
                'redirect_uri'  => $redirectUri,
                'response_type' => 'code',
                'scope'         => 'openid email profile',
                'state'         => $state,
            ]);
            break;

        // ── сюда добавятся другие провайдеры:
        //
        // case 'yandex':
        //     $url = 'https://oauth.yandex.ru/authorize?' . http_build_query([
        //         'client_id'    => YANDEX_CLIENT_ID,
        //         'redirect_uri' => $redirectUri,
        //         'response_type' => 'code',
        //         'state'        => $state,
        //     ]);
        //     break;
        //
        // case 'vk':
        //     $url = 'https://id.vk.com/authorize?' . http_build_query([
        //         'client_id'    => VK_CLIENT_ID,
        //         'redirect_uri' => $redirectUri,
        //         'response_type' => 'code',
        //         'state'        => $state,
        //         'scope'        => 'email',
        //     ]);
        //     break;
        //
        // case 'facebook':
        //     $url = 'https://www.facebook.com/v19.0/dialog/oauth?' . http_build_query([
        //         'client_id'    => FACEBOOK_CLIENT_ID,
        //         'redirect_uri' => $redirectUri,
        //         'response_type' => 'code',
        //         'state'        => $state,
        //         'scope'        => 'email,public_profile',
        //     ]);
        //     break;

        default:
            $response->status(400, 'unknown provider');
            return;
    }

    $response->header('Location', $url);
    $response->status(302);
}, __FILE__);
