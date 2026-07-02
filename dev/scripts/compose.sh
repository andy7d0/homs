#!/bin/sh
export S_UID="$(id -u)"
export S_GID="$(id -g)"
export S_ZONE="${PWD##*/}"

export NET_MODE=''
export RESTART_MODE='unless-stopped'

if [ -f ./dev-conf ]
then
	. ./dev-conf
	export DIST=./dist
	export SRC_OR_DIST=./src
	export WORKAREA=./workarea
else
	export DIST=.
	export SRC_OR_DIST=.
	export WORKAREA=../workarea
fi

mkdir -p ${WORKAREA}/sockets/web
mkdir -p ${WORKAREA}/sockets/app
mkdir -p ${WORKAREA}/sockets/main_db

rm -rf ${WORKAREA}/sockets/web/*
rm -rf ${WORKAREA}/sockets/app/*
rm -rf ${WORKAREA}/sockets/main_db/*

mkdir -p ${WORKAREA}/migration/dumps

mkdir -p ${WORKAREA}/cache/ext
mkdir -p ${WORKAREA}/cache/int
mkdir -p ${WORKAREA}/cache/par

mkdir -p ${WORKAREA}/modules/ext
mkdir -p ${WORKAREA}/modules/int
mkdir -p ${WORKAREA}/modules/par


mkdir -p ${WORKAREA}/data/games
mkdir -p ${WORKAREA}/data/state
mkdir -p ${WORKAREA}/data/aviable


if [ "$SRC_OR_DIST" = ./src ]
then
	mkdir -p dist/web
	mkdir -p dist/app/ext
	mkdir -p dist/app/int
	mkdir -p dist/app/par
	mkdir -p dist/databases/main_db
fi

COMPOSE_FILE='docker-compose-dev.yml'

if [ -f docker-compose-prod.yml ]
then
	COMPOSE_FILE='docker-compose-prod.yml'
fi

if [[ "$1" == "runx" ]]
then
	shift
	docker compose -f $COMPOSE_FILE run \
		--rm --no-deps --remove-orphan \
		"$@"
else
	docker compose -f $COMPOSE_FILE "$@"
fi