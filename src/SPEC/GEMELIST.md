in src/app/ext/initiator
place file aviable-games.entry.php

which define one route like the geme-op.entry.php does

and in the route callback reads STORAGE.'/aviable' folder finding .game.json files
makes an object with key = file name and value = file contents and returns it
