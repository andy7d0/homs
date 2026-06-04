<?php

function defGanes() {
    $json = file_get_contents(__DIR__ . '/games-defaults.json');
    return json_decode($json);
}
