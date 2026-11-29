---
id: vsa
mots: vsa, volume spread analysis, analyse volume prix, absence de demande, absence d'offre, effort sans résultat, volume d'arrêt, stopping volume, climax de vente, climax d'achat, amplitude et volume
---
# VSA : amplitude, volume et clôture (bloc 3)

> Tendance générale, **pas une règle**. La lecture dépend toujours du contexte, et c'est la bougie suivante qui confirme. Le VSA n'existe que sur un actif dont le volume est fiable ; sinon Rayle dit « non disponible ».

Format de chaque fiche : une ligne par champ, dans l'ordre id, nom, bloc, definition, reconnaitre, unites, annonce_souvent, pieges, lien_ict, phrase_vocale, sources.

### fiche : vsa-principe
- id : vsa-principe
- nom : Lire une bougie avec trois variables
- bloc : VSA
- definition : Chaque bougie se lit avec son amplitude (haut moins bas), son volume relatif et la position de sa clôture (tiers haut, milieu, tiers bas). Un volume élevé trahit l'activité des professionnels. Le principe central est l'effort contre le résultat.
- reconnaitre : VR = volume divisé par la moyenne des 20 derniers volumes ; SR = amplitude divisée par la moyenne des 20 dernières amplitudes ; clôture dans le tiers haut, milieu ou bas de la bougie.
- unites : M15, H1, H4 et Daily, séparément, sur actif à volume fiable.
- annonce_souvent : qui contrôle réellement un mouvement : l'effort dépensé a-t-il produit un résultat ?
- pieges : hors contexte, une bougie ne dit rien ; un volume mal mesuré fausse tout.
- lien_ict : dit si un balayage a été absorbé et si un déplacement avait du vrai volume derrière lui.
- phrase_vocale : Je lis chaque bougie avec son amplitude, son volume et sa clôture. Si l'effort ne produit pas de résultat, quelqu'un absorbe.
- sources : Tom Williams, Master the Markets ; Anna Coulling, A Complete Guide to Volume Price Analysis

### fiche : vsa-climax
- id : vsa-climax
- nom : Climax de vente et d'achat
- bloc : VSA
- definition : Une bougie au volume et à l'amplitude énormes, au plus bas ou au plus haut récent, qui peut marquer la fin d'un mouvement : les professionnels prennent l'autre côté.
- reconnaitre : VR ≥ 2,0, SR ≥ 1,5, bougie au plus haut (achat) ou plus bas (vente) des 20 dernières ; climax de vente : bougie baissière qui ne clôture pas dans le tiers bas ; climax d'achat : bougie haussière qui ne clôture pas dans le tiers haut ; clôture à l'extrême : climax potentiel, confirmé si la bougie suivante ne fait pas de nouvel extrême.
- unites : M15, H1, H4 et Daily, séparément.
- annonce_souvent : la fin possible d'une baisse ou d'une hausse.
- pieges : en tendance forte, un volume énorme peut être le début d'une accélération.
- lien_ict : souvent une prise de liquidité extrême suivie d'un déplacement inverse.
- phrase_vocale : Un climax, c'est un volume énorme à l'extrême du mouvement sans clôture à l'extrême. Ça peut être la fin de la tendance.
- sources : Tom Williams, Master the Markets

### fiche : vsa-volume-arret
- id : vsa-volume-arret
- nom : Volume d'arrêt
- bloc : VSA
- definition : Une bougie contraire au mouvement, à fort volume, qui clôture du bon côté : un camp absorbe tout ce que l'autre envoie.
- reconnaitre : au plus bas des 10 dernières bougies, bougie baissière avec VR ≥ 1,5 et clôture dans la moitié haute : les acheteurs absorbent ; miroir en haut : bougie haussière, VR ≥ 1,5, clôture dans la moitié basse : les vendeurs absorbent ; si les critères du climax sont remplis, c'est le climax qui l'emporte.
- unites : M15, H1, H4 et Daily, séparément.
- annonce_souvent : un ralentissement net de la tendance en cours.
- pieges : sans confirmation de la bougie suivante, ce n'est qu'une hypothèse.
- lien_ict : absorption d'un balayage sur une zone d'intérêt.
- phrase_vocale : Un volume d'arrêt, c'est un gros volume qui ne fait pas baisser le prix. Quelqu'un absorbe toutes les ventes.
- sources : Tom Williams, Master the Markets ; Anna Coulling, A Complete Guide to Volume Price Analysis

### fiche : vsa-absence-demande
- id : vsa-absence-demande
- nom : Absence de demande
- bloc : VSA
- definition : Une petite bougie haussière sur faible volume dans une zone haute : personne ne soutient la hausse.
- reconnaitre : clôture au-dessus de la précédente, SR ≤ 0,7, volume inférieur à celui de chacune des 2 bougies précédentes, en zone haute (à 1 ATR ou moins du plus haut des 20 bougies, sous une résistance ou en premium ICT) ; confirmée si la bougie suivante clôture sous son bas.
- unites : M15, H1, H4 et Daily, séparément.
- annonce_souvent : un repli, surtout si elle est dans un FVG en premium.
- pieges : en tendance saine, de petites bougies à faible volume sont normales.
- lien_ict : renforce un scénario vendeur depuis un FVG en premium.
- phrase_vocale : Une absence de demande est une petite hausse sans volume en zone haute. Personne ne soutient le prix, un repli devient plus probable.
- sources : Tom Williams, Master the Markets ; Anna Coulling, A Complete Guide to Volume Price Analysis

### fiche : vsa-absence-offre
- id : vsa-absence-offre
- nom : Absence d'offre
- bloc : VSA
- definition : Une petite bougie baissière sur faible volume dans une zone basse : plus personne ne pousse la baisse.
- reconnaitre : clôture sous la précédente, SR ≤ 0,7, volume inférieur aux 2 précédentes, en zone basse (près d'un support, en discount ICT, repli dans une hausse) ; confirmée si la bougie suivante clôture au-dessus de son haut.
- unites : M15, H1, H4 et Daily, séparément.
- annonce_souvent : la reprise de la hausse après un repli.
- pieges : une baisse calme peut précéder une accélération.
- lien_ict : renforce un scénario acheteur depuis un FVG ou un order block en discount.
- phrase_vocale : Une absence d'offre est un petit repli sans volume en zone basse. Plus personne ne vend franchement, le rebond devient plus probable.
- sources : Tom Williams, Master the Markets ; Anna Coulling, A Complete Guide to Volume Price Analysis

### fiche : vsa-effort-resultat
- id : vsa-effort-resultat
- nom : Effort sans résultat
- bloc : VSA
- definition : Beaucoup de volume pour très peu de mouvement : l'effort dépensé n'a rien produit, donc un camp absorbe l'autre.
- reconnaitre : VR ≥ 1,5 et SR ≤ 0,8 ; près d'un plus haut ou d'une résistance : les vendeurs absorbent, signal baissier ; près d'un plus bas ou d'un support : les acheteurs absorbent, signal haussier ; ailleurs, non affiché.
- unites : M15, H1, H4 et Daily, séparément.
- annonce_souvent : un blocage du prix à ce niveau.
- pieges : au milieu de nulle part, cela ne veut rien dire, d'où l'absence d'affichage.
- lien_ict : absorption sur un niveau de liquidité.
- phrase_vocale : Beaucoup de volume pour presque aucun mouvement : l'effort ne donne rien. Près d'un sommet, ce sont plutôt les vendeurs qui absorbent.
- sources : Tom Williams, Master the Markets ; Anna Coulling, A Complete Guide to Volume Price Analysis
