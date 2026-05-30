when user click `играть` button
send apt post request (with api_post) to the server
desired path is /ext/user/game~start and correspond to file src/app/ext/user/game.entry.php (it file declare routes like other .entry.php files do)
entry point should call game creation function and returns its result
game creation function sould be in storage php
and should do

1. create game file in STORAGE/games with randomly generated access_token
2.  return this tocken among with game_id to the client

then the client navigates to /g/{game_id}
and keeps gameid with access token in indexed db 
use idb-keyval for storage operations and customStore() from common.mjs to obtain database object
