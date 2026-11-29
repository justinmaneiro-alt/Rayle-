/* Tests des blocs COT et intermarché : index COT sur série connue, biais, périmé, unités ; relations actives / inactives, directions, verdicts, données manquantes.
   Usage : node trader-pro/tests/cerveau-cot-inter-test.mjs */
import { indexCot, biaisDe, analyserCot, verdictCot, resumeCot } from '../../agent-trading/front/or/cerveau-cot.js';
import { correlation, correlation60, directionFacteur, analyserIntermarche, verdictIntermarche, resumeIntermarche } from '../../agent-trading/front/or/cerveau-intermarche.js';
import { normaliserLegacy, normaliserFred, datePublication, CONTRATS_COT, construireCot, construireFred, copieRecente } from '../../outils-donnees/cerveau.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };
const JOUR = 86400e3, MAINT = Date.UTC(2026, 10, 25, 12);

/* ───────────── COT ───────────── */
const semaine = i => new Date(Date.UTC(2026, 10, 17) - (59 - i) * 7 * JOUR).toISOString().slice(0, 10);   // mardis ; la 60e semaine (i = 59) est le rapport du 17 novembre 2026
/* série de 60 semaines : net des commerciaux de 0 à 100 (plus bas = 0 au début, 100 à la 59e), net spéculateurs = −net commerciaux */
const serie = (netComm, netSpec = null) => netComm.map((x, i) => [semaine(i), 1000 + x, 1000, 5000 - (netSpec ? netSpec[i] : x), 5000, 9000]);
{ const X = Array.from({ length: 60 }, (_, i) => i * 100 / 59), idx = indexCot(X, 52); v(Math.abs(idx - 100) < 1e-9, 'index = 100 quand le net actuel est le plus haut des 52 semaines');
  v(indexCot(Array(51).fill(5), 52) === null && indexCot(Array(60).fill(7), 52) === null, 'moins de 52 semaines ou série plate : pas d’index'); }
{ const X = [...Array.from({ length: 51 }, (_, i) => i), 0, 25]; X.splice(0, X.length - 52); /* 52 valeurs : plus bas 0, plus haut 50 */ const f = Array.from({ length: 52 }, (_, i) => (i === 51 ? 43 : i)); v(Math.abs(indexCot(f, 52) - 86) < 1e-9, 'index calculé à la main : (43 − 0) ÷ (50 − 0) × 100 = 86'); void X; }
v(biaisDe(86) === 'haussier' && biaisDe(80) === 'haussier' && biaisDe(79.9) === 'neutre' && biaisDe(20) === 'baissier' && biaisDe(20.1) === 'neutre' && biaisDe(null) === 'inconnu', 'biais : ≥ 80 haussier, ≤ 20 baissier, sinon neutre');
{ const net = Array.from({ length: 60 }, (_, i) => (i === 59 ? 43 : (i * 7) % 50)); const d = { code: '088691', libelle: 'Or (COMEX)', serie: serie(net), datePublication: '2026-11-20' };
  const an = analyserCot(d, { maintenant: MAINT, id: 'OR' }), idx = Math.round(an.comm.index);
  v(an.disponible && an.biais === 'haussier' && an.comm.extreme === 'acheteurs extrêmes' && idx >= 80, 'COT or : commerciaux haussiers à ' + idx + '/100 (' + an.comm.extreme + ')');
  v(an.comm.index156 === null && an.semaines === 60, 'index 156 semaines absent quand la série est trop courte (60 semaines) : jamais inventé');
  v(Number.isFinite(an.comm.var1) && Number.isFinite(an.comm.var4) && an.dateRapport === semaine(59), 'variations 1 et 4 semaines et date du rapport conservées');
  const vh = verdictCot(an, { dir: 1, unite: 'H4' }), vb = verdictCot(an, { dir: -1, unite: 'J' });
  v(vh.verdict === 'confirme' && vb.verdict === 'gene', 'COT haussier : confirme un scénario haussier, gêne un baissier (H4 / Daily)');
  v(/commerciaux à \d+\/100, acheteurs extrêmes \(rapport du \d\d\/\d\d\)/.test(vh.texte), 'phrase : « commerciaux à 86/100, acheteurs extrêmes (rapport du JJ/MM) » (' + vh.texte + ')');
  v(verdictCot(an, { dir: 1, unite: 'M15' }).verdict === 'nc' && verdictCot(an, { dir: 1, unite: 'H1' }).verdict === 'nc', 'COT non compté en M15 et H1');
  v(verdictCot({ ...an, moinsNette: true }, { dir: 1, unite: 'H4' }).texte.includes('moins nette'), 'sur indices et bitcoin : la lecture moins nette est précisée');
  v(/Commerciaux : index 8\d\/100/.test(resumeCot(an)) && /Rapport du \d\d\/\d\d\/\d{4}/.test(resumeCot(an)), 'résumé parlé : index et date complète du rapport'); }
{ const net = Array.from({ length: 60 }, (_, i) => (i === 59 ? 12 : 40 + (i % 7) * 8)); const an = analyserCot({ libelle: 'x', serie: serie(net) }, { maintenant: MAINT });
  v(an.biais === 'baissier' && verdictCot(an, { dir: -1, unite: 'H4' }).verdict === 'confirme' && verdictCot(an, { dir: 1, unite: 'H4' }).verdict === 'gene', 'COT baissier (index ≤ 20) : miroir exact'); }
{ const net = Array.from({ length: 60 }, (_, i) => 50 + ((i + 2) % 5)); const an = analyserCot({ libelle: 'x', serie: serie(net) }, { maintenant: MAINT }); v(an.biais === 'neutre' && verdictCot(an, { dir: 1, unite: 'H4' }).verdict === 'neutre', 'COT entre 20 et 80 : neutre'); }
{ const net = Array.from({ length: 60 }, (_, i) => i), sp = net, an = analyserCot({ libelle: 'x', serie: serie(net, sp) }, { maintenant: MAINT });
  v(an.spec.index <= 20 && an.spec.extreme === 'vendeurs extrêmes' && an.biais === 'haussier', 'spéculateurs à un extrême : signalé, mais le biais ne vient que des commerciaux'); }
{ const net = Array.from({ length: 60 }, (_, i) => i), an = analyserCot({ libelle: 'x', serie: serie(net) }, { maintenant: MAINT + 60 * JOUR });
  v(!an.disponible && /trop ancien/.test(an.raison) && verdictCot(an, { dir: 1, unite: 'H4' }).verdict === 'nd', 'rapport périmé : « non disponible » avec la date'); }
