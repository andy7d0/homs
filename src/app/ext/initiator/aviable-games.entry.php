<?php
const defGanes = (object)[
			'ubiystvo-v-osobyake' => (object)[
				'title' => 'Убийство в особняке',
				'info' => 'Классический детектив в викторианском особняке',
				'icon' => 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iIzNjNTZkMyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+56uv6L+UIC0rPC90ZXh0Pjwvc3ZnPg==',
			],
			'propavshiy-naslednik' => (object)[
				'title' => 'Пропавший наследник',
				'info' => 'Найдите пропавшего члена семьи',
				'icon' => 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iIzRkOTc4OCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6L+U6K+35L2NICs8L3RleHQ+PC9zdmc+',
			],
			'tayna-krasnoy-komnaty' => (object)[
				'title' => 'Тайна красной комнаты',
				'info' => 'Раскройте тайну комнаты с красными стенами',
				'icon' => 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iI2ZmNmY2NyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6ZKl5a+MICs8L3RleHQ+PC9zdmc+',
			],
			'ograblenie-banka' => (object)[
				'title' => 'Ограбление банка',
				'info' => 'Кто ограбил банк? Найдите вора',
				'icon' => 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iI2ZmN2EzNyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6LSm6LSnICswPC90ZXh0Pjwvc3ZnPg==',
			],
			'otravlenie-v-restorane' => (object)[
				'title' => 'Отравление в ресторане',
				'info' => 'Кто отравил гостей?',
				'icon' => 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iI2YxODRmYiIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+5rip6LSjICswPC90ZXh0Pjwvc3ZnPg==',
			],
			'proklyatie-mumii' => (object)[
				'title' => 'Проклятие мумии',
				'info' => 'Древнее проклятие раскрыто',
				'icon' => 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iIzU1NmZkYSIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6bG+5a+MICswPC90ZXh0Pjwvc3ZnPg==',
			],
		];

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
		if (!$game->icon) {
			$game->icon = readIcon($aviable_dir, $key);
		}
		$games->$key = $game;
	}

	if (!$games || !count((array)$games)) {
            $games = defGanes;
	}

	return $games;
}
,__FILE__ . "~list");
