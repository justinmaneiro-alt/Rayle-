/* Banc Chrome du cerveau marché : ouvre le terminal sur un actif et une unité, active l'ICT, lit la note des scénarios, le modèle dessiné, le panneau Contexte, la console, et prend une capture.
   Usage : node trader-pro/tests/cerveau-marche-chrome.mjs [pc|tablette|tel] [OR,NASDAQ,BTC] [M15,H1,H4,J]
   Prérequis : node serveur.mjs 8000 ; node outils-donnees/serveur-snapshots.mjs <dossier des snapshots> 8801 (cerveau-cot.json, cerveau-fred.json, yahoo-2y.json, bougies-*-1d.json). */
import { lancer, w } from './aide-chrome.mjs';
const vue = process.argv[2] || 'pc', actifs = (process.argv[3] || 'OR').split(','), unites = (process.argv[4] || 'H4').split(',');
let echecs = 0;
for (const A of actifs) {
  const T = await lancer(vue, { dossierCaptures: 'donnees-privees/captures-cerveau', vraiNavigateur: true, stockage: { rayle_piper_precharge: '0' } }), { p, verif, attendre } = T;
  await p.goto('http://rayle.test:8000/agent-trading/front/or.html?hj=1&actif=' + A, { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (!await attendre(() => p.evaluate(() => !!window.__orPro && !!window.TableauOr && !!window.TableauOr.ict), 90000)) { console.log(A + ' : terminal non monté'); echecs++; await T.nav.close(); continue; }
  await w(3000); await p.evaluate(() => window.TableauOr.ict.basculer(true));
  for (const u of unites) {
    await p.evaluate(x => { const b = document.querySelector('[data-periode="' + x + '"]'); if (b) b.click(); }, u);
    await attendre(() => p.evaluate(x => { const S = window.__or.moteur.S; return S.periode === x && !S.chargement && S.k.length > 50; }, u), 90000); await w(4000);
    await p.evaluate(() => window.TableauOr.ict.maj(true)); await w(1500);
    const D = await p.evaluate(() => { const I = window.TableauOr.ict, S = I.scenarios(), L = I.cerveau(), em = window.__orPro.graphe().ictEtat ? window.__orPro.graphe().ictEtat() : null; return { S: (S.scenarios || []).map(s => ({ l: s.lettre, note: s.note, rang: s.rang, court: s.court, dir: s.dir })), tous: (S.tous || []).length, L, carres: em && em.carres ? em.carres.length : null, panneau: (document.querySelector('[data-cerveau-corps]') || {}).innerText || '' }; });
    console.log(`── ${A} ${u}`); console.log('  scénarios :', JSON.stringify(D.S)); console.log('  lecture :', JSON.stringify({ vol: D.L.volumeFiable, wy: D.L.wyckoff && (D.L.wyckoff.ranges ? D.L.wyckoff.ranges.map(r => r.libelle) : D.L.wyckoff), vsa: D.L.vsa && (D.L.vsa.signauxRecents ? D.L.vsa.signauxRecents.length : D.L.vsa), valeur: D.L.valeur && (D.L.valeur.j1 ? 'ok' : D.L.valeur), cot: D.L.cot && (D.L.cot.indexCommerciaux ?? D.L.cot), inter: D.L.intermarche && (D.L.intermarche.facteurs ? D.L.intermarche.facteurs.length : D.L.intermarche), src: D.L.sources }));
    console.log('  panneau :', D.panneau.replace(/\s+/g, ' ').slice(0, 300));
    await T.capture(`${A}-${u}`);
  }
  if (A === actifs[actifs.length - 1]) await T.fin(); else await T.nav.close();
}
