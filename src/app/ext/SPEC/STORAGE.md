in the folder src/app/ext/storage
create storage.php file
that implements functions:

1. save game state info
   this function takes 
    - game id
    - game access token
    - new game state as json object
  it saves game state in a file (.json) in folder pointed with global const C in `state` subfolder the files name is url-encode escaped `game id`
  each such file contains json field `version`
  if new state version equals current saved version target files should be replaced with new one, with incremented version and this new state should be returned from function
  else function should return current saved state
  if there is no game state file, it created with the version = 1

  the folder STORAGE/games contains game definition files
  each file (.json) named after url-encode escaped `game id` and contains `access_token` field
  
  if request's game access token does not match game definition access_token funtion should throw \ResourceForbidden exception

2. read game state state
   this function takes geme id and returns the state from file
