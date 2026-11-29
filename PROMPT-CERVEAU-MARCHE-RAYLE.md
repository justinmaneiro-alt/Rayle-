# PROMPT — Mise à jour « Cerveau marché » de Rayle

COT · Wyckoff · VSA · Zones de valeur · Intermarché · Note des scénarios ICT

Dossier : `C:\Users\virgi\Documents\Rayle-` (Windows, PowerShell)

---

## 0. Ton rôle et les règles absolues

Tu es le développeur principal de Rayle. Tu travailles **en autonomie complète, sans me poser de questions**. Quand un choix se présente, tu prends l'option la plus raisonnable, tu la notes dans le rapport final et tu continues.

Le niveau attendu est celui d'un outil professionnel en production : pas de code mort, pas de « TODO » laissé derrière, pas de donnée de démonstration affichée comme réelle, pas de raccourci. Prends le temps qu'il faut. La qualité passe avant la vitesse.

### Objectif de la mise à jour

Rayle possède déjà l'ICT (concepts sur le graphique + scénarios en flèches pointillées). Cette mise à jour lui donne cinq blocs de connaissances supplémentaires, **réellement exploitables**, pour que chaque scénario ICT reçoive une **note (FAIBLE / MOYEN / FORT)** qui reflète tout ce que Rayle sait du marché à cet instant. But : que je voie tout de suite quels scénarios sont les plus plausibles, et que Rayle sache m'expliquer pourquoi.

### Règles non négociables

1. **Ne rien casser.** Restent intacts : l'ICT (détections, scénarios, entrées / invalidations / cibles), le terminal, la MA200 et ses flèches, les bougies de volume, la fenêtre COT, la fenêtre Marchés, la voix Sulafat, le système de fenêtres explicatives / réponses animées / images (verrouillé, ne pas modifier), l'indépendance de l'appli téléphone/tablette vis-à-vis du PC.
2. **Rien ne filtre, rien ne bloque.** Les nouveaux blocs ne suppriment, ne masquent et ne retardent jamais un scénario ICT. Ils ne modifient jamais son entrée, son invalidation ou sa cible. Ils donnent **seulement une note**.
3. **Aucun taux de réussite historique, aucun backtest affiché, aucun filtre statistique** sur les scénarios. C'est une décision ferme.
4. **Unités jamais mélangées** (M15, H1, H4, Daily) : ce qui est calculé sur une unité n'apparaît que sur cette unité. Rayle explique l'unité affichée, comme pour l'ICT.
5. **Pas de surcharge visuelle.** Tout est fin, discret, désactivable. Aucun grand rectangle coloré.
6. **100 % gratuit.** Cloudflare en plan gratuit, GitHub Actions, sources publiques gratuites. Aucun abonnement, aucune API payante.
7. **Aucune donnée inventée.** Si une donnée manque ou est périmée, le bloc concerné vaut « non disponible » (compté comme neutre) et Rayle le dit clairement.
8. **Droits d'auteur.** Le dépôt est public. Les fiches de connaissances sont une **synthèse originale rédigée par toi** : aucun passage copié d'un livre, aucune longue citation. Les sources sont citées par titre et auteur uniquement.
9. **Rayle conseille, elle ne décide pas et ne trade pas.** C'est moi qui prends mes positions sur XTB.
10. **Fluidité.** PC, tablette et Samsung Galaxy S23 Ultra doivent rester parfaitement fluides.

---

## Phase 0 — Sauvegarde (obligatoire avant toute modification)

Exécute dans l'ordre (PowerShell) :

1. `git status` : s'il y a des modifications non commitées, commite-les avec le message `wip: état avant cerveau marché`.
2. `git checkout main` puis `git pull`.
3. Crée et pousse la sauvegarde :
   - `git tag sauvegarde-avant-cerveau-marche`
   - `git push origin sauvegarde-avant-cerveau-marche`
   - `git branch sauvegarde/avant-cerveau-marche`
   - `git push origin sauvegarde/avant-cerveau-marche`
4. Si le Worker Cloudflare risque d'être modifié : relève la version actuellement déployée (`npx.cmd wrangler deployments list` depuis le dossier du Worker) et note-la pour le retour arrière.
5. Crée la branche de travail : `git checkout -b maj-cerveau-marche`.
6. Crée `PROGRESSION-CERVEAU-MARCHE.md` avec la liste des phases 0 à 9 et leur statut.

**Si une seule de ces étapes échoue, arrête-toi et explique-moi pourquoi. Aucune modification sans sauvegarde poussée sur GitHub.**

