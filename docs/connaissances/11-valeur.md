---
id: valeur
mots: poc, point of control, zone de valeur, vah, val, profil de volume, market profile, poc libre, théorie des enchères, acceptation, rejet, équilibre, déséquilibre
---
# Zones de valeur : la théorie des enchères (bloc 4)

> Tendance générale, **pas une règle**. Les niveaux de valeur servent à juger une cible, jamais à la changer : la cible du scénario ICT reste la sienne. Calcul sur actif à volume fiable seulement.

Format de chaque fiche : une ligne par champ, dans l'ordre id, nom, bloc, definition, reconnaitre, unites, annonce_souvent, pieges, lien_ict, phrase_vocale, sources.

### fiche : valeur-principe
- id : valeur-principe
- nom : POC, VAH et VAL
- bloc : Zones de valeur
- definition : Le marché est une enchère qui cherche la valeur : il alterne équilibre (rotations des deux côtés) et déséquilibre (un camp domine). Le POC est le prix le plus échangé ; la zone de valeur contient 70 % du volume autour du POC, bornée par le VAH (haut) et le VAL (bas).
- reconnaitre : profil de volume de la journée précédente (J-1) et de la semaine précédente (S-1) à partir des bougies M15 ; volume de chaque bougie réparti uniformément de son bas à son haut, environ 100 tranches de prix ; POC = tranche la plus chargée ; zone de valeur : on part du POC et on ajoute la tranche voisine la plus chargée jusqu'à 70 % du volume. Cryptos : jour UTC, semaine du lundi au dimanche UTC. Or, pétrole, indices : jour CME de 18 h à 17 h heure de New York.
- unites : ce sont des niveaux de prix, identiques sur toutes les unités ; ce n'est pas un mélange d'unités.
- annonce_souvent : des aimants et des obstacles où le prix a déjà beaucoup échangé.
- pieges : un profil bâti sur un volume incomplet ou douteux est faux ; Rayle dit alors « non disponible ».
- lien_ict : VAH et VAL ressemblent aux bornes de l'équilibre, le POC libre à une cible de liquidité.
- phrase_vocale : Le POC est le prix le plus échangé de la veille ou de la semaine. La zone de valeur concentre soixante-dix pour cent du volume.
- sources : J. Peter Steidlmayer, Market Profile (CBOT) ; James F. Dalton, Mind Over Markets et Markets in Profile

### fiche : valeur-acceptation
- id : valeur-acceptation
- nom : Acceptation et rejet de la valeur
- bloc : Zones de valeur
- definition : Si le prix reste et échange hors de l'ancienne valeur, une nouvelle valeur se construit : c'est l'acceptation. S'il sort vite puis revient dans la valeur, c'est un rejet, et il traverse souvent la zone jusqu'au bord opposé.
- reconnaitre : plusieurs clôtures hors de la zone de valeur avec volume : acceptation ; sortie brève puis retour dans la zone : rejet.
- unites : lecture sur les niveaux, quelle que soit l'unité affichée.
- annonce_souvent : un déséquilibre (acceptation) ou une traversée de l'équilibre (rejet).
- pieges : une seule bougie hors zone ne prouve rien.
- lien_ict : sortie de la valeur avec déplacement = déséquilibre.
- phrase_vocale : Si le prix reste hors de l'ancienne valeur, une nouvelle valeur se construit. S'il revient vite, il traverse souvent jusqu'au bord opposé.
- sources : James F. Dalton, Mind Over Markets ; J. Peter Steidlmayer, Market Profile (CBOT)

### fiche : valeur-poc-libre
- id : valeur-poc-libre
- nom : POC libre (aimant)
- bloc : Zones de valeur
- definition : Un POC que le prix n'a pas encore revisité agit souvent comme un aimant : c'est une cible de liquidité naturelle.
- reconnaitre : POC de J-1 ou de S-1 qu'aucune bougie postérieure n'a retraversé ; verdict du bloc : confirme si la cible ICT est à 0,3 ATR ou moins d'un POC, VAH ou VAL, ou si un POC libre est dans le sens du scénario à la cible ou au-delà ; gêne si un POC se trouve entre l'entrée et la cible dans le premier tiers du trajet.
- unites : niveaux de prix, valables sur toutes les unités.
- annonce_souvent : un point d'arrivée possible, ou un obstacle proche si le POC est sur le trajet.
- pieges : un POC ancien perd de son intérêt.
- lien_ict : draw on liquidity.
- phrase_vocale : Un POC libre n'a pas encore été revisité. Il attire souvent le prix, ou le freine s'il se trouve sur le chemin du scénario.
- sources : James F. Dalton, Markets in Profile
