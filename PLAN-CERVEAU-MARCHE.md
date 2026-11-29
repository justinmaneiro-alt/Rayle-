# Plan — Cerveau marché (où chaque pièce se branche)

Principe : **aucun second système**. Mêmes formats, même système de couches, même style que l'ICT. Les nouveaux blocs ne font que **noter** les scénarios ICT existants (`ict-scenarios.js`) ; ils ne les filtrent ni ne les modifient. `ict-v2.js` (scellé SHA-256) n'est **jamais** touché.

## Existant réutilisé
| Besoin | Composant existant |
|---|---|
| Bougies d'une unité | `moteur.serie()` (terminal `or.html`), même série que `ict-or.js` ; `{t,o,h,l,c,v}` |
| Scénarios A/B | `ict-scenarios.js` (`scenariosIct`, 2 au plus) ; objets nommés `ict-objets.js` ; dessin `ict-dessin.js` (carré « A · rebond ») |
| Couches | `COUCHES_ICT` (`ict-or.js`) → menu Couches (`graphique-or.js`, `terminal-pro.js`), mémorisées par `localStorage` |
| Données publiques | robot `donnees.yml` → `outils-donnees/snapshots.mjs` → branche `donnees` → lecture `donnees/routes.js` (`planRoute`) + `couche.js` (cache local, hors ligne). Aucun Worker. |
| COT | `app-pc/terminal-donnees.mjs` (`cot()`, rapports TFF/désagrégé) : **inchangé** ; la nouvelle série Legacy est à part |
| Cerveau | `docs/connaissances/*.md` → `trader-pro/outils/connaissances.mjs` → `connaissances-data.js` ; choix par mots-clés `trader-pro/point/connaissances.js` |
| Outils de Rayle | `trader-pro/cerveau/analyste.js` (`lecture_ict`, `lecture_graphique`) + `outils.js` (`lectureLocale`, surlignages) + consignes `core/intelligence/cerveau.js` |
| Alertes | alertes de scénarios ICT existantes : on ajoute seulement la note dans le texte |

## Nouvelles pièces (dossier `agent-trading/front/or/`, préfixe `cerveau-`)
- `cerveau-config.js` : **tous les seuils**, commentés en français.
- `cerveau-vsa.js`, `cerveau-wyckoff.js`, `cerveau-valeur.js`, `cerveau-cot.js`, `cerveau-intermarche.js` : fonctions pures (bougies / séries → événements ou verdict).
- `cerveau-note.js` : verdicts → note FORT / MOYEN / FAIBLE, choix principal / alternatif, textes « pourquoi ».
- `cerveau-or.js` : colle (calcul **à la clôture de bougie** et au changement d'actif / d'unité, cache par clé `(actif, unité, dernière bougie)`, chargement des données).
- `cerveau-dessin.js` : lignes fines et petites étiquettes (Wyckoff, VSA, valeur) ; badge de note ajouté au carré du scénario existant.
- Données : `outils-donnees/cerveau.mjs` (COT Legacy, FRED) → `cerveau-cot.json`, `cerveau-fred.json` sur la branche `donnees`.
- Fiches : `docs/connaissances/08…13-*.md` (COT, Wyckoff, VSA, valeur, intermarché, note des scénarios).

## Décisions prises seul (phase 1)
1. **Pas de modification du Worker** : toutes les données passent par les snapshots GitHub (PC éteint OK, 0 requête Worker ajoutée). Pas de retour arrière Worker nécessaire.
2. Le jeu de référence de non-régression est dans `trader-pro/tests/cerveau/` (bougies gelées + sortie ICT actuelle de 12 séries, 23 scénarios).
3. Les couches du cerveau sont rattachées au mode ICT (comme les couches ICT) : actives par défaut quand l'ICT est affiché.
4. L'ICT affiche déjà au plus deux scénarios (A, B) : la règle « deux au maximum » est déjà vraie.
