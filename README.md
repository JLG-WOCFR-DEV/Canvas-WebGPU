# Canvas-WebGPU

Moteur de canvas WebGPU en mode retenu (« Canvas GPU fluide »), inspiré de l'analyse du moteur de Brilliant, et sa série de démos d'applications métier.
La pièce principale est le **calendrier continu** : année, mois, semaine et jour sont des niveaux de zoom d'un seul espace continu, rendu en tuiles GPU.

## Ouvrir les démos

Il faut un navigateur avec WebGPU (Chrome ou Edge récents, Safari 26+) et une origine sécurisée : `localhost` convient, `file://` non.

```sh
python3 -m http.server 8000      # depuis la racine du dépôt
# puis http://localhost:8000/
```

`index.html` est le menu ; chaque démo est un fichier HTML autonome dans `demos/` (aucune dépendance réseau hors polices Google Fonts du menu).

| Démo | Fichier |
|---|---|
| Calendrier continu (dernière version) | `demos/calendar.html` |
| Autres démos du menu (CAO, design, graphe, grille, incidents, Oxy, perf, plan, timeline) | `demos/*.html` |

## Structure

```
index.html                 menu des démos
demos/                     démos prêtes à ouvrir (calendar.html est généré, voir plus bas)
calendar/
  canvas-gpu-calendar.html   SOURCE du calendrier (fragment sans doctype, ~1 Mo, un seul fichier)
  canvas-gpu-calendar.v20.html référence de non-régression (version précédente, lecture seule ;
                               les versions plus anciennes sont dans l'historique git)
  bench_chromium.mjs         banc Playwright + Chromium (SwiftShader) : tests / perf / captures / axe / eval
  captures*.steps.mjs        scénarios de captures par passe
  run_p1x.sh                 chaînes complètes de chaque passe
  resultats_chromium.json    derniers résultats du banc
  captures/                  captures d'écran par passe (p12-*, p13-*, p14-* à dpr 2)
  SPEC_CALENDAR.md           spécification et règles d'oracle
  AVANCEMENT.md              journal d'avancement
  NOTES_passe1x.md           notes de chaque passe (choix, défauts, limites)
  a11y_*.txt                 instantanés de l'arbre accessible
  vendor-build/              lot UI SDK (Vercel Labs, Apache-2.0) inliné dans la page
tools/rewrap_calendar.py   régénère demos/calendar.html depuis la source
AGENTS.md                  règles de travail pour les agents IA (Codex, Gemini, Claude…)
```

## Modifier le calendrier

1. Éditer `calendar/canvas-gpu-calendar.html` (jamais `demos/calendar.html` à la main).
2. `python3 tools/rewrap_calendar.py` pour régénérer la démo.
3. Relancer le banc (ci-dessous).

## Banc de test

```sh
cd calendar/vendor-build && npm ci && cd ..          # axe-core, polices, UI SDK, esbuild
npm i -D playwright && npx playwright install chromium
node bench_chromium.mjs tests                         # UC-C1…C19, date figée 2026-11-30 10:00 Paris
node bench_chromium.mjs tests --now reel              # à la date réelle
node bench_chromium.mjs tests --only C15 --bugs heatFlat   # un défaut injecté doit faire échouer son test
node bench_chromium.mjs perf | axe | captures --steps captures14.steps.mjs
```

Un seul Chromium à la fois. Rendu logiciel SwiftShader : les temps sont indicatifs.

## État (v21)

- 19 tests UC-C1…C19 conformes (C18 joué à 390×844 et 360×640), aux deux dates.
- 51 défauts injectables (cases `bug…` dans la page), tous détectés strictement (blurText seulement à dpr 2).
- axe : 0 violation, bureau et téléphone.
- Page : 1 014 Ko (345 Ko gzip).

Fonctions : zoom continu A/M/S/J, bande de N jours, molette d'heures, axe DST, palette ⌘K avec analyse du français, agendas des autres
(bande agrégée au-delà de 4 personnes), assistant de créneau à 12 personnes avec carte de chaleur à 3 niveaux, double gouttière Paris / New York,
recherche visible sur toute l'année, import/export ICS (RRULE, EXDATE, RECURRENCE-ID), arbre ARIA synchronisé avec le canvas.
