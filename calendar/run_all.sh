#!/bin/sh
# Chaîne complète du banc (un seul Chromium à la fois) ; journal dans run_all.log
cd "$(dirname "$0")"
node bench_chromium.mjs tests --label avant --file canvas-gpu-calendar.orig.html
node bench_chromium.mjs tests --label apres
node bench_chromium.mjs perf --label avant --file canvas-gpu-calendar.orig.html
node bench_chromium.mjs perf --label apres
node bench_chromium.mjs axe --label apres
node bench_chromium.mjs captures
echo FIN-CHAINE
