#!/bin/sh

dev/scripts/compose.sh run --rm --no-deps --remove-orphans bun "$@"