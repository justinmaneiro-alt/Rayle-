/* ═════════════ BLOC 1 · COT (positionnement) — fonctions pures, testées ═════════════
   Données : rapport Legacy, futures only (cerveau-cot.json, voir outils-donnees/cerveau.mjs). Série par actif : [date, longs commerciaux, courts commerciaux, longs non-commerciaux, courts non-commerciaux, intérêt ouvert].
   Position nette = longs − courts. Index COT d'un groupe = (net − plus bas) ÷ (plus haut − plus bas) × 100 sur 52 semaines (156 semaines dans le détail).
   Commerciaux ≥ 80 : biais de fond haussier ; ≤ 20 : baissier ; entre les deux : neutre. Les spéculateurs à un extrême sont signalés mais ne changent pas le biais.
   Le COT est un vent de fond : compté et affiché en H4 et Daily seulement. Donnée périmée ou absente : « non disponible », jamais inventée. Seuils : cerveau-config.js. */
import { CERVEAU } from './cerveau-config.js';
import { fr } from './cerveau-base.js';

const C = CERVEAU.cot, JOUR = 86400e3;
export const CONTRAT_DE = Object.freeze({ OR: 'OR', NASDAQ: 'NASDAQ', SP500: 'SP500', BTC: 'BTC', SOL: 'SOL', PETROLE: 'PETROLE' });
/* sur les indices et les cryptos, « commerciaux » mélange banques et arbitragistes : la lecture est moins nette */
export const LECTURE_MOINS_NETTE = Object.freeze(['NASDAQ', 'SP500', 'BTC', 'SOL']);
const frDate = d => { const [y, m, j] = String(d).split('-'); return `${j}/${m}`; };
const frDateLongue = d => { const [y, m, j] = String(d).split('-'); return `${j}/${m}/${y}`; };

/* index 0 à 100 de la dernière valeur de X sur les `k` dernières valeurs (null s'il en manque ou si le plus haut égale le plus bas) */
export function indexCot(X, k) {
  if (!Array.isArray(X) || X.length < k) return null; const F = X.slice(-k), mn = Math.min(...F), mx = Math.max(...F);
  return mx > mn ? (X[X.length - 1] - mn) / (mx - mn) * 100 : null;
}
export const biaisDe = idx => (idx == null ? 'inconnu' : idx >= C.seuilHaut ? 'haussier' : idx <= C.seuilBas ? 'baissier' : 'neutre');
export const extremeDe = idx => (idx == null ? null : idx >= C.seuilHaut ? 'acheteurs extrêmes' : idx <= C.seuilBas ? 'vendeurs extrêmes' : null);

/* analyse d'un contrat : { code, libelle, dateRapport, serie } → index, biais, variations */
export function analyserCot(d, { maintenant = Date.now(), id = null } = {}) {
  if (!d || !Array.isArray(d.serie) || d.serie.length < C.semainesIndex) return { disponible: false, raison: 'COT non disponible : moins de ' + C.semainesIndex + ' semaines de données' };
  const der = d.serie[d.serie.length - 1], age = Math.floor((maintenant - Date.parse(der[0] + 'T12:00:00Z')) / JOUR);
  if (age > C.perimeJours) return { disponible: false, raison: `COT non disponible : dernier rapport du ${frDateLongue(der[0])}, trop ancien (${age} jours)`, dateRapport: der[0] };
  const nets = { comm: d.serie.map(r => r[1] - r[2]), spec: d.serie.map(r => r[3] - r[4]) }, G = {};
  for (const [g, X] of Object.entries(nets)) {
    const idx = indexCot(X, C.semainesIndex), idxLong = indexCot(X, C.semainesContexte), n = X.length;
    G[g] = { net: X[n - 1], index: idx, index156: idxLong, var1: n > 1 ? X[n - 1] - X[n - 2] : null, var4: n > 4 ? X[n - 1] - X[n - 5] : null, biais: biaisDe(idx), extreme: extremeDe(idx) };
  }
  return { disponible: true, id, libelle: d.libelle, dateRapport: der[0], datePublication: d.datePublication || null, ageJours: age, semaines: d.serie.length, comm: G.comm, spec: G.spec, biais: G.comm.biais, moinsNette: LECTURE_MOINS_NETTE.includes(id), serie52: nets.comm.slice(-C.semainesIndex) };
}

/* verdict d'un scénario : 'nc' (non compté) hors H4 et Daily ; 'nd' sans donnée ; sinon confirme / gêne / neutre selon le biais des commerciaux */
export function verdictCot(an, { dir, unite }) {
  if (!C.unites.includes(unite)) return { bloc: 'cot', verdict: 'nc', texte: 'COT : non compté en ' + (unite === 'M15' ? 'M15' : 'H1') + ' (vent de fond, lu en H4 et Daily)' };
  if (!an || !an.disponible) return { bloc: 'cot', verdict: 'nd', texte: (an && an.raison) || 'COT non disponible' };
  const c = an.comm, bout = `commerciaux à ${Math.round(c.index)}/100${c.extreme ? ', ' + c.extreme : ''} (rapport du ${frDate(an.dateRapport)})`, nuance = an.moinsNette ? ' ; lecture moins nette sur cet actif (banques et arbitragistes mélangés)' : '';
  const v = an.biais === 'neutre' ? 'neutre' : (an.biais === 'haussier') === (dir > 0) ? 'confirme' : 'gene';
  return { bloc: 'cot', verdict: v, texte: `COT : ${bout}${v === 'neutre' ? ', biais de fond neutre' : v === 'confirme' ? ', biais de fond dans le sens du scénario' : ', biais de fond à contre-sens du scénario'}${nuance}`, biais: an.biais };
}
/* phrase de lecture pour Rayle et pour le panneau Contexte */
export function resumeCot(an) {
  if (!an || !an.disponible) return (an && an.raison) || 'COT non disponible.';
  const s = an.spec, c = an.comm, L = [`Commerciaux : index ${Math.round(c.index)}/100 sur 52 semaines${c.index156 != null ? ` (${Math.round(c.index156)}/100 sur 156)` : ''}, biais de fond ${an.biais}.`, `Spéculateurs : index ${Math.round(s.index)}/100${s.extreme ? ' (' + s.extreme + ', foule saturée d’un côté)' : ''}.`, `Rapport du ${frDateLongue(an.dateRapport)} (positions du mardi).`];
  if (c.var1 != null) L.splice(1, 0, `Variation du net des commerciaux : ${c.var1 >= 0 ? '+' : '−'}${fr(Math.abs(c.var1), 0)} sur 1 semaine, ${c.var4 >= 0 ? '+' : '−'}${fr(Math.abs(c.var4), 0)} sur 4.`);
  if (an.moinsNette) L.push('Lecture moins nette ici : les commerciaux mélangent banques et arbitragistes.');
  return L.join(' ');
}
