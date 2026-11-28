# Règles pour les agents (Codex / ChatGPT, Gemini, Claude…)

Langue : français pour le code commenté, les notes et les réponses.

## Fichiers
- Source du calendrier : `calendar/canvas-gpu-calendar.html` (fragment sans doctype, ~1 Mo, un seul fichier : markup, styles, WGSL et JS).
  Faire des modifications ciblées ; ne jamais réécrire le fichier entier.
- `demos/calendar.html` est généré : `python3 tools/rewrap_calendar.py` après chaque modification de la source.
- `calendar/canvas-gpu-calendar.v20.html` : référence de non-régression, ne pas modifier.
- Le bloc entre `UISDK:BEGIN` et `UISDK:END` est généré par `calendar/vendor-build/build.sh` : ne pas l'éditer à la main.

## Architecture (résumé)
Espace continu de rangées de semaines ; niveaux A/M/S/J ; tuiles par octave + tuiles exactes au repos ; atlas de texte hors tuiles
(encre sur fond opaque) ; invalidation typée. Voir `calendar/SPEC_CALENDAR.md` et les `NOTES_passe*.md`.

## Règle d'oracle (SPEC_ORACLE) — obligatoire
- L'oracle des tests est indépendant du moteur : aucun code partagé, il ne lit jamais les drapeaux de défaut.
- Tout changement de comportement vient avec un défaut injecté (case `bug…` dans la page) qui fait échouer strictement
  une vérification qui passe sans lui.
- Aucune régression : rejouer la référence (v20) sur le même banc, à la même date figée.
- Aucune tolérance élargie ni attente ajustée sans le dire et le justifier dans les notes de la passe.
- Vérifier visuellement quand c'est visuel : les tests lisent les pixels, pas seulement l'état.

## Banc
`calendar/bench_chromium.mjs` (voir README). Un seul Chromium à la fois ; date figée par défaut (`--now`), passer aussi `--now reel`.

## Livrables d'une passe
Page modifiée, banc à jour, `resultats_chromium.json`, captures `captures/pNN-*.png` à dpr 2, `NOTES_passeNN.md`, `AVANCEMENT.md` à jour.
