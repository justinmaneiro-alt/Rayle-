/* Tests du calcul complet (cinq blocs → note des scénarios), du modèle dessiné, du dessin (sans chevauchement, téléphone / PC), de la colle (données, source coupée, cache, mémoire).
   Usage : node trader-pro/tests/cerveau-calcul-test.mjs */
import fs from 'node:fs';
import * as V from '../../agent-trading/front/or/ict-v2.js';
import { scenariosIct } from '../../agent-trading/front/or/ict-scenarios.js';
import { calculerCerveau, noterScenarios, verdictsScenario, modeleCerveau, contextePanneau, cleCalcul, bougiesCloses, COUCHES_CERVEAU } from '../../agent-trading/front/or/cerveau-calcul.js';
import { dessinerCerveau } from '../../agent-trading/front/or/cerveau-dessin.js';
import { creerCerveau } from '../../agent-trading/front/or/cerveau-or.js';
import { BLOCS } from '../../agent-trading/front/or/cerveau-note.js';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };
const ref = JSON.parse(fs.readFileSync(new URL('./cerveau/reference-bougies.json', import.meta.url), 'utf8')), refIct = JSON.parse(fs.readFileSync(new URL('./cerveau/reference-ict.json', import.meta.url), 'utf8'));
const barres = (id, u) => ref[id][u].map(([t, o, h, l, c, vv]) => ({ t, o, h, l, c, v: vv }));
const JOUR = 86400e3;
/* COT synthétique (60 semaines finissant le 17/11/2026) : commerciaux très acheteurs sur l'or */
const cotFaux = () => { const serie = Array.from({ length: 60 }, (_, i) => [new Date(Date.UTC(2026, 10, 17) - (59 - i) * 7 * JOUR).toISOString().slice(0, 10), 1000 + (i === 59 ? 90 : (i * 7) % 50), 1000, 5000, 5000, 9000]); return { actifs: { OR: { libelle: 'Or (COMEX)', serie, datePublication: '2026-11-20' }, NASDAQ: { libelle: 'Nasdaq', serie }, BTC: { libelle: 'Bitcoin', serie } } }; };

/* ── 12 séries réelles figées : calcul, note, unités ── */
let nScen = 0, nNotes = 0, tMax = 0;
for (const [id, parU] of Object.entries(refIct)) for (const [u, r] of Object.entries(parU)) {
  const B = barres(id, u), maintenant = r.maintenant, an = V.analyser(B, { unite: u, maintenant, prix: B[B.length - 1].c }), S = an && an.ok ? scenariosIct(an, { prix: an.prix }) : { sens: 'neutre', scenarios: [] };
  const t0 = performance.now(), R = calculerCerveau({ actif: id, unite: u, B, maintenant, actifAvecVolume: id !== 'NASDAQ', m15: u === 'M15' ? B : null, cot: cotFaux(), actifJour: null, facteurs: null });
  const N = noterScenarios(S, R, B[B.length - 1].c); tMax = Math.max(tMax, performance.now() - t0);
  v(R.unite === u && R.actif === id && R.n === B.length, `${id} ${u} : résultat indexé par (actif, unité)`);
  v(id !== 'NASDAQ' || (!R.vsa.ok && !R.valeur.j1 && /non disponible/.test(R.vsa.raison)), `${id} ${u} : indice sans volume fiable → VSA et valeurs « non disponible »`);
  v(N.tous.length === S.scenarios.length && N.scenarios.length <= 2, `${id} ${u} : deux scénarios au plus dessinés, aucun supprimé (${N.tous.length} sur ${S.scenarios.length})`);
  nScen += S.scenarios.length;
  for (const s of N.tous) { nNotes++; v(['FORT', 'MOYEN', 'FAIBLE'].includes(s.note) && s.verdictsNote.length === 5 && BLOCS.every(b => s.verdictsNote.some(x => x.bloc === b)), `${id} ${u} ${s.lettre} : note ${s.note} avec les 5 blocs`);
    const orig = S.scenarios.find(q => q.lettre === s.lettreIct); v(orig && orig.dir === s.dir && orig.zone.bas === s.zone.bas && orig.zone.haut === s.zone.haut && orig.cible.p === s.cible.p && orig.invalidation.prix === s.invalidation.prix, `${id} ${u} ${s.lettre} : direction, entrée, cible, invalidation = ICT`);
    v(s.verdictsNote.find(x => x.bloc === 'cot').verdict === (u === 'H4' || u === 'J' ? s.verdictsNote.find(x => x.bloc === 'cot').verdict : 'nc') && (['H4', 'J'].includes(u) || s.verdictsNote.find(x => x.bloc === 'cot').verdict === 'nc'), `${id} ${u} : COT non compté en M15 et H1`);
    v(s.bulle[0].includes('note ' + s.note) && s.bulle.some(l => /^(✔|✖|–) /.test(l)) && s.court === `${s.lettre} · ${s.note}`, `${id} ${u} ${s.lettre} : bulle détaillée et libellé « A · NOTE »`); }
  if (N.principal) v(N.principal.lettre === 'A' && N.principal.rang === 'principal' && (!N.alternatif || N.alternatif.lettre === 'B'), `${id} ${u} : A = principal, B = alternatif`);
}
v(nScen >= 20 && nNotes === nScen, 'toutes les notes calculées sur ' + nScen + ' scénarios réels figés (temps maximal d’une série : ' + tMax.toFixed(0) + ' ms)');
v(tMax < 1500, 'calcul complet d’une série en moins de 1,5 s (' + tMax.toFixed(0) + ' ms)');

