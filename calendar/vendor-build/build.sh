#!/bin/sh
# Reconstruit le lot UI SDK et l'inline dans canvas-gpu-calendar.html (entre les marqueurs UISDK:BEGIN / UISDK:END).
set -e
cd "$(dirname "$0")"
npx esbuild entry.js --bundle --minify --format=iife --target=es2022 --legal-comments=none --outfile=uisdk.min.js
node inline.mjs ../canvas-gpu-calendar.html uisdk.min.js
