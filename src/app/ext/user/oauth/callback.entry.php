<?php

/**
 * OAuth callback
 *
 * GET /app/ext/user/oauth/callback?code=...&state=...
 *
 * Exchanges the code for tokens, fetches user info from the provider,
 * creates/finds a local user, then redirects to the frontend with auth data.
 */

define_route(function ($request, $response) {
    $code  = @$request->get['code'];
    $state = @$request->get['state'];
    $error = @$request->get['error'];

    if ($error) {
        $response->redirect('/login/oauth/callback?error=' . urlencode($error));
        return;
    }
    if (!$code) {
        $response->redirect('/login/oauth/callback?error=' . urlencode('no code'));
        return;
    }

    // ── verify state ──────────────────────────────────────────────────
    $storedState = @$request->cookie['oauth_state'] ?? '';
    if (!$storedState) {
        $response->redirect('/login/oauth/callback?error=' . urlencode('no state cookie'));
        return;
    }
    $decodedState = \az\access\decode($storedState);
    if ($decodedState !== $state) {
        $response->redirect('/login/oauth/callback?error=' . urlencode('invalid state'));
        return;
    }
    // clean up
    $response->cookie('oauth_state', '', time() - 3600, '/');

    // ── exchange authorization code for tokens ───────────────────────
    $redirectUri = 'http://' . $request->header['host'] . '/app/ext/user/oauth/callback';

    // ── detect provider from state or redirect_uri (simplified) ──────
    // in production you'd store the provider name alongside the state
    $provider = 'google'; // FIXME: detect from session

    $tokenQuery = ''; // used by Facebook (GET-based token exchange)

    switch ($provider) {
        case 'google':
            $tokenUrl = 'https://oauth2.googleapis.com/token';
            $tokenBody = [
                'code'          => $code,
                'client_id'     => GOOGLE_CLIENT_ID,
                'client_secret' => GOOGLE_CLIENT_SECRET,
                'redirect_uri'  => $redirectUri,
                'grant_type'    => 'authorization_code',
            ];
            break;

        // ── другие провайдеры ──
        //
        // case 'yandex':
        //     $tokenUrl = 'https://oauth.yandex.ru/token';
        //     $tokenBody = [
        //         'code'          => $code,
        //         'client_id'     => YANDEX_CLIENT_ID,
        //         'client_secret' => YANDEX_CLIENT_SECRET,
        //         'redirect_uri'  => $redirectUri,
        //         'grant_type'    => 'authorization_code',
        //     ];
        //     break;
        //
        // case 'vk':
        //     $tokenUrl = 'https://id.vk.com/oauth2/auth';
        //     $tokenBody = [
        //         'code'          => $code,
        //         'client_id'     => VK_CLIENT_ID,
        //         'client_secret' => VK_CLIENT_SECRET,
        //         'redirect_uri'  => $redirectUri,
        //         'grant_type'    => 'authorization_code',
        //     ];
        //
        // case 'facebook':
        //     $tokenUrl = 'https://graph.facebook.com/v19.0/oauth/access_token';
        //     // Facebook token exchange — GET, not POST
        //     $tokenQuery = http_build_query([
        //         'client_id'     => FACEBOOK_CLIENT_ID,
        //         'redirect_uri'  => $redirectUri,
        //         'client_secret' => FACEBOOK_CLIENT_SECRET,
        //         'code'          => $code,
        //     ]);
        //     break;

        default:
            $response->redirect('/login/oauth/callback?error=' . urlencode('unknown provider'));
            return;
    }

    // ── exchange code for token ─────────────────────────────────────
    $tokenResponse = @file_get_contents($tokenUrl, false, stream_context_create([
        'http' => [
            'method'  => 'POST',
            'header'  => "Content-Type: application/x-www-form-urlencoded\r\n",
            'content' => http_build_query($tokenBody ?? []),
            'timeout' => 10,
        ],
    ]));

    // Facebook token exchange is via GET (query in URL)
    // if ($provider === 'facebook' && !$tokenResponse) {
    //     $tokenResponse = @file_get_contents($tokenUrl . '&' . $tokenQuery, false, stream_context_create([
    //         'http' => ['timeout' => 10],
    //     ]));
    // }

    if (!$tokenResponse) {
        $response->redirect('/login/oauth/callback?error=' . urlencode('token exchange failed'));
        return;
    }

    $tokenData = json_decode($tokenResponse);
    if (!$tokenData) {
        $response->redirect('/login/oauth/callback?error=' . urlencode('bad token response'));
        return;
    }

    // ── resolve user info (provider-specific) ───────────────────────
    switch ($provider) {
        case 'google':
            if (!@$tokenData->id_token) {
                $response->redirect('/login/oauth/callback?error=' . urlencode('no id_token'));
                return;
            }
            $parts = explode('.', $tokenData->id_token);
            if (count($parts) < 2) {
                $response->redirect('/login/oauth/callback?error=' . urlencode('bad id_token'));
                return;
            }
            $userInfo = json_decode(base64_decode(
                strtr($parts[1], ['-' => '+', '_' => '/'])
            ));
            $providerId = @$userInfo->sub;
            $email      = @$userInfo->email;
            $name       = @$userInfo->name ?? '';
            break;

        // ── Facebook: access_token → Graph API ──
        //
        // case 'facebook':
        //     $accessToken = @$tokenData->access_token;
        //     if (!$accessToken) {
        //         $response->redirect('/login/oauth/callback?error=' . urlencode('no access_token'));
        //         return;
        //     }
        //     $graphResp = @file_get_contents(
        //         'https://graph.facebook.com/me?fields=id,name,email&access_token=' . urlencode($accessToken),
        //         false, stream_context_create(['http' => ['timeout' => 10]])
        //     );
        //     if (!$graphResp) {
        //         $response->redirect('/login/oauth/callback?error=' . urlencode('graph API failed'));
        //         return;
        //     }
        //     $graphData = json_decode($graphResp);
        //     $providerId = @$graphData->id;
        //     $email      = @$graphData->email;
        //     $name       = @$graphData->name ?? '';
        //     break;

        // ── Яндекс: access_token → Я.Почта API ──
        //
        // case 'yandex':
        //     $accessToken = @$tokenData->access_token;
        //     if (!$accessToken) {
        //         $response->redirect('/login/oauth/callback?error=' . urlencode('no access_token'));
        //         return;
        //     }
        //     $infoResp = @file_get_contents('https://login.yandex.ru/info?format=json', false,
        //         stream_context_create(['http' => [
        //             'header' => "Authorization: OAuth $accessToken\r\n",
        //             'timeout' => 10,
        //         ]]
        //     ));
        //     if (!$infoResp) {
        //         $response->redirect('/login/oauth/callback?error=' . urlencode('yandex API failed'));
        //         return;
        //     }
        //     $ydata = json_decode($infoResp);
        //     $providerId = @$ydata->id;
        //     $email      = @$ydata->default_email;
        //     $name       = @$ydata->real_name ?? @$ydata->display_name ?? '';
        //     break;

        // ── VK: id_token (JWT) — как Google ──
        //
        // case 'vk':
        //     if (!@$tokenData->id_token) {
        //         $response->redirect('/login/oauth/callback?error=' . urlencode('no id_token'));
        //         return;
        //     }
        //     $parts = explode('.', $tokenData->id_token);
        //     if (count($parts) < 2) {
        //         $response->redirect('/login/oauth/callback?error=' . urlencode('bad id_token'));
        //         return;
        //     }
        //     $userInfo = json_decode(base64_decode(
        //         strtr($parts[1], ['-' => '+', '_' => '/'])
        //     ));
        //     $providerId = @$userInfo->sub;
        //     $email      = @$userInfo->email;
        //     $name       = @$userInfo->name ?? '';
        //     break;

        default:
            $response->redirect('/login/oauth/callback?error=' . urlencode('unknown provider'));
            return;
    }

    $login = $email ? explode('@', $email)[0] : $providerId;

    if (!$providerId || !$email) {
        $response->redirect('/login/oauth/callback?error=' . urlencode('no user info'));
        return;
    }

    // ── find or create user in local storage ─────────────────────────
    // TODO: lookup $googleId in your DB (file / SQL / etc.)
    //       if not found — create a user record
    //       for now we just generate a transient ukey

    $ukey = base64_encode(random_bytes(32));

    // ── build Bearer token matching the existing format ──────────────
    //   Bearer: base64(json_uinfo):encrypted(json_sinfo)
    $uinfo = json_encode([
        'login' => $login,
        'ukey'  => $ukey,
    ]);
    $sinfo = json_encode([
        'stamp' => time(),
        'peer'  => @$request->header['x-peer'] ?? '',
    ]);
    $authorization = 'Bearer: '
        . base64_encode($uinfo)
        . ':'
        . \az\access\encode($sinfo);

    // ── redirect to frontend with auth data ──────────────────────────
    $authData = base64_encode(json_encode([
        'authorization' => $authorization,
        'uinfo'         => ['login' => $login, 'ukey' => $ukey],
    ]));

    $response->redirect('/login/oauth/callback?auth=' . urlencode($authData));
}, __FILE__);
