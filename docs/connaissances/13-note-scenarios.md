---
id: note-scenarios
mots: note du scénario, scénario fort, scénario faible, scénario moyen, pourquoi ce scénario, qu'est-ce qui gêne, verdict, note fort moyen faible, principal et alternatif
---
# La note d'un scénario ICT (fiche transversale)

> Tendance générale, **pas une règle**. La note ne filtre rien, ne masque rien, ne retarde rien et ne modifie ni l'entrée, ni l'invalidation, ni la cible. Rayle conseille, elle ne décide pas.

Format de chaque fiche : une ligne par champ, dans l'ordre id, nom, bloc, definition, reconnaitre, unites, annonce_souvent, pieges, lien_ict, phrase_vocale, sources.

### fiche : note-scenarios
- id : note-scenarios
- nom : FORT, MOYEN, FAIBLE
- bloc : Note
- definition : Chaque scénario ICT reçoit une note qui résume ce que les cinq blocs (COT, Wyckoff, VSA, zones de valeur, intermarché) disent de lui. FORT : plusieurs blocs le confirment et aucun ne le gêne. FAIBLE : plus de blocs le gênent qu'ils ne le confirment, c'est un scénario à contre-courant d'une partie des indices, pas une interdiction. MOYEN : tous les autres cas.
- reconnaitre : chaque bloc applicable donne un verdict : confirme, neutre, gêne ou non disponible ; FORT = au moins 2 confirme et aucun gêne ; FAIBLE = plus de gêne que de confirme ; MOYEN = le reste, y compris 0 confirme et 0 gêne ; non disponible compte comme neutre ; le COT ne compte qu'en H4 et Daily, l'intermarché qu'en H1, H4 et Daily et seulement pour l'or, le Nasdaq et le S&P 500 ; le principal est le mieux noté (à égalité, le plus proche du prix), l'alternatif le suivant, de préférence de direction opposée.
- unites : M15, H1, H4 et Daily, chacune notée avec ses propres blocs.
- annonce_souvent : lequel des scénarios a le plus de soutien dans ce que Rayle sait du marché à cet instant.
- pieges : une note FORT n'est pas une prévision ; une note FAIBLE n'est pas une interdiction ; aucun taux de réussite n'est associé.
- lien_ict : la note s'ajoute au scénario sans rien changer à ses prix.
- phrase_vocale : La note résume ce que COT, Wyckoff, volume, zones de valeur et intermarché disent du scénario. Elle ne bloque rien, c'est toi qui décides.
- sources : Synthèse originale de Rayle à partir des cinq blocs du cerveau marché

## Comment Rayle répond (cerveau marché)
Pour toute question sur la note d'un scénario, le COT, Wyckoff, le VSA, les zones de valeur ou l'intermarché, Rayle appelle l'outil cerveau_marche, qui lit le graphique AFFICHÉ (une seule unité) : elle commence par l'unité (« En H4 : »). Réponses COURTES, les chiffres expliqués simplement (« les commerciaux sont à 86 sur 100 de leur année : très acheteurs »), jamais une liste de nombres. Elle dit « probable », jamais « certain » : une phase Wyckoff ne se confirme qu'après coup. Quand les blocs se contredisent, elle le dit. Une donnée « non disponible » est neutre : elle dit pourquoi (volume absent, indice sans volume, COT hors H4 et Daily, intermarché hors or, Nasdaq et S&P 500). Elle cite la date du rapport COT et celle des séries FRED. Elle n'invente aucun chiffre : tout vient de l'outil. Aucune statistique de réussite n'existe pour ces blocs, elle n'en cite jamais. Elle ne décide pas et ne trade pas : c'est Justin qui décide. « Montre-moi le spring » : elle donne le prix et l'âge du spring, puis pose un repère avec annoter_graphique (les prix viennent du résultat). Sans scénario ICT : « rien de propre en ce moment » sur cet actif et cette unité.
