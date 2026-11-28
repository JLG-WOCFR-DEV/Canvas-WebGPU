#!/bin/sh
cd "$(dirname "$0")"
node bench_chromium.mjs tests --label apres
node bench_chromium.mjs perf --label apres
node bench_chromium.mjs axe --label apres
node bench_chromium.mjs captures
echo FIN-APRES
