/* Tests des réponses de Rayle sur le cerveau marché : les 9 questions de référence, style (court, « probable », jamais « certain », aucun ordre), AUCUN chiffre inventé (chaque nombre vient de la lecture),
   unité affichée seulement, données datées, cas « non disponible ».
   Usage : node trader-pro/tests/cerveau-reponses-test.mjs [--afficher]  (--afficher : imprime les 9 questions et les réponses, pour le rapport) */
import fs from 'node:fs';
import * as V from '../../agent-trading/front/or/ict-v2.js';
import { scenariosIct } from '../../agent-trading/front/or/ict-scenarios.js';
import { creerCerveau } from '../../agent-trading/front/or/cerveau-or.js';
import { repondreCerveau } from '../cerveau/reponses-cerveau.js';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };
const afficher = process.argv.includes('--afficher'), JOUR = 86400e3;
const ref = JSON.parse(fs.readFileSync(new URL('./cerveau/reference-bougies.json', import.meta.url), 'utf8')), refIct = JSON.parse(fs.readFileSync(new URL('./cerveau/reference-ict.json', import.meta.url), 'utf8'));
const barres = (id, u) => ref[id][u].map(([t, o, h, l, c, vv]) => ({ t, o, h, l, c, v: vv }));
const cotFaux = () => { const serie = Array.from({ length: 60 }, (_, i) => [new Date(Date.UTC(2026, 10, 17) - (59 - i) * 7 * JOUR).toISOString().slice(0, 10), 1000 + (i === 59 ? 90 : (i * 7) % 50), 1000, 5000, 5000, 9000]); return { actifs: { OR: { libelle: 'Or (COMEX)', serie, datePublication: '2026-11-20' } } }; };
const reponse = (obj, ok = true) => Promise.resolve({ ok, status: ok ? 200 : 503, json: async () => obj, text: async () => JSON.stringify(obj) });
/* séries journalières synthétiques pour l'intermarché (dollar actif et en baisse) */
const jours = n => { const L = []; let t = Date.UTC(2025, 9, 1); while (L.length < n) { const d = new Date(t); if (d.getUTCDay() % 6) L.push(d.toISOString().slice(0, 10)); t += JOUR; } return L; };
let graine = 99; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647, gauss = () => { let s = 0; for (let i = 0; i < 12; i++) s += alea(); return s - 6; };
const D = jours(300), rd = D.map((_, i) => (i >= 295 ? -0.005 : gauss() * 0.003)); let x = 100; const dollar = D.map((d, i) => [d, (x *= 1 + rd[i])]); let y = 2000; const orJ = D.map((d, i) => [d, (y *= 1 - 0.8 * rd[i] + gauss() * 0.0005)]);

/* lecture réelle (or en H4) calculée par la même colle que le terminal */
async function lecture(id, u, { sources = true } = {}) {
  const B = barres(id, u), maintenant = refIct[id][u].maintenant, m = { S: { periode: u, prix: B[B.length - 1].c, refM15: [], kM15: [], ecart: 0 }, serie: () => B };
  const fetchFn = url => { if (!sources) return reponse({}, false); if (/cerveau-cot/.test(url)) return reponse(cotFaux()); if (/cerveau-fred/.test(url)) return reponse({ series: { DFII10: { serie: dollar.map(([d, v2]) => [d, 2 + (v2 - 100) / 50]) } } }); if (/yahoo/.test(url)) return reponse({ cotes: { 'DX-Y.NYB': { serie: dollar.map(([d, c]) => ({ t: Date.parse(d + 'T05:00:00Z'), c })) } } }); if (/GC_F-1d/.test(url)) return reponse({ b: orJ.map(([d, c]) => [Date.parse(d + 'T05:00:00Z'), c, c, c, c, 1]) }); return reponse({}, false); };
  const C = creerCerveau({ moteur: m, maintenant: () => maintenant + 0, fetchFn, id, auto: false }); await C.charger();
  const an = V.analyser(B, { unite: u, maintenant, prix: B[B.length - 1].c }), S = scenariosIct(an, { prix: an.prix }), S2 = C.noter(S, an, an.prix, {});
  return C.lecture(an, S2);
}
/* tous les nombres de la lecture, pour vérifier qu'aucun chiffre n'est inventé */
const nombres = o => { const N = []; const rec = z => { if (typeof z === 'number' && Number.isFinite(z)) N.push(z); else if (Array.isArray(z)) z.forEach(rec); else if (z && typeof z === 'object') Object.values(z).forEach(rec); else if (typeof z === 'string') for (const t of z.matchAll(/\d[\d  ]*(?:[.,]\d+)?/g)) { const n = parseFloat(t[0].replace(/[\s  ]/g, '').replace(',', '.')); if (Number.isFinite(n)) N.push(n); } }; rec(o); return N; };
const chiffresInventes = (texte, L) => { const N = nombres(L), sans = texte.replace(/\d{1,2}\/\d{1,2}(\/\d{4})?/g, ' '), inv = []; for (const t of sans.matchAll(/\d[\d  ]*(?:,\d+)?/g)) { const n = parseFloat(t[0].replace(/[\s  ]/g, '').replace(',', '.')); if (!Number.isFinite(n) || (Number.isInteger(n) && n <= 100)) continue; if (!N.some(q => Math.abs(q - n) <= Math.max(0.06, Math.abs(q) * 1e-3))) inv.push(t[0].trim()); } return inv; };
const propre = t => !/\bcertain(e|s)?\b(?! que)/i.test(t.replace(/jamais certain|n’est certaine|pas certain/gi, '')) && !/\b(achète|vends|achetez|vendez|ordre d.achat)\b/i.test(t);

