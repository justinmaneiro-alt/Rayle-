/* ═════════════ CERVEAU MARCHÉ DANS LE TERMINAL : colle (données, cache, note des scénarios, modèle dessiné, panneau Contexte) ═════════════
   Pièces pures : cerveau-calcul.js (et les cinq blocs). Ici seulement : lecture des données publiques (snapshots du robot, PC éteint), cache par clé (actif, unité, dernière bougie close),
   panneau « Contexte » hors du graphique. Jamais de recalcul à chaque tick : on recalcule quand une bougie se ferme, ou quand l'actif ou l'unité change.
   Un bloc dont la donnée manque ou est périmée vaut « non disponible » (neutre), et Rayle le dit. */
import { calculerCerveau, bougiesCloses, noterScenarios, modeleCerveau, contextePanneau, cleCalcul, UNITES_MS, COUCHES_CERVEAU } from './cerveau-calcul.js';
import { resumeCot } from './cerveau-cot.js';
import { resumeIntermarche } from './cerveau-intermarche.js';
import { instrument, actifCourant } from './instruments.js';
import { decalerBougies } from './historique-or.js';
import { lireRoute, lireBougies } from '../donnees/routes.js';

const SYMBOLE_JOUR = Object.freeze({ OR: 'GC=F', NASDAQ: '^NDX', SP500: '^GSPC' });   // séries journalières Yahoo des snapshots du robot (pour la corrélation avec le dollar et les taux)
const jourDe = t => new Date(t).toISOString().slice(0, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const frDate = d => { const [y, m, j] = String(d).split('-'); return `${j}/${m}/${y}`; };

export function creerCerveau({ moteur, graph, racine = null, maintenant = () => Date.now(), fetchFn = (...a) => fetch(...a), id = null, auto = true } = {}) {
  const actifId = id || actifCourant(), instr = instrument(actifId);
  const E = { cle: '', R: null, donnees: { cot: null, fred: null, dollar: null, actifJour: null }, etat: { cot: 'chargement', fred: 'chargement', dollar: 'chargement', actifJour: SYMBOLE_JOUR[actifId] ? 'chargement' : 'sans objet' }, derniereCharge: 0, modele: null, calculs: 0, dernierMs: 0 };
  const actifAvecVolume = instr.volume === 'reel';

  /* ───── données publiques (lues dans les snapshots du robot : aucune requête vers le Worker) ───── */
  async function charger() {
    const lire = async (nom, f) => { try { const r = await f(); E.etat[nom] = 'ok'; return r; } catch (e) { E.etat[nom] = 'indisponible : ' + String((e && e.message) || e).slice(0, 80); return null; } };
    E.derniereCharge = maintenant();
    const [cot, fred, yahoo, jour] = await Promise.all([
      lire('cot', async () => (await lireRoute('/__cerveau?id=cot', { fetchFn })).donnees),
      lire('fred', async () => (await lireRoute('/__cerveau?id=fred', { fetchFn })).donnees),
      lire('dollar', async () => { const d = (await lireRoute('/__yahoo?range=2y&syms=DX-Y.NYB', { fetchFn })).donnees, c = d && d.cotes && d.cotes['DX-Y.NYB']; if (!c || !c.serie || c.serie.length < 80) throw new Error('DXY absent du snapshot'); return c.serie.map(p => [jourDe(p.t), p.c]); }),
      SYMBOLE_JOUR[actifId] ? lire('actifJour', async () => { const r = await lireBougies(SYMBOLE_JOUR[actifId], '1d', { fetchFn }); return r.donnees.bougies.filter(b => Number.isFinite(b.c)).map(b => [jourDe(b.t), b.c]); }) : Promise.resolve(null)
    ]);
    E.donnees = { cot, fred, dollar: yahoo, actifJour: jour }; E.cle = '';   // force le recalcul avec les nouvelles données
    return E.donnees;
  }
  /* facteurs intermarché : dollar = DXY déjà publié (repli : indice large FRED) ; taux réel et nominal = FRED */
  const facteurs = () => { const F = E.donnees.fred && E.donnees.fred.series || {}, S = id => (F[id] && F[id].serie) || null; return { dollar: E.donnees.dollar || S('DTWEXBGS'), reel: S('DFII10'), nominal: S('DGS10') }; };

  /* bougies M15 (avec volume) pour les profils : l'unité affichée si c'est le M15, sinon la référence M15 de l'or (Binance, recalée), sinon les M15 chargées par le moteur */
  function m15() {
    const S = moteur.S; try {
      if (S.periode === 'M15') return bougiesCloses(moteur.serie(), 'M15', maintenant());
      if (actifId === 'OR' && S.refM15 && S.refM15.length) return bougiesCloses(decalerBougies(S.refM15, S.ecart), 'M15', maintenant());
      if (S.kM15 && S.kM15.length) return bougiesCloses(S.kM15, 'M15', maintenant());
    } catch (e) { /* pas de M15 : les zones de valeur sont « non disponibles » */ }
    return null;
  }

  /* calcul des cinq blocs pour (actif, unité affichée) ; recalculé seulement quand la clé change (clôture d'une bougie, nouvel actif, nouvelle unité, nouvelles données) */
  function calculer(an = null) {
    const u = moteur.S.periode, ms = UNITES_MS[u]; if (!ms) { E.R = null; return null; }
    const B = bougiesCloses((moteur.serie ? moteur.serie() : []).slice(-1500), u, maintenant()); if (B.length < 40) { E.R = null; E.cle = ''; return null; }
    const cle = cleCalcul({ actif: actifId, unite: u, B }); if (cle === E.cle && E.R && (E.R.avecIct || !an)) return E.R;   // un premier calcul sans l'ICT (panneau Contexte) est refait une fois avec le premium / discount de l'ICT
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0, pd = an && an.premiumDiscount;
    E.R = calculerCerveau({ actif: actifId, unite: u, B, maintenant: maintenant(), actifAvecVolume, m15: m15(), cot: E.donnees.cot, actifJour: E.donnees.actifJour, facteurs: facteurs(), premium: pd ? p => p > pd.equilibre : null, discount: pd ? p => p < pd.equilibre : null });
    E.R.avecIct = !!pd; E.cle = cle; E.calculs++; E.dernierMs = typeof performance !== 'undefined' ? Math.round(performance.now() - t0) : 0; E.modele = null; return E.R;
  }
  const couchesDe = c => ({ cerveauNote: c.cerveauNote !== false, cerveauWyckoff: c.cerveauWyckoff !== false, cerveauVsa: c.cerveauVsa !== false, cerveauValeur: c.cerveauValeur !== false });

  /* note des scénarios ICT : renvoie un objet de même forme que scenariosIct (les prix sont ceux de l'ICT) */
  function noter(S, an, prix, couches = {}) {
    if (!S || !S.scenarios || !S.scenarios.length || couchesDe(couches).cerveauNote === false) return S;
    const R = calculer(an); if (!R) return S; return noterScenarios(S, R, prix);
  }
  /* modèle dessiné par les couches Wyckoff / VSA / valeur (mis en cache avec le calcul) */
  function modele(couches = {}) {
    const c = couchesDe(couches), R = E.R; if (!R) return null; const cle = JSON.stringify(c) + '|' + R.cle; if (E.modele && E.modele.cle === cle) return E.modele.m;
    const m = modeleCerveau(R, c); E.modele = { cle, m }; return m;
  }

  /* lecture structurée pour Rayle (outil cerveau_marche) : tout vient du calcul, rien n'est inventé ; chaque bloc dit s'il est disponible */
  function lecture(an = null, scenarios = null) {
    const R = calculer(an); if (!R) return { indisponible: true, raison: 'pas assez de bougies closes sur cette unité' };
    const dateDe = d => (d ? frDate(d) : null), vsa = R.vsa.ok ? R.vsa.evenements.filter(e => e.i >= R.n - 30).slice(-6).map(e => ({ type: e.nom, age: R.n - 1 - e.i, qualite: e.qualite, texte: e.texte })) : [];
    return { actif: actifId, unite: R.unite, volumeFiable: R.volume.fiable, volumeRaison: R.volume.raison,
      scenarios: (scenarios && scenarios.tous ? scenarios.tous : []).map(s => ({ lettre: s.lettre, rang: s.rang, direction: s.dir > 0 ? 'haussier' : 'baissier', note: s.note, pourquoi: s.pourquoiNote, entree: s.zone && { bas: s.zone.bas, haut: s.zone.haut }, invalidation: s.invalidation && s.invalidation.prix, cible: s.cible && s.cible.p, blocs: (s.verdictsNote || []).map(v => ({ bloc: v.bloc, verdict: v.verdict, texte: v.texte })) })),
      wyckoff: R.wyckoff.ok ? { sansVolume: R.wyckoff.sansVolume, ranges: R.wyckoff.ranges.map(r => ({ actif: r.actif, libelle: r.libelle, borneHaute: r.borneHaute, borneBasse: r.borneBasse, evenements: r.evenements.slice(-8).map(e => ({ type: e.nom, age: R.n - 1 - e.i, qualite: e.qualite, prix: e.prix })) })) } : { indisponible: R.wyckoff.raison },
      vsa: R.vsa.ok ? { signauxRecents: vsa } : { indisponible: R.vsa.raison },
      valeur: R.valeur.j1 || R.valeur.s1 ? { j1: R.valeur.j1 && { poc: R.valeur.j1.poc, vah: R.valeur.j1.vah, val: R.valeur.j1.val, pocLibre: R.valeur.j1.libre }, s1: R.valeur.s1 && { poc: R.valeur.s1.poc, vah: R.valeur.s1.vah, val: R.valeur.s1.val, pocLibre: R.valeur.s1.libre } } : { indisponible: R.valeur.raison },
      cot: R.cot.disponible ? { dateRapport: dateDe(R.cot.dateRapport), resume: resumeCot(R.cot), biais: R.cot.biais, indexCommerciaux: Math.round(R.cot.comm.index), indexSpeculateurs: Math.round(R.cot.spec.index) } : { indisponible: R.cot.raison },
      intermarche: R.inter.disponible ? { resume: resumeIntermarche(R.inter), facteurs: Object.values(R.inter.facteurs).map(f => ({ nom: f.nom, direction: f.direction, active: f.active, correlation: f.correlation, donneeDu: dateDe(f.derniere.date) })), compte: ['H1', 'H4', 'J'].includes(R.unite) } : { indisponible: R.inter.raison },
      sources: { cot: E.etat.cot, fred: E.etat.fred, dollar: E.etat.dollar, actifJour: E.etat.actifJour } };
  }

  /* ───── panneau « Contexte » (hors du graphique) : COT en H4 et Daily, intermarché ───── */
  const sansTitre = t => String(t || '').replace(/^(COT|Intermarché)\s*(?::\s*)?/, '');
  const TITRE_DIR = { hausse: '↑ en hausse', baisse: '↓ en baisse', plat: '→ plat', inconnue: '? inconnue' };
  function htmlPanneau() {
    const R = E.R; if (!R) return '<p class="tor-doux">Contexte : pas assez de bougies closes sur cette unité.</p>';
    const L = contextePanneau(R), parts = [];
    for (const b of L) {
      if (b.bloc === 'COT') {
        if (b.ok) { const c = b.cot; parts.push(`<div class="cv-bloc"><b>COT · ${esc(c.libelle)}</b><p>Biais de fond <b>${esc(c.biais)}</b> · commerciaux <b>${Math.round(c.comm.index)}/100</b>${c.comm.extreme ? ' (' + esc(c.comm.extreme) + ')' : ''} · spéculateurs <b>${Math.round(c.spec.index)}/100</b>${c.spec.extreme ? ' (' + esc(c.spec.extreme) + ')' : ''}</p><p class="cv-doux">Rapport du ${esc(frDate(c.dateRapport))} (positions du mardi) · ${c.semaines} semaines · ${esc(courbe(c.serie52))}</p></div>`); }
        else parts.push(`<div class="cv-bloc"><b>COT</b><p class="cv-doux">${esc(sansTitre(b.texte))}</p></div>`);
      } else if (b.ok) {
        const i = b.inter; parts.push(`<div class="cv-bloc"><b>Intermarché${b.information ? ' <small>(information, non compté en ' + esc(R.unite) + ')</small>' : ''}</b>${Object.values(i.facteurs).map(f => `<p>${esc(f.nom)} : <b>${TITRE_DIR[f.direction] || f.direction}</b> sur 5 jours · ${f.active ? 'relation active' : 'relation inactive en ce moment'} (corrélation ${f.correlation == null ? '?' : esc(String(f.correlation.toFixed(2)).replace('.', ','))}) · donnée du ${esc(frDate(f.derniere.date))}</p>`).join('')}</div>`);
      } else parts.push(`<div class="cv-bloc"><b>Intermarché</b><p class="cv-doux">${esc(sansTitre(b.texte))}</p></div>`);
    }
    return parts.join('');
  }
  /* mini-courbe des 52 dernières semaines en caractères (aucune image) */
  const courbe = X => { if (!X || X.length < 4) return ''; const mn = Math.min(...X), mx = Math.max(...X), G = '▁▂▃▄▅▆▇█'; return mx > mn ? X.map(x => G[Math.min(7, Math.floor((x - mn) / (mx - mn) * 8))]).join('') : ''; };
  function rendrePanneau(el) {
    if (!el) return; calculer(null); el.querySelectorAll(':scope > p').forEach(x => x.remove()); if (!el.querySelector('style[data-cv-css]')) el.insertAdjacentHTML('afterbegin', '<style data-cv-css>.cv-bloc{margin:4px 0;padding:6px 8px;border:1px solid rgba(160,175,185,.25);border-radius:6px}.cv-bloc p{margin:2px 0;line-height:1.35}.cv-doux{opacity:.7;font-size:.9em;word-break:break-all}</style>');
    let c = el.querySelector('[data-cv-corps]'); if (!c) { c = document.createElement('div'); c.setAttribute('data-cv-corps', ''); el.appendChild(c); } c.innerHTML = htmlPanneau();
  }

  /* panneau : recalculé seulement si la clé de calcul a changé (clôture de bougie, unité, actif, nouvelles données) */
  let clePanneau = '';
  function rafraichir() { try { const el = racine && racine.querySelector('[data-cerveau-corps]'); if (!el) return; const R = calculer(null) || E.R, cle = R ? R.cle + '|' + E.etat.cot + E.etat.fred + E.etat.dollar + E.etat.actifJour : 'vide'; if (cle === clePanneau) return; clePanneau = cle; rendrePanneau(el); } catch (e) { /* le panneau n'est jamais bloquant */ } }
  let minuterie = null, rafr = null; if (auto) { charger().then(() => { clePanneau = ''; rafraichir(); try { if (graph && graph.surPlage) graph.surPlage(); } catch (e) { /* */ } }).catch(() => { /* chaque source note son état */ }); minuterie = setInterval(() => { if (maintenant() - E.derniereCharge > 3 * 3600e3) charger().catch(() => { /* */ }); }, 30 * 60e3); rafr = setInterval(rafraichir, 4e3); setTimeout(rafraichir, 1500); }
  return { calculer, noter, modele, lecture, charger, rendrePanneau, htmlPanneau, facteurs, etat: () => ({ ...E.etat, calculs: E.calculs, dernierMs: E.dernierMs, cle: E.cle }), donnees: () => E.donnees, actifId, rafraichir, arreter: () => { if (minuterie) clearInterval(minuterie); if (rafr) clearInterval(rafr); }, COUCHES_CERVEAU };
}
