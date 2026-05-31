<?php namespace az\storage;

function save_game_state(string $game_id, \stdClass $new_state): \stdClass {
    $state_dir = \az\settings\STORAGE . '/state';
    $state_file = $state_dir . '/' . \az\settings\normFileName($game_id) . '.json';

    if (!file_exists($state_file)) {
        throw new \ResourceNotFound('game state not found');
    }

    $current_state = json_decode(file_get_contents($state_file));

    // Only master can change game state
    $ctx = \getRequestContext();
    $peer = $ctx['request']->header['x-peer'] ?? null;
    if (!$peer || $peer !== ($current_state->master ?? null)) {
        throw new \ResourceForbidden('only master can change game state');
    }

    $current_version = $current_state->version ?? 0;
    $new_version = $new_state->version ?? 0;

    if ($new_version === $current_version) {
        $new_state->version = $current_version + 1;
        file_put_contents($state_file, json_encode($new_state, \JSON_PRETTY_PRINT));
        return $new_state;
    }

    return $current_state;
}

function read_game_state(string $game_id): ?\stdClass {
    $state_dir = \az\settings\STORAGE . '/state';
    $state_file = $state_dir . '/' . \az\settings\normFileName($game_id) . '.json';

    if (!file_exists($state_file)) {
        return null;
    }

    return json_decode(file_get_contents($state_file));
}

function create_game(string $game_type): \stdClass {
    $games_dir = \az\settings\STORAGE . '/games';

    if (!is_dir($games_dir)) {
        mkdir($games_dir, 0777, true);
    }

    $game_id = $game_type . '_' . bin2hex(\random_bytes(16));

    $game_file = $games_dir . '/' . \az\settings\normFileName($game_id) . '.json';
    $game_file_path = __DIR__ . '/../user/games-defaults/' . $game_type . '.php';
    $game_defaults = file_exists($game_file_path) ? include $game_file_path : (object)[];

    $game_data = clone $game_defaults;
    $game_data->game_type = $game_type;
    file_put_contents($game_file, json_encode($game_data, \JSON_PRETTY_PRINT));

    $ctx = \getRequestContext();
    $peer = $ctx['request']->header['x-peer'] ?? null;
    if (!$peer) {
        throw new \MalformedRequest('Missing x-peer header');
    }

    $initial_state = (object)[
        'state' => 'waiting',
        'master' => $peer,
        'players' => [(object)['id' => $peer, 'hand' => []]],
    ];
    $created_state = save_game_state($game_id, $initial_state);

    return (object)[
        'game_id' => $game_id,
        'state' => $created_state,
    ];
}
