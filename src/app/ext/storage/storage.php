<?php namespace az\storage;

function save_game_state(string $game_id, string $access_token, \stdClass $new_state): \stdClass {
    $games_dir = \az\settings\STORAGE . '/games';
    $state_dir = \az\settings\STORAGE . '/state';

    $game_file = $games_dir . '/' . \az\settings\normFileName($game_id) . '.json';
    if (!file_exists($game_file)) {
        throw new \ResourceNotFound('Game not found');
    }

    $game_data = json_decode(file_get_contents($game_file));
    if ($game_data->access_token !== $access_token) {
        throw new \ResourceForbidden('Invalid access token');
    }

    $state_file = $state_dir . '/' . \az\settings\normFileName($game_id) . '.json';

    if (file_exists($state_file)) {
        $current_state = json_decode(file_get_contents($state_file));
        $current_version = $current_state->version ?? 0;
        $new_version = $new_state->version ?? 0;

        if ($new_version === $current_version) {
            $new_state->version = $current_version + 1;
            file_put_contents($state_file, json_encode($new_state, \JSON_PRETTY_PRINT));
            return $new_state;
        }

        return $current_state;
    }

    $new_state->version = 1;
    file_put_contents($state_file, json_encode($new_state, \JSON_PRETTY_PRINT));
    return $new_state;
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
    $access_token = bin2hex(\random_bytes(32));

    $game_file = $games_dir . '/' . \az\settings\normFileName($game_id) . '.json';
    $game_file_path = __DIR__ . '/../user/games-defaults/' . $game_type . '.php';
    $game_defaults = file_exists($game_file_path) ? include $game_file_path : (object)[];

    $game_data = clone $game_defaults;
    $game_data->game_type = $game_type;
    $game_data->access_token = $access_token;
    file_put_contents($game_file, json_encode($game_data, \JSON_PRETTY_PRINT));

    $ctx = \getRequestContext();
    $peer = $ctx['request']->header['x-peer'] ?? null;
    if (!$peer) {
        throw new \MalformedRequest('Missing x-peer header');
    }

    $initial_state = (object)[
        'state' => 'waiting',
        'players' => [(object)['id' => $peer, 'hand' => []]],
    ];
    $created_state = save_game_state($game_id, $access_token, $initial_state);

    return (object)[
        'access_token' => $access_token,
        'game_id' => $game_id,
        'state' => $created_state,
    ];
}
