# Passe 20 — Sélection après interruption

Dans Graphe, Design et Planning, le premier contact mémorise la sélection et son élément principal. Un événement `pointercancel` restaure cette sélection. Un glissement interrompu conserve le mécanisme existant d’annulation du déplacement. Un rectangle interrompu disparaît sans appliquer son contenu. Un geste terminé normalement conserve le comportement de sélection habituel.

Le banc local utilise des événements tactiles Chromium et compare la fiche de sélection à celle obtenue par un appui normal. Il interrompt un appui sur un deuxième objet, puis un déplacement, et exerce le geste suivant. Au doigt, un départ sur le fond déclenche un panoramique. Le banc exerce donc la sélection rectangulaire à la souris. La case de défaut permet de retrouver le comportement antérieur dans chaque démo.

Les scénarios utilisent Chrome sans fenêtre sur bureau tactile et téléphone émulé, à dpr 2. La dernière vérification compare les pixels de la fiche avant et après l’annulation. Le banc se relance avec `node exploration/selection_chromium.cjs` et le module Playwright accessible à Node.

Les six combinaisons démo-format passent. Pour chaque combinaison, la case de défaut reproduit la perte de sélection lors de l’appui et du déplacement interrompus et la validation du rectangle interrompu. La référence du calendrier passe 16/16 à date figée et 15/16 à date réelle, avec le même échec de netteté C1 en vue Mois que lors de la passe 19. Les seuils restent ceux du banc existant.

[Résultats des gestes](resultats_chromium_p20.json) · [Référence calendrier v20](reference_v20_p20.json)
