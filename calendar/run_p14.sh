#!/bin/sh
# Passe 14 : chaîne complète (un seul Chromium à la fois) ; journal dans run_p14.log. Date figée par défaut : 2026-11-30 10:00 (Paris).
cd "$(dirname "$0")"
node bench_chromium.mjs tests --label v20 --file canvas-gpu-calendar.v20.html
node bench_chromium.mjs tests --label apres
node bench_chromium.mjs tests --label apres_reel --now reel
node bench_chromium.mjs tests --label apres --dpr 2 --only C1 --bugs blurText,plusPrev --key tests_dpr2
node bench_chromium.mjs tests --label v20 --file canvas-gpu-calendar.v20.html --dpr 2 --only C1 --bugs blurText,plusPrev --key tests_dpr2
node bench_chromium.mjs perf --label apres
node bench_chromium.mjs perf --label v20 --file canvas-gpu-calendar.v20.html
node bench_chromium.mjs axe --label apres
node bench_chromium.mjs captures --steps captures14.steps.mjs
node bench_chromium.mjs tests --label v20_reel --file canvas-gpu-calendar.v20.html --now reel
echo FIN-CHAINE
