# Classe Master v146 — Bilan : toutes les classes sur la courbe, cartes du haut corrigées

**Aucun script SQL à exécuter dans cette version.**

## Ce qui change
- **Graphique « Moyenne par classe » (évolution hebdomadaire)** : il n'affichait que **3 classes** au maximum. Il en affiche maintenant **jusqu'à 6**, comme le graphique « Évolution mois par mois ». La classe ouverte reste toujours en premier.
- **Cartes du haut (Moyenne, Présence, Devoirs, Réussite)** : le texte « Pas encore de comparaison » s'affichait dans une pastille coupée sur deux lignes, et « … vs novembre » pouvait déborder sur un petit écran. Le texte « Pas encore de comparaison » est maintenant une simple légende, et les pastilles de variation passent à la ligne proprement.

## Limite connue
- Au-delà de 6 classes, seules les 6 premières sont tracées (la palette n'a que 6 couleurs, plus une pour « l'an passé »).

Fichiers : js/graphiques.js, css/graphiques.css, sw.js, outils/tests.js, NOUVEAUTES-v146.md
