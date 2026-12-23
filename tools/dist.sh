#!/bin/sh
# Only what a player needs, ready to publish: tools/dist.sh <folder>
set -e; cd "$(dirname "$0")/.."; rm -rf "$1"; mkdir -p "$1"; cp -r index.html src assets vendor "$1"/
