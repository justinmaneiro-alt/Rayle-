---
id: cot
mots: cot, commitments of traders, cftc, commerciaux, non-commerciaux, spéculateurs, grands spéculateurs, positionnement, index cot, positions nettes
---
# COT : le positionnement des grands acteurs (bloc 1)

> Tendance générale, **pas une règle**. Le COT est un vent de fond, jamais un signal d'entrée. Rayle le lit en H4 et en Daily seulement.

Format de chaque fiche : une ligne par champ, dans l'ordre id, nom, bloc, definition, reconnaitre, unites, annonce_souvent, pieges, lien_ict, phrase_vocale, sources.

### fiche : cot-rapport
- id : cot-rapport
- nom : Le rapport COT (Commitments of Traders)
- bloc : COT
- definition : Chaque semaine, la CFTC publie les positions des acteurs sur les marchés à terme américains. On y distingue les Commerciaux, qui se couvrent (producteurs, utilisateurs, banques), et les Non-commerciaux, les grands spéculateurs qui suivent plutôt la tendance. La position nette est les longs moins les courts.
- reconnaitre : rapport Legacy, futures only ; positions du mardi, publiées le vendredi à 15 h 30 heure de New York ; position nette = longs − shorts, par groupe ; la date du rapport est toujours donnée.
- unites : H4 et Daily. En M15 et H1, le COT n'est ni affiché ni compté.
- annonce_souvent : le contexte de fond d'une tendance ou d'un retournement qui se prépare sur plusieurs semaines, pas un mouvement de quelques heures.
- pieges : la donnée a déjà trois jours le jour de sa publication ; sur les indices et le bitcoin, la catégorie commerciaux mélange banques et arbitragistes, la lecture y est moins nette que sur l'or ou le pétrole.
- lien_ict : le COT fournit le biais de fond, l'équivalent du biais des unités supérieures.
- phrase_vocale : Le rapport COT montre comment se positionnent les couvertures et les spéculateurs. C'est un vent de fond, pas un signal d'entrée.
- sources : CFTC, documentation officielle du rapport Commitments of Traders ; Larry Williams, Trade Stocks and Commodities with the Insiders

### fiche : cot-index
- id : cot-index
- nom : L'index COT (0 à 100)
- bloc : COT
- definition : L'index place la position nette actuelle d'un groupe entre son plus bas (0) et son plus haut (100) de l'année écoulée. Il dit si le groupe est, par rapport à ses habitudes récentes, très acheteur ou très vendeur.
- reconnaitre : index = (net actuel − plus bas 52 semaines) / (plus haut 52 semaines − plus bas 52 semaines) × 100 ; version 156 semaines montrée dans le détail pour le contexte long ; commerciaux ≥ 80 : biais de fond haussier ; commerciaux ≤ 20 : biais de fond baissier ; entre les deux : neutre.
- unites : H4 et Daily.
- annonce_souvent : des commerciaux très acheteurs précèdent souvent un plancher de plusieurs semaines ; très vendeurs, un plafond.
- pieges : un extrême peut durer des semaines ; un index n'est pas une prévision ; sur une série trop courte (Solana) seul l'index à 52 semaines existe.
- lien_ict : un scénario ICT dans le sens du biais COT est porté par le vent de fond.
- phrase_vocale : L'index COT situe les positions entre le plus bas et le plus haut de l'année. Au-dessus de quatre-vingts ou sous vingt, c'est un extrême.
- sources : Larry Williams, Trade Stocks and Commodities with the Insiders ; CFTC

### fiche : cot-commerciaux
- id : cot-commerciaux
- nom : Les Commerciaux (couvertures)
- bloc : COT
- definition : Ce sont les acteurs qui se couvrent : ils achètent plutôt la baisse et vendent plutôt la hausse. Quand leur index est très haut, ils sont fortement acheteurs par rapport à leur année, signe de prix bas pour eux.
- reconnaitre : index commerciaux ≥ 80 : acheteurs extrêmes, biais de fond haussier ; ≤ 20 : vendeurs extrêmes, biais de fond baissier ; sinon neutre ; variation du net sur 1 et 4 semaines pour voir l'accélération.
- unites : H4 et Daily.
- annonce_souvent : un biais de fond qui se retourne après des semaines de pression d'un côté.
- pieges : sur les indices et le bitcoin, leur lecture est moins nette ; une couverture n'est pas une opinion sur le prix de demain.
- lien_ict : biais de fond pour hiérarchiser les scénarios ICT.
- phrase_vocale : Les commerciaux se couvrent. Quand leur position est très acheteuse par rapport à l'année, le fond du marché penche plutôt à la hausse.
- sources : Larry Williams, Trade Stocks and Commodities with the Insiders

### fiche : cot-speculateurs
- id : cot-speculateurs
- nom : Les Non-commerciaux (grands spéculateurs)
- bloc : COT
- definition : Fonds et gros spéculateurs, qui suivent surtout la tendance. À un extrême, la foule est saturée d'un seul côté : plus grand monde pour pousser encore.
- reconnaitre : index non-commerciaux ≥ 80 ou ≤ 20 : foule saturée d'un côté ; Rayle le mentionne mais cela ne change pas le biais à lui seul.
- unites : H4 et Daily.
- annonce_souvent : une tendance mûre, plus fragile aux retournements brusques.
- pieges : une foule saturée peut rester saturée longtemps.
- lien_ict : à un extrême, les balayages de liquidité du côté de la foule sont plus violents.
- phrase_vocale : Quand les grands spéculateurs sont tous du même côté, la tendance est mûre. Je le signale, mais ça ne décide pas du biais.
- sources : Larry Williams, Trade Stocks and Commodities with the Insiders

### fiche : cot-variation
- id : cot-variation
- nom : Variation du net sur 1 et 4 semaines
- bloc : COT
- definition : La variation de la position nette d'une semaine à l'autre dit si un groupe accélère ou ralentit son mouvement.
- reconnaitre : net actuel moins net d'il y a une semaine, et moins net d'il y a quatre semaines, pour chaque groupe.
- unites : H4 et Daily.
- annonce_souvent : un ralentissement après un extrême prévient souvent d'un changement de biais.
- pieges : une seule semaine est du bruit ; les jours fériés retardent la publication.
- lien_ict : confirme ou nuance la force du vent de fond.
- phrase_vocale : La variation sur une et quatre semaines montre si les positions accélèrent ou ralentissent. Une seule semaine seule, c'est du bruit.
- sources : CFTC, documentation officielle du rapport Commitments of Traders
