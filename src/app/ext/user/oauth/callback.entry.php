<?php

/**
 * OAuth callback
 *
 * GET /app/ext/user/oauth/callback?code=...&state=...
 * GET /app/ext/user/oauth/callback?id=...&first_name=...&hash=... (Telegram)
 *
 * Exchanges the code for tokens, fetches user info from the provider,
 * creates/finds a local user, then redirects to the frontend with auth data.
 */

define_route(function ($request, $response) {
    $code  = @$request->get['code'];
    $state = @$request->get['state'];
    $error = @$request->get['error'];

    if ($error) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode($error));
        return;
    }

    // ── verify state + read provider ─────────────────────────────────
    $storedStr = @$request->cookie['oauth_state'] ?? '';
    if (!$storedStr) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('no state cookie'));
        return;
    }
    $stored = json_decode(\az\access\decode($storedStr));
    if (!$stored) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('invalid state cookie'));
        return;
    }
    $provider = $stored->provider; // 'google' | 'yandex' | 'vk' | 'facebook' | 'telegram'
    // clean up
    $response->cookie('oauth_state', '', time() - 3600, '/');

    // ── Mock: handled by separate mock-login endpoint ───────────────
    // callback is hit after mock login form posts to mock-login~auth.
    // If we somehow land here with provider=mock, redirect to form.
    if ($provider === 'mock') {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/mock?error=' . urlencode('mock requires POST to mock-login~auth'));
        return;
    }

    // ── Telegram: данные приходят сразу (без code exchange) ─────────
    if ($provider === 'telegram') {
        $tgId        = @$request->get['id'];
        $tgHash      = @$request->get['hash'];
        $firstName   = @$request->get['first_name'] ?? '';
        $lastName    = @$request->get['last_name'] ?? '';
        $tgUsername  = @$request->get['username'] ?? '';
        $tgPhoto     = @$request->get['photo_url'] ?? '';
        $tgAuthDate  = @$request->get['auth_date'];

        if (!$tgId || !$tgHash || !$tgAuthDate) {
            $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('telegram: missing data'));
            return;
        }

        // ── verify hash ───────────────────────────────────────────────
        $checkArray = [
            'auth_date'  => $tgAuthDate,
            'first_name' => $firstName,
            'id'         => $tgId,
            'last_name'  => $lastName,
            'photo_url'  => $tgPhoto,
            'username'   => $tgUsername,
        ];
        ksort($checkArray);
        $dataCheckString = '';
        foreach ($checkArray as $k => $v) {
            if ($v !== '') {
                $dataCheckString .= $k . '=' . $v . "\n";
            }
        }
        $dataCheckString = rtrim($dataCheckString, "\n");

        $secretKey = hash('sha256', TELEGRAM_BOT_TOKEN, true);
        $computedHash = bin2hex(hash_hmac('sha256', $dataCheckString, $secretKey, true));

        if (!hash_equals($computedHash, $tgHash)) {
            $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('telegram: hash mismatch'));
            return;
        }

        // check auth_date freshness (5 min)
        if (abs(time() - (int)$tgAuthDate) > 300) {
            $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('telegram: auth expired'));
            return;
        }

        $providerId = $tgId;
        $name       = trim($firstName . ' ' . $lastName) ?: $tgUsername ?: ('tg_' . $tgId);
        $picture    = $tgPhoto;
        $login      = $name ?: $providerId;

        // ── find or create user in local storage ─────────────────────
        $ukey = base64_encode(random_bytes(32));

        // ── build Bearer token ───────────────────────────────────────
        $uinfo = json_encode([
            'login'   => $login,
            'ukey'    => $ukey,
            'picture' => $picture,
        ]);
        $sinfo = json_encode([
            'stamp' => time(),
            'peer'  => @$request->header['x-peer'] ?? '',
        ]);
        $authorization = 'Bearer: '
            . base64_encode($uinfo)
            . ':'
            . \az\access\encode($sinfo);

        $authData = base64_encode(json_encode([
            'authorization' => $authorization,
            'uinfo'         => ['login' => $login, 'ukey' => $ukey, 'picture' => $picture],
        ]));
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?auth=' . urlencode($authData));
        return;
    }

    // ── OAuth-провайдеры (code exchange) ────────────────────────────

    if (!$code) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('no code'));
        return;
    }
    if ($stored->state !== $state) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('invalid state'));
        return;
    }

    // ── exchange authorization code for tokens ───────────────────────
    $redirectUri = OAUTH_REDIRECT_URI;

    // ── detect provider from state (set by login.entry.php) ──────────
    // $provider is already read from state cookie above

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

        case 'facebook':
            $tokenUrl = 'https://graph.facebook.com/v19.0/oauth/access_token';
            // Facebook token exchange — GET, not POST
            $tokenQuery = http_build_query([
                'client_id'     => FACEBOOK_CLIENT_ID,
                'redirect_uri'  => $redirectUri,
                'client_secret' => FACEBOOK_CLIENT_SECRET,
                'code'          => $code,
            ]);
            $tokenBody = [];
            break;

        default:
            $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('unknown provider'));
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
    if ($provider === 'facebook') {
        $tokenResponse = @file_get_contents($tokenUrl . '&' . $tokenQuery, false, stream_context_create([
            'http' => ['timeout' => 10],
        ]));
    }

    if (!$tokenResponse) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('token exchange failed'));
        return;
    }

    $tokenData = json_decode($tokenResponse);
    if (!$tokenData) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('bad token response'));
        return;
    }

    // ── resolve user info (provider-specific) ───────────────────────
    $picture = '';
    switch ($provider) {
        case 'google':
            if (!@$tokenData->id_token) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('no id_token'));
                return;
            }
            $parts = explode('.', $tokenData->id_token);
            if (count($parts) < 2) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('bad id_token'));
                return;
            }
            $userInfo = json_decode(base64_decode(
                strtr($parts[1], ['-' => '+', '_' => '/'])
            ));
            $providerId = @$userInfo->sub;
            $name       = @$userInfo->name ?? '';
            $picture    = @$userInfo->picture ?? '';
            break;

        // ── Facebook: access_token → Graph API ──

        case 'facebook':
            $accessToken = @$tokenData->access_token;
            if (!$accessToken) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('no access_token'));
                return;
            }
            $graphResp = @file_get_contents(
                'https://graph.facebook.com/me?fields=id,name,picture&access_token=' . urlencode($accessToken),
                false, stream_context_create(['http' => ['timeout' => 10]])
            );
            if (!$graphResp) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('graph API failed'));
                return;
            }
            $graphData = json_decode($graphResp);
            $providerId = @$graphData->id;
            $name       = @$graphData->name ?? '';
            $picture    = @$graphData->picture->data->url ?? '';
            break;

        // ── Яндекс: access_token → Я.Почта API ──

        case 'yandex':
            $accessToken = @$tokenData->access_token;
            if (!$accessToken) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('no access_token'));
                return;
            }
            $infoResp = @file_get_contents('https://login.yandex.ru/info?format=json', false,
                stream_context_create(['http' => [
                    'header' => "Authorization: OAuth $accessToken\r\n",
                    'timeout' => 10,
                ]]
            ));
            if (!$infoResp) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('yandex API failed'));
                return;
            }
            $ydata = json_decode($infoResp);
            $providerId = @$ydata->id;
            $name       = @$ydata->real_name ?? @$ydata->display_name ?? '';
            $picture    = @$ydata->is_avatar_empty
                ? ''
                : 'https://avatars.yandex.net/get-yapic/' . urlencode($ydata->default_avatar_id ?? '') . '/islands-200';
            break;

        // ── VK: id_token (JWT) — как Google ──

        case 'vk':
            if (!@$tokenData->id_token) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('no id_token'));
                return;
            }
            $parts = explode('.', $tokenData->id_token);
            if (count($parts) < 2) {
                $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('bad id_token'));
                return;
            }
            $userInfo = json_decode(base64_decode(
                strtr($parts[1], ['-' => '+', '_' => '/'])
            ));
            $providerId = @$userInfo->sub;
            $name       = @$userInfo->name ?? '';
            $picture    = @$userInfo->picture ?? '';
            break;

        default:
            $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('unknown provider'));
            return;
    }

    $login = $name ?: $providerId;

    if (!$providerId) {
        $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?error=' . urlencode('no user info'));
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
        'login'   => $login,
        'ukey'    => $ukey,
        'picture' => $picture,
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
        'uinfo'         => ['login' => $login, 'ukey' => $ukey, 'picture' => $picture],
    ]));

    $response->redirect(TELEGRAM_OAUTH_ORIGIN . '/login/oauth/callback?auth=' . urlencode($authData));
}, __FILE__);
