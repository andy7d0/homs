<?php
require_once __DIR__ . '/../storage/storage.php';

\define_api_route(function($game_id){
	return \az\storage\read_game_state($game_id);
}
,__FILE__ . "~read");

\define_api_route(function($game_id, $access_token, $new_state){
	return \az\storage\save_game_state($game_id, $access_token, $new_state);
}
,__FILE__ . "~save");