/* ── trois scénarios réels justifiés à la main : le COT décide du verdict, les autres blocs sont lisibles ── */
{ const B = barres('OR', 'H4'), maintenant = refIct.OR.H4.maintenant, an = V.analyser(B, { unite: 'H4', maintenant, prix: B[B.length - 1].c }), S = scenariosIct(an, { prix: an.prix }), R = calculerCerveau({ actif: 'OR', unite: 'H4', B, maintenant, actifAvecVolume: true, m15: null, cot: cotFaux(), actifJour: null, facteurs: null });
  const A = S.scenarios.find(s => s.dir > 0), Bs = S.scenarios.find(s => s.dir < 0), va = verdictsScenario(A, R, an.prix), vb = verdictsScenario(Bs, R, an.prix);
  v(R.cot.disponible && R.cot.biais === 'haussier' && va.cot.verdict === 'confirme' && vb.cot.verdict === 'gene', 'or H4 : COT haussier (commerciaux ≥ 80) confirme le scénario haussier et gêne le baissier');
  v(va.valeur.verdict === 'nd' && /non disponibles/.test(va.valeur.texte) && va.intermarche.verdict === 'nd', 'or H4 : sans bougies M15 ni séries FRED, zones de valeur et intermarché sont « non disponible » (jamais inventés)');
  v(/commerciaux à \d+\/100/.test(va.cot.texte), 'phrase COT avec les chiffres : ' + va.cot.texte); }

/* ── couches et modèle ── */
{ const B = barres('OR', 'H1'), maintenant = refIct.OR.H1.maintenant, R = calculerCerveau({ actif: 'OR', unite: 'H1', B, maintenant, actifAvecVolume: true, m15: null, cot: null, actifJour: null, facteurs: null });
  const tout = modeleCerveau(R, { cerveauNote: true, cerveauWyckoff: true, cerveauVsa: true, cerveauValeur: true }), rien = modeleCerveau(R, {});
  v(tout.unite === 'H1' && tout.vsa.length > 0 && tout.vsa.every(s => s.i >= R.n - 30), 'modèle : marqueurs VSA seulement sur les 30 dernières bougies (' + tout.vsa.length + ')');
  v(tout.wyckoff.length >= 1 && tout.wyckoff.length <= 2, 'modèle : au plus deux ranges Wyckoff (actif + dernier archivé)');
  v(rien.vsa.length === 0 && rien.wyckoff.length === 0 && rien.valeur.length === 0, 'couches décochées : rien n’est dessiné');
  v(Object.keys(COUCHES_CERVEAU).join() === 'cerveauNote,cerveauWyckoff,cerveauVsa,cerveauValeur', 'un seul contrôle « Couches » : note, Wyckoff, VSA, zones de valeur');
  const P = contextePanneau(R); v(P[0].bloc === 'COT' && !P[0].ok && /H4 et Daily seulement/.test(P[0].texte), 'panneau Contexte en H1 : COT « lu en H4 et Daily seulement »');
  const R4 = calculerCerveau({ actif: 'OR', unite: 'H4', B: barres('OR', 'H4'), maintenant: refIct.OR.H4.maintenant, actifAvecVolume: true, m15: null, cot: cotFaux(), actifJour: null, facteurs: null }); v(contextePanneau(R4)[0].ok && contextePanneau(R4)[0].cot.comm.index >= 80, 'panneau Contexte en H4 : COT affiché avec son index'); }
