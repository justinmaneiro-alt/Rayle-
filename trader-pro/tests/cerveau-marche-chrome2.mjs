/* Banc Chrome n° 2 du cerveau marché (phase 8) : isolation des unités, temps de calcul au changement d'unité, aucun recalcul au tick, mémoire après 20 changements, appui sur un objet (bulle), console.
   Usage : node trader-pro/tests/cerveau-marche-chrome2.mjs [pc|tablette|tel] [OR] */
import { lancer, w } from './aide-chrome.mjs';
const vue = process.argv[2] || 'tablette', A = process.argv[3] || 'OR', UNITES = ['M15', 'H1', 'H4', 'J'];
const T = await lancer(vue, { dossierCaptures: 'donnees-privees/captures-cerveau', vraiNavigateur: true, stockage: { rayle_piper_precharge: '0' } }), { p, verif, attendre } = T;
await p.goto('http://rayle.test:8000/agent-trading/front/or.html?hj=1&actif=' + A, { waitUntil: 'domcontentloaded', timeout: 90000 });
verif(await attendre(() => p.evaluate(() => !!window.__orPro && !!window.TableauOr && !!window.TableauOr.ict), 90000), 'terminal monté'); await w(3000);
if (!process.env.SANS_ICT) await p.evaluate(() => window.TableauOr.ict.basculer(true));
const cdp = await p.createCDPSession(), gc = async () => { try { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); } catch (e) { /* */ } };
const choisir = async u => { await p.evaluate(x => { const b = document.querySelector('[data-periode="' + x + '"]'); if (b) b.click(); }, u); await attendre(() => p.evaluate(x => { const S = window.__or.moteur.S; return S.periode === x && !S.chargement && S.k.length > 50; }, u), 90000); await w(2500); await p.evaluate(() => window.TableauOr.ict.maj(true)); await w(1200); };
const lire = () => p.evaluate(() => { const I = window.TableauOr.ict, L = I.cerveau(), st = I.cerveauApi.etat(), S = I.scenarios(); return { unite: L.unite, calculs: st.calculs, ms: st.dernierMs, cle: st.cle, notes: (S.scenarios || []).map(s => s.lettre + ':' + s.note), cot: L.cot && (L.cot.indisponible ? 'nd' : L.cot.dateRapport), panneau: (document.querySelector('[data-cerveau-corps]') || {}).innerText || '', unAffichee: (document.querySelector('[data-periode][aria-pressed="true"]') || {}).getAttribute ? document.querySelector('[data-periode][aria-pressed="true"]').getAttribute('data-periode') : null, memoire: performance.memory ? performance.memory.usedJSHeapSize : null }; });
const attendu = { M15: 'M15', H1: 'H1', H4: 'H4', J: 'J' }; const mesures = {};
for (const u of UNITES) { await choisir(u); await p.evaluate(() => window.TableauOr.ict.cerveauApi.rafraichir()); const d = await lire(); mesures[u] = d;
  verif(d.unite === attendu[u] && d.unAffichee === u, `${u} : le cerveau lit l’unité affichée (${d.unite})`);
  verif(['H4', 'J'].includes(u) ? /Biais de fond|COT ·|COT non disponible|Rapport/.test(d.panneau) : /H4 et Daily seulement/.test(d.panneau), `${u} : panneau Contexte ${['H4', 'J'].includes(u) ? 'avec COT' : 'sans COT (lu en H4 et Daily seulement)'}`);
  console.log(`  ${u} : ${d.calculs} calcul(s), dernier calcul ${d.ms} ms, notes ${d.notes.join(' ')}, COT ${d.cot}`);
  verif(d.ms < 400, `${u} : temps de calcul au changement d’unité ${d.ms} ms (< 400 ms)`); }
/* aucun recalcul au tick : on laisse passer ~25 s de ticks, le compteur ne bouge pas (sauf si une bougie se ferme) */
await choisir('H4'); await p.evaluate(() => window.TableauOr.ict.cerveauApi.rafraichir()); const a1 = await lire(); await w(25000); const a2 = await lire();
verif(a2.calculs === a1.calculs && a2.cle === a1.cle, `aucun recalcul pendant 25 s de ticks (calculs ${a1.calculs} → ${a2.calculs})`);
/* 20 changements d'unité : la mémoire ne dérive pas */
await gc(); const m0 = (await lire()).memoire; for (let k = 0; k < 20; k++) { await p.evaluate(x => { const b = document.querySelector('[data-periode="' + x + '"]'); if (b) b.click(); }, UNITES[k % 4]); await w(700); } await choisir('H4'); await gc(); const m1 = (await lire()).memoire;
if (m0 && m1) { const dm = (m1 - m0) / 1e6; console.log(`  mémoire JS : ${(m0 / 1e6).toFixed(0)} → ${(m1 / 1e6).toFixed(0)} Mo après 20 changements d’unité`); verif(dm < 60, `pas de fuite : ${dm.toFixed(0)} Mo de plus après 20 changements d’unité (< 60)`); }
/* appui sur un objet du cerveau : la bulle s'ouvre avec son explication */
await p.evaluate(() => window.TableauOr.ict.maj(true)); await w(1200);
const hit = await p.evaluate(() => { const g = window.__orPro.graphe(), h = g.conteneur(), r = h.getBoundingClientRect(); for (let y = 60; y < r.height - 20; y += 5) for (let x = 20; x < r.width - 60; x += 5) { const c = g.ictCadreA && g.ictCadreA(x, y); if (c && c.objet && c.objet.kind === 'cerveau') return { x: r.left + x, y: r.top + y, nom: c.objet.nom, famille: c.objet.famille }; } return null; });
if (hit) { await p.mouse.click(hit.x, hit.y); await w(800); const b = await p.evaluate(() => { const e = document.querySelector('.ict-bulle'); return e && !e.hidden ? e.innerText : ''; }); verif(b.length > 10, `appui sur « ${hit.nom} » (${hit.famille}) : la bulle s’ouvre : ${b.replace(/\s+/g, ' ').slice(0, 100)}`); await T.capture('appui-' + vue); } else console.log('  (aucun objet du cerveau touchable dans la vue)');
await T.capture('unites-' + vue); await T.fin();
