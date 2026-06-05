<?php

if (!IS_DEV) {
	throw new \ResourceForbidden('Upload is disabled outside development mode');
}

define_api_route(function($key, $game){
	$aviable_dir = \az\settings\STORAGE . '/aviable';

	if (!is_dir($aviable_dir)) {
		mkdir($aviable_dir, 0777, true);
	}

	// валидация ключа
	if (!preg_match('/^[a-z][a-z0-9-]*$/', $key)) {
		throw new \MalformedRequest('Некорректный ключ игры: только латиница, цифры и дефисы');
	}

	// проверка на дубликат
	$game_file = $aviable_dir . '/' . $key . '.game.json';
	if (file_exists($game_file)) {
		throw new \ResourceForbidden('Игра с таким ключом уже существует');
	}

	// извлекаем и сохраняем иконку
	$icon_data = $game->icon_data ?? null;
	unset($game->icon_data);

	if ($icon_data) {
		if (!preg_match('/^data:image\/(svg\+xml|png|jpeg);base64,(.+)$/s', $icon_data, $m)) {
			throw new \MalformedRequest('Некорректный формат данных иконки');
		}
		$ext_map = [
			'svg+xml' => 'svg',
			'png' => 'png',
			'jpeg' => 'jpg',
		];
		$ext = $ext_map[$m[1]] ?? 'png';
		$raw = base64_decode($m[2]);
		if ($raw === false || strlen($raw) > 500 * 1024) {
			throw new \MalformedRequest('Иконка слишком большая или повреждена (макс. 500 КБ)');
		}
		$icon_path = $aviable_dir . '/' . $key . '.' . $ext;
		file_put_contents($icon_path, $raw);
	}

	file_put_contents($game_file, json_encode($game, \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES | \JSON_PRETTY_PRINT));

	return (object)[
		'success' => true,
		'key' => $key,
	];
}
,__FILE__ . "~save");
