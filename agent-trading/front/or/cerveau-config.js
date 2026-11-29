/* ═════════════ CERVEAU MARCHÉ : TOUS LES SEUILS, AU MÊME ENDROIT ═════════════
   COT · Wyckoff · VSA · zones de valeur · intermarché · note des scénarios.
   Règle de la maison : aucun nombre magique dans les détecteurs, tout est ici, commenté. Un seuil modifié ici l'est pour tout le terminal (et les tests le relisent).
   Notations : ATR = ATR(14) de l'UNITÉ affichée ; VR = volume relatif = volume de la bougie ÷ moyenne des 20 bougies PRÉCÉDENTES ;
   SR = amplitude relative = (haut − bas) ÷ moyenne des 20 amplitudes précédentes. Les moyennes excluent la bougie lue (sinon un pic se dilue lui-même).
   Chaque résultat est calculé sur UNE unité (M15, H1, H4, Daily) et n'est jamais affiché sur une autre. */
export const CERVEAU = Object.freeze({
  version: '2026-11-29',

  /* ── mesures communes ── */
  base: Object.freeze({
    atr: 14,                   // période de l'ATR
    moyenne: 20,               // nombre de bougies pour la moyenne du volume et de l'amplitude (VR, SR)
    volumeFiable: Object.freeze({
      fenetre: 200,            // on regarde les 200 dernières bougies de l'unité
      partMinAvecVolume: 0.95  // au moins 95 % doivent avoir un volume > 0, sinon le volume est jugé NON fiable pour cette unité
    })
  }),

  /* ── bloc 3 : VSA (volume / amplitude / clôture) ── */
  vsa: Object.freeze({
    fenetreExtreme: 20,        // « plus haut / plus bas des 20 dernières bougies » (climax, absence, effort)
    climax: Object.freeze({ vr: 2.0, sr: 1.5, tiers: 1 / 3 }),                 // volume ≥ 2 fois la moyenne, amplitude ≥ 1,5 fois ; tiers = tiers haut / bas de la bougie
    arret: Object.freeze({ fenetre: 10, vr: 1.5, moitie: 0.5 }),               // extrême des 10 dernières bougies, VR ≥ 1,5, clôture dans la moitié du bon côté
    absence: Object.freeze({ sr: 0.7, precedentes: 2, zoneAtr: 1 }),           // amplitude ≤ 0,7, volume inférieur aux 2 bougies précédentes, zone = à 1 ATR ou moins de l'extrême des 20 bougies
    effort: Object.freeze({ vr: 1.5, sr: 0.8, zoneAtr: 1 }),                   // beaucoup de volume (≥ 1,5), peu d'amplitude (≤ 0,8), près d'un extrême (1 ATR)
    rareteMax: 0.05,           // chaque type de signal doit apparaître sur moins de 5 % des bougies (contrôle de bruit visuel, PAS un filtre de scénarios)
    marqueursRecents: 30,      // seules les 30 dernières bougies portent un marqueur à l'écran
    verdict: Object.freeze({ fenetre: 10, distanceAtr: 1 })                    // signaux des 10 dernières bougies situés à 1 ATR ou moins de la zone d'entrée ou du prix
  }),

  /* ── bloc 2 : Wyckoff ── */
  wyckoff: Object.freeze({
    range: Object.freeze({
      minBougies: 15,          // un range dure au moins 15 bougies
      partDansRange: 0.8,      // au moins 80 % des clôtures restent entre les deux bornes
      hauteurMinAtr: 1.5, hauteurMaxAtr: 8,   // hauteur du range entre 1,5 et 8 ATR
      touchesMin: 2,           // au moins 2 touches de chaque borne
      toucheAtr: 0.25,         // une touche = une mèche à 0,25 ATR ou moins de la borne
      maxBougies: 160,         // fenêtre maximale cherchée (une plage plus longue est une tendance déguisée)
      centileHaut: 0.95, centileBas: 0.05,   // bornes = 95e centile des plus hauts et 5e centile des plus bas : seules de rares mèches (spring, UT) dépassent la borne, jamais l'oscillation normale
      debutDedans: 5,                  // les 5 premières clôtures du range sont à l'intérieur des bornes (sinon la fenêtre avalerait la fin de la tendance précédente)
      finDedans: 5,           // idem pour les 5 dernières : une fenêtre qui finit en pleine cassure est refusée, la cassure (SOS, SOW, phase E) est lue APRÈS le range, avec les bornes propres
      debutTendance: 20,      // si une tendance précède le range, son extrême (le climax) dans les 20 premières bougies de la fenêtre devient le début du range
      evenementsApres: 3,     // spring, UT, SOS et SOW sont cherchés à partir de 3 bougies après le début (les premières bougies sont le climax lui-même)
    }),
    contexte: Object.freeze({ bougies: 30, minBougies: 15, mouvementAtr: 3 }),                 // mouvement des 30 bougies avant le range, au moins 3 ATR
    spring: Object.freeze({ depassementAtr: 0.1, reintegration: 3, vrPropre: 1.0, vrAConfirmer: 1.5 }),   // dépasse la borne d'au moins 0,1 ATR, réintègre sur la même bougie ou dans les 3 suivantes
    test: Object.freeze({ fenetre: 10, distanceAtr: 0.5 }),                    // dans les 10 bougies suivantes, retour à 0,5 ATR ou moins du plus bas du spring
    sos: Object.freeze({ sr: 1.2, vr: 1.3 }),                                  // signe de force : amplitude ≥ 1,2 et volume ≥ 1,3
    lps: Object.freeze({ fenetre: 20 }),                                       // dernier point d'appui : cherché dans les 20 bougies qui suivent le SOS
    sortieHauteurs: 1,         // phase E : prix sorti du range de plus d'une hauteur de range
    delaiEntreEvenements: 10,  // deux événements du même type (spring, UT, SOS, SOW) sont séparés d'au moins 10 bougies : sinon une oscillation autour d'une borne ferait 20 étiquettes
    affichesParType: 2,        // à l'écran, au plus les 2 derniers événements de chaque type par range (la lecture de Rayle garde tout) : pas de forêt d'étiquettes
    climaxAvant: 3, climaxApres: 5,         // un climax « au début du range ou juste avant » : de 3 bougies avant à 5 après le début
    balayageMax: 400,          // un range est cherché dans les 400 dernières bougies au plus
    actifMaxApres: 40,         // un range dont la dernière bougie date de plus de 40 bougies n'est plus « actif » (il est archivé)
    arAbsent: 15,              // le rebond automatique est cherché dans les 15 bougies après le climax
    verdict: Object.freeze({ fenetre: 20 })                                    // événement dans les 20 dernières bougies
  }),

  /* ── bloc 4 : zones de valeur (théorie des enchères) ── */
  valeur: Object.freeze({
    tranches: 100,             // environ 100 tranches de prix sur la plage de la période
    partVolume: 0.7,           // la zone de valeur contient 70 % du volume
    verdict: Object.freeze({ cibleAtr: 0.3, premierTiers: 1 / 3 }),            // confirme : cible à 0,3 ATR ou moins d'un POC / VAH / VAL ; gêne : POC dans le premier tiers du trajet
    minBougies: 12,            // une période de moins de 12 bougies M15 n'a pas de profil
    couvertureMin: 0.6,        // la période doit être couverte à 60 % au moins par des bougies (sinon le POC serait celui d'un morceau de période) : « non disponible »
    pocLibreTolerance: 0.1,    // un POC est « libre » tant qu'aucune bougie postérieure ne l'a touché (tolérance 0,1 ATR),
    libreAuDela: 1             // un POC libre « au niveau de la cible ou au-delà » compte s'il est au plus à 1 trajet (entrée → cible) au-delà de la cible : au-delà, c'est un autre mouvement
  }),

  /* ── bloc 1 : COT ── */
  cot: Object.freeze({
    semainesIndex: 52,         // index principal : plus bas / plus haut des 52 dernières semaines
    semainesContexte: 156,     // index de contexte long (3 ans), dans le détail
    seuilHaut: 80, seuilBas: 20,            // ≥ 80 : extrême haut ; ≤ 20 : extrême bas
    unites: Object.freeze(['H4', 'J']),     // le COT ne compte et ne s'affiche qu'en H4 et Daily
    perimeJours: 21            // un rapport de plus de 21 jours est périmé : « non disponible » (un rapport normal a au plus 10 jours)
  }),

  /* ── bloc 5 : intermarché ── */
  intermarche: Object.freeze({
    fenetreCorrelation: 60,    // corrélation des variations journalières sur 60 jours
    seuilCorrelation: -0.30,   // ≤ −0,30 : relation ACTIVE ; sinon « relation inactive en ce moment » (facteur neutre)
    directionJours: 5,         // direction d'un facteur : variation sur 5 jours
    directionSigma: 0.5,       // en hausse / en baisse si |variation| ≥ 0,5 écart-type des variations sur 5 jours de l'année écoulée
    anneeJours: 252,           // jours de bourse de l'année écoulée
    minPaires: 45,             // il faut au moins 45 jours communs (sur les 60) pour calculer une corrélation
    perimeJours: 7,            // une série FRED de plus de 7 jours est périmée
    unitesComptees: Object.freeze(['H1', 'H4', 'J']),   // compté en H1, H4 et Daily ; affiché à titre d'information en M15
    actifs: Object.freeze({
      OR: Object.freeze(['dollar', 'reel']),            // or : dollar et taux réel (relations inverses)
      NASDAQ: Object.freeze(['nominal']),               // indices : taux nominal 10 ans
      SP500: Object.freeze(['nominal'])
    })
  }),

  /* ── note des scénarios ── */
  note: Object.freeze({
    fortMinConfirme: 2         // FORT = au moins 2 « confirme » et aucun « gêne » ; FAIBLE = plus de « gêne » que de « confirme » ; MOYEN = le reste
  })
});