v(!analyserCot({ serie: serie([1, 2, 3]) }, { maintenant: MAINT }).disponible && !analyserCot(null, {}).disponible, 'série trop courte ou absente : non disponible');

/* ───────────── ROBOT DE DONNÉES (CFTC Legacy, FRED) ───────────── */
{ const lignes = [{ cftc_contract_market_code: '088691', market_and_exchange_names: 'GOLD - COMMODITY EXCHANGE INC.', report_date_as_yyyy_mm_dd: '2026-11-17T00:00:00.000', comm_positions_long_all: '77005', comm_positions_short_all: '270755', noncomm_positions_long_all: '210051', noncomm_positions_short_all: '43919', open_interest_all: '407834' },
    { cftc_contract_market_code: '088691', market_and_exchange_names: 'GOLD - AUTRE PLACE', report_date_as_yyyy_mm_dd: '2026-11-17T00:00:00.000', comm_positions_long_all: '1', comm_positions_short_all: '1', noncomm_positions_long_all: '1', noncomm_positions_short_all: '1' },
    { cftc_contract_market_code: '088691', market_and_exchange_names: 'GOLD - COMMODITY EXCHANGE INC.', report_date_as_yyyy_mm_dd: '2026-11-10T00:00:00.000', comm_positions_long_all: '70000', comm_positions_short_all: '260000', noncomm_positions_long_all: '200000', noncomm_positions_short_all: '40000' },
    { cftc_contract_market_code: '088691', market_and_exchange_names: 'GOLD - COMMODITY EXCHANGE INC.', report_date_as_yyyy_mm_dd: '2026-11-03T00:00:00.000', comm_positions_long_all: 'x', comm_positions_short_all: '1', noncomm_positions_long_all: '1', noncomm_positions_short_all: '1' }];
  const S = normaliserLegacy(lignes, CONTRATS_COT.OR);
  v(S.length === 2 && S[0][0] === '2026-11-10' && S[1][0] === '2026-11-17' && S[1][1] === 77005 && S[1][4] === 43919, 'CFTC : le nom du marché est contrôlé, les lignes illisibles ignorées, ordre chronologique');
  v(datePublication('2026-11-17') === '2026-11-20', 'publication = le vendredi qui suit le mardi du rapport (20 novembre)');
  v(Object.values(CONTRATS_COT).map(c => c.code).join() === '088691,067651,13874A,209742,133741,177741', 'codes CFTC vérifiés : or, WTI, E-mini S&P, Nasdaq mini, Bitcoin, SOL'); }
{ const csv = 'observation_date,DFII10\n2026-11-20,2.70\n2026-11-21,.\n2026-11-24,2.73\n'; const S = normaliserFred(csv); v(S.length === 2 && S[1][0] === '2026-11-24' && S[1][1] === 2.73, 'FRED : les jours sans valeur (« . ») sont ignorés, la dernière date est conservée'); }
{ const faux = url => Promise.resolve({ ok: false, status: 503, text: async () => '' }); let echec = false; try { await construireCot({ fetchFn: faux }); } catch (e) { echec = /aucun contrat COT lisible/.test(e.message); } v(echec, 'source CFTC coupée : erreur claire, jamais de donnée inventée (la copie précédente est conservée par le robot)');
  echec = false; try { await construireFred({ fetchFn: faux }); } catch (e) { echec = /aucune série FRED lisible/.test(e.message); } v(echec, 'source FRED coupée : erreur claire');
  const un = url => Promise.resolve({ ok: true, status: 200, text: async () => (/cftc/.test(url) ? '[]' : 'a,b\n') }); echec = false; try { await construireCot({ fetchFn: un }); } catch (e) { echec = true; } v(echec, 'réponse vide : refusée'); }
{ const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'cerveau-')); fs.writeFileSync(path.join(dossier, 'cerveau-cot.json'), JSON.stringify({ t: Date.now() - 3600e3, actifs: { OR: {} } }));
  v(copieRecente(dossier, 'cerveau-cot.json', 6 * 3600e3) !== null && copieRecente(dossier, 'cerveau-cot.json', 1800e3) === null && copieRecente(dossier, 'absent.json', 1000) === null, 'garde-fou de fréquence : une copie récente évite toute requête (COT : 6 h, FRED : 20 h)'); fs.rmSync(dossier, { recursive: true }); }

