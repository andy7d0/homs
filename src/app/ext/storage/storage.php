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