/* sources coupées AVANT toute lecture réussie (sinon la copie locale datée, prévue pour le hors-ligne, répond) */
{ const Lc = await lecture('OR', 'H4', { sources: false }), c = repondreCerveau('Que dit le COT sur l’or ?', Lc), p = repondreCerveau('Où est le POC de la semaine ?', Lc), d = repondreCerveau('Le dollar aide l’or en ce moment ?', Lc);
  v(/non disponible|indisponible/.test(c.texte) && /non disponible/.test(p.texte) && /(non disponible|indisponible)/.test(d.texte), 'sources coupées : COT, POC et dollar disent « non disponible »'); v(chiffresInventes(c.texte + p.texte + d.texte, Lc).length === 0, 'sources coupées : aucun chiffre inventé'); }
const L = await lecture('OR', 'H4');
v(L.unite === 'H4' && L.scenarios.length === 2 && L.cot.dateRapport === '17/11/2026' && L.sources.cot === 'ok', 'lecture réelle de l’or en H4 : 2 scénarios notés, COT daté, sources lues');
const QUESTIONS = [['Pourquoi ce scénario est fort ?', /noté (FORT|MOYEN|FAIBLE)/], ['Qu’est-ce qui gêne ce scénario ?', /gêne|rien ne gêne/], ['Que dit le COT sur l’or ?', /Commerciaux : index \d+\/100.*Rapport du 17\/11\/2026|rapport du 17\/11\/2026/], ['On est en accumulation ?', /probable.*jamais certain/],
  ['C’est quoi un spring ?', /Spring/], ['Montre-moi le spring', /(spring|ne vois pas de spring)/i], ['Il y a de l’absence de demande ?', /(oui|non)/], ['Où est le POC de la semaine ?', /(POC|valeur)/], ['Le dollar aide l’or en ce moment ?', /(dollar|intermarché)/i]];
