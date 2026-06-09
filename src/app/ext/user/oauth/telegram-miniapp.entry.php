<?php

/**
 * Telegram Mini App auth endpoint
 *
 * POST /app/ext/user/oauth/telegram-miniapp
 * Body: { "initData": "query_string_from_telegram" }
 *
 * Verifies Telegram Mini App initData and returns auth token as JSON.
 * Same hash verification as the Telegram Login widget callback.
 */

define_api_route(function($body){
	$initData = $body->initData ?? '';

	if (!$initData) {
		throw new \MalformedRequest('telegram: missing initData');
	}

	// parse initData query string
	parse_str($initData, $data);

	$hash = $data['hash'] ?? '';
	$authDate = $data['auth_date'] ?? 0;
	$tgId = $data['id'] ?? '';

	if (!$hash || !$authDate || !$tgId) {
		throw new \MalformedRequest('telegram: missing hash, auth_date or id');
	}

	// ── verify hash ───────────────────────────────────────────────
	// Build data-check string: all fields except hash, sorted by key
	$checkArray = [];
	foreach ($data as $k => $v) {
		if ($k !== 'hash') {
			$checkArray[$k] = $v;
		}
	}
	ksort($checkArray);

	$dataCheckString = '';
	foreach ($checkArray as $k => $v) {
		$dataCheckString .= $k . '=' . $v . "\n";
	}
	$dataCheckString = rtrim($dataCheckString, "\n");

	$secretKey = hash('sha256', TELEGRAM_BOT_TOKEN, true);
	$computedHash = bin2hex(hash_hmac('sha256', $dataCheckString, $secretKey, true));

	if (!hash_equals($computedHash, $hash)) {
		throw new \ResourceForbidden('telegram: hash mismatch');
	}

	// check auth_date freshness (5 min)
	if (abs(time() - (int)$authDate) > 300) {
		throw new \ResourceForbidden('telegram: auth expired');
	}

	$firstName = $data['first_name'] ?? '';
	$lastName = $data['last_name'] ?? '';
	$tgUsername = $data['username'] ?? '';
	$tgPhoto = $data['photo_url'] ?? '';

	$name = trim($firstName . ' ' . $lastName) ?: $tgUsername ?: ('tg_' . $tgId);
	$login = $name ?: $tgId;

	// ── find or create user in local storage ─────────────────────
	$ukey = base64_encode(random_bytes(32));

	// ── build Bearer token ───────────────────────────────────────
	$uinfo = json_encode([
		'login'   => $login,
		'ukey'    => $ukey,
		'picture' => $tgPhoto,
	]);

	$authorization = 'Bearer: '
		. base64_encode($uinfo)
		. ':'
		. \az\access\encode(json_encode([
			'stamp' => time(),
			'peer'  => '',
		]));

	return (object)[
		'authorization' => $authorization,
		'uinfo'         => [
			'login'   => $login,
			'ukey'    => $ukey,
			'picture' => $tgPhoto,
		],
	];
}, __FILE__ . "~auth");