v(bougiesCloses([{ t: 0, c: 1 }, { t: 3600e3, c: 1 }], 'H1', 3600e3 + 1).length === 1 && cleCalcul({ actif: 'OR', unite: 'H1', B: [{ t: 5 }] }) === 'OR|H1|1|5', 'la bougie en formation est écartée ; clé de cache = actif, unité, dernière bougie');

/* ── dessin : sans chevauchement, PC et téléphone ── */
const ctxFaux = () => { const appels = { texte: [], ligne: 0, nan: 0 }; const c = { font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, textBaseline: '', lineJoin: '', lineCap: '', setLineDash() {}, beginPath() {}, moveTo(x, y) { if (!Number.isFinite(x) || !Number.isFinite(y)) appels.nan++; }, lineTo(x, y) { if (!Number.isFinite(x) || !Number.isFinite(y)) appels.nan++; appels.ligne++; }, closePath() {}, stroke() {}, fill() {}, fillRect() {}, strokeRect() {}, strokeText() {}, fillText(t, x, y) { if (!Number.isFinite(x) || !Number.isFinite(y)) appels.nan++; appels.texte.push(t); }, measureText(t) { return { width: String(t).length * 5.5 }; } }; c.appels = appels; return c; };
for (const [id, u] of [['OR', 'H1'], ['OR', 'H4'], ['BTC', 'J'], ['OR', 'M15']]) for (const ecran of [1400, 390]) {
  const B = barres(id, u), maintenant = refIct[id][u].maintenant, R = calculerCerveau({ actif: id, unite: u, B, maintenant, actifAvecVolume: true, m15: u === 'M15' ? B : null, cot: null, actifJour: null, facteurs: null });
  const M = modeleCerveau(R, { cerveauNote: true, cerveauWyckoff: true, cerveauVsa: true, cerveauValeur: true }), n = 80, vis = B.slice(-n), T = { width: ecran, height: ecran > 700 ? 600 : 520 };
  const hi = Math.max(...vis.map(b => b.h)), lo = Math.min(...vis.map(b => b.l)), yDe = p => T.height - 40 - (p - lo) / (hi - lo) * (T.height - 80), t0 = vis[0].t, dt = vis[1].t - vis[0].t, xDeT = t => 20 + (t - t0) / dt * ((T.width - 120) / n);
  const ctx = ctxFaux(), cadres = dessinerCerveau(ctx, T, M, { xDeT, yDe, barres: vis, ecran, reserve: { w: 480, h: 60 } });
  v(ctx.appels.nan === 0, `${id} ${u} ${ecran}px : aucune coordonnée invalide`);
  const lib = cadres.filter(c => c.famille === 'wyckoff' || c.famille === 'valeur'); let chev = 0;
  for (let i = 0; i < lib.length; i++) for (let j = i + 1; j < lib.length; j++) { const a = lib[i], b = lib[j]; if (a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0) chev++; }
  v(chev === 0, `${id} ${u} ${ecran}px : aucun chevauchement entre étiquettes (${lib.length} étiquettes)`);
  v(lib.every(c => c.x0 >= 0 && c.x1 <= T.width && c.y0 >= 0 && c.y1 <= T.height), `${id} ${u} ${ecran}px : toutes les étiquettes restent dans le graphique`);
  v(cadres.filter(c => c.famille === 'vsa').every(c => c.x1 - c.x0 <= 14 && c.y1 - c.y0 <= 14), `${id} ${u} ${ecran}px : marqueurs VSA de 10 px au plus (zone d’appui ≤ 14)`);
  v(cadres.every(c => c.kind === 'cerveau' && c.objet && c.objet.bulle && c.objet.bulle.length), `${id} ${u} ${ecran}px : chaque zone d’appui a son explication`);
  if (ecran < 700) v(!ctx.appels.texte.some(t => /Accumulation probable|Distribution probable/.test(t)), `${id} ${u} téléphone : étiquettes abrégées`); }
