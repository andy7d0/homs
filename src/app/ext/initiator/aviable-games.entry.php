<?php
\define_api_route(function(){
	$aviable_dir = \az\settings\STORAGE . '/aviable';
	$games = (object)[];

	$files = glob($aviable_dir . '/*.game.json');
	foreach ($files as $file) {
		$key = basename($file, '.game.json');
		$games->$key = json_decode(file_get_contents($file));
	}

	return $games;
}
,__FILE__ . "~list");