Ensuite, à la fin de **chaque** phase : mets à jour `PROGRESSION-CERVEAU-MARCHE.md`, commite (`cerveau-marche: phase N — …`) et pousse la branche `maj-cerveau-marche`.

**Reprise après interruption** (limite de quota, coupure) : relis ce prompt et `PROGRESSION-CERVEAU-MARCHE.md`, puis reprends à la première phase non terminée. Ne refais pas ce qui est validé.

---

## Phase 1 — Comprendre l'existant (lecture seule)

Avant d'écrire une ligne, lis et cartographie :

- `PROMPT-ICT-RAYLE.md` et toute l'implémentation ICT : base de connaissances ICT (format, emplacement), détecteurs, génération et dessin des scénarios en pointillés, manière dont Rayle reçoit le contexte ICT.
- Le terminal : bibliothèque graphique, système de couches/calques, gestion des unités, bougies de volume (source du volume par actif).
- La fenêtre COT : d'où viennent les données, quel rapport, quelle fréquence, quel cache.
- La fenêtre Marchés : données déjà disponibles (dollar/DXY, taux…).
- Le Worker Cloudflare (routes, cache, tâches planifiées, secrets existants) et les GitHub Actions.
- Comment Rayle construit son contexte pour les modèles d'IA (quels modèles, limites de taille de contexte, y compris le modèle local Dolphin 8B) et comment elle pilote le graphique (zoom, surlignage).
- La version téléphone/tablette (indépendante du PC).

Écris `PLAN-CERVEAU-MARCHE.md` (court) : où chaque nouvelle pièce se branche, et quels composants existants tu réutilises. **Réutilise les mêmes formats, le même système de couches et le même style que l'ICT.** Pas de deuxième système parallèle.

**Instantané de référence (non-régression)** : enregistre dans un fichier de test un jeu de bougies figé (pas des données live) pour l'or, le Nasdaq et le BTC sur M15, H1, H4 et Daily, et la sortie actuelle des scénarios ICT sur ce jeu (direction, entrée, invalidation, cible). Il servira en phase 8 à prouver que rien n'a changé côté ICT.

---

## Phase 2 — Données

### 2.1 Volume
Confirme la source du volume utilisée par les bougies de volume, actif par actif. Marque les actifs où le volume est fiable. Le VSA et les Zones de valeur n'utilisent **que** ce volume fiable. Sans volume fiable sur un actif, ces deux blocs valent « non disponible » pour cet actif.

### 2.2 COT
Réutilise le pipeline de la fenêtre COT. Il faut, par actif, les positions nettes hebdomadaires des **Commerciaux** et des **Non-commerciaux** (rapport **Legacy, futures only**), avec au moins **156 semaines** d'historique.

Contrats (codes CFTC à **vérifier** dans les données officielles, ne leur fais pas confiance aveuglément) :

| Actif | Contrat | Code indicatif |
|---|---|---|
| Or | Gold COMEX | 088691 |
| Pétrole (si présent) | WTI NYMEX | 067651 |
| S&P 500 (si présent) | E-mini S&P 500 | 13874A |
| Nasdaq | E-mini Nasdaq-100 | 209742 |
| Bitcoin | Bitcoin CME | 133741 |
| Solana | contrat CME Solana **s'il figure dans les rapports CFTC**, sinon « non disponible » | — |
| Doge et autres | « non disponible » | — |

Le rapport reflète les positions du **mardi** et paraît le **vendredi à 15h30 heure de New York**. Rafraîchissement hebdomadaire après publication (via la tâche planifiée existante), avec cache. La date du rapport est toujours conservée et affichée.

### 2.3 Intermarché
Séries journalières, au moins 1 an d'historique, mises en cache une fois par jour :

- **Dollar** : réutilise le DXY s'il existe déjà dans le projet, sinon la série FRED `DTWEXBGS` (indice large du dollar).
- **Taux réel US 10 ans** : FRED `DFII10`.
- **Taux nominal US 10 ans** : FRED `DGS10`.

FRED propose un CSV public sans clé (`https://fred.stlouisfed.org/graph/fredgraph.csv?id=SERIE`). Vérifie qu'il est accessible depuis le Worker ou une GitHub Action. Sinon utilise l'API FRED avec une clé gratuite et liste-la dans le rapport comme secret à ajouter, sans bloquer le reste. Ces séries ont un jour ou plus de décalage : la date de la dernière valeur est toujours conservée et affichée.

### 2.4 Contraintes
Toutes ces données doivent être disponibles sur téléphone et tablette **PC éteint**, comme le reste de Rayle. Respecte largement les limites du plan gratuit : cache, aucune interrogation en boucle.

