# Progression — Cerveau marché

Branche de travail : `maj-cerveau-marche`. Sauvegarde : tag et branche `sauvegarde-avant-cerveau-marche` / `sauvegarde/avant-cerveau-marche` (poussés).

| Phase | Sujet | Statut |
|---|---|---|
| 0 | Sauvegarde | fait |
| 1 | Comprendre l'existant + instantané de non-régression | fait |
| 2 | Données (volume, COT, intermarché) | fait |
| 3 | Fiches de connaissances | fait |
| 4 | Détecteurs + tests | à faire |
| 5 | Note des scénarios ICT | à faire |
| 6 | Affichage sobre | à faire |
| 7 | Rayle : cerveau, voix, explications | à faire |
| 8 | Vérification | à faire |
| 9 | Publication et retour arrière | à faire |

## Notes phase 0
- Les fichiers non suivis `modules/terminal-trading/relais-pc/relais.log` (journal local) et `ui/assets/ville-source.mp4` (11 Mo) n'ont pas été commités : ils n'ont pas leur place dans le dépôt public. Seul `PROMPT-CERVEAU-MARCHE-RAYLE.md` a été commité (`wip: état avant cerveau marché`).
- `wrangler whoami` répond (compte connecté). Le Worker de production est dans `worker/` ; aucune config `wrangler.toml` suivie dans ce dossier : version déployée à relever en phase 1 si le Worker doit changer.

## Notes phases 2 et 3
- Codes CFTC vérifiés dans le jeu Legacy futures only (6dca-aqww) : Or 088691, WTI 067651, E-mini S&P 13874A, Nasdaq mini 209742, Bitcoin 133741, SOL (CME) 177741. Nom du marché contrôlé à chaque lecture. SOL : 70 semaines seulement (index 52 semaines possible, 156 non). Doge : non disponible (contrat Coinbase Derivatives, hors périmètre demandé).
- FRED (CSV public, sans clé) accessible depuis cette machine ; lecture par le robot GitHub (lot horaire, garde-fou 6 h COT / 20 h FRED). Aucun secret à ajouter. Le dollar réutilise le DXY Yahoo déjà publié (yahoo-2y.json) ; DTWEXBGS est conservé en repli.
- Volume fiable : or (Binance XAUUSDT), Bitcoin, Solana = volume réel ; Nasdaq 100 et S&P 500 = indices sans volume fiable (VSA et zones de valeur « non disponible », Wyckoff sur le prix seul). Garde supplémentaire à l'exécution : si plus de 5 % des 200 dernières bougies de l'unité n'ont aucun volume, le volume est jugé non fiable pour cette unité.
- 28 fiches (COT 5, Wyckoff 9, VSA 6, valeur 3, intermarché 4, note 1) ; module embarqué régénéré ;  mis à jour (13 fichiers).
