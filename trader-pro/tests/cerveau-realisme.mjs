/* Réalisme sur données réelles figées (or, Nasdaq 100, Bitcoin ; M15, H1, H4, Daily) : événements détectés sur les 300 dernières bougies, fréquence de chaque signal VSA (moins de 5 %),
   ranges Wyckoff qui ne se chevauchent pas, volume fiable ou non. Imprime un tableau pour le rapport. Usage : node trader-pro/tests/cerveau-realisme.mjs */
import fs from 'node:fs';
import { detecterVsa, raretes } from '../../agent-trading/front/or/cerveau-vsa.js';
import { detecterWyckoff } from '../../agent-trading/front/or/cerveau-wyckoff.js';
import { volumeFiable } from '../../agent-trading/front/or/cerveau-base.js';
const ref = JSON.parse(fs.readFileSync(new URL('./cerveau/reference-bougies.json', import.meta.url), 'utf8'));
let ko = 0; const L = [];
for (const [id, parU] of Object.entries(ref)) for (const [u, brut] of Object.entries(parU)) {
  const B = brut.map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v })), avec = id !== 'NASDAQ', vf = volumeFiable(B, { actifAvecVolume: avec }), vsa = detecterVsa(B, { actif: id, unite: u, actifAvecVolume: avec }), w = detecterWyckoff(B, { actif: id, unite: u, actifAvecVolume: avec, vsa });
  const n = B.length, depuis = n - 300, R = vsa.ok ? raretes(vsa.evenements, n) : null, sig = vsa.ok ? vsa.evenements.filter(e => e.i >= depuis) : [];
  const parType = {}; for (const e of sig) parType[e.code] = (parType[e.code] || 0) + 1;
  const chev = (() => { const r = w.ranges; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].iDebut <= r[j].iFin && r[j].iDebut <= r[i].iFin) return true; return false; })();
  if ((R && !R.ok) || chev) ko++;
  const evw = w.ranges.map(r => ({ r: r.libelle + (r.actif ? '' : ' (archivé)'), ev: r.evenements.filter(e => e.i >= depuis).map(e => e.code + '@' + e.i).join(' ') }));
  L.push(`| ${id} | ${u} | ${vf.fiable ? 'oui' : 'non (' + Math.round(vf.part * 100) + ' % avec volume)'} | ${vsa.ok ? Object.entries(parType).map(([k, v]) => k + ' ' + v).join(', ') || 'aucun' : 'non disponible'} | ${R ? (Math.max(...Object.values(R.parts)) * 100).toFixed(1) + ' %' : '—'} | ${evw.map(e => e.r + ' : ' + (e.ev || 'aucun événement récent')).join(' // ') || 'aucun range'} | ${chev ? 'CHEVAUCHEMENT' : 'ok'} |`);
}
console.log('| Actif | Unité | Volume fiable | VSA (300 dernières bougies) | Fréquence max d’un signal | Wyckoff (300 dernières bougies) | Ranges |\n|---|---|---|---|---|---|---|\n' + L.join('\n'));
console.log(ko ? '\n✗ ' + ko + ' ligne(s) hors limites' : '\n✓ chaque signal VSA sous 5 % des bougies, aucun chevauchement de ranges'); process.exit(ko ? 1 : 0);
