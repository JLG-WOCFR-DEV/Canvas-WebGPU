# Passe 18 — Import de deux plans SVG

Le volet « Importer deux SVG » permet de choisir un fichier avant et un fichier après. Les deux fichiers sont lus et décodés localement avant de remplacer la paire affichée. Une erreur de lecture laisse la paire courante disponible. Une sélection plus récente prévaut sur une lecture encore en cours. « Revenir à l’exemple » rétablit le plan de la Maison des Ormes et ses trois raccourcis.

Les coordonnées et dimensions du `viewBox` positionnent chaque plan dans le même repère. En l’absence de `viewBox`, le cadre part de zéro et ses dimensions absolues sont converties en pixels CSS. Le cadrage initial couvre les deux cadres. Les plans doivent partager une origine et une unité d’export. Le séparateur compose les deux textures WebGPU comme pour le plan d’exemple. Les fichiers importés se comparent au curseur et au zoom.

Le SVG est décodé en tant qu’image. Les scripts et les ressources externes sont désactivés dans ce mode. Les noms des fichiers restent affichés dans le volet. Aucun fichier n’est téléversé.

## Vérifications

- Deux fichiers de test ont des cadres, des origines et des dimensions déclarées différents. L’oracle vérifie des pixels de référence à trois coordonnées du plan dans les vues Avant, Après et séparée. Les neuf échantillons correspondent sur bureau et téléphone émulé. Le défaut injecté `bugSvgOrigin` fait diverger trois échantillons sur chaque appareil. Une paire sans `viewBox`, exprimée en millimètres et en pixels, donne les mêmes pixels aux points testés.
- Le banc vérifie aussi la validation d’un SVG illisible, le maintien de la paire affichée, la priorité de la dernière sélection, le zoom et le retour à l’exemple. Un SVG de test contenant un script et une image externe ne provoque ni exécution du script dans la page ni requête réseau.
- Le banc de la passe 17 est rejoué dans les mêmes contextes de bureau et de téléphone à dpr 2. Les attentes et les seuils demeurent identiques.
- La référence v20 du calendrier passe ses 16 scénarios à date figée et à date réelle dans le même banc local avec le GPU natif.

Les résultats sont dans `resultats_chromium_p18.json`. Les captures `captures/p18-*.png` montrent les deux SVG de test comparés sur bureau et sur téléphone.
