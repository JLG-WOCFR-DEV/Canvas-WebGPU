# Passe 15 — Suivre une formule

Depuis le menu, le tableur ouvre la feuille d’un million de cellules sur sa source L577C116. Le clic, le toucher et le bouton au clavier effectuent la même édition. La valeur passe de 93,82 à 188,64. Les formules effectivement recalculées portent un trait bleu pendant 2,4 secondes. Le cadre de la source et le bilan chiffré restent affichés. L’adresse sans fragment ouvre toujours la feuille entière.

Le rejeu rétablit d’abord la valeur initiale avec une propagation complète. La case `bugGuideDirect` injecte ensuite le même défaut de parcours des dépendances que le scénario historique S1. Décocher la case, recadrer ou éditer une autre constante permet de poursuivre sur une feuille cohérente.

## Vérifications

- Le banc ouvre le lien du menu et agit sur la page publiée. Il compare le tableur avant la passe (commit `9a9a247`) et après, à la date figée du 30 novembre 2026 à 10 h à Paris. S1, S2 et S3 passent dans les deux versions. L’injection dans S1 fait échouer les mêmes trois vérifications a, b et c.
- Le banc historique du calendrier a également rejoué la référence v20 à cette même date, sans défaut injecté. Ses 16 scénarios passent, avec zéro erreur GPU, console ou page. Cette exécution a utilisé une copie temporaire du banc pour préserver les résultats archivés du calendrier.
- L’oracle du parcours reconstruit les valeurs depuis les constantes et propage les dépendances par balayage de la feuille. Il lit ensuite les pixels au centre et au bord des cellules visibles du calque superposé, y compris le cadre de la source. Il ignore les réglages du défaut. Le contrôle de fin de surlignage vérifie que le bilan et le cadre persistent.
- Sur 1 000 000 de cellules, 50 616 formules dépendent de la source. Les valeurs sont toutes conformes en mode normal. Avec le défaut, seuls deux voisins sont recalculés et 50 614 valeurs diffèrent du recalcul complet. Sur le bureau, 64 cellules portent le surlignage attendu, contre 2 avec le défaut. Sur le téléphone, ces nombres sont 19 et 2.
- Le rejeu complet retrouve les valeurs et les pixels attendus. La sortie directe du mode défectueux rétablit aussi toutes les valeurs. Le passage au petit palier puis l’activation au clavier donnent 509 dépendants sur 10 000 cellules.
- Les parcours ont été joués à la date figée et à la date réelle dans un seul Chrome headless à la fois. Les formats testés sont 1 200 × 760 et 360 × 640 à dpr 2. Le téléphone est émulé dans Chrome. Les ressources de polices distantes sont coupées dans le banc. Les seuils des tests historiques sont inchangés.

Les deux campagnes figurent dans `resultats_chromium.json`. Les captures `captures/p15-*.png` montrent le recalcul complet et le défaut au même cadrage.
