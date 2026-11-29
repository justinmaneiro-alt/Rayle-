/* Tests de la note des scénarios : TOUTES les combinaisons de verdicts, classement principal / alternatif, la note ne modifie jamais l'ICT, non-régression sur l'instantané figé (or, Nasdaq, Bitcoin en M15, H1, H4, Daily).
   Usage : node trader-pro/tests/cerveau-note-test.mjs */
import fs from 'node:fs';
import { noteDe, noterScenario, classerScenarios, pourquoi, detail, BLOCS, ORDRE_NOTE } from '../../agent-trading/front/or/cerveau-note.js';
import * as V from '../../agent-trading/front/or/ict-v2.js';
import { scenariosIct } from '../../agent-trading/front/or/ict-scenarios.js';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };

/* ── toutes les combinaisons : 4 verdicts possibles × 5 blocs = 1 024 cas, comparés à la définition écrite à part ── */
const ETATS = ['confirme', 'neutre', 'gene', 'nd'];
const reference = L => { const c = L.filter(x => x === 'confirme').length, g = L.filter(x => x === 'gene').length; if (c >= 2 && g === 0) return 'FORT'; if (g > c) return 'FAIBLE'; return 'MOYEN'; };
let cas = 0, ecarts = 0, nF = 0, nM = 0, nB = 0;
const recurse = (acc) => { if (acc.length === BLOCS.length) { cas++; const n = noteDe(acc.map((verdict, i) => ({ bloc: BLOCS[i], verdict }))), r = reference(acc); if (n !== r) ecarts++; if (n === 'FORT') nF++; else if (n === 'MOYEN') nM++; else nB++; return; } for (const e of ETATS) recurse([...acc, e]); };
recurse([]);
v(cas === 1024 && ecarts === 0, '1 024 combinaisons : la note correspond à la définition (écarts : ' + ecarts + ')');
v(nF > 0 && nM > 0 && nB > 0, 'les trois notes existent : ' + nF + ' FORT, ' + nM + ' MOYEN, ' + nB + ' FAIBLE');
/* cas limites cités par la spécification */
const note = (...L) => noteDe(L.map((verdict, i) => ({ bloc: BLOCS[i], verdict })));
v(note('neutre', 'neutre', 'neutre', 'neutre', 'neutre') === 'MOYEN', '0 confirme et 0 gêne : MOYEN');
v(note('nd', 'nd', 'nd', 'nd', 'nd') === 'MOYEN', 'tout « non disponible » : MOYEN (compté comme neutre)');
v(note('confirme', 'confirme', 'neutre', 'nd', 'neutre') === 'FORT', '2 confirme et aucun gêne : FORT');
v(note('confirme', 'confirme', 'gene', 'nd', 'neutre') === 'MOYEN', '2 confirme et 1 gêne : MOYEN (pas FORT, pas FAIBLE)');
v(note('confirme', 'gene', 'neutre', 'nd', 'neutre') === 'MOYEN', '1 confirme, 1 gêne : MOYEN');
v(note('confirme', 'gene', 'gene', 'nd', 'neutre') === 'FAIBLE', '1 confirme, 2 gêne : FAIBLE');
v(note('neutre', 'gene', 'neutre', 'nd', 'neutre') === 'FAIBLE', '0 confirme, 1 gêne : FAIBLE');
v(note('confirme', 'neutre', 'neutre', 'nd', 'neutre') === 'MOYEN', '1 confirme seul : MOYEN');
/* « nc » (non compté), « na » (non applicable) : neutres */
v(noteDe([{ verdict: 'nc' }, { verdict: 'na' }, { verdict: 'confirme' }, { verdict: 'confirme' }]) === 'FORT', '« non compté » et « non applicable » comptent comme neutres');

/* ── pourquoi ── */
{ const V1 = [{ bloc: 'cot', verdict: 'confirme' }, { bloc: 'vsa', verdict: 'confirme' }, { bloc: 'wyckoff', verdict: 'neutre' }];
  v(/COT et VSA vont dans le sens du scénario/.test(pourquoi('FORT', V1)), 'pourquoi FORT : nomme les blocs qui portent (' + pourquoi('FORT', V1) + ')');
  const V2 = [{ bloc: 'cot', verdict: 'gene' }, { bloc: 'valeur', verdict: 'gene' }, { bloc: 'vsa', verdict: 'confirme' }];
  v(/à contre-courant/.test(pourquoi('FAIBLE', V2)) && /pas une interdiction/.test(pourquoi('FAIBLE', V2)), 'pourquoi FAIBLE : « à contre-courant », « pas une interdiction »'); }

/* ── la note ne modifie jamais l'ICT ── */
const sc = { lettre: 'A', dir: 1, role: 'rebond', gris: false, zone: { type: 'FVG', bas: 3000, haut: 3010, fort: false }, cible: { p: 3100, type: 'PDH', nom: 'BSL', portee: 'externe' }, invalidation: { prix: 3000, texte: 'clôture sous 3 000' }, nom: 'Scénario A' };
{ const avant = JSON.stringify(sc), n = noterScenario(sc, { cot: { bloc: 'cot', verdict: 'confirme', texte: 'COT : …' }, vsa: { bloc: 'vsa', verdict: 'confirme', texte: 'VSA : …' } });
  v(JSON.stringify(sc) === avant, 'noterScenario ne modifie pas le scénario d’origine (copie)');
  v(n.note === 'FORT' && n.zone === sc.zone && n.cible === sc.cible && n.invalidation === sc.invalidation && n.dir === sc.dir, 'entrée, invalidation, cible et direction sont les mêmes objets que ceux de l’ICT');
  v(n.verdictsNote.length === 5 && n.verdictsNote.filter(x => x.verdict === 'nd').length === 3 && n.verdictsNote.every(x => x.texte), 'les 5 blocs figurent dans le détail, les absents sont « non disponible » avec leur phrase'); }

