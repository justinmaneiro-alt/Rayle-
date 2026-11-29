/* ═════════════ DONNÉES DU « CERVEAU MARCHÉ » : COT Legacy (CFTC) et séries FRED ═════════════
   Deux fichiers publics (aucun secret, aucune clé) publiés par le robot sur la branche « donnees » :
   · cerveau-cot.json   : positions nettes hebdomadaires des Commerciaux et des Non-commerciaux (rapport Legacy, futures only), au moins 156 semaines quand le contrat les a ;
   · cerveau-fred.json  : taux réel US 10 ans (DFII10), taux nominal US 10 ans (DGS10) et indice large du dollar (DTWEXBGS, repli du DXY), séries journalières.
   Règle de la maison : une source en panne ne détruit jamais la copie précédente (voir snapshots.mjs) ; rien n'est inventé : un contrat sans rapport vaut « non disponible ».
   Le rapport COT reflète les positions du MARDI et paraît le VENDREDI à 15 h 30 (New York) : la date du rapport est toujours conservée.
   Usage : node outils-donnees/cerveau.mjs --sortie <dossier> */
import fs from 'node:fs'; import path from 'node:path';

const CFTC = 'https://publicreporting.cftc.gov/resource/6dca-aqww.json';   // « Legacy - Futures Only »
/* Codes CFTC vérifiés dans les données officielles le 2026-11-29 (le nom du marché est contrôlé à chaque lecture : un code qui change de contrat est refusé).
   Doge et les autres cryptos : « non disponible » (aucun contrat des fonds suivis dans ce rapport). Le contrat « SOL » de la CME existe depuis 2025 : environ 85 semaines seulement. */
export const CONTRATS_COT = Object.freeze({
  OR: { code: '088691', nom: 'GOLD - COMMODITY EXCHANGE INC.', libelle: 'Or (COMEX)' },
  PETROLE: { code: '067651', nom: 'WTI-PHYSICAL - NEW YORK MERCANTILE EXCHANGE', libelle: 'Pétrole WTI (NYMEX)' },
  SP500: { code: '13874A', nom: 'E-MINI S&P 500 - CHICAGO MERCANTILE EXCHANGE', libelle: 'E-mini S&P 500 (CME)' },
  NASDAQ: { code: '209742', nom: 'NASDAQ MINI - CHICAGO MERCANTILE EXCHANGE', libelle: 'E-mini Nasdaq-100 (CME)' },
  BTC: { code: '133741', nom: 'BITCOIN - CHICAGO MERCANTILE EXCHANGE', libelle: 'Bitcoin (CME)' },
  SOL: { code: '177741', nom: 'SOL - CHICAGO MERCANTILE EXCHANGE', libelle: 'Solana (CME)' }
});
export const SERIES_FRED = Object.freeze({
  DFII10: { nom: 'Taux réel US 10 ans (TIPS)', unite: '%' },
  DGS10: { nom: 'Taux nominal US 10 ans', unite: '%' },
  DTWEXBGS: { nom: 'Indice large du dollar (repli du DXY)', unite: 'indice' }
});
const SEMAINES = 210;
const JOUR = 86400e3;
const nombre = x => { const v = Number(x); return Number.isFinite(v) ? v : null; };

async function lireTexte(fetchFn, url, ms = 25000) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { accept: '*/*' } });
  if (!r.ok) throw new Error(new URL(url).hostname + ' a répondu ' + r.status);
  return r.text();
}

/* Un contrat : lignes CFTC → série compacte [date, longs commerciaux, courts commerciaux, longs non-commerciaux, courts non-commerciaux, intérêt ouvert], de la plus ancienne à la plus récente. */
export function normaliserLegacy(lignes, contrat) {
  const vu = new Set(), serie = [];
  for (const r of lignes || []) {
    if (!r || String(r.cftc_contract_market_code).trim() !== contrat.code) continue;
    if (r.market_and_exchange_names !== contrat.nom) continue;   // un autre marché du même code (autre place) est ignoré
    const date = String(r.report_date_as_yyyy_mm_dd || '').slice(0, 10), cl = nombre(r.comm_positions_long_all), cs = nombre(r.comm_positions_short_all), nl = nombre(r.noncomm_positions_long_all), ns = nombre(r.noncomm_positions_short_all);
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || vu.has(date) || [cl, cs, nl, ns].some(x => x == null)) continue;
    vu.add(date); serie.push([date, cl, cs, nl, ns, nombre(r.open_interest_all)]);
  }
  return serie.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}
/* publication prévue : le vendredi qui suit le mardi du rapport, 15 h 30 heure de New York (on donne seulement le jour) */
export function datePublication(dateRapport) { const d = new Date(dateRapport + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 3); return d.toISOString().slice(0, 10); }

