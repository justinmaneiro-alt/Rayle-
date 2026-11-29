# Progression — Cerveau marché

Branche de travail : `maj-cerveau-marche`. Sauvegarde : tag et branche `sauvegarde-avant-cerveau-marche` / `sauvegarde/avant-cerveau-marche` (poussés).

| Phase | Sujet | Statut |
|---|---|---|
| 0 | Sauvegarde | fait |
| 1 | Comprendre l'existant + instantané de non-régression | fait |
| 2 | Données (volume, COT, intermarché) | fait |
| 3 | Fiches de connaissances | fait |
| 4 | Détecteurs + tests | fait |
| 5 | Note des scénarios ICT | fait |
| 6 | Affichage sobre | fait |
| 7 | Rayle : cerveau, voix, explications | fait |
| 8 | Vérification | fait |
| 9 | Publication et retour arrière | fait |

## Notes phase 0
- Les fichiers non suivis `modules/terminal-trading/relais-pc/relais.log` (journal local) et `ui/assets/ville-source.mp4` (11 Mo) n'ont pas été commités : ils n'ont pas leur place dans le dépôt public. Seul `PROMPT-CERVEAU-MARCHE-RAYLE.md` a été commité (`wip: état avant cerveau marché`).
- `wrangler whoami` répond (compte connecté). Le Worker de production est dans `worker/` ; aucune config `wrangler.toml` suivie dans ce dossier : version déployée à relever en phase 1 si le Worker doit changer.

## Notes phases 2 et 3
- Codes CFTC vérifiés dans le jeu Legacy futures only (6dca-aqww) : Or 088691, WTI 067651, E-mini S&P 13874A, Nasdaq mini 209742, Bitcoin 133741, SOL (CME) 177741. Nom du marché contrôlé à chaque lecture. SOL : 70 semaines seulement (index 52 semaines possible, 156 non). Doge : non disponible (contrat Coinbase Derivatives, hors périmètre demandé).
- FRED (CSV public, sans clé) accessible depuis cette machine ; lecture par le robot GitHub (lot horaire, garde-fou 6 h COT / 20 h FRED). Aucun secret à ajouter. Le dollar réutilise le DXY Yahoo déjà publié (yahoo-2y.json) ; DTWEXBGS est conservé en repli.
- Volume fiable : or (Binance XAUUSDT), Bitcoin, Solana = volume réel ; Nasdaq 100 et S&P 500 = indices sans volume fiable (VSA et zones de valeur « non disponible », Wyckoff sur le prix seul). Garde supplémentaire à l'exécution : si plus de 5 % des 200 dernières bougies de l'unité n'ont aucun volume, le volume est jugé non fiable pour cette unité.
- 28 fiches (COT 5, Wyckoff 9, VSA 6, valeur 3, intermarché 4, note 1) ; module embarqué régénéré ; connaissances-test mis à jour (13 fichiers).

## Notes phase 4
- Modules purs dans agent-trading/front/or/ : cerveau-config (tous les seuils), cerveau-base, cerveau-vsa, cerveau-wyckoff, cerveau-valeur, cerveau-cot, cerveau-intermarche, cerveau-note. ict-v2 (scellé) non touché.
- Choix pris seul : moyennes VR/SR sur les 20 bougies PRÉCÉDENTES ; bornes de range = 5e / 95e centile des mèches, tirées du cœur de la fenêtre (sans les 5 dernières bougies) ; un range qui suit une tendance démarre à l'extrême de cette tendance (le climax) ; PS/PSY et BU non détectés (pas de règle chiffrée) ; POC libre au-delà de la cible : au plus un trajet (entrée-cible) au-delà ; sans volume, SOS/SOW/LPS/LPSY sont lus sur l'amplitude seule.
- Tests : fiches 204, VSA 35, Wyckoff 46, valeur 36, COT+intermarché 50, note 27 (dont 1 024 combinaisons de verdicts et la non-régression ICT sur 12 séries / 23 scénarios). Ajoutés à npm test.

## Notes phases 5 à 9
- Note des scénarios branchée au terminal (cerveau-or.js, ict-or.js, ict-dessin.js, ict-objets.js, graphique-or.js), couches Wyckoff / VSA / valeur, panneau Contexte, outil cerveau_marche (analyste.js), fiches ciblées (connaissances.js), version 2026.11.29.1.
- Fichiers verrouillés (outils.js, cerveau.js) remis à l'identique : le test verrou-v8 passe.
- Worker : non modifié, non redéployé (version en place 99331c28-1102-4ba9-bebd-51381c68cb8a).
- Voir RAPPORT-CERVEAU-MARCHE.md et RETOUR-ARRIERE-CERVEAU-MARCHE.md.
