<?php
require_once __DIR__ . '/../storage/storage.php';

\define_api_route(function($game_id, $answers){
	$state = \az\storage\read_game_state($game_id);
	if (!$state) {
		throw new \ResourceNotFound('game not found');
	}

	$game_type = $state->game_type ?? null;

	// fallback: game_type may be missing in older game states;
	// game_id format is "{game_type}_{random_hex}", so extract from there
	if (!$game_type && $game_id) {
		$pos = strrpos($game_id, '_');
		if ($pos !== false) {
			$game_type = substr($game_id, 0, $pos);
		}
	}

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
	$total_weight = 0;
	$score = 0;
	foreach ($questions as $i => $q) {
		$user_answer = $answers[$i] ?? null;
		$correct = $q->correct ?? [];
		$weight = $q->weight ?? 2;
		$is_correct = $user_answer !== null && in_array($user_answer, $correct);
		$total_weight += $weight;
		if ($is_correct) {
			$score += $weight;
		}
		$results[] = (object)[
			'question_index' => $i,
			'correct' => $is_correct,
			'correct_options' => $correct,
			'weight' => $weight,
		];
	}

	return (object)[
		'results' => $results,
		'total' => count($questions),
		'correct_count' => count(array_filter($results, fn($r) => $r->correct)),
		'total_weight' => $total_weight,
		'score' => $score,
	];
}
,__FILE__ . "~check");