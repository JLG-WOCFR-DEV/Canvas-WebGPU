# Passe 19 — Relecture et commandes clavier

En relecture, Suivant et Précédent positionnent l’horloge sur le début exact de l’alerte. Si plusieurs alertes commencent au même instant, leur numéro détermine leur ordre. Le parcours respecte les filtres. Après un déplacement du curseur, la recherche repart de l’heure affichée.

Dans Timeline, les commandes qui ont le focus conservent leur traitement natif d’Espace. Sur le fond de la page, Espace commande toujours la lecture.

Le banc local utilise les boutons publics et vérifie la fiche d’incident et l’état du bouton Piano roll et du transport. Sur la rafale qui commence après la minute 5723, il attend 256, 257, 256. Sur Piano roll, il attend une vue activée et un transport à l’arrêt. Les cases de défaut reproduisent le saut d’une minute et la capture globale d’Espace. Les comparaisons de rendu gardent leurs seuils précédents. Les captures des deux contrôles sont à dpr 2.

[Résultats des interactions](resultats_chromium.json)

La [référence v20](reference_v20_p19.json) a été rejouée avec Chrome et le GPU natif. À date figée, tous les scénarios passent. À date réelle, C1 échoue sur la netteté du chiffre « 1 » en vue Mois à dpr 1, avec un écart maximal de 12/255 pour un seuil de 8/255. Le calendrier et ses seuils sont ceux de la référence.
