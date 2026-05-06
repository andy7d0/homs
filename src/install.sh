#!/bin/sh

echo '<<<<<<<<<<< install >>>>>>>>>>>' 

./compose.sh down

mkdir -p ../workarea/data/denver
mkdir -p ../workarea/data/denver_ps


if [ -f ./docker-images/all.tar ]
then

	docker container prune -f
	docker image prune -f
	docker load -i ./docker-images/all.tar

fi

./compose.sh up -d --no-build

echo '<<<<<<<<<<<< DONE >>>>>>>>>>>>>>>>>>>'
