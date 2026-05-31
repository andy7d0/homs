<?php
require_once __DIR__ . '/../storage/storage.php';

\define_api_route(function($game_id){
	return \az\storage\read_game_state($game_id);
}
,__FILE__ . "~read");

\define_api_route(function($game_id, $new_state){
	return \az\storage\save_game_state($game_id, $new_state);
}
,__FILE__ . "~save");

\define_api_route(function($game_id){
	$state = \az\storage\read_game_state($game_id);
	if (!$state) {
		throw new \ResourceNotFound('game not found');
	}
	if ($state->state !== 'waiting') {
		throw new \ResourceForbidden('game already started');
	}

	$ctx = \getRequestContext();
	$peer = $ctx['request']->header['x-peer'] ?? null;
	if (!$peer) {
		throw new \MalformedRequest('Missing x-peer header');
	}

	// already in?
	foreach ($state->players as $p) {
		if ($p->id === $peer) {
			return $state; // already joined
		}
	}

	$state->players[] = (object)['id' => $peer, 'hand' => []];
	$state->version = ($state->version ?? 0) + 1;

	$state_dir = \az\settings\STORAGE . '/state';
	$state_file = $state_dir . '/' . \az\settings\normFileName($game_id) . '.json';
	file_put_contents($state_file, json_encode($state, \JSON_PRETTY_PRINT));

	return $state;
}
,__FILE__ . "~join");
