# Passe 16 — Du studio de perforation à OXYPANEL

Dans le studio, la liste et le clic sur la façade sélectionnent le panneau à inspecter. Le contour bleu indique le choix. Cliquer sur une découpe sélectionne son panneau et agrandit la découpe comme auparavant. Le bouton « Inspecter ce panneau » ouvre un autre onglet et conserve le motif éditable dans le studio.

Le transfert contient un instantané en millimètres, avec l’origine au coin supérieur gauche du panneau. OXYPANEL utilise ses entités natives de cercle et d’oblong, y compris pour les rayons modifiés manuellement. Le transfert reprend la marge de bord. OXYPANEL affiche le pont minimal du studio à titre de repère et applique ses classes selon l’épaisseur de tôle. Le panneau est cadré entier, l’onglet Analyse est sélectionné et le calcul utilise le système de tâches d’OXYPANEL. Sur téléphone, le bouton « Analyse » ouvre le tiroir.

L’instantané reste disponible si l’onglet OXYPANEL est actualisé. Il est propre à cet onglet. Si l’ouverture est bloquée, le studio affiche une erreur. Une adresse de réception ouverte sans instantané affiche un message et un document vide.

## Banc

- Sur bureau, le banc change le pas à 12 mm et la marge à 9 mm, agrandit une fente par un clic et active le transfert au clavier. Les 6 806 découpes conservent leur position, leur demi-entraxe et leur rayon à l’identique. Le rayon édité passe de 4,955777 mm à 9,155777 mm. Le chevauchement mesuré par OXYPANEL est de 2,125840 mm, égal au calcul indépendant à 10⁻⁹ mm près.
- La case `bugInspectRadius` dans les tests du studio force le transfert des rayons générés. L’oracle compare les données de la scène source aux entités reçues. Il trouve une divergence avec le défaut et zéro en mode normal.
- Le banc vérifie le contour bleu dans le calque du studio et lit les pixels d’acier et de découpe dans une capture OXYPANEL. Il vérifie aussi le transfert d’un panneau vide, l’actualisation de l’onglet, l’ouverture sans instantané et le parcours tactile sur un téléphone émulé de 390 × 844 px. Les 4 237 découpes rondes du téléphone sont transférées sans divergence. Le bouton « Fermer » du tiroir reste atteignable sous le bandeau du menu.
- En date figée, P1 à P3 passent avant et après la passe. O5 et O8 échouent tous deux sur leur contrôle d’image (c) avant et après, dans le même Chrome headless à dpr 2. Les contrôles historiques gardent leurs attentes et leurs tolérances. Le banc de la passerelle ne charge aucune ressource distante.
- Le banc historique du calendrier rejoue v20 sans défaut injecté sur une copie temporaire. Les 16 cas passent en date figée et en date réelle, avec zéro erreur GPU, console ou page.

Le rapport est dans `resultats_chromium.json`. Les quatre captures `captures/p16-*.png` sont à dpr 2.