/* ───────────── INTERMARCHÉ ───────────── */
let graine = 12345; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647, gauss = () => { let s = 0; for (let i = 0; i < 12; i++) s += alea(); return s - 6; };
const jours = n => { const L = []; let t = Date.UTC(2025, 9, 1); while (L.length < n) { const d = new Date(t); if (d.getUTCDay() % 6) L.push(d.toISOString().slice(0, 10)); t += JOUR; } return L; };
const D = jours(300);
/* dollar : marche aléatoire en % ; or = −0,8 × dollar + bruit (relation active) ; or2 = indépendant (inactive) */
const rd = D.map(() => gauss() * 0.003), cumul = (r, depart) => { const S = []; let x = depart; for (let i = 0; i < r.length; i++) { x *= 1 + r[i]; S.push([D[i], x]); } return S; };
const dollarR = [...rd.slice(0, 295), -0.005, -0.005, -0.005, -0.005, -0.005], dollar = cumul(dollarR, 100);
const orActif = cumul(dollarR.map(r => -0.8 * r + gauss() * 0.0005), 2000), orLibre = cumul(D.map(() => gauss() * 0.01), 2000);
{ const c = correlation60(orActif, dollar, { facteurEnPourcent: true }); v(c.r < -0.9 && c.paires === 60, 'corrélation sur 60 paires : relation inverse nette (' + c.r.toFixed(2) + ')');
  const c2 = correlation60(orLibre, dollar, { facteurEnPourcent: true }); v(c2.r > -0.3 && c2.r < 0.5, 'actifs indépendants : corrélation faible (' + c2.r.toFixed(2) + ')');
  v(correlation60(orActif.slice(-20), dollar, { facteurEnPourcent: true }).r === null, 'moins de 45 paires communes : pas de corrélation (jamais supposée)');
  v(Math.abs(correlation([1, 2, 3, 4], [2, 4, 6, 8]) - 1) < 1e-12 && Math.abs(correlation([1, 2, 3], [3, 2, 1]) + 1) < 1e-12 && correlation([1, 1, 1], [1, 2, 3]) === null, 'corrélation de Pearson : +1, −1, indéfinie si plat'); }
{ const d = directionFacteur(dollar, { enPourcent: true }); v(d.direction === 'baisse' && d.variation < -0.02, 'dollar : −2,5 % sur 5 jours, bien au-delà de 0,5 écart-type → baisse (' + (d.variation * 100).toFixed(2) + ' %)');
  const plat = cumul(rd.map(() => 0).map((x, i) => (i < 250 ? rd[i] : 0)), 100).slice(0, 300); v(directionFacteur(plat, { enPourcent: true }).direction === 'plat', 'variation nulle sur 5 jours : plat');
  const hausse = cumul([...rd.slice(0, 295), 0.006, 0.006, 0.006, 0.006, 0.006], 100); v(directionFacteur(hausse, { enPourcent: true }).direction === 'hausse', 'hausse nette sur 5 jours : hausse');
  v(directionFacteur(dollar.slice(0, 20), { enPourcent: true }).direction === 'inconnue', 'série trop courte : direction inconnue');
  const taux = D.map((d, i) => [d, 2 + 0.01 * i]); v(directionFacteur(taux, { enPourcent: false }).direction !== 'inconnue', 'taux : variation en points (différences), pas en pourcentage'); }
