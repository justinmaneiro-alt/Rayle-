/* Fige le jeu de référence de non-régression « cerveau marché » (phase 1) :
   - reference-bougies.json : 500 dernières bougies closes de l'or, du Nasdaq 100 et du Bitcoin en M15, H1, H4 et Daily (copie figée des instantanés publics du robot, pas des données live) ;
   - reference-ict.json : la sortie ICT ACTUELLE (ict-v2 + ict-scenarios) sur ce jeu : direction, zone d'entrée, invalidation, cible de chaque scénario.
   Usage : node figer-reference.mjs <dossier des pro-*.json>
   Le jeu ne se régénère jamais pour « faire passer » un test : il prouve que l'ICT n'a pas bougé (voir cerveau-regression-ict-test.mjs). */
import fs from 'node:fs'; import path from 'node:path';
import * as V from '../../../agent-trading/front/or/ict-v2.js';
import { scenariosIct } from '../../../agent-trading/front/or/ict-scenarios.js';

const dossier = process.argv[2]; if (!dossier) { console.error('usage : node figer-reference.mjs <dossier>'); process.exit(2); }
const ACTIFS = { OR: 'pro-or.json', NASDAQ: 'pro-us100.json', BTC: 'pro-btc.json' }, UNITES = { M15: 'm15', H1: 'h1', H4: 'h4', J: 'j' }, N = 500;
const ici = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const bougies = {}, ict = {};
for (const [id, f] of Object.entries(ACTIFS)) {
  const d = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); bougies[id] = {}; ict[id] = {};
  for (const [u, cle] of Object.entries(UNITES)) {
    const ms = V.UNITES[u].ms, brut = (d[cle] || []).filter(b => b[0] + ms <= d.t).slice(-N); bougies[id][u] = brut;
    const B = brut.map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v })), maintenant = B[B.length - 1].t + ms;
    const an = V.analyser(B, { unite: u, maintenant, prix: B[B.length - 1].c }), S = an && an.ok ? scenariosIct(an, { prix: an.prix }) : { sens: 'neutre', scenarios: [] };
    ict[id][u] = { maintenant, ok: !!(an && an.ok), sens: S.sens, scenarios: S.scenarios.map(s => ({ lettre: s.lettre, dir: s.dir, zone: { bas: s.zone.bas, haut: s.zone.haut, type: s.zone.type }, cible: { p: s.cible.p, type: s.cible.type }, invalidation: s.invalidation.prix })) };
  }
}
fs.writeFileSync(path.join(ici, 'reference-bougies.json'), JSON.stringify(bougies));
fs.writeFileSync(path.join(ici, 'reference-ict.json'), JSON.stringify(ict, null, 1));
let n = 0; for (const a of Object.values(ict)) for (const u of Object.values(a)) n += u.scenarios.length;
console.log('référence figée : ' + n + ' scénarios ICT sur 12 séries');
