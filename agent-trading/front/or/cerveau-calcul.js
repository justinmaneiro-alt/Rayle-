/* ═════════════ CERVEAU MARCHÉ : CALCUL D'UNE (ACTIF, UNITÉ) ET NOTE DES SCÉNARIOS (pur, testé) ═════════════
   Entrée : les bougies CLOSES de l'unité affichée + les données publiques déjà chargées. Sortie : les résultats des cinq blocs, la note de chaque scénario ICT, et le modèle dessiné.
   Règles : jamais de recalcul à chaque tick (la clé de cache change à la clôture d'une bougie, au changement d'actif ou d'unité) ; rien d'une autre unité ; la note ne filtre, ne masque et ne modifie
   jamais un scénario ICT ; une donnée absente ou périmée vaut « non disponible » (neutre dans la note). Seuils : cerveau-config.js. */
import { CERVEAU } from './cerveau-config.js';
import { atrSerie, volumeFiable } from './cerveau-base.js';
import { detecterVsa, verdictVsa, marqueursRecents } from './cerveau-vsa.js';
import { detecterWyckoff, verdictWyckoff } from './cerveau-wyckoff.js';
import { niveauxValeur, verdictValeur, listeNiveaux, familleDe } from './cerveau-valeur.js';
import { analyserCot, verdictCot, CONTRAT_DE } from './cerveau-cot.js';
import { analyserIntermarche, verdictIntermarche } from './cerveau-intermarche.js';
import { noterScenario, classerScenarios, BLOCS, NOM_BLOC, SYMBOLE } from './cerveau-note.js';

export const UNITES_MS = Object.freeze({ M15: 15 * 60e3, H1: 3600e3, H4: 4 * 3600e3, J: 86400e3 });
/* clé de cache : change à la clôture d'une bougie, au changement d'actif ou d'unité (jamais au tick) */
export const cleCalcul = ({ actif, unite, B }) => `${actif}|${unite}|${B.length}|${B.length ? B[B.length - 1].t : 0}`;
/* bougies closes d'une unité (la bougie en formation est écartée) */
export const bougiesCloses = (B, unite, maintenant) => { const ms = UNITES_MS[unite]; return ms ? (B || []).filter(b => b && Number.isFinite(b.c) && b.t + ms <= maintenant) : []; };

/* Calcule les cinq blocs. entree : { actif ('OR' | 'NASDAQ' | 'SP500' | 'BTC' | 'SOL'…), unite, B (closes), maintenant, actifAvecVolume, m15 (bougies M15 avec volume ou null),
   cot (cerveau-cot.json ou null), actifJour ([[date, clôture]] ou null), facteurs ({dollar, reel, nominal} ou null), premium(prix), discount(prix) } */
export function calculerCerveau(e) {
  const { actif, unite, B, maintenant } = e, avecVol = e.actifAvecVolume !== false, R = { actif, unite, n: B.length, t: maintenant, cle: cleCalcul({ actif, unite, B }) };
  const A = atrSerie(B); R.atr = A[A.length - 1] || null;
  R.volume = volumeFiable(B, { actifAvecVolume: avecVol });
  R.vsa = detecterVsa(B, { actif, unite, actifAvecVolume: avecVol, premium: e.premium || null, discount: e.discount || null });
  R.wyckoff = detecterWyckoff(B, { actif, unite, actifAvecVolume: avecVol, vsa: R.vsa });
  /* zones de valeur : seulement avec un volume fiable (celui des bougies M15 servant au profil) */
  const vm = e.m15 && e.m15.length ? volumeFiable(e.m15, { actifAvecVolume: avecVol }) : { fiable: false, raison: avecVol ? 'bougies de 15 minutes avec volume indisponibles' : 'cet actif n’a pas de volume fiable (indice ou source sans volume réel)' };
  R.valeur = vm.fiable ? niveauxValeur(e.m15, { maintenant, famille: familleDe(actif), atr: R.atr }) : { j1: null, s1: null, raison: 'Zones de valeur non disponibles : ' + vm.raison };
  const c = CONTRAT_DE[actif] && e.cot && e.cot.actifs ? e.cot.actifs[CONTRAT_DE[actif]] : null;
  R.cot = c ? analyserCot(c, { maintenant, id: actif }) : { disponible: false, raison: CONTRAT_DE[actif] ? 'COT non disponible : données du rapport indisponibles' : 'COT non disponible pour cet actif (aucun contrat suivi)' };
  R.inter = CERVEAU.intermarche.actifs[actif] ? analyserIntermarche(actif, e.actifJour, e.facteurs, { maintenant }) : { applicable: false, disponible: false, id: actif, raison: 'Intermarché non applicable à cet actif' };
  return R;
}

/* verdicts des cinq blocs pour UN scénario ICT (sc : sortie d'ict-scenarios) */
export function verdictsScenario(sc, R, prix) {
  const dir = sc.dir, zone = sc.zone, entree = dir > 0 ? zone.haut : zone.bas;
  return {
    cot: verdictCot(R.cot, { dir, unite: R.unite }),
    wyckoff: verdictWyckoff(R.wyckoff, { dir, n: R.n }),
    vsa: verdictVsa(R.vsa, { dir, zone, prix, atr: R.atr, n: R.n }),
    valeur: verdictValeur(R.valeur, { dir, entree, cible: sc.cible.p, atr: R.atr, prix }),
    intermarche: verdictIntermarche(R.inter, { dir, unite: R.unite })
  };
}
/* Note tous les scénarios ICT, les classe (principal / alternatif / autres) et renvoie un objet de même forme que scenariosIct : `scenarios` contient au plus les DEUX scénarios dessinés ;
   `autres` garde les suivants (jamais supprimés). Les prix de chaque scénario sont ceux de l'ICT. */
