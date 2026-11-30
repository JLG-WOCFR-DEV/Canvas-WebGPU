# Passe 17 — Comparateur de plans

Le comparateur s’ouvre depuis la rubrique **Ingénierie** du menu. Le rez-de-chaussée fictif de la Maison des Ormes existe en deux révisions dans le même repère, en centimètres. La cloison du bureau est décalée de 50 cm vers l’est, la porte du séjour de 90 cm vers la cuisine et la baie passe de 1,60 m à 2,20 m. Les trois entrées du panneau latéral cadrent les zones correspondantes. Les boutons Avant et Après, le séparateur et les commandes de zoom restent utilisables à ce cadrage.

Le fond fixe, le mobilier et les éléments inchangés sont rasterisés ensemble, puis repris à l’identique dans les deux textures. Chaque révision complète ce fond avec les éléments modifiés. Le fragment shader WebGPU choisit le texel de chaque côté d’un seul trait vertical. Déplacer le séparateur réutilise les deux textures. Le zoom, le déplacement et le redimensionnement les régénèrent.

## Vérifications

- Le banc entre par le menu et lit le tampon présenté par WebGPU. Il compare les deux révisions entières à l’aide de trois emprises relevées sur le plan et contrôle chaque pixel du composite à trois positions du séparateur. Les deux versions sont identiques hors des emprises et les trois emprises contiennent des différences. Les déplacements du séparateur n’entraînent aucune rasterisation supplémentaire.
- `bugPlanRegistration`, dans le diagnostic, décale la version Après de 8 pixels CSS. En date figée, le même oracle trouve 177 596 pixels divergents hors des emprises sur bureau et 79 146 sur téléphone. Le seuil du contrôle reste à zéro écart.
- Les essais à date figée et à date réelle couvrent une fenêtre de bureau de 1 440 × 905 px et un téléphone émulé de 390 × 844 px, à dpr 2. Ils vérifient le glissement à la souris et au toucher, les flèches du clavier, les trois raccourcis de cadrage, le zoom et le retour à la vue générale.
- La référence v20 du calendrier passe ses 16 cas sans défaut aux deux dates, sans erreur GPU, console ou page. SwiftShader est resté bloqué avant le premier verdict. Les deux campagnes ont abouti sur une copie temporaire du banc en Chrome avec le GPU natif, avec les mêmes assertions.

Les résultats sont dans `resultats_chromium.json`. Les captures à dpr 2 montrent la vue d’ensemble sur bureau et téléphone et la comparaison centrée sur la porte du séjour.
