# Avancement — essai UI SDK sur le calendrier WebGPU

## Fait
- Sauvegarde : canvas-gpu-calendar.orig.html (page d'origine, intacte).
- vendor-build/ : @ui-sdk/core + @ui-sdk/web 0.1.0-beta.10, esbuild, axe-core, @fontsource IBM Plex. `vendor-build/build.sh` reconstruit le
  lot (entry.js) et l'inline entre les marqueurs `UISDK:BEGIN/END` (inline.mjs). Lot : 222 865 o min, 80 909 o gzip.
- bench_chromium.mjs (modes tests / perf / captures / axe / eval). Points du banc :
  - WebGPU exige une origine sécurisée → page servie en https://cal.local via page.route, emballée dans le squelette à la volée.
  - Contexte WebGPU remplacé (texture COPY_SRC, recopiée dans un canvas 2D pour les captures).
  - Contre-pression : rAF retenu tant que la file GPU a > 1 soumission en cours (sinon la file SwiftShader s'allonge, mapAsync = 10 s).
  - Horloge virtuelle 60 Hz (rAF et performance.now) : animations comptées en frames comme sur un écran réel ; durées JS réelles.
  - Cales de l'ancien banc Node : el.listeners (C6), #vC9 manquant (C9). `__setView` non fourni → sous-cas téléphone de C1/C5/C9 « non joués ».
- Page modifiée : palette (ui-dialog inline + ui-command), +N (ui-popover ancre virtuelle), récurrent (ui-alert-dialog), toast Annuler,
  molettes (stepFromKey/stepBy), raccourcis (formatShortcut/ariaKeyshortcuts), arbre accessible (definePrimitive + createParts +
  createRovingFocus, annonces par announce), UC-C10 + défauts mirrorStale/focusLost/ringDesync, verdict #vC9 ajouté.

- Cale supplémentaire : pendant un test (testBusy), le rect de #gpu est ramené à l'origine (les gestes ev() des tests sont relatifs au canvas,
  l'ancien banc le posait en (0,0)) → C2 et C6 redeviennent jouables. Référence relancée avec cette cale.
- C10 conforme, ses 3 défauts détectés (strict) — essai isolé.
- Correctifs : Échap unique ferme la palette (querychange escape-key annulé → dlg.api.close) ; Entrée/Espace sur un bouton ou dans un popup
  UI SDK ne passent plus par selKey ; synchro canvas → arbre (selSeen).
- Info-bulle 24 h au focus clavier : ui-tooltip ouvert par contrôleur, ancre virtuelle (+5,7 Ko min).

## Terminé
- Tests avant/après : C1, C2, C3, C6, C7, C8, C10 conformes ; C4 (a), C5 (b), C9 (c, f) non conformes avant comme après (préexistants ;
  C9 c/f passent quand C9 est joué seul). 29 défauts : 25 détectés strictement avant comme après (+3 de C10) ; isoPinch et ghostUnpacked
  seulement via des checks déjà en échec ; blurText inerte à dpr 1.
- axe (1440×900 et 390×844, Semaine et Mois) : 0 violation sérieuse/critique après (avant : html-has-lang, nested-interactive ×2,
  color-contrast #btn24). Restent « region » et « landmark-one-main » (modérées).
- Perf JS/frame (SwiftShader) : pan 52 sem. p95 6,1 → 6,3 ms, max 13,5 → 14,2 ; zoom M→S p95 6,2 → 6,0, max 13,7 → 13,7 (bruit).
- Captures regardées ; région de toasts recentrée (le style posé décalait la notification hors écran).

## Passe 12 (voir NOTES_passe12.md)
- Référence de non-régression : canvas-gpu-calendar.v18.html (jamais modifiée), jouée sur le même banc (label `v18`).
- Bloc 1 : cascade occultante (UC-C11), bande continue en pages de N jours (UC-C12), portée « cette occurrence / et les suivantes / toutes »
  (UC-C13), 3 créneaux libres par jour + bandes interrompues sur les blocs (C7 e), fantôme prioritaire (C5 e) ; banc : messages complets,
  contextes téléphone (C4, C11), passe --dpr 2 (C1), landmark main.
- Bloc 2 : recherche visible sur toute l'année sans re-raster (UC-C14), assistant « Trouver un créneau » à 12 participants (UC-C15).
- Bugs moteur trouvés par le diagnostic : file de tuiles jamais vidée en bande (C9 c/f), fantôme replié dans un +N (C5 b).
- Résultats : resultats_chromium.json (`apres`, `v18`, clés `tests`, `tests_dpr2`, `perf`, `axe`) ; journaux run_p12.log, run_p12b.log.
- Captures dpr 2 : captures/p12-*.png (captures12.steps.mjs).

## Relancer
```
cd calendar
node bench_chromium.mjs tests --label avant --file canvas-gpu-calendar.orig.html     # référence (≈ 15 min)
node bench_chromium.mjs tests --label apres                                         # page modifiée
node bench_chromium.mjs tests --label apres --only C10 --bugs mirrorStale,focusLost,ringDesync
node bench_chromium.mjs perf --label avant --file canvas-gpu-calendar.orig.html ; node bench_chromium.mjs perf --label apres
node bench_chromium.mjs axe ; node bench_chromium.mjs captures
node bench_chromium.mjs tests --label v18 --file canvas-gpu-calendar.v18.html             # référence passe 12 (même banc)
node bench_chromium.mjs tests --label apres --dpr 2 --only C1 --bugs blurText,plusPrev --key tests_dpr2
node bench_chromium.mjs captures --steps captures12.steps.mjs                          # captures passe 12 (dpr 2)
./run_p12.sh                                                                           # chaîne complète passe 12 (≈ 1 h)
sh vendor-build/build.sh     # reconstruire et réinliner le lot UI SDK
```
Un seul Chromium à la fois (2 cœurs).

## Passe 13 (voir NOTES_passe13.md)
- Référence de non-régression : canvas-gpu-calendar.v19.html (lecture seule), jouée sur le même banc (label `v19`).
- Carte de chaleur de l'assistant à 3 niveaux (L* 89/80/71 clair, 20/31/42 sombre), « tous » = contour d'accent + pastille, légende = pastilles du rendu ;
  données : 3 réunions d'1 h où les 12 sont libres dans la semaine du 30 nov.
- Agendas des autres : ≤ 4 personnes bandes par rang, ≥ 5 bande agrégée de 8 px (10 px avec la marge), survol/clic/arbre accessible.
- ICS : exception exportée avec ses champs (titre, calendrier). Tests : C15 (f–j), UC-C16 (a–f), C8 (d) ; 6 défauts, tous stricts.
- Résultats : resultats_chromium.json (`apres`, `v19` : `tests`, `tests_dpr2`, `perf`, `axe` pour `apres`) ; journal run_p13.log ; captures/p13-*.png.

## Relancer (passe 13)
```
./run_p13.sh                                                                   # apres, dpr 2, v19, perf, axe (≈ 1 h 15)
node bench_chromium.mjs tests --label apres --only C15,C16,C8 --bugs heatFlat,heatAllMissing,heatLegendMismatch,bandsUnmerged,bandCountWrong,icsDropsOverride
node bench_chromium.mjs captures --steps captures13.steps.mjs                  # captures passe 13 (dpr 2)
```

## Passe 14 (voir NOTES_passe14.md)
- Référence de non-régression : canvas-gpu-calendar.v20.html (lecture seule), jouée sur le même banc à la date figée (label `v20`) et à la date réelle (`v20_reel`).
- Téléphone : à l'ouverture de l'assistant, au changement de durée et au choix d'une suggestion, la grille défile (240 ms, immédiat en mouvement réduit)
  pour que le créneau visé tienne entre l'en-tête et le haut du tiroir (16 px) ; tiroir plein → mi-hauteur au choix d'une suggestion.
- Contours : « tous » = un seul rect fermé posé sous les cartes (interrompu à 2 px d'une carte posée dessus) ; pointillé des créneaux communs, même règle.
- Données : mon agenda laisse libres lundi et vendredi 15 h – 17 h → ≥ 3 réunions d'1 h « tous » chaque semaine de 2026–2027.
- Banc : `--now AAAA-MM-JJ[THH:MM]` (défaut 2026-11-30T10:00 Paris) / `--now reel` ; contexte `phoneS` 360 × 640 ; axe avec l'assistant ouvert.
- Tests : UC-C17 (contours et cartes, pixels), UC-C18 (tiroir, 2 téléphones), UC-C19 (lancement simulé sur 721 jours) ; 4 défauts, tous stricts.
- Bug moteur : courses de l'assistant non invalidées à la reconstruction du modèle (corrigé).
- Résultats : resultats_chromium.json (`v20`, `apres` à la date figée ; `apres_reel`, `v20_reel` à la date réelle ; `tests_dpr2`, `perf`, `axe`) ;
  journal run_p14.log ; captures/p14-*.png (captures14.steps.mjs).

## Relancer (passe 14)
```
./run_p14.sh                                                                   # v20, apres (date figée), apres_reel, dpr 2, perf, axe, captures, v20_reel (≈ 2 h)
node bench_chromium.mjs tests --label apres --only C17,C18,C19 --bugs outlineOverEvent,allOutlineFragmented,drawerHidesSlot,demoWeekNoAll
node bench_chromium.mjs tests --label apres_reel --now reel                     # date réelle
node bench_chromium.mjs captures --steps captures14.steps.mjs                  # captures passe 14 (dpr 2)
```

## Passe 15 — Tableur

L’entrée « Suivre une formule » ouvre le tableur sur la cellule source. Le parcours permet de comparer le recalcul complet et l’arrêt aux voisins directs. Le banc du tableur, ses résultats et ses captures se trouvent dans `grid/`. [Notes de la passe 15](../grid/NOTES_passe15.md)

## Passe 16 — Studio de perforation et OXYPANEL

Le bouton « Inspecter ce panneau » transmet les découpes du panneau sélectionné à OXYPANEL et ouvre l’analyse des ponts. Le banc, les résultats et les captures de la passerelle se trouvent dans `perfo/`. [Notes de la passe 16](../perfo/NOTES_passe16.md)

## Passe 17 — Comparateur de plans

Le menu ouvre deux révisions du même rez-de-chaussée, superposées par un séparateur. Chaque modification a son propre cadrage. Le banc, les résultats et les captures se trouvent dans `comparaison/`. [Notes de la passe 17](../comparaison/NOTES_passe17.md)

## Passe 18 — Import de deux plans SVG

Le comparateur accepte deux fichiers SVG locaux et compose les plans dans leur repère d’export. Le plan d’exemple reste accessible. [Notes de la passe 18](../comparaison/NOTES_passe18.md)

## Passe 19 — Relecture des incidents et clavier de Timeline

La relecture parcourt chaque alerte filtrée dans l’ordre chronologique. Dans Timeline, Espace active la commande qui a le focus. [Notes et vérifications](../exploration/NOTES_passe19.md)

## Passe 20 — Sélection après interruption

Graphe, Design et Planning restaurent la sélection au début du geste lors d’une interruption tactile. [Notes et banc de la passe 20](../exploration/NOTES_passe20.md)