---

## Phase 3 — Fiches de connaissances (le cerveau)

### Format
Même format et même mécanisme que la base de connaissances ICT. Si ce format manque d'un champ, étends-le sans casser l'ICT. Une fiche par concept, avec les champs :

- `id`, `nom`, `bloc`
- `definition` (2 à 4 phrases claires)
- `reconnaitre` (règles concrètes, avec les chiffres utilisés par les détecteurs)
- `unites` (où le concept compte)
- `annonce_souvent` (ce que ça annonce le plus souvent)
- `pieges` (quand ça échoue)
- `lien_ict` (correspondance avec les concepts ICT)
- `phrase_vocale` (25 mots maximum, naturelle à l'oral)
- `sources` (titre + auteur)

Rédaction : français clair, texte original. Le contenu ci-dessous est **la référence**. Reste fidèle, enrichis seulement avec des connaissances bien établies et ne contredis jamais ces règles.

---

### Bloc 1 — COT (positionnement)

**Principe.** Le rapport Commitments of Traders de la CFTC détaille chaque semaine les positions sur les marchés à terme américains. Les **Commerciaux** sont les acteurs qui se couvrent (producteurs, utilisateurs, banques) : ils achètent plutôt la baisse et vendent plutôt la hausse. Les **Non-commerciaux** (grands spéculateurs, fonds) suivent plutôt la tendance. Position nette = longs − shorts.

**COT Index** (par groupe) = (net actuel − plus bas du net sur 52 semaines) / (plus haut 52 semaines − plus bas 52 semaines) × 100. Une version sur 156 semaines peut être montrée dans le détail, pour le contexte long.

**Lecture.**
- Index des Commerciaux **≥ 80** : ils sont très acheteurs par rapport à leur année → **biais de fond haussier**.
- Index des Commerciaux **≤ 20** → **biais de fond baissier**.
- Entre les deux → **neutre**.
- Spéculateurs à un extrême (≥ 80 ou ≤ 20) : foule saturée d'un côté. C'est une information que Rayle mentionne, mais elle ne change pas le biais à elle seule.
- Variation du net sur 1 et 4 semaines : information complémentaire (accélération ou ralentissement).

**Pièges.** Le COT n'est pas un signal d'entrée, c'est un vent de fond. Un extrême peut durer des semaines. Les données ont déjà 3 jours le jour de leur publication. Sur les indices et le BTC, la catégorie « commerciaux » mélange banques et arbitragistes : la lecture y est moins nette que sur l'or ou le pétrole, et Rayle le précise.

**Unités.** H4 et Daily uniquement. Sur M15 et H1, le COT n'est ni affiché sur le graphique ni compté dans la note.

**Lien ICT.** Le COT fournit le biais de fond (higher timeframe bias). Un scénario ICT dans le sens du biais COT est porté par le vent de fond.

**Sources.** Larry Williams, *Trade Stocks and Commodities with the Insiders: Secrets of the COT Report* ; documentation officielle de la CFTC.

---

### Bloc 2 — Wyckoff

**Principe.** Derrière le marché agit un « opérateur composite » (l'argent institutionnel) qui accumule en bas et distribue en haut. Il y a trois lois : **offre et demande** ; **cause et effet** (la durée et la taille d'un range préparent l'ampleur du mouvement suivant) ; **effort et résultat** (le volume doit être cohérent avec le mouvement du prix). Le cycle compte quatre temps : accumulation → hausse → distribution → baisse. On parle de ré-accumulation et de re-distribution quand un range se forme en pleine tendance et la prolonge.

**Événements d'accumulation.** PS (support préliminaire), SC (climax de vente), AR (rebond automatique, qui fixe le haut du range), ST (test secondaire), **Spring** (passage sous le bas du range puis réintégration), Test du spring, **SOS** (signe de force : sortie par le haut avec volume), **LPS** (dernier point d'appui : repli sur faible volume avec un creux plus haut), BU (retour sur le haut du range).

**Événements de distribution** (miroir). PSY, BC (climax d'achat), AR (réaction automatique), ST, **UT / UTAD** (passage au-dessus du haut du range puis réintégration), **SOW** (signe de faiblesse), **LPSY**.

**Phases.**
- A : arrêt de la tendance précédente (climax + AR).
- B : construction de la cause, tests multiples.
- C : le test décisif (Spring ou UTAD).
- D : la demande (ou l'offre) prend le contrôle (SOS / LPS ou SOW / LPSY).
- E : sortie du range et tendance.

**Lien ICT.** Spring = balayage de liquidité sous les EQL / SSL. UTAD = balayage au-dessus des EQH / BSL. SOS / SOW = déplacement + cassure de structure (BOS / MSS). LPS / LPSY = retour sur un FVG ou un order block. Le range SC–AR (ou BC–AR) = dealing range, avec sa moitié haute en premium et sa moitié basse en discount.

**Pièges.** Un spring qui ne réintègre pas le range est une vraie cassure. La phase n'est certaine qu'après coup : Rayle dit toujours « probable ». Un spring sur fort volume sans test derrière est moins fiable.

**Sources.** Richard D. Wyckoff (cours originaux) ; David H. Weis, *Trades About to Happen* ; Hank Pruden, *The Three Skills of Top Trading* ; Rubén Villahermosa, *The Wyckoff Methodology in Depth*.

**Règles de détection** (sur l'unité affichée uniquement ; seuils dans le fichier de configuration) :

Notations : ATR(14) de l'unité ; **VR** = volume / moyenne des 20 derniers volumes ; **SR** = (haut − bas) / moyenne des 20 dernières amplitudes.

- **Range** : au moins 15 bougies dont au moins 80 % des clôtures restent entre une borne haute et une borne basse. Hauteur entre 1,5 et 8 ATR. Au moins 2 touches de chaque borne (une touche = mèche à 0,25 ATR ou moins de la borne).
- **Contexte** : mouvement des 30 bougies précédant le range (au moins 3 ATR). Une baisse → « accumulation probable ». Une hausse → « distribution probable ». Un range dans une tendance qui reprend ensuite → ré-accumulation ou re-distribution. Sinon → « indéterminé ».
- **SC / BC** : climax VSA (bloc 3) au début du range ou juste avant.
- **Spring** : le plus bas passe sous la borne basse d'au moins 0,1 ATR, puis le prix clôture dans le range sur la même bougie ou dans les 3 suivantes. VR ≤ 1,0 → « spring propre ». VR > 1,5 → « spring à confirmer ». **Test** : dans les 10 bougies suivantes, retour à 0,5 ATR ou moins du plus bas du spring, sans clôture dessous et avec un VR inférieur à celui du spring.
- **UT / UTAD** : miroir au-dessus de la borne haute.
- **SOS** : clôture au-dessus de la borne haute avec SR ≥ 1,2 et VR ≥ 1,3. **SOW** : miroir sous la borne basse.
- **LPS** : après un SOS, repli qui tient au-dessus de la borne haute (ou au moins du milieu du range), avec un VR moyen inférieur à celui du SOS, suivi d'une bougie haussière. **LPSY** : miroir.
- **Phase** : A (climax + AR identifiés), B (range en cours sans test décisif), C (Spring ou UT détecté), D (SOS / SOW ou LPS / LPSY), E (prix sorti du range de plus d'une hauteur de range ; le range est alors archivé).
- **Sans volume fiable** : range, spring et UT sont détectés sur le prix seul, avec l'étiquette « sans volume ». Les qualificatifs de volume sont ignorés.

**Verdict du bloc pour un scénario haussier** :
- **Confirme** : accumulation ou ré-accumulation probable, avec un Spring + test, un SOS ou un LPS dans les 20 dernières bougies.
- **Gêne** : distribution probable, avec un UT / UTAD, un SOW ou un LPSY dans les 20 dernières bougies.
- **Neutre** : tout le reste.

Miroir exact pour un scénario baissier.

---

### Bloc 3 — VSA (analyse volume / amplitude)

**Principe.** Chaque bougie se lit avec trois variables : son **amplitude** (haut − bas), son **volume relatif** et sa **position de clôture** (tiers haut, milieu, tiers bas). Le volume élevé révèle l'activité des professionnels. La lecture dépend toujours du contexte (tendance, niveau, bougies d'avant) et la bougie suivante confirme. Principe central : effort contre résultat.

**Les 5 signaux** (VR et SR comme au bloc 2) :

1. **Climax** (achat ou vente) : VR ≥ 2,0, SR ≥ 1,5 et bougie au plus haut (achat) ou au plus bas (vente) des 20 dernières bougies.
   - Climax de vente : bougie baissière qui **ne clôture pas** dans le tiers bas → fin possible de la baisse.
   - Climax d'achat : bougie haussière qui ne clôture pas dans le tiers haut → fin possible de la hausse.
   - Si la clôture est à l'extrême : « climax potentiel », confirmé si la bougie suivante ne fait pas de nouvel extrême.
2. **Volume d'arrêt** : au plus bas des 10 dernières bougies, bougie baissière avec VR ≥ 1,5 et clôture dans la moitié haute → les acheteurs absorbent. Miroir en haut (bougie haussière, VR ≥ 1,5, clôture dans la moitié basse) → les vendeurs absorbent. Si les critères du climax sont remplis, c'est l'étiquette climax qui l'emporte.
3. **Absence de demande** : bougie qui clôture au-dessus de la précédente, SR ≤ 0,7, volume inférieur à celui de chacune des 2 bougies précédentes, en zone haute (à 1 ATR ou moins du plus haut des 20 bougies, sous une résistance ou en premium ICT) → la hausse n'est pas soutenue. Confirmée si la bougie suivante clôture sous son bas.
4. **Absence d'offre** : miroir. Bougie qui clôture sous la précédente, SR ≤ 0,7, volume inférieur aux 2 précédentes, en zone basse (près d'un support, en discount ICT, repli dans une hausse) → la baisse n'est pas soutenue. Confirmée si la bougie suivante clôture au-dessus de son haut.
5. **Effort sans résultat** : VR ≥ 1,5 et SR ≤ 0,8.
   - Près d'un plus haut ou d'une résistance → les vendeurs absorbent → baissier.
   - Près d'un plus bas ou d'un support → les acheteurs absorbent → haussier.
   - Ailleurs : non affiché.

**Signaux haussiers** : climax de vente, volume d'arrêt en bas, absence d'offre, effort sans résultat au support. **Signaux baissiers** : leurs miroirs.

**Contrôle de rareté.** Sur 500 bougies, chaque type de signal doit apparaître sur **moins de 5 %** des bougies. Sinon, resserre les seuils dans la configuration et documente le changement. Ce contrôle sert à éviter le bruit visuel. Ce n'est pas un filtre sur les scénarios.

**Verdict du bloc pour un scénario** : on regarde les signaux des 10 dernières bougies situés à 1 ATR ou moins de la zone d'entrée du scénario ou du prix actuel.
- Signal dans le sens du scénario → **confirme**.
- Signal opposé → **gêne**.
- Les deux, ou aucun → **neutre**.

**Lien ICT.** Le VSA dit si un balayage a été absorbé (spring réel) et si un déplacement avait du vrai volume derrière lui. Une absence de demande dans un FVG en premium renforce un scénario vendeur.

**Compatibilité.** Les marqueurs VSA s'ajoutent aux bougies de volume colorées existantes, sans les remplacer ni les masquer.

**Sources.** Tom Williams, *Master the Markets* ; Anna Coulling, *A Complete Guide to Volume Price Analysis*.

---

### Bloc 4 — Zones de valeur (théorie des enchères)

**Principe.** Le marché est une enchère qui cherche la valeur. Il alterne entre **équilibre** (range, rotations des deux côtés) et **déséquilibre** (tendance, un seul camp domine).
- **POC** = prix où il s'est échangé le plus de volume.
- **Zone de valeur** = plage qui contient 70 % du volume autour du POC, bornée par le **VAH** (haut) et le **VAL** (bas).
- **Acceptation** : le prix reste et échange hors de l'ancienne valeur → une nouvelle valeur se construit.
- **Rejet** : sortie rapide puis retour dans la valeur → le prix a souvent tendance à traverser la zone jusqu'au bord opposé.
- Un POC pas encore revisité (« POC libre ») agit souvent comme un aimant.

**Calcul.** Profil de volume de la **journée précédente (J-1)** et de la **semaine précédente (S-1)**, à partir des bougies M15 (ou plus fines si disponibles). Le volume de chaque bougie est réparti uniformément de son bas à son haut dans des tranches de prix (environ 100 tranches sur la plage de la période). POC = tranche la plus chargée. Pour la zone de valeur, on part du POC et on ajoute la tranche voisine (au-dessus ou en dessous) la plus chargée, jusqu'à atteindre 70 % du volume.

**Découpage des périodes.**
- Cryptos : journée de 00h00 à 00h00 UTC ; semaine du lundi au dimanche UTC.
- Or, pétrole, indices : journée CME de 18h00 à 17h00 heure de New York ; semaine du dimanche 18h00 au vendredi 17h00 heure de New York.

**Affichage.** Ce sont des niveaux de prix, donc ils sont identiques sur toutes les unités. Ce n'est pas un mélange d'unités.

**Verdict du bloc (usage : cibles uniquement)** :
- **Confirme** : la cible ICT du scénario est à 0,3 ATR ou moins d'un POC, VAH ou VAL (J-1 ou S-1), ou un POC libre se trouve dans le sens du scénario, au niveau de la cible ou au-delà.
- **Gêne** : un POC (J-1 ou S-1) se trouve entre l'entrée et la cible, dans le premier tiers du trajet (obstacle proche).
- **Neutre** : sinon.

Rayle peut **mentionner** à l'oral un niveau de valeur comme cible suivante possible, mais la cible dessinée du scénario ICT ne change jamais.

**Lien ICT.** VAH et VAL ≈ bornes de l'équilibre. POC libre ≈ cible de liquidité (draw on liquidity). Sortie de la valeur avec déplacement = déséquilibre.

**Sources.** J. Peter Steidlmayer (Market Profile, CBOT) ; James F. Dalton, *Mind Over Markets* et *Markets in Profile*.

---

### Bloc 5 — Intermarché (minimum utile)

**Relations.**
- **Or ↔ dollar** : généralement inverses (l'or est coté en dollars).
- **Or ↔ taux réel US 10 ans** : généralement inverses. L'or ne verse pas d'intérêt : quand le rendement réel monte, le détenir coûte plus cher. **Attention :** cette relation s'est nettement affaiblie depuis 2022 (achats massifs d'or par les banques centrales). Elle ne doit jamais être supposée, seulement constatée.
- **Nasdaq / S&P 500 ↔ taux nominal US 10 ans** : souvent inverses (actualisation des bénéfices futurs, surtout pour les valeurs de croissance), mais pas toujours.

**Relation active.** Corrélation des variations journalières sur 60 jours **≤ −0,30** → relation **active**. Sinon → « relation inactive en ce moment », et ce facteur compte comme neutre. C'est ce qui permet au bloc de suivre un marché qui change.

**Direction d'un facteur.** Variation sur 5 jours. Si sa valeur absolue est au moins égale à 0,5 écart-type des variations sur 5 jours de l'année écoulée → en hausse ou en baisse. Sinon → plat.

**Verdict pour un scénario haussier sur l'or** :
- Facteurs actifs (dollar, taux réel) en baisse → **confirme**.
- Facteurs actifs en hausse → **gêne**.
- Facteurs contradictoires, plats ou inactifs → **neutre**.

Miroir pour un scénario baissier. Nasdaq et S&P 500 : même logique avec le taux 10 ans. BTC, Solana, Doge et pétrole : bloc **non applicable** (absent, non compté).

**Unités.** Les données sont journalières. Le bloc est compté sur H1, H4 et Daily. Sur M15, il est affiché à titre d'information mais non compté.

**Sources.** John J. Murphy, *Intermarket Analysis* ; Federal Reserve Bank of St. Louis (FRED) pour les séries.

---

### Fiche transversale — « La note d'un scénario »
Une fiche explique la note (voir phase 5) pour que Rayle puisse la justifier à l'oral : ce que signifie FORT / MOYEN / FAIBLE, pourquoi la note ne bloque jamais rien, et qu'une note FAIBLE n'est pas une interdiction mais un scénario à contre-courant d'une partie des indices.

---

## Phase 4 — Détecteurs (code)

- Un module dédié par bloc, rangé à côté des modules ICT. Ce sont des **fonctions pures et testables** (bougies / données en entrée → événements en sortie).
- **Tous les seuils dans un seul fichier de configuration commenté en français.**
- Calcul **uniquement à la clôture de bougie**, et au changement d'actif ou d'unité. Calcul incrémental. Utilise un Web Worker si c'est nécessaire pour la fluidité. **Jamais de recalcul à chaque tick.**
- Chaque événement contient : type, actif, unité, horodatage de la bougie, prix, qualité, explication courte en français.
- Isolation des unités : résultats indexés par (actif, unité), jamais affichés sur une autre unité.
- Tests unitaires sur séries synthétiques pour **chaque** détecteur : spring propre, spring à confirmer, test, UT, SOS, SOW, LPS, LPSY, phases, les 5 signaux VSA et leurs miroirs, POC / VAH / VAL sur une distribution connue, COT Index sur une série connue, activation des relations intermarché par la corrélation, direction des facteurs. Réutilise l'outil de test existant s'il y en a un, sinon un outil léger (par exemple `node --test`) sans dépendance lourde.

---

## Phase 5 — Note des scénarios ICT

Pour chaque scénario ICT existant (direction, entrée, invalidation, cible, actif, unité) :

1. Chaque bloc applicable rend un verdict : **confirme / neutre / gêne / non disponible**, avec une phrase courte qui contient les chiffres. Exemple : « COT : commerciaux à 86/100, acheteurs extrêmes (rapport du 24/11) ».
2. Règles d'applicabilité : COT compté seulement en H4 et Daily ; Intermarché compté en H1, H4 et Daily et seulement pour l'or, le Nasdaq et le S&P 500 ; « non disponible » = neutre.
3. **Note** :
   - **FORT** = au moins 2 « confirme » et aucun « gêne ».
   - **FAIBLE** = plus de « gêne » que de « confirme ».
   - **MOYEN** = tous les autres cas (y compris 0 confirme / 0 gêne).
4. La note ne filtre jamais, ne masque jamais et ne modifie jamais l'entrée, l'invalidation ou la cible. Elle est recalculée à chaque clôture de bougie.
5. **Deux scénarios dessinés au maximum par graphique** :
   - Principal = meilleure note (à note égale, le plus proche du prix).
   - Alternatif = le suivant, de préférence de direction opposée s'il en existe un.
   - Si l'ICT ne propose qu'un scénario, on n'en invente pas un second.
   - Si l'ICT en propose plus de deux, les autres **ne sont pas supprimés** : ils restent accessibles dans le détail ou la liste, simplement non dessinés.
6. Affichage sur le scénario : un petit badge discret **FORT / MOYEN / FAIBLE** près de l'entrée ou au bout de la flèche (couleurs sobres cohérentes avec le thème Jarvis). Un clic ou un appui ouvre le détail : entrée, invalidation, cible, une phrase « pourquoi », puis la liste des blocs avec ✔ (confirme), ✖ (gêne), – (neutre / non disponible) et leurs chiffres.
7. S'il n'y a aucun setup ICT, rien n'est dessiné. Si on lui pose la question, Rayle répond qu'il n'y a « rien de propre en ce moment » sur cet actif et cette unité.

---

## Phase 6 — Affichage sobre

- **Un seul contrôle « Couches »** (étends le système de couches de l'ICT s'il existe) avec : Note des scénarios, Wyckoff, VSA, Zones de valeur. Tout est activé par défaut. L'état est mémorisé par appareil, avec un accès au stockage protégé par try/catch.
- **Panneau « Contexte »** compact, hors du graphique : COT (en H4 et Daily seulement : biais, Index commerciaux et spéculateurs, date du rapport, mini-courbe sur 52 semaines si c'est léger, en réutilisant le composant de la fenêtre COT si possible) et Intermarché (dollar, taux réel, taux 10 ans : direction sur 5 jours, relation active ou inactive, date de la donnée).
- **Wyckoff** : bornes du range en deux fines lignes pointillées, une étiquette discrète du type « Accumulation probable · Phase C », et de petites étiquettes d'événements (SC, AR, ST, Spring, Test, UT, SOS, SOW, LPS, LPSY), seulement pour le range actif et le dernier range archivé.
- **VSA** : petits marqueurs (10 px au maximum) au-dessus ou en dessous de la bougie, seulement sur les 30 dernières bougies, avec l'explication au survol ou à l'appui.
- **Zones de valeur** : fines lignes pointillées POC / VAH / VAL pour J-1 et S-1, avec une étiquette courte au bord droit (« POC J-1 », « VAH S-1 », « POC libre »), dans une couleur neutre.
- **Interdits** : grands rectangles colorés, superpositions plein écran, nouvelles couleurs qui jurent avec le thème Jarvis, polices différentes.
- **Téléphone et tablette** : mêmes couches, étiquettes abrégées, appui à la place du survol, aucun chevauchement de texte, fluidité parfaite.

---

## Phase 7 — Rayle : cerveau, voix, explications

- Les fiches s'intègrent dans **le même mécanisme de connaissances que l'ICT**. Rayle ne charge que les fiches utiles (concepts détectés sur le graphique affiché + concept demandé), jamais tout d'un coup, pour respecter les limites de contexte des modèles gratuits et du modèle local.
- Contexte live transmis à Rayle pour l'actif et l'unité affichés : scénarios avec note et verdicts, état Wyckoff, derniers signaux VSA, niveaux de valeur, COT (en H4 et Daily), intermarché, avec les dates des données.
- Rayle doit savoir répondre, entre autres, à :
  1. « Pourquoi ce scénario est fort ? »
  2. « Qu'est-ce qui gêne ce scénario ? »
  3. « Que dit le COT sur l'or ? »
  4. « On est en accumulation ? »
  5. « C'est quoi un spring ? »
  6. « Montre-moi le spring » (elle zoome ou surligne avec les commandes de graphique existantes)
  7. « Il y a de l'absence de demande ? »
  8. « Où est le POC de la semaine ? »
  9. « Le dollar aide l'or en ce moment ? »
- **Style des réponses** : courtes, des chiffres expliqués simplement (pas un robot qui lit des nombres). Elle dit quand les blocs se contredisent, dit « probable » et jamais « certain », ne décide jamais à ma place, n'invente aucun chiffre, et cite la date du rapport COT et des données FRED.
- Elle explique uniquement l'unité affichée, comme pour l'ICT.
- Elle utilise le système existant de fenêtres explicatives et de réponses animées **sans le modifier**.
- **Alertes** : si des alertes de scénarios ICT existent déjà (voix, Telegram, lunettes), ajoute seulement la note dans le message, par exemple « Scénario acheteur FORT sur l'or H4 : … ». Ne crée **aucun** nouveau système d'alertes et n'augmente pas leur nombre.
- Voix inchangée (Sulafat).

---

## Phase 8 — Vérification intransigeante

Chaque point doit être validé. Si un point échoue, corrige puis revérifie tout ce qui dépend de la correction.

1. **Tests unitaires** : tous passent.
2. **Non-régression ICT** : sur l'instantané de la phase 1, les scénarios ICT sont strictement identiques (mêmes directions, entrées, invalidations et cibles). Seule la note s'ajoute. Toute différence est un bug.
3. **Unités** : aucun résultat H4 n'apparaît en H1 (et ainsi de suite). Le COT est absent du graphique en M15 et H1.
4. **Réalisme sur données réelles** : pour l'or, le Nasdaq et le BTC en M15, H1, H4 et Daily, liste dans le rapport les événements détectés sur les 300 dernières bougies. Vérifie les fréquences (chaque signal VSA sous 5 % des bougies, pas de ranges Wyckoff qui se chevauchent en désordre) et contrôle visuellement 3 cas par bloc par rapport aux définitions. Ajuste les seuils dans la configuration si nécessaire et documente.
5. **Données** : valeurs COT comparées à la source CFTC pour au moins 2 actifs et 2 dates ; dernières valeurs FRED cohérentes ; dates affichées correctes ; le comportement « non disponible » fonctionne quand une source est coupée (simule-le).
6. **Note** : toutes les combinaisons de verdicts testées, plus 3 scénarios réels dont la note est justifiée à la main dans le rapport.
7. **Performance** : aucun recalcul au tick, temps de calcul mesuré au changement d'unité, aucune fuite de mémoire après 20 changements d'actif.
8. **Mobile** : test en format S23 Ultra et en format tablette. L'appui fonctionne, les étiquettes sont lisibles, rien ne se chevauche.
9. **Console** : aucune nouvelle erreur ni avertissement.
10. **Rayle** : pose les 9 questions de la phase 7 (par la voie texte si la voix n'est pas testable) et colle ses réponses dans le rapport. Vérifie qu'aucun chiffre n'est inventé.
11. **Plan gratuit** : estime le nombre de requêtes Worker ajoutées par jour. Il doit rester très loin des limites gratuites.
12. **Relecture complète du diff**, comme un relecteur exigeant : code mort, doublons, noms clairs, commentaires utiles en français, **aucun secret dans le dépôt public**.
13. **Droits d'auteur** : fiches en texte original, aucune longue citation.

---

## Phase 9 — Publication et retour arrière

Uniquement si **toute** la phase 8 est validée :

1. Fusionne `maj-cerveau-marche` dans `main` (commit de fusion, pas de squash), puis pousse : publication GitHub Pages.
2. Si le Worker a été modifié : déploie-le (`npx.cmd wrangler deploy` depuis son dossier) et note la nouvelle version.
3. Si un secret ou une clé gratuite est nécessaire : ne bloque pas, et indique exactement lequel et où l'ajouter.
4. Vérifie que le site publié se charge correctement.
5. Écris `RETOUR-ARRIERE-CERVEAU-MARCHE.md` avec les commandes exactes et prêtes à copier pour revenir en arrière :
   - annuler la fusion : `git revert -m 1 <hash du commit de fusion>` puis `git push` ;
   - Worker : `npx.cmd wrangler rollback` (ou redéploiement de la version notée en phase 0) ;
   - la façon de revenir complètement au tag `sauvegarde-avant-cerveau-marche`.
6. Écris `RAPPORT-CERVEAU-MARCHE.md` : ce qui a été fait, les choix pris seul, les seuils finaux, les sources de données, les résultats des tests, les réponses de Rayle, les limites (par exemple un COT Solana indisponible) et **au maximum 3 points** que je dois vérifier moi-même.
7. Termine par un résumé court en français : ce qui a changé, où le voir dans Rayle, et comment revenir en arrière si besoin.
