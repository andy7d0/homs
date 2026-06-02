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
	$extra = $defaults->extra ?? [];

	// +2 per correct answer
	$results = [];
	$question_score = 0;
	foreach ($questions as $i => $q) {
		$user_answer = $answers[$i] ?? null;
		$correct = $q->correct ?? [];
		$is_correct = $user_answer !== null && in_array($user_answer, $correct);
		if ($is_correct) {
			$question_score += 2;
		}
		$results[] = (object)[
			'question_index' => $i,
			'correct' => $is_correct,
			'correct_options' => $correct,
		];
	}

	// +1 per correctly trashed extra card, -1 per incorrectly trashed non-extra card
	$trash = $state->trash ?? [];
	$trash_score = 0;
	$trash_details = [];
	foreach ($trash as $card) {
		$is_extra = in_array($card->value, $extra);
		$trash_score += $is_extra ? 1 : -1;
		$trash_details[] = (object)['card_value' => $card->value, 'is_extra' => $is_extra];
	}

	$total_score = $question_score + $trash_score;

	return (object)[
		'results' => $results,
		'total' => count($questions),
		'correct_count' => count(array_filter($results, fn($r) => $r->correct)),
		'trash_score' => $trash_score,
		'trash_details' => $trash_details,
		'total_score' => $total_score,
		'revelation' => $defaults->revelation ?? null,
	];
}
,__FILE__ . "~check");