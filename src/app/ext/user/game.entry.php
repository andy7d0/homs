<?php
require_once 'storage/storage.php';

\define_api_route(function($game_type){
	return \az\storage\create_game($game_type);
}
,__FILE__ . "~start");
