# Classe Master v147 — Exercices d’application (non comptés)

**Aucun script SQL à exécuter dans cette version.**

## Ce qui change
- **Nouveau type d’évaluation : « Exercice d’application »**, à côté du Devoir et de la Composition. Bouton **+ Exercice d’application** sur la page Notes (note sur 10 par défaut), ou choix « Exercice d’application » dans le menu Type d’une évaluation existante.
- **Jamais compté** : un exercice d’application n’entre ni dans les moyennes (élève, classe, trimestre, annuelle), ni dans les rangs, ni dans les bulletins, ni dans les relevés de notes (A4 paysage compris), ni dans les graphiques de la classe et du Bilan, ni dans les données partagées aux parents.
- **Suivi des séances** : la page Notes a une section « Exercices d’application » (liste + courbe de la moyenne de la classe exercice après exercice). La fiche d’un élève a une carte « Exercices d’application » : moyenne de ses exercices, courbe comparée à la classe, tendance et détail.
- Le coefficient n’est pas proposé pour un exercice (il ne compte pas).

## Données
Un exercice est une évaluation avec `ty:"x"` : synchronisation, export et import le conservent sans changement. Les anciennes données ne sont pas modifiées.

## Limites connues
- Le relevé PDF d’un exercice précis reste téléchargeable depuis sa page (téléchargement volontaire).
- Les alertes « élèves à suivre » et les statistiques annuelles par élève ignorent les exercices.

Fichiers : js/notes.js, js/events.js, js/progression.js, js/moyennes.js, js/bulletins.js, js/releve-cahier.js, js/compare.js, js/graphiques.js, js/stats-eleve.js, js/suivi.js, js/share.js, sw.js, outils/tests.js, NOUVEAUTES-v147.md
