#!/bin/sh
# Passe 12 : chaîne complète (un seul Chromium à la fois) ; journal dans run_p12.log
cd "$(dirname "$0")"
node bench_chromium.mjs tests --label apres
node bench_chromium.mjs tests --label apres --dpr 2 --only C1 --bugs blurText,plusPrev --key tests_dpr2
node bench_chromium.mjs tests --label v18 --file canvas-gpu-calendar.v18.html
node bench_chromium.mjs perf --label apres
node bench_chromium.mjs perf --label v18 --file canvas-gpu-calendar.v18.html
node bench_chromium.mjs axe --label apres
echo FIN-CHAINE
