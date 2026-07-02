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


# ─── Auto-generate dev .env on first run ─────────────────────────────
# If ${WORKAREA}/.env is missing, create one with random infrastructure
# keys and empty OAuth values. This makes `runx up` work out of the box
# for the whole team — no manual .env copying required. The mock login
# provider is available in dev when no real OAuth credentials are set.
#
# To use real OAuth locally, edit the generated .env and fill in the
# values for the providers you want (e.g. OAUTH_GOOGLE_CLIENT_ID).
#
# In production, /var/www/homs/.env is created by hand with real values
# and never overwritten by this script (it only acts when file is absent).
ENV_FILE="${WORKAREA}/.env"
if [ ! -f "$ENV_FILE" ]; then
	echo "======= generating dev .env at $ENV_FILE ======="
	COOKIE=$(   (openssl rand -base64 32 2>/dev/null || head -c 32 /dev/urandom | base64) | tr -d '\n')
	INTERNAL=$( (openssl rand -hex 32  2>/dev/null || head -c 32 /dev/urandom | xxd -p -c 32) | tr -d '\n')
	cat > "$ENV_FILE" <<ENVEOF
# Auto-generated dev .env — see .env.example for documentation.
# This file is gitignored. Delete it to regenerate on next 'runx up'.

APP_ENV=dev
OAUTH_REDIRECT_URI=http://localhost:3000/app/ext/user/oauth/callback

# Random infrastructure keys (rotate to invalidate all sessions).
HOMS_COOKIE_KEY=$COOKIE
HOMS_INTERNAL_KEY=$INTERNAL

# OAuth provider secrets — leave empty in dev, mock provider handles auth.
OAUTH_GOOGLE_CLIENT_ID=
OAUTH_GOOGLE_CLIENT_SECRET=
OAUTH_YANDEX_CLIENT_ID=
OAUTH_YANDEX_CLIENT_SECRET=
OAUTH_VK_CLIENT_ID=
OAUTH_VK_CLIENT_SECRET=
OAUTH_FACEBOOK_CLIENT_ID=
OAUTH_FACEBOOK_CLIENT_SECRET=
OAUTH_TELEGRAM_BOT_TOKEN=
OAUTH_TELEGRAM_BOT_ID=

# RSA key material (unused, leave empty).
HOMS_GLOBAL_PRIV=
ENVEOF
	chmod 600 "$ENV_FILE"
fi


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

docker compose -f $COMPOSE_FILE "$@"