/* ── classement : principal = meilleure note (à égalité le plus proche du prix), alternatif = le suivant, de préférence de direction opposée ── */
const mkN = (lettre, dir, note, bas, haut) => ({ lettre, dir, note, zone: { bas, haut }, cible: { p: dir > 0 ? haut + 50 : bas - 50 }, invalidation: { prix: dir > 0 ? bas : haut } });
{ const P = 3005, C = classerScenarios([mkN('A', 1, 'MOYEN', 3000, 3010), mkN('B', -1, 'FORT', 3100, 3110)], P);
  v(C.principal.lettre === 'A' && C.principal.lettreIct === 'B' && C.principal.rang === 'principal' && C.alternatif.lettre === 'B' && C.alternatif.lettreIct === 'A', 'le mieux noté devient le principal (lettre A), l’ancienne lettre ICT est conservée');
  v(C.principal.zone.bas === 3100 && C.alternatif.zone.bas === 3000, 'les prix de chaque scénario sont inchangés par le classement'); }
{ const P = 3005, C = classerScenarios([mkN('A', 1, 'MOYEN', 3000, 3010), mkN('B', -1, 'MOYEN', 3100, 3110)], P); v(C.principal.lettreIct === 'A', 'même note : le plus proche du prix est principal'); }
{ const C = classerScenarios([mkN('A', 1, 'MOYEN', 3000, 3010)], 3005); v(C.principal && C.alternatif === null && C.tous.length === 1, 'un seul scénario ICT : on n’en invente pas un second'); }
{ const C = classerScenarios([], 3005); v(C.principal === null && C.alternatif === null && C.tous.length === 0, 'aucun scénario ICT : rien n’est dessiné'); }
{ const C = classerScenarios([mkN('A', 1, 'FORT', 3000, 3010), mkN('C', 1, 'FORT', 3020, 3030), mkN('B', -1, 'FAIBLE', 3100, 3110)], 3005);
  v(C.principal.lettreIct === 'A' && C.alternatif.dir === -1 && C.autres.length === 1 && C.tous.length === 3, 'plus de deux scénarios : alternatif de direction opposée, les autres NE sont PAS supprimés (restent dans « autres »)'); }
{ const C = classerScenarios([mkN('A', 1, 'FORT', 3000, 3010), mkN('C', 1, 'MOYEN', 3020, 3030)], 3005); v(C.alternatif.lettreIct === 'C', 'pas de direction opposée : on prend le suivant'); }
v(ORDRE_NOTE.FORT > ORDRE_NOTE.MOYEN && ORDRE_NOTE.MOYEN > ORDRE_NOTE.FAIBLE, 'ordre des notes');
{ const n = noterScenario(sc, { cot: { bloc: 'cot', verdict: 'confirme', texte: 'COT : commerciaux à 86/100' }, vsa: { bloc: 'vsa', verdict: 'gene', texte: 'VSA : absence de demande' } }), d = detail(n, 1);
  v(d.titre === 'Scénario A · MOYEN' && d.blocs.length === 5 && d.blocs[0].symbole === '✔' && d.blocs[2].symbole === '✖' && d.blocs[1].symbole === '–', 'détail : ✔ confirme, ✖ gêne, – neutre ou non disponible');
  v(d.entree === '3 000,0 à 3 010,0' && d.cible === '3 100,0' && d.invalidation === 'clôture sous 3 000', 'détail : entrée, invalidation, cible = celles de l’ICT'); }

/* ── NON-RÉGRESSION ICT : l'instantané figé en phase 1 (12 séries), les scénarios sont strictement identiques une fois la note ajoutée ── */
{ const dossier = new URL('./cerveau/', import.meta.url), bougies = JSON.parse(fs.readFileSync(new URL('reference-bougies.json', dossier), 'utf8')), ref = JSON.parse(fs.readFileSync(new URL('reference-ict.json', dossier), 'utf8'));
  let series = 0, scenarios = 0, diff = 0;
  for (const [id, parU] of Object.entries(ref)) for (const [u, r] of Object.entries(parU)) {
    series++; const B = bougies[id][u].map(([t, o, h, l, c, vv]) => ({ t, o, h, l, c, v: vv })), an = V.analyser(B, { unite: u, maintenant: r.maintenant, prix: B[B.length - 1].c });
    const S = an && an.ok ? scenariosIct(an, { prix: an.prix }) : { sens: 'neutre', scenarios: [] };
    /* la note est ajoutée, puis classée : le jeu de scénarios (direction, zone d'entrée, invalidation, cible) doit être celui de la référence */
    const notes = S.scenarios.map(s => noterScenario(s, {})), C = classerScenarios(notes, an && an.ok ? an.prix : null), vus = C.tous.map(s => ({ lettre: s.lettreIct, dir: s.dir, zone: { bas: s.zone.bas, haut: s.zone.haut, type: s.zone.type }, cible: { p: s.cible.p, type: s.cible.type }, invalidation: s.invalidation.prix }));
    const attendu = r.scenarios.map(s => JSON.stringify(s)).sort(), obtenu = vus.map(s => JSON.stringify(s)).sort(); scenarios += r.scenarios.length;
    if (r.ok !== !!(an && an.ok) || r.sens !== S.sens || JSON.stringify(attendu) !== JSON.stringify(obtenu)) { diff++; console.log('  ≠ ' + id + ' ' + u); }
  }
  v(series === 12 && scenarios >= 20 && diff === 0, 'non-régression ICT : ' + series + ' séries, ' + scenarios + ' scénarios identiques à la référence (directions, entrées, invalidations, cibles) ; différences : ' + diff); }
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
