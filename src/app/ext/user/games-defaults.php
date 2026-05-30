<?php

function defGanes() {
    $games = (object)[];
    $dir = __DIR__ . '/games-defaults';
    
    foreach (glob($dir . '/*.php') as $file) {
        $key = basename($file, '.php');
        $games->$key = include $file;
    }
    
    return $games;
}
