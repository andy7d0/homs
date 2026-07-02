#!/bin/sh

set -e

[ ! -x "dev/scripts/runx.sh" ] && echo "not a project folder!" && exit 1

/bin/cp "dev/scripts/runx.sh" ~/.local/bin/runx 

dev/scripts/compose.sh build
dev/scripts/compose.sh pull --ignore-buildable

mkdir -p .git/hooks
cd .git/hooks
ln -sfT ../../dev/scripts/post-checkout post-checkout  

cd ../..
dev/scripts/post-checkout
