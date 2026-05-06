#!/bin/sh
set -e

IMAGES=''
DEPLOY=''

while [ "$#" -gt 0 ]
do
	case "$1" in
	"-images")        
		IMAGES=Y
	;;
	"-deploy")        
		DEPLOY=deploy.conf
	;;
	esac
	shift
done

rspack build

./dev/scripts/compose.sh run --remove-orphans  --rm -q app_builder ./build.sh

cp ./dev/scripts/compose.sh ./dist/compose.sh
chmod +x ./dist/compose.sh

cp ./src/install.sh ./dist/install.sh
chmod +x ./dist/install.sh
cp ./src/docker-compose-prod.yml ./dist/docker-compose-prod.yml

if [ -n "$IMAGES" ]
then
	echo '<<<<<<<<< copy images >>>>>>>>>>>>>>>>>'
	mkdir -p ./dist/docker-images
	docker save -o ./dist/docker-images/all.tar $(./dev/scripts/compose.sh config --images)
fi

if [ -n "$DEPLOY" ]
then
	. "./$DEPLOY"

	echo "<<<<<<<<< DEPLOY TO ${DEPLOY_HOST}:${DEPLOY_DIR} >>>>>>>>>>>>>>>"

	rsync \
	-r \
	-l \
	--safe-links \
	-t \
	-x \
	-E \
	-m \
	--update \
	--delete \
	-v \
	./dist/  "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_DIR}/dist/"

	echo "<<<<<<<<< CONFIGURE ${DEPLOY_HOST}:${DEPLOY_DIR} >>>>>>>>>>>>>>>"

	ssh "${DEPLOY_USER}@${DEPLOY_HOST}" "sh -c 'cd ${DEPLOY_DIR}/dist; ./install.sh'" 
fi
