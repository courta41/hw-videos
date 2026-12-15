#!/usr/bin/env bash
# Bundles src/ into game.js. Needs esbuild + three (0.187.0) in a node_modules folder given as $1.
set -e
NM=${1:-node_modules}
cd "$(dirname "$0")"
NODE_PATH="$NM" "$NM/.bin/esbuild" src/main.js --bundle --minify --format=iife --target=es2020 --outfile=game.js --legal-comments=none
