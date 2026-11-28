# Calendrier continu (`calendar`)

Un calendrier électronique type Google Calendar, hyper fluide sur mobile et desktop. Idée centrale : **pas de « modes » séparés**. Année, mois, semaine, jour sont des niveaux de zoom d'**un seul espace continu**, traversé sans rupture ; les boutons J / S / M / A (et raccourcis D W M Y) animent la caméra (ease-out ≤ 350 ms), ils ne changent pas d'écran. Base : `incidents/` (caméra anisotrope, couches typées par octave, libellés hors tuiles, LOD), `plan/` (drag par lift, undo bit à bit), `grid/` (texte net, tuiles exactes à l'arrêt, pan calé au pixel). Règles `SPEC.md` 1–7 et `SPEC_ORACLE.md`.

## L'espace
- **Rangées-semaines** : le temps est une suite infinie de semaines (lundi → dimanche, locale fr). x = jour de la semaine (0..7), y = index de semaine × hauteur de rangée H ; à l'intérieur d'une rangée, l'heure est verticale (0 h → 24 h sur H). Caméra anisotrope : zoom x = nombre de jours visibles (7 → 1), zoom y = H.
- **Niveaux sémantiques choisis par H et le zoom x** (seuils avec hystérésis, transition par fondu croisé ≤ 200 ms entre couches, jamais de trou) :
  - **Année** (H ≈ 10–24 px) : rangées-semaines minuscules groupées par mois (séparateurs de mois décalés comme un calendrier perpétuel, libellé de mois net), chaque jour = cellule avec densité d'occupation (heatmap discrète, une teinte par calendrier dominant), aujourd'hui marqué. Variante grille 12 mois en option seulement si le temps le permet (morph animé).
  - **Mois** (H ≈ 80–180 px) : cellules jour classiques ; événements en **puces empilées** (all-day et multi-jours en barres continues au-dessus, puis puces horaires triées), débordement « +N » exact selon la hauteur disponible.
  - **Semaine** (H ≥ ~600 px) : l'heure devient géométrique : événements positionnés en temps, colonnes de chevauchement (empaquetage façon Google : groupes de collision, largeur partagée, léger décalage), bande all-day en tête de rangée, ligne « maintenant ». Le scroll vertical est **continu à travers les semaines** (dimanche 23 h → lundi suivant 0 h).
  - **Jour** (zoom x 1–3 jours) : même rendu, détails en plus (lieu, participants, description courte) selon la place.
  - Entre Mois et Semaine : niveau intermédiaire où les puces se positionnent progressivement en temps (interpolation des positions puce → bloc horaire pendant le zoom) : c'est la démonstration de fluidité.
- Gouttière d'heures et en-tête de jours collants (couche outils/chrome), texte toujours net (atlas exact hors tuiles).

## Données (seedées)
- 3–4 calendriers colorés (Travail, Perso, Famille, Sport), événements ponctuels, all-day, multi-jours (voyages), **récurrents** (sous-ensemble RRULE : DAILY/WEEKLY/MONTHLY, BYDAY, INTERVAL, COUNT/UNTIL, EXDATE, exceptions « cette occurrence seulement »), fuseau Europe/Paris avec changements d'heure (journées de 23 h et 25 h rendues correctement).
- Paliers : réduit 2 ans ≈ 8 000 occurrences ; nominal 10 ans ≈ 50 000 occurrences. Expansion des récurrences paresseuse par plage visible + cache.

## Interactions (desktop et mobile au même niveau)
- Desktop : molette = scroll, Ctrl/⌘+molette = zoom vertical (H), Maj+molette = zoom en jours, glisser avec pan calé ; raccourcis D W M Y, T (aujourd'hui), J/K (période suivante/précédente), C (créer), Suppr, ⌘Z/⇧⌘Z, Échap.
- Mobile : pincement **anisotrope** (vertical → H, horizontal → nombre de jours), balayage avec inertie, double tap = zoom sur le jour, appui long = créer ; panneau en tiroir ; 390 px sans scroll horizontal ; cibles ≥ 44 px.
- Créer en glissant sur un créneau vide (accroche 15 min), déplacer par lift (y compris d'un jour/semaine à l'autre, y compris en vue Mois = changement de date en gardant l'heure), redimensionner (bord bas/haut), édition d'une occurrence récurrente (« cette occurrence » / « toutes »), panneau détail, recherche (saut animé vers l'occurrence), filtres par calendrier.
- Undo/redo bit à bit.

## Direction artistique
Pas un clone de Google : calendrier éditorial calme, précis, haut de gamme (sensibilité outils créatifs). Thème clair par défaut + sombre (prefers-color-scheme + bascule). Typographie soignée (chiffres tabulaires pour les heures, grands numéros de jour en vue Mois/Année), couleurs de calendrier désaturées avec une encre lisible sur chaque teinte (contraste AA), aujourd'hui et « maintenant » comme seuls accents vifs, grille à peine visible, week-ends légèrement teintés, animations courtes sans rebond. Lire le skill frontend-design s'il est disponible.

## Tests (banc `harness_calendar.mjs`)
- **UC-C1 Zoom continu Année → Jour** : zoom scripté en continu sur 3 s (Année → Mois → Semaine → Jour) puis retour : (a) à chaque palier et à des H intermédiaires, mise en page (positions des puces/blocs, colonnes de chevauchement, compteurs « +N » par cellule) = oracle recalculé hors moteur ; (b) 0 trou sur toutes les frames, 0 glyphe sous le seuil, transitions sans frame vide ; (c) netteté à l'arrêt (bords et texte, checks des autres démos) et image = référence hors moteur. Défaut : « +N » calculé avec la hauteur de rangée de la frame précédente.
- **UC-C2 Édition par lift** : déplacer un événement d'un mardi à un jeudi de la semaine suivante (vue Semaine), redimensionner, déplacer en vue Mois, éditer « cette occurrence » d'un récurrent : (a) seuls les jours source et destination sont ré-empaquetés (oracle), tuiles re-rastérisées ⊆ fermeture ; (b) image = référence hors moteur ; (c) undo/redo bit à bit. Défaut : seul le jour destination est ré-empaqueté (le jour source garde des colonnes fantômes).
- **UC-C3 Récurrences et changement d'heure** : (a) occurrences dans 5 plages visibles (dont les semaines des changements d'heure de mars et d'octobre) = oracle (expanseur RRULE indépendant écrit dans le banc) ; (b) un récurrent hebdo à 9 h reste à 9 h heure locale de part et d'autre du changement, journée de 25 h rendue avec 25 h ; (c) EXDATE et exceptions respectées. Défaut : expansion en UTC (décalage d'1 h après le changement d'heure).
- **UC-C4 Mobile** : rejeu d'une session tactile scriptée (pincements anisotropes, balayage avec inertie, double tap, appui long + création, drag) à 390 × 844 dpr 3 : état final = hash attendu, 0 trou, pan calé, image = référence. Défaut : pincement traité comme isotrope.
- Chaque défaut non conforme ; 0 erreur Dawn ; mise en page 390 px et 1440 px sans scroll horizontal ; captures regardées d'un œil critique (Année, Mois, Semaine, Jour, transition Mois→Semaine en cours, thème sombre, mobile).

## Livrables (`calendar/`)
`canvas-gpu-calendar.html` (sources dans `src/` + `build.sh` si utile), `harness_calendar.mjs`, `resultats_calendar.json`, `NOTES_calendar.md` (15 lignes max), `captures/`, `AVANCEMENT.md` tenu à jour.
