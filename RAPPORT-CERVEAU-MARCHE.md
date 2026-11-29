# RAPPORT — Mise à jour « Cerveau marché »

COT · Wyckoff · VSA · zones de valeur · intermarché · note des scénarios ICT. Branche `maj-cerveau-marche`, fusionnée dans `main` (voir `RETOUR-ARRIERE-CERVEAU-MARCHE.md` pour revenir en arrière).

## 1. Ce qui a changé, et où le voir

- **Terminal (or.html), bouton ICT** : chaque scénario ICT (A / B) porte une **note FORT / MOYEN / FAIBLE** dans son petit carré (« A · MOYEN » ; cadre épais pour FORT, cadre en tirets et texte atténué pour FAIBLE). Un appui ouvre le détail : principal ou alternatif, entrée, invalidation, cible, une phrase « pourquoi », puis ✔ (confirme), ✖ (gêne), – (neutre ou non disponible) pour les cinq blocs, avec leurs chiffres.
- **Menu Couches** : quatre cases (Note des scénarios, Wyckoff, VSA, Zones de valeur), activées par défaut quand l'ICT est affiché ; l'état est mémorisé par appareil (accès au stockage protégé).
- **Wyckoff** : deux fines lignes pointillées (bornes du range), « Accumulation probable · Phase C », étiquettes SC / AR / ST / Spring / Test / UT / UTAD / SOS / SOW / LPS / LPSY pour le range actif et le dernier archivé (à l'écran : au plus les 2 derniers événements de chaque type).
- **VSA** : petits triangles de 8 px (pleins = confirmé, creux = à confirmer) sur les 30 dernières bougies ; explication au toucher.
- **Zones de valeur** : lignes pointillées POC / VAH / VAL de la veille (J-1) et de la semaine précédente (S-1), étiquettes courtes au bord droit (« POC libre S-1 »…), couleur neutre.
- **Panneau « Contexte marché »** (sous le graphique, hors du graphique) : COT en H4 et Daily seulement (biais, index commerciaux et spéculateurs, date du rapport, mini-courbe 52 semaines) et intermarché (dollar, taux réel, taux 10 ans : direction sur 5 jours, relation active ou inactive, date de la donnée).
- **Rayle** : nouvel outil `cerveau_marche` (lit l'actif et l'unité AFFICHÉS), 28 fiches de connaissances chargées **seulement quand elles servent** (jamais les six fichiers d'un coup), consignes de réponse (courtes, « probable », datées, sans chiffre inventé).
- **Données** (robot GitHub, PC éteint) : `cerveau-cot.json` (COT Legacy futures only, 210 semaines, 6 contrats) et `cerveau-fred.json` (DFII10, DGS10, DTWEXBGS), publiés sur la branche `donnees`.

La note **ne filtre, ne masque, ne retarde et ne modifie jamais** un scénario ICT (entrée, invalidation, cible, direction identiques : prouvé par test, §5). Aucun taux de réussite, aucun backtest.

## 2. Choix pris seul (sans vous poser de question)

1. **Aucune modification du Worker Cloudflare** : les données passent par les snapshots GitHub, comme le reste de Rayle (PC éteint OK). Donc rien à déployer, aucun secret à ajouter, aucune requête Worker en plus.
2. **Fichiers verrouillés intacts** (`trader-pro/cerveau/outils.js`, `core/intelligence/cerveau.js`, `actions.js`… : test `verrou-v8`) : l'outil est branché par `analyste.js`, les consignes de réponse par les fiches de connaissances. Conséquence : le **repli sans IA** de Rayle (`lectureLocale`, dans un fichier verrouillé) n'a pas été étendu au cerveau marché (voir §8).
3. Les couches du cerveau sont rattachées au mode ICT (comme les couches ICT) ; le « graphique propre » (bouton Détails) ne les éteint pas.
4. **Volume fiable** : or (volume Binance XAUUSDT), Bitcoin, Solana = volume réel ; **Nasdaq 100 et S&P 500 = indices sans volume fiable** → VSA et zones de valeur « non disponible », Wyckoff sur le prix seul (« sans volume »). Garde à l'exécution : si plus de 5 % des 200 dernières bougies de l'unité n'ont aucun volume, le volume est jugé non fiable pour cette unité.
5. Le dollar réutilise le **DXY déjà publié** (Yahoo, `yahoo-2y.json`) ; l'indice large FRED `DTWEXBGS` est gardé en repli. Taux réel : FRED `DFII10` ; taux nominal : FRED `DGS10` (CSV public sans clé, accessible : aucun secret).
6. Moyennes VR / SR sur les 20 bougies **précédentes** (la bougie lue est exclue, sinon un pic se dilue lui-même).
7. Wyckoff : bornes du range = 95e / 5e centile des mèches, tirées du **cœur** de la fenêtre (sans les 5 dernières bougies, pour qu'une cassure toute récente ne déplace pas les bornes) ; un range qui suit une tendance **commence à l'extrême de cette tendance** (le climax) ; les événements ne sont lus que **pendant la vie du range** (jusqu'à la première clôture sortie de plus d'une hauteur) ; un SOS / SOW qui est le même événement qu'un UT / spring (même bougie) n'est pas compté deux fois ; 10 bougies au moins entre deux événements du même type. **PS / PSY et BU ne sont pas détectés** (la spécification ne donne aucune règle chiffrée).
8. Sans volume fiable, SOS / SOW / LPS / LPSY sont lus sur l'amplitude seule (étiquette « sans volume »).
9. Zones de valeur : un POC libre « au niveau de la cible ou au-delà » compte s'il est au plus à **un trajet** (entrée → cible) au-delà de la cible ; une période couverte à moins de 60 % par des bougies M15 n'a pas de profil. Quand un obstacle (POC dans le premier tiers) **et** un aimant (cible près d'un niveau) existent ensemble, le verdict est **neutre**.
10. Un rapport COT de plus de 21 jours, ou une série FRED de plus de 7 jours, est « non disponible » ; les dates sont affichées partout.
11. **Alertes** : il n'existe aucune alerte de scénarios ICT dans l'application (les alertes du copilote portent sur autre chose). Conformément à la consigne, **aucune alerte n'a été créée** et la note n'a donc été ajoutée à aucun message d'alerte.
12. Fichiers non suivis `modules/terminal-trading/relais-pc/relais.log` (journal local) et `ui/assets/ville-source.mp4` (11 Mo) : **non commités** (pas leur place dans un dépôt public). Seul le prompt a été commité au titre du « wip ».
13. Version de l'application passée à `2026.11.29.1` (index.html, sw.js, precache.json, version.js, or.html) et les 13 nouveaux fichiers ajoutés à `precache.json` (hors ligne).

## 3. Seuils finaux

Tous dans **un seul fichier commenté en français** : `agent-trading/front/or/cerveau-config.js` (aucun nombre magique dans les détecteurs). Principaux : climax VR ≥ 2,0 et SR ≥ 1,5 ; volume d'arrêt VR ≥ 1,5 sur 10 bougies ; absence de demande / d'offre SR ≤ 0,7 et volume sous les 2 précédentes ; effort sans résultat VR ≥ 1,5 et SR ≤ 0,8 ; range ≥ 15 bougies, 80 % des clôtures dedans, 1,5 à 8 ATR, 2 touches par borne (0,25 ATR) ; spring / UT : dépassement ≥ 0,1 ATR, réintégration en ≤ 3 bougies (VR ≤ 1,0 propre, > 1,5 à confirmer) ; test : 10 bougies, 0,5 ATR ; SOS / SOW : SR ≥ 1,2, VR ≥ 1,3 ; 100 tranches et 70 % du volume ; COT : index 52 semaines (156 en détail), seuils 80 / 20 ; intermarché : corrélation 60 jours ≤ −0,30, direction sur 5 jours à 0,5 écart-type ; note : FORT = au moins 2 « confirme » et aucun « gêne », FAIBLE = plus de « gêne » que de « confirme », MOYEN = le reste.
**Aucun seuil de la spécification n'a eu besoin d'être modifié** : la rareté VSA est respectée (chaque signal sous 5 % des bougies ; maximum observé 2,2 %). Les paramètres que la spécification ne chiffrait pas (bornes en centiles, délai entre événements, couverture minimale, plafond du POC libre) sont dans le même fichier de configuration.

## 4. Sources de données

| Donnée | Source | Rafraîchissement |
|---|---|---|
| COT (Commerciaux, Non-commerciaux) | CFTC, rapport **Legacy, futures only** (jeu 6dca-aqww). Codes **vérifiés** dans les données officielles : Or 088691, WTI 067651, E-mini S&P 13874A, Nasdaq mini 209742, Bitcoin 133741, SOL (CME) 177741 ; le nom du marché est contrôlé à chaque lecture | robot GitHub, lot horaire, au plus une lecture toutes les 6 h (le rapport est hebdomadaire) |
| Taux réel / nominal US 10 ans, indice large du dollar | FRED (CSV public) : DFII10, DGS10, DTWEXBGS | au plus une lecture toutes les 20 h |
| DXY, séries journalières or / Nasdaq / S&P 500 | snapshots Yahoo déjà publiés par le robot | inchangé |
| Bougies et volume | ceux du terminal (aucune source nouvelle) | inchangé |

Doge et autres cryptos : COT « non disponible ». Solana : contrat CME existant depuis 2025, **70 semaines** seulement (index 52 semaines possible, index 156 semaines non). Pétrole : contrat WTI lu, mais le terminal ne propose pas le pétrole.

## 5. Résultats des tests

- `npm test` complet : **passe** (code de sortie 0), y compris les anciens tests ICT (ict, ict-v2, ict-épuré, ict-complet) et le **verrou v8** (fichiers de fenêtres, réponses animées et images inchangés).
- Nouveaux tests (script `test:cerveau`, appelé par `npm test`) : fiches 204 · VSA 35 · Wyckoff 46 · zones de valeur 37 · COT + intermarché + robot de données 50 · note 27 (dont **1 024 combinaisons de verdicts** comparées à la définition écrite à part) · calcul complet, dessin et colle 207 · réponses de Rayle 67 · connaissances 18.
- **Non-régression ICT** : sur l'instantané figé de la phase 1 (or, Nasdaq 100, Bitcoin × M15, H1, H4, Daily = 12 séries, 23 scénarios), les scénarios ICT sont **strictement identiques** (direction, zone d'entrée, invalidation, cible) une fois la note ajoutée : 0 différence. `ict-v2.js` (scellé SHA-256) n'a pas été touché.
- Bancs Chrome réels (PC, tablette, téléphone au format S23 Ultra) `cerveau-marche-chrome.mjs` et `cerveau-marche-chrome2.mjs` : 17 vérifications OK, **aucune erreur ni avertissement de console**.

## 6. Vérification de la phase 8, point par point

1. Tests unitaires : OK (§5).
2. Non-régression ICT : OK, 0 différence (§5).
3. Unités : tout est indexé par (actif, unité) ; en Chrome, après chaque changement d'unité le cerveau lit bien l'unité affichée ; le COT est absent du panneau et non compté en M15 et H1.
4. Réalisme sur données réelles (tableau ci-dessous) : chaque signal VSA reste sous 5 % (max 2,2 %), aucun chevauchement de ranges. Contrôle visuel dans Chrome sur trois vues (or H4 PC, or H1 téléphone, or H4 tablette) : spring, test, UT, SC, AR, marqueurs VSA et lignes de valeur conformes aux définitions. **Je n'ai pas relu visuellement trois cas distincts par bloc sur chaque actif** : le contrôle repose surtout sur les tests sur séries synthétiques et sur le tableau de fréquences.
5. Données : COT comparé à la source CFTC (3 actifs, 5 dates, ci-dessous) ; dernières valeurs FRED cohérentes (DFII10 2,73 %, DGS10 4,85 %, DTWEXBGS 123,60 ; dates affichées) ; **source coupée simulée** : chaque bloc dit « non disponible » (et la copie locale datée répond quand le réseau tombe, comme prévu pour le hors-ligne).
6. Note : toutes les combinaisons testées (§5) et trois scénarios réels justifiés à la main (§7).
7. Performance : calcul à la clôture de bougie seulement. **Aucun recalcul pendant 25 s de ticks** (compteur inchangé). Temps de calcul au changement d'unité (Chrome headless sur PC) : M15 95 ms, H1 83 ms, H4 59 ms, Daily 214 ms (avant optimisation jusqu'à 410 ms : le formatage des nombres dans le VSA en était la cause). **Mémoire : 37 → 36 Mo après 20 changements d'unité** (ramasse-miettes forcé) ; test Node : 20 changements d'actif sans fuite.
8. Mobile : formats S23 Ultra (412×915) et tablette (1 024×768) : l'appui sur un objet ouvre la bulle, étiquettes abrégées sur téléphone, non-chevauchement des étiquettes vérifié par test (PC et téléphone).
9. Console : aucune nouvelle erreur ni avertissement.
10. Rayle : les neuf questions sont posées par la voie texte (§7). **La voie IA réelle (Gemini) n'a pas été exercée ici** (pas de clé dans cet environnement).
11. Plan gratuit : **0 requête Worker ajoutée par jour** (Worker non modifié ; données lues sur raw.githubusercontent.com avec cache local). Robot GitHub : au plus 6 requêtes CFTC toutes les 6 h et 3 requêtes FRED par jour, dans la boucle qui tourne déjà (aucun workflow nouveau).
12. Relecture du diff : code mort retiré (exports inutilisés, doublon de rendu de la note, variables inutiles), commentaires en français, **aucun secret ni chemin personnel** dans le diff (recherche de clés, adresses e-mail, chemins Windows : rien).
13. Droits d'auteur : 28 fiches en texte original ; test automatique : aucune citation longue, sources = titre et auteur uniquement, phrase vocale ≤ 25 mots.

### Fréquences et événements sur les 300 dernières bougies (données réelles figées)

| Actif | Unité | Volume fiable | VSA (300 dernières bougies) | Fréquence max d'un signal | Wyckoff (300 dernières bougies) | Ranges |
|---|---|---|---|---|---|---|
| OR | M15 | non (50 % avec volume) | non disponible | — | Range indéterminé · Phase D : Spring, Test, SOW, LPSY, UT, SOS, LPS // Ré-accumulation probable · Phase E (archivé) | ok |
| OR | H1 | oui | climax_vente 7, climax_achat 7, volume_arret_bas 5, effort_bas 4, absence_offre 2, effort_haut 1, absence_demande 1, volume_arret_haut 2 | 2,2 % | Ré-accumulation probable · Phase D : Spring@490 SOS@498 // Range indéterminé · Phase C (archivé) : UT, TestUT | ok |
| OR | H4 | oui | volume_arret_bas 2, climax_vente 3, absence_demande 2, effort_bas 2, absence_offre 1, effort_haut 4, climax_achat 2 | 2,0 % | Accumulation probable · Phase C : UT@463 TestUT@465 Spring@474 UT@485 TestUT@486 // Re-distribution probable · Phase E (archivé) : UT, TestUT, SOW | ok |
| OR | J | oui | climax_vente 4, absence_demande 2, absence_offre 2, volume_arret_bas 1, effort_bas 4, volume_arret_haut 1 | 0,8 % | Distribution probable · Phase E (archivé) : UTAD, Spring, SOW, LPSY… | ok |
| NASDAQ | M15, H1, H4, J | non (0 % avec volume : indice) | non disponible | — | lu sur le prix seul (« sans volume ») : un range actif et un archivé par unité | ok |
| BTC | M15, H1, H4 | non (45 à 82 % avec volume dans l'instantané Yahoo du robot) | non disponible | — | lu sur le prix seul | ok |
| BTC | J | oui | absence_demande 1, climax_vente 2, absence_offre 3, climax_achat 2 | 1,2 % | Range indéterminé · Phase C : UT@468 Spring@491 Test@492 // Distribution probable · Phase E (archivé) | ok |

Le « non » du Bitcoin intraday vient du volume incomplet de l'instantané du robot (Yahoo) : dans le terminal réel, le Bitcoin lit un volume complet (Kraken) et la lecture VSA est disponible (vérifié en Chrome : 5 signaux récents en H1). L'or M15 de l'instantané est lui aussi incomplet (le terminal utilise le volume Binance). Le tableau complet, ligne à ligne, se régénère avec `node trader-pro/tests/cerveau-realisme.mjs`.

### COT : comparaison avec la source CFTC

```
✓ OR 2026-11-17 : source CFTC commerciaux 77005/270755, non-commerciaux 210051/43919 ; Rayle 77005/270755/210051/43919
✓ OR 2026-11-10 : source CFTC commerciaux 70463/287985, non-commerciaux 226234/36127 ; Rayle 70463/287985/226234/36127
✓ NASDAQ 2026-11-17 : source CFTC commerciaux 164525/195392, non-commerciaux 73134/68829 ; Rayle 164525/195392/73134/68829
✓ NASDAQ 2026-05-12 : source CFTC commerciaux 163373/151110, non-commerciaux 71239/87224 ; Rayle 163373/151110/71239/87224
✓ BTC 2026-11-03 : source CFTC commerciaux 0/2123, non-commerciaux 15644/13414 ; Rayle 0/2123/15644/13414
```

## 7. Réponses de Rayle (voie texte)

Or, H4, bougies et séries figées du banc (le COT du banc est synthétique, d'où « 100/100 » ; dans le terminal réel l'or est à 93/100). Chaque réponse est vérifiée par test : elle commence par l'unité affichée, ne dit jamais « certain », ne donne aucun ordre, et **ne contient aucun nombre qui ne vienne de la lecture**.

> **Q : Pourquoi ce scénario est fort ?**
> En H4 : le scénario acheteur A est noté FORT. 2 blocs vont dans son sens et aucun ne le gêne : commerciaux à 100/100, acheteurs extrêmes (rapport du 17/11), biais de fond dans le sens du scénario ; dollar en baisse sur 5 jours (corrélation -0,98, donnée du 24/11) ; taux réel US 10 ans en baisse sur 5 jours (corrélation -0,98, donnée du 24/11)…. Une possibilité, pas une prévision. C'est toi qui décides.
>
> **Q : Qu'est-ce qui gêne ce scénario ?**
> En H4 : rien ne gêne le scénario A parmi les blocs lus. Je n'ai pas pu lire : Zones de valeur (non disponible ou non compté ici, ils comptent comme neutres). C'est toi qui décides.
>
> **Q : Que dit le COT sur l'or ?**
> En H4 : Commerciaux : index 100/100 sur 52 semaines, biais de fond haussier. Variation du net des commerciaux : +84 sur 1 semaine, +55 sur 4. Spéculateurs : index 0/100. Rapport du 17/11/2026 (positions du mardi). Le COT n'est pas un signal d'entrée, c'est un vent de fond. C'est toi qui décides.
>
> **Q : On est en accumulation ?**
> En H4 : Accumulation probable, Phase C : c'est probable, jamais certain, la phase ne se confirme qu'après coup. Bornes du range : 3 509,7 à 3 678,7. Derniers événements : Spring il y a 25 bougies, UT (upthrust) il y a 14 bougies, Test de l'upthrust il y a 13 bougies. C'est toi qui décides.
>
> **Q : C'est quoi un spring ?**
> Le Spring : Le prix passe sous la borne basse du range puis revient dedans : il ratisse les stops des vendeurs avant de repartir. C'est le test décisif de l'accumulation. Quand ça échoue : un spring qui ne réintègre pas le range est une vraie cassure ; sur fort volume sans test derrière, il est moins fiable.
>
> **Q : Montre-moi le spring**
> En H4 : je te montre le spring : à 3 467,57, il y a 25 bougies (à confirmer), contexte : accumulation probable, Phase C. Je pose un repère sur le graphique. C'est toi qui décides.
>
> **Q : Il y a de l'absence de demande ?**
> En H4 : non, pas d'absence de demande sur les 30 dernières bougies. C'est toi qui décides.
>
> **Q : Où est le POC de la semaine ?**
> En H4 : Zones de valeur non disponibles : bougies de 15 minutes avec volume indisponibles. C'est toi qui décides.
> *(le banc n'a pas de bougies M15 : Rayle dit « non disponible » au lieu d'inventer ; dans le terminal réel, le POC S-1 de l'or est lu, par exemple « POC libre S-1 » sur les captures.)*
>
> **Q : Le dollar aide l'or en ce moment ?**
> En H4 : dollar en baisse sur 5 jours, corrélation avec l'actif -0,98 sur 60 jours (donnée du 24/11/2026). La relation est active, et un dollar en baisse aide plutôt l'or. C'est toi qui décides.

Cas rédigés à la main et testés : scénario FAIBLE (« pas une interdiction », « je ne dis pas fort »), aucun scénario ICT (« rien de propre en ce moment »), sources coupées (« non disponible »), COT en H1 (« je ne le compte pas en H1 »).

### Trois scénarios réels, justifiés à la main (terminal réel, données publiques du jour)

« confirme » = le bloc va dans le sens du scénario ; « gêne » = à contre-sens. FORT = au moins 2 « confirme » et aucun « gêne » ; FAIBLE = plus de « gêne » que de « confirme » ; MOYEN = le reste.

```
OR H4
Scénario A (principal) haussier — NOTE MOYEN — entrée 3651.8–3661.2, invalidation 3651.8, cible 3684.4
   confirme COT : commerciaux à 93/100, acheteurs extrêmes (rapport du 17/11), biais de fond dans le sens du scénario
   neutre   Wyckoff : range indéterminé (phase C), aucun événement décisif dans les 20 dernières bougies
   neutre   VSA : aucun signal récent près de la zone
   neutre   Zones de valeur : aucun niveau de valeur près de la cible ni sur le début du trajet
   neutre   Intermarché : relation inactive en ce moment (dollar : corrélation -0,15, taux réel : corrélation 0,03)
Scénario B (alternatif) baissier — NOTE FAIBLE — entrée 3692.0–3721.0, invalidation 3721.0, cible 3429.5
   gene     COT : commerciaux à 93/100 … biais de fond à contre-sens du scénario
   gene     Zones de valeur : POC J-1 (3 635,5) sur le premier tiers du trajet, obstacle proche
   neutre   Wyckoff, VSA, Intermarché

NASDAQ H4
Scénario A (principal) baissier — NOTE MOYEN
   neutre   COT : commerciaux à 44/100, biais de fond neutre ; lecture moins nette (banques et arbitragistes mélangés)
   confirme Wyckoff : re-distribution probable (phase D), SOW il y a 3 bougies (sans volume)
   nd       VSA et Zones de valeur : indice sans volume fiable ; neutre Intermarché : relation inactive
Scénario B (alternatif) haussier — NOTE FAIBLE : Wyckoff gêne (même SOW, à contre-sens)

BTC Daily
Scénario A (principal) baissier — NOTE MOYEN
   confirme Wyckoff : distribution probable (phase E), LPSY il y a 17 bougies
   gene     VSA : absence d'offre sur la dernière bougie (volume ×0,5) à contre-sens du scénario
   neutre   COT (50/100) ; na Intermarché (non applicable au Bitcoin)
```

Justification : or A = 1 confirme, 0 gêne → MOYEN ✓ ; or B = 0 confirme, 2 gêne → FAIBLE ✓ ; Nasdaq A = 1 confirme, 0 gêne → MOYEN ✓ ; Nasdaq B = 0 confirme, 1 gêne → FAIBLE ✓ ; Bitcoin A = 1 confirme et 1 gêne → MOYEN ✓ (jamais FORT avec un « gêne »). Aucun FORT n'est apparu sur les données du jour : FORT exige deux confirmations sans aucune gêne, ce qui est volontairement rare (couvert par les tests synthétiques et la réponse « FORT » du §7).

## 8. Limites

- **Repli sans IA** : quand l'IA est en quota ou injoignable, Rayle répond avec l'ancien repli (prix et tendance), pas avec le cerveau marché : `lectureLocale` est dans un fichier verrouillé. La logique de réponse existe et est testée (`trader-pro/cerveau/reponses-cerveau.js`) ; elle est aussi renvoyée par l'outil `cerveau_marche` dans le champ `reponseSuggeree`. Brancher le repli demanderait de déverrouiller `outils.js` : **c'est votre décision**.
- Nasdaq 100 et S&P 500 : pas de volume fiable dans le terminal → VSA et zones de valeur « non disponible » (Wyckoff lu sur le prix seul). C'est voulu, pas une panne.
- COT : Doge et autres cryptos « non disponible » ; Solana : 70 semaines (pas d'index 156). Le dernier rapport publié est celui du 17/11 ; celui du 24/11 est attendu après le week-end de Thanksgiving.
- Intermarché : seulement or (dollar, taux réel) et Nasdaq / S&P 500 (taux nominal). Les données ont au moins un jour de décalage ; leur date est affichée.
- Zones de valeur S-1 : elles demandent 60 % de bougies M15 sur la semaine ; sur un actif dont le moteur n'a chargé que quelques jours de M15, S-1 peut être « non disponible ».
- Wyckoff : PS / PSY et BU non détectés ; sur un marché qui oscille longtemps autour d'une borne, un range peut contenir beaucoup d'événements (l'écran n'affiche que les 2 derniers de chaque type).
- Le calcul tourne sur le fil principal (50 à 220 ms mesurés sur PC) ; sur le S23 Ultra réel, la durée n'a pas été mesurée (test Chrome émulé).
- Les captures de contrôle sont dans `donnees-privees/captures-cerveau/` (dossier non publié).

## 9. Trois points à vérifier vous-même

1. **Sur votre Samsung Galaxy S23 Ultra réel** : ouvrir le terminal, ICT, or en H4, et appuyer sur un petit carré « A · … », sur « Spring » ou sur un triangle : la bulle doit s'ouvrir, lisible, sans chevauchement (mon test est une émulation Chrome du même format).
2. **Après la prochaine boucle du robot GitHub** (dans l'heure qui suit la fusion) : vérifier que `cerveau-cot.json` et `cerveau-fred.json` sont apparus sur la branche `donnees` et que le panneau « Contexte marché » affiche « Rapport du 17/11/2026 » (ou le suivant) en H4. Tant qu'ils n'existent pas, le panneau dit « non disponible » : rien n'est inventé.
3. **Avec l'IA réelle** (voix ou texte) : poser « Pourquoi ce scénario est fort ? » et « Que dit le COT sur l'or ? ». Elle doit appeler `cerveau_marche`, commencer par l'unité, dire « probable » et citer la date. Si elle répond sans l'outil, me le dire : il faudra ajuster la description de l'outil ou déverrouiller `cerveau.js`.