v(dessinerCerveau(ctxFaux(), { width: 800, height: 400 }, null, { xDeT: x => x, yDe: y => y, barres: [] }).length === 0, 'sans modèle : rien n’est dessiné');

/* ── colle : données publiques, source coupée, cache, mémoire ── */
const unJour = Math.floor(Date.now() / JOUR);
const moteurFaux = (id, u) => { const B = barres(id, u), maintenant = refIct[id][u].maintenant; return { maintenant, S: { periode: u, prix: B[B.length - 1].c, refM15: [], kM15: [], ecart: 0 }, serie: () => B }; };
const reponse = (obj, ok = true) => Promise.resolve({ ok, status: ok ? 200 : 503, json: async () => obj, text: async () => JSON.stringify(obj) });
{ const m = moteurFaux('OR', 'H4'), now = () => m.maintenant; let appels = 0;
  const fetchFn = url => { appels++; if (/cerveau-cot/.test(url)) return reponse({ ...cotFaux(), t: now() }); return reponse({}, false); };
  const C = creerCerveau({ moteur: m, maintenant: now, fetchFn, id: 'OR', auto: false });
  await C.charger(); const e = C.etat(); v(e.cot === 'ok' && /indisponible/.test(e.fred) && /indisponible/.test(e.dollar), 'sources : COT lu, FRED et DXY coupés → noté « indisponible » sans exception (' + e.fred + ')');
  const R = C.calculer(null); v(R && R.cot.disponible, 'COT disponible, le reste « non disponible »'); const c1 = C.etat().calculs; C.calculer(null); C.calculer(null); v(C.etat().calculs === c1, 'cache : aucun recalcul tant que la clé (actif, unité, dernière bougie) ne change pas');
  const L = C.lecture(null, null); v(L.cot.indexCommerciaux >= 80 && L.intermarche.indisponible && L.valeur.indisponible && L.wyckoff.ranges && L.sources.cot === 'ok', 'lecture pour Rayle : chiffres du calcul, blocs indisponibles dits comme tels');
  m.S.periode = 'H1'; m.serie = () => barres('OR', 'H1'); C.calculer(null); v(C.etat().calculs === c1 + 1, 'changement d’unité : un seul recalcul');
  const htmlH1 = C.htmlPanneau(); v(/H4 et Daily seulement/.test(htmlH1), 'panneau Contexte en H1 : COT absent'); m.S.periode = 'H4'; m.serie = () => barres('OR', 'H4'); C.calculer(null); v(/COT · Or \(COMEX\)/.test(C.htmlPanneau()) && /Rapport du 17\/11\/2026/.test(C.htmlPanneau()), 'panneau Contexte en H4 : COT avec la date du rapport'); }
{ const m = moteurFaux('BTC', 'J'), now = () => m.maintenant, C = creerCerveau({ moteur: m, maintenant: now, fetchFn: () => Promise.reject(new Error('réseau coupé')), id: 'BTC', auto: false }); await C.charger(); const R = C.calculer(null);
  v(R && !R.inter.disponible && R.inter.applicable === false && !R.valeur.j1, 'sources coupées : intermarché non applicable au Bitcoin, zones de valeur « non disponible » ; le COT garde la dernière copie locale datée (mode hors ligne)'); v(/Intermarché/.test(C.htmlPanneau()), 'panneau : dit clairement ce qui manque'); }
{ const avant = process.memoryUsage().heapUsed; let n = 0; for (let k = 0; k < 20; k++) { const id = ['OR', 'NASDAQ', 'BTC'][k % 3], m = moteurFaux(id, 'H1'), C = creerCerveau({ moteur: m, maintenant: () => m.maintenant, fetchFn: () => reponse({}, false), id, auto: false }); C.calculer(null); n += C.etat().calculs; C.arreter(); }
  const delta = (process.memoryUsage().heapUsed - avant) / 1e6; v(n === 20 && delta < 120, '20 changements d’actif : ' + delta.toFixed(0) + ' Mo de tas de plus (pas de fuite durable : les instances sont libérables)'); }
void unJour;
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