export async function construireCot({ fetchFn = (...a) => fetch(...a), maintenant = Date.now() } = {}) {
  const actifs = {}, erreurs = {};
  for (const [id, c] of Object.entries(CONTRATS_COT)) {
    try {
      const url = `${CFTC}?$limit=${SEMAINES}&$order=report_date_as_yyyy_mm_dd%20DESC&$where=` + encodeURIComponent(`cftc_contract_market_code='${c.code}'`);
      const serie = normaliserLegacy(JSON.parse(await lireTexte(fetchFn, url)), c);
      if (serie.length < 20) throw new Error('moins de 20 semaines pour le contrat ' + c.code);
      const der = serie[serie.length - 1][0];
      actifs[id] = { code: c.code, marche: c.nom, libelle: c.libelle, semaines: serie.length, dateRapport: der, datePublication: datePublication(der), serie };
    } catch (e) { erreurs[id] = String((e && e.message) || e).slice(0, 160); }
  }
  if (!Object.keys(actifs).length) throw new Error('aucun contrat COT lisible : ' + JSON.stringify(erreurs));
  return { t: maintenant, source: 'CFTC · Commitments of Traders, rapport Legacy, futures only (publicreporting.cftc.gov, jeu 6dca-aqww)', mode: 'positions du mardi, publiées le vendredi à 15 h 30 (New York)', actifs, erreurs, nonDisponibles: ['DOGE', 'autres cryptos'] };
}

/* CSV FRED (« DATE,VALEUR », « . » = jour sans valeur) → [[date, valeur]] des 400 derniers jours valides */
export function normaliserFred(csv) {
  const L = String(csv || '').trim().split(/\r?\n/).slice(1), S = [];
  for (const l of L) { const [d, v] = l.split(','); const x = nombre(v); if (/^\d{4}-\d\d-\d\d$/.test(d) && v !== '.' && x != null) S.push([d, x]); }
  return S.slice(-400);
}
export async function construireFred({ fetchFn = (...a) => fetch(...a), maintenant = Date.now() } = {}) {
  const series = {}, erreurs = {};
  for (const [id, m] of Object.entries(SERIES_FRED)) {
    try {
      const S = normaliserFred(await lireTexte(fetchFn, 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=' + id));
      if (S.length < 100) throw new Error('moins de 100 valeurs');
      series[id] = { id, nom: m.nom, unite: m.unite, derniere: { date: S[S.length - 1][0], valeur: S[S.length - 1][1] }, serie: S };
    } catch (e) { erreurs[id] = String((e && e.message) || e).slice(0, 160); }
  }
  if (!Object.keys(series).length) throw new Error('aucune série FRED lisible : ' + JSON.stringify(erreurs));
  return { t: maintenant, source: 'Federal Reserve Bank of St. Louis (FRED), CSV public sans clé', decalage: 'un jour ou plus : la date de la dernière valeur est toujours affichée', series, erreurs };
}

/* Garde-fou de fréquence : COT = au plus une lecture toutes les 6 h (le rapport est hebdomadaire) ; FRED = au plus une toutes les 20 h (séries journalières). La copie précédente est renvoyée telle quelle. */
export function copieRecente(dossier, nom, maxMs, maintenant = Date.now()) {
  try { const d = JSON.parse(fs.readFileSync(path.join(dossier, nom), 'utf8')); return d && Number.isFinite(d.t) && maintenant - d.t < maxMs ? d : null; } catch (e) { return null; }
}
export const cerveauCot = (dossier, o = {}) => copieRecente(dossier, 'cerveau-cot.json', 6 * 3600e3) || construireCot(o);
export const cerveauFred = (dossier, o = {}) => copieRecente(dossier, 'cerveau-fred.json', 20 * 3600e3) || construireFred(o);
export const valideCot = d => (d && d.actifs && Object.keys(d.actifs).length ? true : 'aucun contrat COT');
export const valideFred = d => (d && d.series && Object.keys(d.series).length ? true : 'aucune série FRED');
void JOUR;

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const i = process.argv.indexOf('--sortie'), sortie = path.resolve(i >= 0 ? process.argv[i + 1] : 'donnees-sortie'); fs.mkdirSync(sortie, { recursive: true });
  for (const [nom, f] of [['cerveau-cot.json', () => construireCot()], ['cerveau-fred.json', () => construireFred()]]) {
    try { const d = await f(); fs.writeFileSync(path.join(sortie, nom), JSON.stringify(d)); console.log('✓ ' + nom + ' : ' + Object.keys(d.actifs || d.series).join(', ') + (Object.keys(d.erreurs).length ? ' (erreurs : ' + JSON.stringify(d.erreurs) + ')' : '')); }
    catch (e) { console.error('✗ ' + nom + ' : ' + e.message); process.exitCode = 1; }
  }
}
