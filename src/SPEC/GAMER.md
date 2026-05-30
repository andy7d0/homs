in the folder src/app/ext/gamer
place file game-op.entry.php
which required storage.php
and define routes with tempate
\define_api_route(function(<FUNCTION PARAMS>){
  <FUNCTION CODE>
  return <RETURNED VALUE>;
}, ,__FILE__."~<ENTRY-NAME>");

where <...> is a varibale template part

1. ENTRY-NAME = read
   this function calls read function defined in storage.php passing all its parameters.

2. ENTRY-NAME = save
   this function calls save function defined in storage.php passing  all its parameters.