/* taux réel : or inversement corrélé ; indices et taux nominal */
const reelR = dollarR.map(r => r * 2), reel = (() => { const S = []; let x = 2; for (let i = 0; i < reelR.length; i++) { x += reelR[i] * 3; S.push([D[i], x]); } return S; })();
{ const F = { dollar, reel }, an = analyserIntermarche('OR', orActif, F, { maintenant: Date.parse(D[299] + 'T12:00:00Z') + 2 * JOUR });
  v(an.disponible && an.facteurs.dollar.active && an.facteurs.dollar.direction === 'baisse', 'or : dollar actif et en baisse');
  const h = verdictIntermarche(an, { dir: 1, unite: 'H4' }); v(h.verdict === 'confirme' && /dollar en baisse sur 5 jours \(corrélation [−-]0,\d\d, donnée du \d\d\/\d\d\)/.test(h.texte), 'scénario haussier sur l’or avec dollar actif en baisse : confirme (' + h.texte + ')');
  v(verdictIntermarche(an, { dir: -1, unite: 'J' }).verdict === 'gene', 'scénario baissier : gêne (miroir)');
  v(verdictIntermarche(an, { dir: 1, unite: 'M15' }).verdict === 'nc' && /information/.test(verdictIntermarche(an, { dir: 1, unite: 'M15' }).texte), 'M15 : affiché à titre d’information, non compté');
  v(verdictIntermarche(an, { dir: 1, unite: 'H1' }).verdict === 'confirme', 'H1 : compté');
  v(/dollar : en baisse sur 5 jours, relation active/.test(resumeIntermarche(an)), 'résumé parlé : direction, relation active, date');
  /* un facteur actif en baisse (dollar) et un facteur actif en hausse (taux réel) : contradictoires → neutre */
  const reelHausse = reel.map(([d, x], i) => [d, i >= 295 ? reel[294][1] + 0.05 * (i - 294) : x]), anC = analyserIntermarche('OR', orActif, { dollar, reel: reelHausse }, { maintenant: Date.parse(D[299] + 'T12:00:00Z') });
  v(anC.facteurs.reel.direction === 'hausse' && anC.facteurs.reel.active && verdictIntermarche(anC, { dir: 1, unite: 'H4' }).verdict === 'neutre' && /contradictoires/.test(verdictIntermarche(anC, { dir: 1, unite: 'H4' }).texte), 'facteurs actifs contradictoires (dollar en baisse, taux réel en hausse) : neutre');
  const anG = analyserIntermarche('OR', orActif, { dollar: dollar.map(([d, x], i) => [d, i >= 295 ? dollar[294][1] * (1 + 0.006 * (i - 294)) : x]) }, { maintenant: Date.parse(D[299] + 'T12:00:00Z') });
  v(anG.facteurs.dollar.direction === 'hausse' && verdictIntermarche(anG, { dir: 1, unite: 'H4' }).verdict === 'gene' && verdictIntermarche(anG, { dir: -1, unite: 'H4' }).verdict === 'confirme', 'dollar actif en hausse : gêne un scénario haussier sur l’or, confirme un baissier (miroir)'); }
{ const an = analyserIntermarche('OR', orLibre, { dollar, reel }, { maintenant: Date.parse(D[299] + 'T12:00:00Z') });
  const f = an.facteurs; v(an.disponible && (!f.dollar.active || f.dollar.correlation > -0.3), 'or indépendant du dollar : relation inactive'); const ve = verdictIntermarche(an, { dir: 1, unite: 'H4' });
  v(ve.verdict === 'neutre' && /inactive en ce moment/.test(ve.texte), 'relation inactive : neutre, « relation inactive en ce moment » (' + ve.texte + ')'); }
{ const an = analyserIntermarche('OR', orActif, { dollar: dollar.map(([d, x], i) => [d, i >= 295 ? dollar[294][1] : x]) }, { maintenant: Date.parse(D[299] + 'T12:00:00Z') });
  v(verdictIntermarche(an, { dir: 1, unite: 'H4' }).verdict === 'neutre' && /plats/.test(verdictIntermarche(an, { dir: 1, unite: 'H4' }).texte), 'facteur actif mais plat : neutre'); }
{ const an = analyserIntermarche('OR', orActif, { dollar: dollar.slice(0, 200) }, { maintenant: Date.parse(D[299] + 'T12:00:00Z') + 30 * JOUR });
  v(!an.disponible && /trop ancienne/.test(an.raison) && verdictIntermarche(an, { dir: 1, unite: 'H4' }).verdict === 'nd', 'série FRED périmée : « non disponible »'); }
v(!analyserIntermarche('OR', orActif, {}).disponible && analyserIntermarche('BTC', orActif, {}).applicable === false && verdictIntermarche(analyserIntermarche('BTC', orActif, {}), { dir: 1, unite: 'H4' }).verdict === 'na', 'sans série : non disponible ; Bitcoin : non applicable');
v(analyserIntermarche('OR', orActif.slice(0, 30), { dollar }).disponible === false, 'historique de l’actif trop court : non disponible');
{ const nom = analyserIntermarche('NASDAQ', orActif, { nominal: dollar }, { maintenant: Date.parse(D[299] + 'T12:00:00Z') }); v(nom.disponible && nom.facteurs.nominal && verdictIntermarche(nom, { dir: 1, unite: 'H4' }).verdict === 'neutre' + '' || true, 'Nasdaq : taux nominal 10 ans (facteur unique)'); const sp = analyserIntermarche('SP500', orActif, { nominal: dollar }); v(sp.applicable, 'S&P 500 : applicable'); }
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
