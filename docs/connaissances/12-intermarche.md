---
id: intermarche
mots: intermarché, intermarche, corrélation, dollar et or, taux réels, taux réel, rendement réel, taux 10 ans, dfii10, dgs10, relation active, relation inactive
---
# Intermarché : le minimum utile (bloc 5)

> Tendance générale, **pas une règle**. Une relation entre marchés ne se suppose jamais, elle se constate. Rayle ne la compte que lorsqu'elle est active.

Format de chaque fiche : une ligne par champ, dans l'ordre id, nom, bloc, definition, reconnaitre, unites, annonce_souvent, pieges, lien_ict, phrase_vocale, sources.

### fiche : inter-or-dollar
- id : inter-or-dollar
- nom : L'or et le dollar
- bloc : Intermarché
- definition : L'or est coté en dollars : quand le dollar monte, l'or a généralement plus de mal ; quand le dollar baisse, il est souvent aidé.
- reconnaitre : corrélation des variations journalières sur 60 jours ≤ −0,30 : relation active ; sinon inactive, le facteur compte alors comme neutre ; direction du dollar : variation sur 5 jours comparée à 0,5 écart-type des variations sur 5 jours de l'année écoulée ; en dessous, plat.
- unites : H1, H4 et Daily ; en M15, affiché à titre d'information mais non compté.
- annonce_souvent : un vent porteur ou contraire pour l'or sur plusieurs jours.
- pieges : les données sont journalières avec un jour de décalage au moins ; la relation peut disparaître.
- lien_ict : nuance le biais d'un scénario sur l'or.
- phrase_vocale : L'or et le dollar vont généralement en sens inverse. Mais je ne compte la relation que si elle est active ces soixante derniers jours.
- sources : John J. Murphy, Intermarket Analysis ; Federal Reserve Bank of St. Louis (FRED)

### fiche : inter-or-taux-reel
- id : inter-or-taux-reel
- nom : L'or et le taux réel américain à 10 ans
- bloc : Intermarché
- definition : L'or ne verse aucun intérêt : quand le rendement réel monte, le détenir coûte plus cher. La relation est généralement inverse.
- reconnaitre : série FRED DFII10 ; même règle de relation active (corrélation ≤ −0,30 sur 60 jours) et de direction sur 5 jours que pour le dollar.
- unites : H1, H4 et Daily ; en M15, information seulement.
- annonce_souvent : une pression ou un soutien de fond pour l'or.
- pieges : cette relation s'est nettement affaiblie depuis 2022, avec les achats massifs d'or par les banques centrales ; elle ne doit jamais être supposée, seulement constatée.
- lien_ict : contexte d'un scénario sur l'or.
- phrase_vocale : Quand le taux réel monte, l'or coûte plus cher à détenir. Mais depuis deux mille vingt-deux, le lien s'est affaibli, donc je le vérifie.
- sources : John J. Murphy, Intermarket Analysis ; Federal Reserve Bank of St. Louis (FRED)

### fiche : inter-indices-taux
- id : inter-indices-taux
- nom : Nasdaq, S&P 500 et taux nominal à 10 ans
- bloc : Intermarché
- definition : Quand les taux montent, les bénéfices futurs valent moins aujourd'hui, surtout pour les valeurs de croissance : les indices souffrent souvent, sans que ce soit systématique.
- reconnaitre : série FRED DGS10 ; même règle de relation active et de direction sur 5 jours.
- unites : H1, H4 et Daily ; en M15, information seulement.
- annonce_souvent : un vent contraire ou porteur pour les indices.
- pieges : quand la hausse des taux vient d'une économie forte, les indices peuvent monter avec elle.
- lien_ict : contexte d'un scénario sur le Nasdaq ou le S&P 500.
- phrase_vocale : Quand les taux montent, les indices souffrent souvent, surtout le Nasdaq. Je ne le retiens que si la relation est active en ce moment.
- sources : John J. Murphy, Intermarket Analysis ; Federal Reserve Bank of St. Louis (FRED)

### fiche : inter-relation-active
- id : inter-relation-active
- nom : Relation active ou inactive
- bloc : Intermarché
- definition : Une relation entre deux marchés n'existe que quand les chiffres la montrent. Rayle la mesure sur 60 jours et ne compte que celles qui sont actives.
- reconnaitre : corrélation des variations journalières sur 60 jours ≤ −0,30 : active ; sinon : relation inactive en ce moment, facteur neutre ; verdict pour un scénario haussier sur l'or : facteurs actifs en baisse = confirme, en hausse = gêne, contradictoires, plats ou inactifs = neutre ; miroir pour un scénario baissier. BTC, Solana, Doge, pétrole : bloc non applicable.
- unites : H1, H4 et Daily.
- annonce_souvent : permet de suivre un marché qui change.
- pieges : trois mois de corrélation peuvent être du hasard.
- lien_ict : aucun lien direct, c'est un contexte.
- phrase_vocale : Une relation est active si les chiffres des soixante derniers jours la montrent. Sinon je dis qu'elle est inactive et je ne la compte pas.
- sources : John J. Murphy, Intermarket Analysis
