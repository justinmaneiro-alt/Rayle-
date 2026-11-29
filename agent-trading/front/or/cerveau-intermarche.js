/* ═════════════ BLOC 5 · INTERMARCHÉ (minimum utile) — fonctions pures, testées ═════════════
   Or ↔ dollar et taux réel US 10 ans ; Nasdaq / S&P 500 ↔ taux nominal US 10 ans. Bitcoin, Solana, Doge, pétrole : bloc non applicable.
   Une relation n'est JAMAIS supposée, seulement constatée : corrélation des variations journalières sur 60 jours ≤ −0,30 → relation ACTIVE ; sinon « relation inactive en ce moment » (facteur neutre).
   Direction d'un facteur : variation sur 5 jours ; en hausse / en baisse si sa valeur absolue atteint 0,5 écart-type des variations sur 5 jours de l'année écoulée, sinon plat.
   Les séries sont journalières avec au moins un jour de décalage : la date de la dernière valeur est toujours conservée. Compté en H1, H4 et Daily ; affiché à titre d'information en M15. Seuils : cerveau-config.js. */
import { CERVEAU } from './cerveau-config.js';
import { fr } from './cerveau-base.js';

const C = CERVEAU.intermarche, JOUR = 86400e3;
export const NOM_FACTEUR = Object.freeze({ dollar: 'dollar', reel: 'taux réel US 10 ans', nominal: 'taux US 10 ans' });
const jourDe = t => new Date(t).toISOString().slice(0, 10);
const frDate = d => { const [, m, j] = String(d).split('-'); return `${j}/${m}`; };

/* variations journalières alignées par date : actif en % ; dollar en % ; taux en points de pourcentage (différences) */
function variations(S, pourcent) { const V = new Map(); for (let i = 1; i < S.length; i++) { const a = S[i - 1][1], b = S[i][1]; if (Number.isFinite(a) && Number.isFinite(b) && a !== 0) V.set(S[i][0], pourcent ? (b - a) / a : b - a); } return V; }
export function correlation(X, Y) {
  const n = X.length; if (n < 3) return null; const mx = X.reduce((s, x) => s + x, 0) / n, my = Y.reduce((s, y) => s + y, 0) / n;
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (X[i] - mx) * (Y[i] - my); sxx += (X[i] - mx) ** 2; syy += (Y[i] - my) ** 2; }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null;
}
/* corrélation des variations journalières sur les 60 dernières paires communes ; null s'il y a moins de 45 paires */
export function correlation60(actif, facteur, { facteurEnPourcent }) {
  const Va = variations(actif, true), Vf = variations(facteur, facteurEnPourcent), dates = [...Va.keys()].filter(d => Vf.has(d)).sort().slice(-C.fenetreCorrelation);
  if (dates.length < C.minPaires) return { r: null, paires: dates.length };
  return { r: correlation(dates.map(d => Va.get(d)), dates.map(d => Vf.get(d))), paires: dates.length };
}
/* direction : variation sur 5 observations, comparée à 0,5 écart-type des variations sur 5 observations de l'année écoulée */
export function directionFacteur(S, { enPourcent }) {
  const k = C.directionJours; if (S.length < k + 30) return { direction: 'inconnue', variation: null, sigma: null };
  const ch = i => (enPourcent ? (S[i][1] - S[i - k][1]) / S[i - k][1] : S[i][1] - S[i - k][1]), n = S.length, X = []; for (let i = Math.max(k, n - C.anneeJours); i < n; i++) X.push(ch(i));
  const m = X.reduce((s, x) => s + x, 0) / X.length, sigma = Math.sqrt(X.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, X.length - 1)), v = ch(n - 1);
  return { direction: Math.abs(v) >= C.directionSigma * sigma ? (v > 0 ? 'hausse' : 'baisse') : 'plat', variation: v, sigma };
}

