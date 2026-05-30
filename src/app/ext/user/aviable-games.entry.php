<?php

require_once __DIR__ . '/games-defaults.php';

function readIcon($dir, $key) {
	foreach (['.svg', '.png', '.jpg'] as $ext) {
		$path = $dir . '/' . $key . $ext;
		if (file_exists($path)) {
			$mime = $ext === '.svg' ? 'image/svg+xml' : ($ext === '.png' ? 'image/png' : 'image/jpeg');
			return 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($path));
		}
	}
	return null;
}

\define_api_route(function(){
	$aviable_dir = \az\settings\STORAGE . '/aviable';
	$games = (object)[];

	$files = glob($aviable_dir . '/*.game.json');
	foreach ($files as $file) {
		$key = basename($file, '.game.json');
		$game = json_decode(file_get_contents($file));
		$game->icon = readIcon($aviable_dir, $key);
		$games->$key = $game;
	}

	if (!$games || !count((array)$games)) {
            $games = defGanes();
	}

	return $games;
}
,__FILE__ . "~list");

\define_api_route(function(){
	// stub: return user's games (empty for now)
	return (object)[];
}
,__FILE__ . "~my");
