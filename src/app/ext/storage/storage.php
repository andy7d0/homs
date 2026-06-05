<?php namespace az\storage;

function save_game_state_with_cas(
    string $game_id,
    \stdClass $new_state,
    string|int|null $old_version,
    bool $master_check = true
): \stdClass {
    $state_dir = \az\settings\STORAGE . '/state';
    if (!is_dir($state_dir)) {
        mkdir($state_dir, 0777, true);
    }


    $state_file = $state_dir . '/' . \az\settings\normFileName($game_id) . '.json';

    $is_new = !file_exists($state_file);
    $current_state = $is_new ? null : json_decode(file_get_contents($state_file));
    $current_version = $current_state->version ?? 0;

    if (!$is_new && $master_check) {
        $ctx = \getRequestContext();
        $peer = $ctx['request']->header['x-peer'] ?? null;
        if (!$peer || $peer !== ($current_state->master ?? null)) {
            throw new \ResourceForbidden('only master can change game state');
        }
    }

    // CAS: если версия не совпала — возвращаем текущее состояние без сохранения
    if (!$is_new && (string)$old_version !== (string)$current_version) {
        return $current_state;
    }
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

function strip_correct_answers(array $questions): array {
    return array_map(function($q) {
        $q = clone $q;
        unset($q->correct);
        return $q;
    }, $questions);
}

function create_game(string $game_type): \stdClass {
    $games_dir = \az\settings\STORAGE . '/games';

    if (!is_dir($games_dir)) {
        mkdir($games_dir, 0777, true);
    }

    $game_id = $game_type . '_' . bin2hex(\random_bytes(16));

    $game_file = $games_dir . '/' . \az\settings\normFileName($game_id) . '.json';
    // сначала ищем PHP-файл с дефолтами
    $game_file_path = __DIR__ . '/../user/games-defaults/' . $game_type . '.php';
    $game_defaults = file_exists($game_file_path) ? include $game_file_path : null;
    // если PHP-файла нет — пробуем JSON из каталога aviable (загруженный через Upload)
    if ($game_defaults === null) {
        $aviable_json = \az\settings\STORAGE . '/aviable/' . $game_type . '.game.json';
        if (file_exists($aviable_json)) {
            $game_defaults = json_decode(file_get_contents($aviable_json));
        } else {
            $game_defaults = (object)[];
        }
    }

    $game_data = clone $game_defaults;
    $game_data->game_type = $game_type;
    $game_data->questions = strip_correct_answers($game_data->questions ?? []);
    file_put_contents($game_file, json_encode($game_data, \JSON_PRETTY_PRINT));

    $ctx = \getRequestContext();
    $peer = $ctx['request']->header['x-peer'] ?? null;
    if (!$peer) {
        throw new \MalformedRequest('Missing x-peer header');
    }

    $deck = isset($game_defaults->cards) ? $game_defaults->cards : [];
    // shuffle deck so card order is random per game
    if (count($deck) > 1) {
        $keys = array_keys($deck);
        shuffle($keys);
        $deck = array_map(fn($k) => $deck[$k], $keys);
        $deck = array_values($deck);
    }

    $initial_state = (object)[
        'state' => 'waiting',
        'master' => $peer,
        'players' => [(object)['id' => $peer, 'hand' => []]],
        'game_type' => $game_type,
        'deck' => $deck,
        'table' => [],
        'trash' => [],
        'version' => '.',
        'title' => $game_defaults->title ?? null,
        'info' => $game_defaults->info ?? null,
        'description' => $game_defaults->description ?? null,
        'difficulty' => $game_defaults->difficulty ?? null,
        'questions' => strip_correct_answers($game_defaults->questions ?? []),
    ];
    $created_state = save_game_state_with_cas($game_id, $initial_state, null, false);

    return (object)[
        'game_id' => $game_id,
        'state' => $created_state,
    ];
}
