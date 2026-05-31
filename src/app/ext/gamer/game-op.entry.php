<?php
require_once __DIR__ . '/../storage/storage.php';

\define_api_route(function($game_id){
	return \az\storage\read_game_state($game_id);
}
,__FILE__ . "~read");

\define_api_route(function($game_id, $new_state, $old_version){
	$state = \az\storage\read_game_state($game_id);
	if (!$state) {
		throw new \ResourceNotFound('game not found');
	}

	return \az\storage\save_game_state_with_cas($game_id, $new_state, $old_version, true);
}
,__FILE__ . "~save");

\define_api_route(function($game_id, $new_state, $old_version){
	$state = \az\storage\read_game_state($game_id);
	if (!$state) {
		throw new \ResourceNotFound('game not found');
	}

	$ctx = \getRequestContext();
	$peer = $ctx['request']->header['x-peer'] ?? null;
	if (!$peer) {
		throw new \MalformedRequest('Missing x-peer header');
	}

	// если игрок уже есть — возвращаем текущее состояние, CAS считается успешным
	foreach ($state->players as $p) {
		if ($p->id === $peer) {
			return $state;
		}
	}

	// проверка, что игра ещё в ожидании
	if ($state->state !== 'waiting') {
		throw new \ResourceForbidden('game already started');
	}

	return \az\storage\save_game_state_with_cas($game_id, $new_state, $old_version, false);
}
,__FILE__ . "~join");
