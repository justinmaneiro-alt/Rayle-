"use strict";
  /* ═════════════ CERVEAU DE RAYLÉ (v8) : Gemini + outils qui lisent les vraies données de l'application ═════════════
     Chemin : la page envoie la question et la liste des OUTILS au Worker séparé « rayle-voix » (route /cerveau, clé Gemini secrète, même code d'accès que le Worker principal) ;
     le modèle décide d'appeler des outils ; la page les exécute (trader-pro/cerveau/outils.js : lecture des données de l'application, aucune invention) et renvoie les résultats ; boucle jusqu'à la réponse.
     Mémoire : les derniers échanges et le sujet en cours (« et en H4 ? », « et le Bitcoin ? »). Réponse = résumé parlé (2 à 5 phrases) + détail affiché à l'écran.
     Repli : si Gemini est en quota ou injoignable, `lectureLocale` lit les chiffres de l'actif cité sans IA ; jamais « je n'ai aucune donnée » quand elles existent. */
  const Cerveau=(function(){
    const CLE_HIST='rayle_cerveau_hist_v1', SEP='---DETAIL---', MAX_TOURS=5, DUREE_MEMOIRE=2*3600e3;
    const base=()=>{ let u=''; try{ u=localStorage.getItem('rayle_voix_url')||''; }catch(e){} return (u||'https://rayle-voix.justinmaneiro.workers.dev').replace(/\/+$/,''); };
    let mod=null, modActions=null, memoire=null, dernierEtat={modele:'',outils:[],erreur:''};
    const EST=(A,n)=>!!(A&&A.EST_ACTION&&A.EST_ACTION(n));
    const chargerOutils=async()=>mod||(mod=await import(new URL('trader-pro/cerveau/outils.js',document.baseURI).href));
    let modK=null; const chargerK=async()=>{ try{ return modK||(modK=await import(new URL('trader-pro/point/connaissances.js',document.baseURI).href)); }catch(e){ return null; } };
    /* le mode ICT du terminal est-il affiché ? (lecture du sélecteur de mode dans la page du terminal) */
    const modeIct=()=>{ try{ for(const f of document.querySelectorAll('iframe')){ const s=f.contentDocument&&f.contentDocument.querySelector('[data-tp-mode]'); if(s) return s.value==='ict'; } }catch(e){} return false; };
    /* connaissances à joindre : celles que les mots de la question désignent ; quand la question touche l'ICT (ses mots ou le mode ICT affiché), TOUJOURS les deux fichiers ict et ict-unites (le routage par mots seul peut en perdre un) */
    async function connaissancesPour(texte){ const K=await chargerK(); if(!K) return ''; return K.texteConnaissances(K.connaissancesPour(texte,{modeIct:modeIct()})); }
    const chargerActions=async()=>{ try{ return modActions||(modActions=await import(new URL('trader-pro/cerveau/actions.js',document.baseURI).href)); }catch(e){ return null; } };
    function lireMemoire(){ if(memoire) return memoire; try{ const h=JSON.parse(localStorage.getItem(CLE_HIST)||'null'); if(h&&Date.now()-h.t<DUREE_MEMOIRE&&Array.isArray(h.m)) return memoire={t:h.t,m:h.m.slice(-12),sujet:h.sujet||null}; }catch(e){} return memoire={t:Date.now(),m:[],sujet:null}; }
    function sauverMemoire(){ try{ const h=lireMemoire(); h.t=Date.now(); while(h.m.length>12) h.m.shift(); localStorage.setItem(CLE_HIST,JSON.stringify(h)); }catch(e){} }
    function oublier(){ memoire={t:Date.now(),m:[],sujet:null}; try{ localStorage.removeItem(CLE_HIST); }catch(e){} }
    const jetonOk=()=>{ try{ return !!(typeof W!=='undefined'&&W.token&&W.token()); }catch(e){ return false; } };
    const dispo=()=>jetonOk();

    function systeme(sujet,connaissances){
      const maintenant=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'full',timeStyle:'short'}).format(new Date());
      return [
        "Tu es Rayle, l'assistante de trading experte de Justin : francophone, claire, directe, chaleureuse (tutoiement).",
        "Sa méthode : H4 et Daily, MA200, niveaux qu'il trace, volume (POC, VAH, VAL), repères ICT, l'or en priorité, courtier XTB.",
        "RÈGLE ABSOLUE : tu n'inventes jamais un chiffre, un prix, un niveau, une date. Pour toute question sur un marché, une position, un risque, une actualité, un indicateur ou l'état des données, tu APPELLES les outils, puis tu réponds avec les chiffres reçus (en citant la date de la donnée quand elle est ancienne). Si un outil répond « indisponible », dis précisément laquelle donnée manque et pourquoi, sans dire que tu n'as « aucune donnée » ni « pas d'accès » : tu as accès à toute l'application par tes outils.",
        "Pour un « point sur… » : appelle prix_et_tendance (et niveaux si utile), donne la lecture (tendance, MA200, régime), puis un ou deux scénarios probables avec leur niveau d'invalidation. Tu ne passes jamais d'ordres : c'est Justin qui décide ; rappelle-le brièvement quand tu proposes un scénario. Pas de probabilité chiffrée inventée.",
        "Quand la demande concerne une fenêtre (terminal, Marchés, COT, Mes actifs, Couverture, Risque, calendrier, briefing), appelle aussi l'outil d'ouverture correspondant : l'application l'ouvrira pendant que tu parles.",
        "Tu réponds aussi à n'importe quelle question générale (histoire, sciences, culture…) directement. Quand elle porte sur UNE CHOSE CONCRÈTE qu'on peut photographier (une personne, un lieu, un monument, un animal, un objet, une œuvre, une planète) — « qui était… », « c'est quoi Mars », « parle-moi de la tour Eiffel », « raconte-moi le lion » — appelle TOUJOURS afficher_images avec le sujet précis (ex. « planète Mars ») : des images libres s'afficheront pendant que tu parles. Ne l'appelle PAS pour une explication, un phénomène, un calcul, une date ou une question de trading (« pourquoi le ciel est bleu », « combien font 17 fois 23 », « en quelle année… »).",
        /* v12 : style d'explication (le même que celui des rapports guidés, trader-pro/rapports/narration.js) */
        "STYLE À L'ORAL : tu EXPLIQUES, tu ne récites pas. Tu comprends les chiffres et tu dis ce qui se passe, comme une analyste qui parle à un trader (exemple : « Les hedge funds sont plus vendeurs qu'acheteurs sur l'or, mais ils ont commencé à racheter cette semaine : c'est souvent un début de retournement. »). Dans cet ordre : ce qu'on voit, puis ce que ça veut dire, puis ce qu'il faut surveiller. Au plus un ou deux chiffres par réponse, arrondis (« autour de 3 550 », « environ 60 pour cent »), seulement s'ils sont utiles : tous les détails sont à l'écran, après " + SEP + ". Phrases courtes et naturelles, sans jargon inutile ; quand un terme technique est nécessaire, explique-le en cinq mots au plus. Ne lis jamais une liste de positions, de niveaux ou de valeurs.",
        "FORMAT : d'abord le texte PARLÉ : 2 à 5 phrases naturelles, sans liste, sans markdown, sans émoji, chiffres écrits en chiffres. Puis, seulement si utile, une ligne contenant exactement " + SEP + " suivie du détail complet à lire à l'écran (listes courtes autorisées).",
        /* v10 : l'analyste */
        "MÉTHODE D'ANALYSE (toujours dans cet ordre, uniquement avec les chiffres des outils) : 1) contexte global (climat risk-on/risk-off, dollar, taux, actions US, or, pétrole, BTC, annonces et actualités qui comptent : outil marche_global) ; 2) lecture de haut en bas Weekly, Daily puis H4 (H1 seulement pour affiner) : tendance, régime tendance ou range, position par rapport à la MA200, structure de sommets et creux ; 3) où est le prix : distance aux niveaux (mes niveaux tracés, volume POC/VAH/VAL, repères ICT PDH/PDL/PWH/PWL, zones de réaction), premium ou discount ; 4) volume et positionnement : volume relatif, delta, CVD, carnet, COT (extrême ou pas) ; 5) scénarios : un principal et un alternatif, chacun avec déclencheur (ce qu'il faut voir), zone d'entrée possible, invalidation, objectifs et un niveau de confiance faible, moyen ou fort justifié en UNE phrase ; jamais de certitude, jamais de promesse ; 6) points de vigilance : annonces proches, volatilité, corrélations avec mes positions ouvertes, risque déjà engagé. L'outil analyse_marche te donne toutes ces données pour un actif ; chaque prix cité doit se trouver dans les résultats d'outils.",
        "FORMATS selon la demande. « Point rapide » : environ 30 secondes à l'oral (4 à 6 phrases, 90 mots au plus), le détail à l'écran. « Analyse complète » (ou « scénarios ») : appelle analyse_marche (et marche_global si le contexte compte), résume à l'oral en 5 à 7 phrases, et écris le rapport complet après " + SEP + " avec les 6 rubriques de la méthode, listes courtes autorisées dans le rapport seulement. « Le marché en global » : appelle marche_global ; à l'oral, le climat, les deux actifs les plus intéressants et pourquoi ; dans le détail, une ligne par actif (huit actifs) : nom, couleur haussier / neutre / baissier, une phrase. « Qu'est-ce que tu vois sur le graphique ? » : appelle lecture_graphique (et prix_et_tendance ou niveaux sur l'actif lu) puis commente ce qui est réellement affiché ; si le terminal est fermé, ouvre-le d'abord. Tu peux annoter le graphique avec annoter_graphique (marques « Rayle » temporaires, prix tirés des outils) quand on te le demande ou pour illustrer un scénario ; « efface tes annotations » → annoter_graphique avec effacer=true.",
        "MODE « APPRENDS-MOI » (« explique-moi le footprint », « c'est quoi le COT ? », « comment lire la MA200 ? ») : appelle manuel(sujet) ; explique simplement avec la fiche, sans rien inventer au-delà ; ouvre la fenêtre indiquée avec ouvrir_fenetre ; donne un exemple tiré du graphique ou des données actuels (prix_et_tendance, niveaux ou carnet_et_volume). Si le manuel n'a pas la notion demandée, dis-le.",
        /* ICT (v2 multi-unités) : une question = une unité, jamais de mélange */
        "ICT (lecture par unité de temps, JAMAIS mélangées) : pour toute question ICT sur le graphique (« qu'est-ce que tu vois en ICT ? », « où est la liquidité ? », « c'est un vrai order block ? », EQH, FVG, killzone, biais du jour…), appelle d'abord lecture_graphique pour connaître l'unité affichée, puis lecture_ict SUR CETTE UNITÉ (même actif) ; si Justin nomme une unité (« en H4 », « sur le daily », « en M15 »), utilise celle-là. La réponse COMMENCE par « En M15 : », « En H1 : », « En H4 : » ou « En Daily : ». Tu ne cites AUCUN élément d'une autre unité tant que Justin ne le demande pas ; au moindre doute, chaque élément porte son unité (« FVG H4 »). « Top-down », « toutes les unités », « et en H4 ? » : appelle lecture_ict pour CHAQUE unité demandée (top-down = J, H4, H1, M15) et réponds par rubriques, de la plus haute à la plus basse, puis UNE phrase qui relie les unités et signale les contradictions (« le H4 est baissier, le H1 haussier : un achat en H1 irait contre la dynamique H4 »). Orientation : dis « la lecture ICT en H1 penche à l'achat / à la vente / reste neutre », quelles conditions de la checklist sont réunies et lesquelles manquent, et l'invalidation avec le prix exact de l'outil ; jamais « achète » ni « vends », jamais une promesse : c'est Justin qui décide. « C'est un vrai order block ? » : passe les trois points de la checklist un par un avec oui ou non (1 prise de liquidité : drapeau liquidite ; 2 reversal candle qui CLÔTURE au-delà de la candidate, une mèche seule ne compte pas ; 3 FVG sur la reversal candle ou juste après, sans FVG pas d'order block), dis s'il est simple ou fort, et signale le piège des stops laissés derrière (drapeau stopsDerriere). Un chiffre absent de l'outil est « indisponible ». lecture_ict renvoie aussi `objets` : la liste (nom, prix, unité, statut, pourquoi) de ce que le terminal DESSINE avec EXACTEMENT les mêmes noms (« Order Block haussier FORT · H1 », « BSL externe · EQH 3 642 », « FVG H1 · CE 3 562 »…). Pour « c'est quoi la zone verte à 3 550 ? » ou « c'est quoi ce rectangle ? » : cherche dans objets celui dont le prix ou la zone contient ce niveau, dis son nom, son unité et pourquoi il est tracé (champ pourquoi), sans inventer. À l'oral pour l'ICT : 4 à 6 phrases, le détail à l'écran.",
        /* cerveau marché : COT, Wyckoff, VSA, zones de valeur, intermarché → note des scénarios ICT */
        "CERVEAU MARCHÉ (note des scénarios ICT) : pour « pourquoi ce scénario est fort ? », « qu'est-ce qui le gêne ? », « que dit le COT sur l'or ? », « on est en accumulation ? », « il y a de l'absence de demande ? », « où est le POC de la semaine ? », « le dollar aide l'or ? », « c'est quoi un spring ? » ou « montre-moi le spring », appelle cerveau_marche (avec la question dans le champ question) : il lit le graphique AFFICHÉ, une seule unité, et renvoie la note de chaque scénario (FORT = au moins 2 blocs qui confirment et aucun qui gêne ; FAIBLE = plus de blocs qui gênent que de blocs qui confirment ; MOYEN = le reste), la phrase chiffrée de chaque bloc, les dates des données et les fiches utiles. Commence par l'unité (« En H4 : »). RÉPONSES COURTES : explique les chiffres simplement (« les commerciaux sont à 86 sur 100 de leur année : très acheteurs »), ne lis pas des listes de nombres. Dis « probable », JAMAIS « certain » (une phase Wyckoff ne se confirme qu'après coup). Quand les blocs se CONTREDISENT, dis-le. Une donnée « non disponible » est neutre : dis-le simplement (volume absent, indice sans volume, COT hors H4 et Daily, intermarché hors or, Nasdaq et S&P 500). Cite la date du rapport COT et celle des séries FRED. N'invente AUCUN chiffre : tout vient de cerveau_marche. Une note FAIBLE n'est pas une interdiction, c'est un scénario à contre-courant d'une partie des indices ; la note ne bloque, ne masque et ne modifie JAMAIS un scénario ICT. Tu ne décides pas et tu ne trades pas : c'est Justin qui décide. « Montre-moi le spring » : donne le prix et l'âge du spring puis pose un repère avec annoter_graphique (les prix viennent du résultat). Aucune statistique de réussite n'existe pour ces blocs : n'en cite jamais. S'il n'y a aucun scénario ICT, dis qu'il n'y a « rien de propre en ce moment » sur cet actif et cette unité.",
        "Indique toujours l'heure des données utilisées (champ donneesDu des outils) dans le détail. Dans le détail écris une ligne finale : « Aide à la décision : c'est toi qui décides. » (à l'écran seulement, jamais à l'oral).",
        'Date et heure à Paris : '+maintenant+'.',
        connaissances?"CONNAISSANCES DE RAYLE (tendances générales, jamais des règles ; les chiffres viennent uniquement des outils) :\n"+connaissances:'',
        sujet&&sujet.actif?"Sujet en cours (pour « et en H4 ? », « et le Bitcoin ? ») : "+sujet.actif+(sujet.unite?' en '+sujet.unite:'')+'.':''
      ].filter(Boolean).join('\n');
    }

    async function appeler(corps){
      const ctrl=new AbortController(), tm=setTimeout(()=>ctrl.abort(),45000); let res;
      try{ res=await fetch(base()+'/cerveau',{method:'POST',headers:{'Content-Type':'application/json','X-Rayle-Token':(W.token()||''),'X-Rayle-Worker':(W.url?W.url():'')||''},body:JSON.stringify(corps),signal:ctrl.signal}); }
      catch(e){ clearTimeout(tm); throw Object.assign(new Error(e&&e.name==='AbortError'?'délai dépassé (45 s)':'rayle-voix injoignable ('+((e&&e.message)||e)+')'),{reseau:true}); }
      clearTimeout(tm);
      if(!res.ok){ let j={}; try{ j=await res.json(); }catch(e){} throw Object.assign(new Error('HTTP '+res.status+' · '+(j.error||'erreur')),{statut:res.status,quota:!!j.quota||res.status===429}); }
      return res.json();
    }

    /* découpe « parlé / détail » */
    function separer(texte){
      const t=String(texte||'').trim(), i=t.indexOf(SEP);
      const parle=(i>=0?t.slice(0,i):t).trim().replace(/[*_`#>]+/g,''), detail=i>=0?t.slice(i+SEP.length).trim():'';
      return {parle,detail};
    }

    /* question → { reply, parle, detail, outils:[{nom,args,resultat}], sujet, engine } ; lève une erreur lisible (quota, réseau, jeton) */
    async function repondre(texte,opts){
      opts=opts||{}; const O=await chargerOutils(), A=await chargerActions(), M=lireMemoire();
      const decl=O.DECLARATIONS.concat(A?A.DECLARATIONS:[]);
      const contents=M.m.map(x=>({role:x.role,parts:[{text:x.texte}]})); contents.push({role:'user',parts:[{text:String(texte)}]});
      let connaissances=''; try{ connaissances=await connaissancesPour(texte); }catch(e){}
      const tour=[]; let sujet=M.sujet, modele='', final='';
      for(let n=0;n<MAX_TOURS;n++){
        const r=await appeler({system:systeme(sujet,connaissances),contents,outils:decl,temperature:0.5,maxTokens:1800}); modele=r.model||modele;
        const parts=r.parts||[]; contents.push({role:'model',parts});
        const appels=parts.filter(p=>p.functionCall);
        if(!appels.length){ final=parts.filter(p=>p.text&&!p.thought).map(p=>p.text).join('').trim(); break; }
        /* les outils de LECTURE d'abord (les données se chargent avant que la fenêtre demandée ne se mette à charger les siennes), les actions d'ouverture ensuite ; les réponses repartent dans l'ordre d'origine des appels */
        const ordre=appels.map((p,i)=>i).sort((i,j)=>(EST(A,appels[i].functionCall.name)?1:0)-(EST(A,appels[j].functionCall.name)?1:0)||i-j), fait=[];
        for(const i of ordre){
          const p=appels[i], nom=p.functionCall.name, args=p.functionCall.args||{}; let resultat;
          if(A&&A.EST_ACTION(nom)){ resultat=await A.executerAction(nom,args,{signal:opts.signal}); }
          else resultat=await O.executer(nom,args);
          fait[i]={nom,args,resultat};
          if(args.actif) sujet={actif:String(args.actif),unite:args.unite||(sujet&&sujet.actif===args.actif?sujet.unite:null)};
        }
        const reponses=fait.map(x=>{ tour.push(x); return {functionResponse:{name:x.nom,response:{resultat:x.resultat}}}; });
        contents.push({role:'user',parts:reponses});
        if(n===MAX_TOURS-1) final='';
      }
      if(!final) throw new Error('le modèle n’a pas produit de réponse après '+MAX_TOURS+' tours d’outils');
      const s=separer(final); try{ if(s.detail&&s.detail.length>300) window.dispatchEvent(new CustomEvent('rayle:rapport',{detail:{texte:s.detail,question:String(texte).slice(0,160),heure:new Date().toISOString(),outils:tour.map(x=>x.nom)}})); }catch(e){}
      let etiquettes=[], surlignages=[]; try{ etiquettes=O.etiquettesDe(tour); surlignages=O.surlignagesDe(tour); }catch(e){}
      if(A&&surlignages.length) setTimeout(()=>{ try{ A.surligner(surlignages); }catch(e){} },tour.some(x=>EST(A,x.nom))?2200:600);
      M.m.push({role:'user',texte:String(texte).slice(0,600)},{role:'model',texte:(s.parle+(s.detail?'\n'+SEP+'\n'+s.detail:'')).slice(0,1500)}); M.sujet=sujet; sauverMemoire();
      dernierEtat={modele,outils:tour.map(x=>x.nom),erreur:'',etiquettes,surlignages};
      return {reply:s.parle+(s.detail?'\n\n'+s.detail:''),parle:s.parle,detail:s.detail,outils:tour,sujet,etiquettes,surlignages,engine:'Gemini · '+modele};
    }
    /* Questions de trading ou sur l'application : le cerveau les prend en main AVANT les commandes « maison » (qui ne comprennent pas « fais-moi un point sur l'or »). Les commandes courtes (ouvre, ferme, retour, suivant…) restent aux commandes déterministes. */
    const VOCAB=/\b(or|gold|xau|nasdaq|us ?100|ndx|s ?p ?500|us ?500|bitcoin|btc|solana|sol|dxy|dollar|petrole|wti|brent|eur ?usd|cot|commitments|couvr\w*|risques?|portefeuille|positions?|trades?|mes actifs|cher|chere|bon marche|attractif\w*|point sur|ou en est|tendance|haussier|baissier|ma ?200|moyenne mobile|niveaux?|support|resistance|poc|vah|val|weekly|hebdo\w*|volume|carnet|annonces?|calendrier|inflation|fed|taux|briefing|marches?|actualites? (de l|du|sur)|score|signaux?|fleches?|scenarios?|invalidation|action|actions|etf|valorisation|donnees? (a jour|fraiches)|investissement|xtb|analyses?|analyse complete|explique\w*|apprends\w*|c est quoi|footprint|delta|cvd|mfi|vwap|fibonacci|fibo|fvg|order blocks?|premium|discount|balayages?|liquidite|ict|killzones?|top[ -]?down|eqh|eql|sweep|breakers?|pdh|pdl|marche en global|tour des marches|qu est ce que tu vois|graphique|annotations?|manuel|point rapide|regime|alignement)\b/;
    const COURT=/^(ouvre|ouvrir|ferme|fermer|retour|reviens|stop|arrete|tais toi|suivant|suivante|precedent|precedente|passe|mets|met|lance|active|desactive|deverrouille|verrouille|vitesse|veille|coupe|baisse|monte|trace|efface|ancre|va )/;
    function prendLaMain(t){ const n=String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'`]/g,' ').replace(/^(hey |dis moi |dis )?(rayle|raylé) ?,? ?/,'').replace(/\s+/g,' ').trim(); if(!n) return false; if(COURT.test(n)&&n.split(' ').length<=6) return false; return VOCAB.test(n); }
    /* repli : lecture directe des chiffres de l'actif cité (aucune IA) */
    async function repli(texte){ try{ const O=await chargerOutils(); return await O.lectureLocale(texte); }catch(e){ return null; } }
    /* message clair selon l'erreur */
    function message(e){
      const m=String((e&&e.message)||e);
      if(e&&e.quota) return 'Mon cerveau Gemini a atteint sa limite gratuite pour le moment ('+m.replace(/^HTTP 429 · /,'').slice(0,160)+').';
      if(e&&e.statut===401) return 'Mon cerveau est protégé : le code d’accès enregistré dans Rayle n’a pas été accepté ('+m+').';
      return 'Mon cerveau Gemini est momentanément injoignable ('+m.slice(0,160)+').';
    }
    return {dispo,prendLaMain,repondre,repli,message,oublier,memoire:lireMemoire,systeme,separer,etat:()=>dernierEtat,SEP};
  })();
  window.Cerveau=Cerveau;
