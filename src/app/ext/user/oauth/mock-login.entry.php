<?php

/**
 * Mock OAuth provider (dev only).
 *
 * POST /app/ext/user/oauth/mock-login~auth
 * Body: { "loginId": "Sherlock" }
 *
 * Acceptance rule: loginId must match /^[A-Z][A-Za-z0-9_-]{0,31}$/
 *   — starts with a capital letter
 *   — then up to 31 chars: letters, digits, underscore, hyphen
 *
 * On accept: builds the same Bearer token as telegram-miniapp~auth and
 *   returns { authorization, uinfo: { login, ukey, picture } }.
 *   Fake user:
 *     id     = "mock_" + sha1(loginId)[:12]
 *     login  = loginId (as-is)
 *     name   = loginId
 *     email  = loginId@fake.org
 *     picture = ""
 *
 * On reject: throws MalformedRequest (400) with a clear message.
 *
 * Only available when IS_DEV is true. In production the endpoint still
 * loads (it's harmless) but every request fails the IS_DEV guard.
 */

define_api_route(function ($body) {
    // ── dev guard ────────────────────────────────────────────────────
    if (!IS_DEV) {
        throw new \ResourceForbidden('mock provider only available in dev');
    }

    $loginId = $body->loginId ?? '';

    if (!is_string($loginId)) {
        throw new \MalformedRequest('mock: loginId must be a string');
    }

    // trim + length check
    $loginId = trim($loginId);
    if ($loginId === '') {
        throw new \MalformedRequest('mock: loginId is empty');
    }

    // acceptance rule: starts with capital letter, then safe chars
    if (!preg_match('/^[A-Z][A-Za-z0-9_-]{0,31}$/', $loginId)) {
        throw new \MalformedRequest('mock: loginId must start with a capital letter and contain only letters, digits, underscore, hyphen (max 32 chars)');
    }

    // ── build fake user ─────────────────────────────────────────────
    $providerId = 'mock_' . substr(sha1($loginId), 0, 12);
    $login      = $loginId;
    $name       = $loginId;
    $email      = strtolower($loginId) . '@fake.org';
    $picture    = '';

    $ukey = base64_encode(random_bytes(32));

    // ── build Bearer token (same shape as telegram-miniapp~auth) ─────
    $uinfo = json_encode([
        'login'   => $login,
        'ukey'    => $ukey,
        'picture' => $picture,
    ]);
    $sinfo = json_encode([
        'stamp' => time(),
        'peer'  => '',
    ]);
    $authorization = 'Bearer: '
        . base64_encode($uinfo)
        . ':'
        . \az\access\encode($sinfo);

    // log for dev visibility
    error_log("[mock-login] accepted loginId='$loginId' providerId='$providerId' email='$email'");

    return (object)[
        'authorization' => $authorization,
        'uinfo'         => [
            'login'   => $login,
            'ukey'    => $ukey,
            'picture' => $picture,
        ],
        'mock'          => (object)[
            'id'         => $providerId,
            'email'      => $email,
            'name'       => $name,
        ],
    ];
}, __FILE__ . '~auth');
