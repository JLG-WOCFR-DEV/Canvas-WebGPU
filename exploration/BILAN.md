# Exploration de six démos de l’atelier

Ce bilan décrit les observations avant correction. Les deux défauts reproduits ont ensuite été corrigés dans la [passe 19](NOTES_passe19.md).

Le banc ouvre Incidents, Timeline, Planning d’équipes, Graphe, Design et CAO dans Chrome local avec WebGPU, sur bureau (1440 × 905) et téléphone émulé (390 × 844), à dpr 2. Il actionne le bouton de comparaison de chaque démo et relève son verdict sur la vue de départ. Les douze comparaisons satisfont leurs seuils existants et rapportent 0,0 % de trous. Aucune exception JavaScript de page n’a été relevée. Ces mesures portent sur les vues initiales du palier par défaut.

## Deux défauts reproduits sur les deux formats

1. **Incidents saute deux alertes pendant la relecture.** Sur le palier réduit, passer en relecture, placer le curseur à la minute 5723 et utiliser Suivant, Suivant, Précédent. La fiche affiche successivement 256, 259, 258. Les incidents sont numérotés par début chronologique et tous les filtres sont ouverts. Le parcours attendu est 256, 257, 256. Les incidents 256 et 257 commencent à 19 secondes d’intervalle. La commande avance l’horloge d’une minute après le début sélectionné, puis recherche à partir de cette nouvelle heure. Corriger d’abord ce parcours, qui masque des alertes précisément quand elles s’enchaînent. [Commande de relecture](../demos/incidents.html)
2. **Timeline intercepte Espace sur les boutons.** Depuis Montage à l’arrêt, placer le focus sur « Piano roll » et presser Espace. Le bouton de transport affiche « Pause » et « Piano roll » reste inactif. Le raccourci global annule l’activation clavier native du bouton. [Gestion du clavier](../demos/timeline.html)

## Pistes relevées à la lecture du code

- Dans Graphe, Design et Planning, la fin de sélection rectangulaire emprunte le même chemin après un relâchement et après une interruption du pointeur. Tester une sélection déjà établie, interrompre un second geste et vérifier la sélection conservée.
- Dans Incidents, la comparaison d’images en direct attend la première lecture GPU avant de lancer la seconde. L’horloge et la caméra peuvent avancer entre les deux. Les chiffres mesurés en direct peuvent donc inclure du mouvement. Pour isoler le cache, encoder les deux vues au même instant de simulation.
- En CAO, un second contact réinitialise l’indicateur de déplacement. Vérifier sur écran tactile si poser puis relever deux doigts sans déplacement sélectionne un réseau au dernier relâchement.

Pour reproduire la campagne, rendre le module Node Playwright accessible et exécuter `node exploration/bench_chromium.cjs` depuis la racine avec Chrome installé. Le banc consigne les observations dans [le rapport brut](resultats_chromium.json), y compris lorsqu’un défaut est reproduit.