const REPONSES = [];
for (const [q, attendu] of QUESTIONS) {
  const r = repondreCerveau(q, L); REPONSES.push([q, r && r.texte]);
  v(r && r.texte && attendu.test(r.texte), `« ${q} » : réponse attendue (${r ? r.texte.slice(0, 90) : 'null'}…)`);
  if (r) { v(/^En H4 : /.test(r.texte) || /^(Le |La )?[A-Z]/.test(r.texte) && /C’est quoi/.test(q), `« ${q} » : commence par l’unité affichée`); v(!/\b(M15|H1|Daily)\b/.test(r.texte.replace(/^En H4 : /, '')) || /COT.*Daily|H4 et Daily|en H1|en M15/.test(r.texte), `« ${q} » : aucune autre unité citée`);
    v(propre(r.texte), `« ${q} » : jamais « certain », aucun ordre`); const inv = chiffresInventes(r.texte, L); v(inv.length === 0, `« ${q} » : aucun chiffre inventé${inv.length ? ' : ' + inv.join(', ') : ''}`);
    v(r.texte.split(/\s+/).length <= 120, `« ${q} » : réponse courte (${r.texte.split(/\s+/).length} mots)`); }
}
if (afficher) { console.log('\n— LES NEUF QUESTIONS (or, H4, données figées) —'); for (const [q, t] of REPONSES) console.log('\nQ : ' + q + '\nR : ' + t); console.log(''); }
/* « Montre-moi le spring » pose un repère avec un prix issu de la lecture */
{ const r = repondreCerveau('Montre-moi le spring', L); v(r.surligner.length === 0 || r.surligner.every(s => nombres(L).some(q => Math.abs(q - s.prix) < 0.011)), 'le repère posé a un prix qui vient de la lecture'); }
/* FORT / FAIBLE rédigés à la main */
const blocs = (c, g) => [{ bloc: 'cot', verdict: c[0] || 'neutre', texte: 'COT : commerciaux à 86/100, acheteurs extrêmes (rapport du 17/11)' }, { bloc: 'vsa', verdict: c[1] || 'neutre', texte: 'VSA : volume d’arrêt il y a 3 bougies (volume ×1,7) dans le sens du scénario' }, { bloc: 'wyckoff', verdict: g[0] || 'neutre', texte: 'Wyckoff : distribution probable (phase C), UTAD puis test il y a 4 bougies à contre-sens du scénario' }, { bloc: 'valeur', verdict: 'nd', texte: 'Zones de valeur non disponibles : cet actif n’a pas de volume fiable' }, { bloc: 'intermarche', verdict: 'nc', texte: 'Intermarché : affiché à titre d’information, non compté en H4' }];
const fort = { unite: 'H4', scenarios: [{ lettre: 'A', rang: 'principal', direction: 'haussier', note: 'FORT', entree: { bas: 3600, haut: 3610 }, invalidation: 3600, cible: 3700, blocs: blocs(['confirme', 'confirme'], []) }] };
const faible = { unite: 'H4', scenarios: [{ lettre: 'A', rang: 'principal', direction: 'haussier', note: 'FAIBLE', entree: { bas: 3600, haut: 3610 }, invalidation: 3600, cible: 3700, blocs: blocs(['confirme'], ['gene', 'gene']).map((b, i) => (i === 1 ? { ...b, verdict: 'gene' } : b)) }] };
{ const r = repondreCerveau('Pourquoi ce scénario est fort ?', fort); v(/noté FORT/.test(r.texte) && /86\/100/.test(r.texte) && /volume ×1,7/.test(r.texte) && !/Je ne dis pas « fort »/.test(r.texte), 'FORT : les blocs qui confirment sont cités avec leurs chiffres');
  const f = repondreCerveau('Pourquoi ce scénario est fort ?', faible); v(/noté FAIBLE/.test(f.texte) && /pas une interdiction/.test(f.texte) && /Je ne dis pas « fort »/.test(f.texte), 'FAIBLE : Rayle ne prétend pas « fort », dit « pas une interdiction »');
  const g = repondreCerveau('Qu’est-ce qui gêne ce scénario ?', faible); v(/UTAD/.test(g.texte) && /Je n’ai pas pu lire : Zones de valeur/.test(g.texte), 'gêne : cite le bloc contraire et dit ce qui n’a pas pu être lu');
  const n = repondreCerveau('Qu’est-ce qui gêne ce scénario ?', fort); v(/rien ne gêne/.test(n.texte), 'rien ne gêne : le dit'); }
/* aucun scénario ICT : « rien de propre en ce moment » */
{ const r = repondreCerveau('Pourquoi ce scénario est fort ?', { unite: 'H1', scenarios: [] }); v(/rien de propre en ce moment/.test(r.texte), 'sans scénario ICT : « rien de propre en ce moment »'); }
/* COT en H1 : donné, mais « non compté » ; données coupées : « non disponible », jamais inventé */
{ const L1 = await lecture('OR', 'H1'), c = repondreCerveau('Que dit le COT sur l’or ?', L1); v(/^En H1 : /.test(c.texte) && /Je ne le compte pas en H1/.test(c.texte), 'COT en H1 : donné à titre d’information, « non compté »'); }
{ const Lb = await lecture('OR', 'H4'), r = repondreCerveau('Où est le POC de la semaine ?', Lb); v(/Ce sont des niveaux de prix, valables sur toutes les unités/.test(r.texte) || /non disponible|non disponibles/.test(r.texte), 'POC : niveau de prix valable sur toutes les unités, ou « non disponible » dit clairement'); }
/* questions hors sujet : null (Rayle répond autrement) ; terminal fermé : message clair */
v(repondreCerveau('Quelle heure est-il ?', L) === null && repondreCerveau('', L) === null, 'question hors cerveau marché : null');
v(/ne peux pas lire le graphique/.test(repondreCerveau('Que dit le COT ?', { indisponible: true, raison: 'le terminal n’est pas ouvert' }).texte), 'terminal fermé : message clair');
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