/* analyse complète d'un actif : { OR | NASDAQ | SP500 } avec ses séries journalières (actif : [[date, clôture]]) et les facteurs { dollar, reel, nominal : [[date, valeur]] } */
export function analyserIntermarche(id, actifJour, facteurs, { maintenant = Date.now() } = {}) {
  const wanted = C.actifs[id]; if (!wanted) return { applicable: false, disponible: false, id, raison: 'Intermarché non applicable à cet actif' };
  if (!Array.isArray(actifJour) || actifJour.length < 80) return { applicable: true, disponible: false, id, raison: 'Intermarché non disponible : historique journalier de l’actif insuffisant' };
  const F = {}; let manque = [];
  for (const f of wanted) {
    const S = facteurs && facteurs[f]; if (!Array.isArray(S) || S.length < 80) { manque.push(NOM_FACTEUR[f]); continue; }
    const der = S[S.length - 1][0], age = Math.floor((maintenant - Date.parse(der + 'T12:00:00Z')) / JOUR);
    if (age > C.perimeJours) { manque.push(`${NOM_FACTEUR[f]} (dernière valeur du ${frDate(der)}, trop ancienne)`); continue; }
    const pct = f === 'dollar', cor = correlation60(actifJour, S, { facteurEnPourcent: pct }), dir = directionFacteur(S, { enPourcent: pct });
    F[f] = { id: f, nom: NOM_FACTEUR[f], active: cor.r != null && cor.r <= C.seuilCorrelation, correlation: cor.r, paires: cor.paires, direction: dir.direction, variation: dir.variation, derniere: { date: der, valeur: S[S.length - 1][1] } };
  }
  if (!Object.keys(F).length) return { applicable: true, disponible: false, id, raison: 'Intermarché non disponible : ' + manque.join(', ') };
  return { applicable: true, disponible: true, id, facteurs: F, manque };
}

/* verdict d'un scénario haussier (dir +1) : facteurs actifs en baisse → confirme ; en hausse → gêne ; contradictoires, plats ou inactifs → neutre. Miroir pour un scénario baissier. */
export function verdictIntermarche(an, { dir, unite }) {
  if (an && an.applicable === false) return { bloc: 'intermarche', verdict: 'na', texte: 'Intermarché : non applicable à cet actif' };
  if (!C.unitesComptees.includes(unite)) return { bloc: 'intermarche', verdict: 'nc', texte: 'Intermarché : affiché à titre d’information, non compté en ' + unite };
  if (!an || !an.disponible) return { bloc: 'intermarche', verdict: 'nd', texte: (an && an.raison) || 'Intermarché non disponible' };
  const L = Object.values(an.facteurs), actifs = L.filter(f => f.active), baisse = actifs.filter(f => f.direction === 'baisse'), hausse = actifs.filter(f => f.direction === 'hausse');
  const dec = f => `${f.nom} ${f.direction === 'hausse' ? 'en hausse' : f.direction === 'baisse' ? 'en baisse' : 'plat'} sur 5 jours (corrélation ${fr(f.correlation, 2)}, donnée du ${frDate(f.derniere.date)})`;
  if (!actifs.length) return { bloc: 'intermarche', verdict: 'neutre', texte: 'Intermarché : relation inactive en ce moment (' + L.map(f => `${f.nom} : corrélation ${f.correlation == null ? 'inconnue' : fr(f.correlation, 2)}`).join(', ') + ')' };
  const favorable = dir > 0 ? baisse : hausse, contraire = dir > 0 ? hausse : baisse;
  if (favorable.length && !contraire.length) return { bloc: 'intermarche', verdict: 'confirme', texte: 'Intermarché : ' + favorable.map(dec).join(' ; ') + ', dans le sens du scénario', facteurs: favorable };
  if (contraire.length && !favorable.length) return { bloc: 'intermarche', verdict: 'gene', texte: 'Intermarché : ' + contraire.map(dec).join(' ; ') + ', à contre-sens du scénario', facteurs: contraire };
  if (favorable.length && contraire.length) return { bloc: 'intermarche', verdict: 'neutre', texte: 'Intermarché : facteurs contradictoires (' + [...favorable, ...contraire].map(dec).join(' ; ') + ')' };
  return { bloc: 'intermarche', verdict: 'neutre', texte: 'Intermarché : facteurs actifs plats sur 5 jours (' + actifs.map(f => f.nom).join(', ') + ')' };
}
export function resumeIntermarche(an) {
  if (!an || an.applicable === false) return 'Intermarché non applicable à cet actif.';
  if (!an.disponible) return an.raison || 'Intermarché non disponible.';
  return Object.values(an.facteurs).map(f => `${f.nom} : ${f.direction === 'hausse' ? 'en hausse' : f.direction === 'baisse' ? 'en baisse' : 'plat'} sur 5 jours, ${f.active ? 'relation active' : 'relation inactive en ce moment'} (corrélation ${f.correlation == null ? 'inconnue' : fr(f.correlation, 2)} sur ${f.paires} jours), dernière donnée du ${frDate(f.derniere.date)}.`).join(' ');
}
export { jourDe };
