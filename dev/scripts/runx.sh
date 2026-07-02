#!/bin/sh

while [ "$PWD" != "/" ]  && { [ ! -f package.json ] || [ ! -d "dev/scripts" ]; }
do
    cd ..
done

[ "$PWD" = "/" ] && echo "package.json or dev folder not fount in the directories stack" && exit 1

CMD="dev/scripts/$1.sh"

[ ! -x "$CMD" ] && echo "unknown command $1" && exit 1

"$CMD" "$@"

