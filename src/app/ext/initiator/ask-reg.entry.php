<?php
\define_api_route(function($login){
	if($login === '_') return;

	$fname = \az\settings\normFileName($login);

	$key = file_exists(\az\settings\STORAGE_PS."/$fname")
		? file_get_contents(\az\settings\STORAGE_PS."/$fname") 
		: random_bytes(32);

	// sign login
	$login_sing = '1232';

	$params = json_encode([
		'L'=> $login
		, 'Ls' => $login_sing
		, 'K' => $key
	]);

	$params = $params; // encrypt

	// send mail
}
,__FILE__);