export function noterScenarios(S, R, prix) {
  if (!S || !S.scenarios || !S.scenarios.length) return { ...(S || { sens: 'neutre' }), scenarios: [], autres: [], tous: [], principal: null, alternatif: null };
  const notes = S.scenarios.map(sc => noterScenario(sc, verdictsScenario(sc, R, prix))), C = classerScenarios(notes, prix);
  const habille = sc => (sc ? enrichir(sc, R) : null), principal = habille(C.principal), alternatif = habille(C.alternatif), autres = C.autres.map(habille);
  return { ...S, scenarios: [principal, alternatif].filter(Boolean), autres, tous: [principal, alternatif, ...autres].filter(Boolean), principal, alternatif };
}
/* texte du carré (« A · FORT »), bulle détaillée et phrase vocale : l'ICT reste lisible, la note s'y ajoute */
function enrichir(sc, R) {
  const f = x => (Number.isFinite(x) ? Number(x).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace(/[  ]/g, ' ') : '—');
  const lignes = [`${sc.rang === 'principal' ? 'Principal' : 'Alternatif'} · note ${sc.note} · ${R.unite === 'J' ? 'Daily' : R.unite}`, `Entrée : ${f(sc.zone.bas)} à ${f(sc.zone.haut)}`, `Invalidation : ${sc.invalidation.texte}`, `Cible : ${sc.cible.nom || f(sc.cible.p)}`, sc.pourquoiNote,
    ...sc.verdictsNote.map(v => `${SYMBOLE[v.verdict] || '–'} ${v.texte}`), 'Une possibilité, pas une prévision. La note ne bloque rien.'];
  const voix = `${sc.voix} Note ${sc.note} : ${sc.pourquoiNote}`;
  return { ...sc, court: `${sc.lettre} · ${sc.note}`, bulle: lignes, voix, nom: `${sc.nom} · note ${sc.note}` };
}

/* ───── modèle dessiné : ce que chaque couche affiche (peu, fin, discret) ───── */
export const COUCHES_CERVEAU = Object.freeze({
  cerveauNote: 'Cerveau · note des scénarios (FORT / MOYEN / FAIBLE)',
  cerveauWyckoff: 'Cerveau · Wyckoff (range, phase, événements)',
  cerveauVsa: 'Cerveau · VSA (marqueurs sur les bougies)',
  cerveauValeur: 'Cerveau · zones de valeur (POC, VAH, VAL de la veille et de la semaine)'
});
/* au plus les n derniers événements de chaque type (spring, UT, SOS…), dans l'ordre chronologique */
const derniersParType = (E, n) => { const vus = {}, garde = new Set(); for (let i = E.length - 1; i >= 0; i--) { vus[E[i].code] = (vus[E[i].code] || 0) + 1; if (vus[E[i].code] <= n) garde.add(E[i]); } return E.filter(e => garde.has(e)); };
const HAUSSIERS = new Set(['SC', 'AR', 'ST', 'Spring', 'Test', 'SOS', 'LPS']);
export function modeleCerveau(R, couches = {}) {
  if (!R) return null; const M = { unite: R.unite, wyckoff: [], vsa: [], valeur: [], etat: {} };
  M.etat.vsa = R.vsa.ok ? 'ok' : R.vsa.raison; M.etat.wyckoff = R.wyckoff.ok ? (R.wyckoff.sansVolume ? 'sans volume' : 'ok') : R.wyckoff.raison; M.etat.valeur = R.valeur.j1 || R.valeur.s1 ? 'ok' : R.valeur.raison;
  if (couches.cerveauWyckoff && R.wyckoff.ok) for (const r of R.wyckoff.ranges) M.wyckoff.push({ actif: r.actif, tDebut: r.tDebut, tFin: r.actif ? null : r.tFin, borneHaute: r.borneHaute, borneBasse: r.borneBasse, libelle: r.libelle, sansVolume: r.sansVolume,
    evenements: derniersParType(r.evenements, CERVEAU.wyckoff.affichesParType).map(x => ({ code: x.code, court: x.court, t: x.t, prix: x.prix, bas: HAUSSIERS.has(x.code) || x.code === 'LPS', nom: x.nom, texte: x.texte, qualite: x.qualite })) });
  if (couches.cerveauVsa && R.vsa.ok) for (const x of marqueursRecents(R.vsa.evenements, R.n)) M.vsa.push({ t: x.t, bas: x.bas, haut: x.haut, sens: x.sens, court: x.court, nom: x.nom, texte: x.texte, qualite: x.qualite, i: x.i });
  if (couches.cerveauValeur) for (const x of listeNiveaux(R.valeur)) M.valeur.push({ p: x.p, nom: x.nom, court: x.court, type: x.type, libre: !!x.libre, cle: x.cle });
  return M;
}

/* contexte COT + intermarché pour le panneau « Contexte » (COT seulement en H4 et Daily) */
export function contextePanneau(R) {
  const L = [];
  if (CERVEAU.cot.unites.includes(R.unite)) L.push({ bloc: 'COT', ok: R.cot.disponible, cot: R.cot, texte: R.cot.disponible ? null : R.cot.raison }); else L.push({ bloc: 'COT', ok: false, texte: 'COT : lu en H4 et Daily seulement (vent de fond)' });
  L.push({ bloc: 'Intermarché', ok: !!R.inter.disponible, inter: R.inter, texte: R.inter.disponible ? null : R.inter.raison, information: !CERVEAU.intermarche.unitesComptees.includes(R.unite) });
  return L;
}
export { BLOCS, NOM_BLOC };
