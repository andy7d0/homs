<?php
require_once __DIR__ . '/../storage/storage.php';

\define_api_route(function($game_id, $answers){
	$state = \az\storage\read_game_state($game_id);
	if (!$state) {
		throw new \ResourceNotFound('game not found');
	}

	$game_type = $state->game_type ?? null;
	if (!$game_type) {
		throw new \MalformedRequest('game has no type');
	}

	$game_file_path = __DIR__ . '/../user/games-defaults/' . $game_type . '.php';
	if (!file_exists($game_file_path)) {
		throw new \ResourceNotFound('game defaults not found');
	}

	$defaults = include $game_file_path;
	$questions = $defaults->questions ?? [];

	$results = [];
	foreach ($questions as $i => $q) {
		$user_answer = $answers[$i] ?? null;
		$correct = $q->correct ?? [];
		$is_correct = $user_answer !== null && in_array($user_answer, $correct);
		$results[] = (object)[
			'question_index' => $i,
			'correct' => $is_correct,
		];
	}

	return (object)[
		'results' => $results,
		'total' => count($questions),
		'correct_count' => count(array_filter($results, fn($r) => $r->correct)),
	];
}
,__FILE__ . "~check");