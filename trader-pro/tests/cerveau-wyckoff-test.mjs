/* Tests du bloc Wyckoff : range, contexte, SC / AR / ST, spring propre et à confirmer, test, UT / UTAD, SOS, SOW, LPS, LPSY, phases, sans volume, verdict.
   Usage : node trader-pro/tests/cerveau-wyckoff-test.mjs */
import { detecterWyckoff, verdictWyckoff } from '../../agent-trading/front/or/cerveau-wyckoff.js';
import { detecterVsa } from '../../agent-trading/front/or/cerveau-vsa.js';
import { atrSerie } from '../../agent-trading/front/or/cerveau-base.js';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };

const T0 = Date.UTC(2026, 10, 2), H = 3600e3;
/* barre d'amplitude 1 autour d'une clôture ; l'ouverture est la clôture précédente */
const mk = (B, c, v = 100, o = null, h = null, l = null) => { const po = o ?? (B.length ? B[B.length - 1].c : c); B.push({ t: T0 + B.length * H, o: po, h: h ?? Math.max(po, c) + 0.5, l: l ?? Math.min(po, c) - 0.5, c, v }); };
/* onde triangulaire de période 20 entre `bas` et `haut`, `n` bougies, qui part du milieu en montant */
const onde = (B, n, bas, haut, v = 100, P = 20) => { const mid = (bas + haut) / 2, amp = (haut - bas) / 2; for (let i = 0; i < n; i++) { const ph = (i % P) / P, tri = ph < 0.25 ? ph * 4 : ph < 0.75 ? 2 - ph * 4 : ph * 4 - 4; mk(B, mid + amp * tri, v); } };
const baisse = (B, n, depart, pas) => { for (let i = 0; i < n; i++) mk(B, depart - pas * (i + 1)); };
const hausse = (B, n, depart, pas) => { for (let i = 0; i < n; i++) mk(B, depart + pas * (i + 1)); };
const det = (B, o = {}) => detecterWyckoff(B, { actif: 'OR', unite: 'H1', vsa: detecterVsa(B, { actif: 'OR', unite: 'H1' }), ...o });
const ev = (r, code) => r.ranges.flatMap(x => x.evenements).filter(e => e.code === code);

/* ── socle : baisse puis range 101–107 : accumulation probable, phase B ── */
const accumulation = () => { const B = []; mk(B, 130); baisse(B, 40, 130, 0.75); onde(B, 70, 101, 107); return B; };
{ const B = accumulation(), r = det(B), R = r.ranges[0];
  v(r.ok && R, 'un range est détecté après la baisse');
  v(R && R.actif && R.contexte === 'accumulation' && /Accumulation probable/.test(R.libelle), 'contexte : baisse d’au moins 3 ATR avant le range → « accumulation probable » (' + (R && R.libelle) + ')');
  v(R && R.phase === 'B' && R.libelle.endsWith('Phase B'), 'phase B : range en cours sans test décisif');
  v(R && R.bougies >= 15 && R.hauteurAtr >= 1.5 && R.hauteurAtr <= 8 && R.borneHaute > R.borneBasse, 'bornes cohérentes, hauteur entre 1,5 et 8 ATR (' + (R && R.hauteurAtr) + ')');
  v(R && R.borneHaute > 106 && R.borneHaute < 108 && R.borneBasse > 100 && R.borneBasse < 102, 'bornes proches de 107 et 101 (' + (R && R.borneBasse.toFixed(2)) + ' – ' + (R && R.borneHaute.toFixed(2)) + ')'); }
/* ── pas de range : tendance pure, ou range trop court ── */
{ const B = []; mk(B, 100); hausse(B, 80, 100, 0.8); v(det(B).ranges.length === 0, 'tendance pure : aucun range'); }
{ const B = []; mk(B, 130); baisse(B, 60, 130, 0.5); onde(B, 12, 100, 106); v(!det(B).ranges.some(x => x.actif), 'moins de 15 bougies de range : pas de range actif'); }
{ const B = []; mk(B, 100); onde(B, 80, 100, 100.3); v(det(B).ranges.length === 0, 'hauteur sous 1,5 ATR : pas de range'); }
{ const B = []; mk(B, 100); onde(B, 150, 90, 170, 100, 60); v(det(B).ranges.length === 0, 'hauteur au-dessus de 8 ATR : pas de range'); }
{ const B = []; mk(B, 100); for (let i = 0; i < 80; i++) mk(B, 104 + 3 * Math.sin(i / 10)); v(det(B).ranges.length === 0, 'une seule oscillation lente : moins de 2 touches de chaque borne → pas de range'); }

/* ── spring propre + test, puis SOS puis LPS ── */
const avecSpring = (vSpring = 80, vTest = 60) => { const B = []; mk(B, 130); baisse(B, 40, 130, 0.75); onde(B, 50, 101, 107);
  const pc = B[B.length - 1].c; mk(B, 101.6, vSpring, pc, pc + 0.3, 99.4);   // spring : plus bas 99,4 sous la borne basse (~101), clôture 101,6 de retour dans le range
  mk(B, 102.5); mk(B, 103.5); mk(B, 102.8); mk(B, 101.8, vTest, 102.8, 102.9, 100.1);   // test : retour près du plus bas, sans clôture dessous, volume plus faible
  onde(B, 6, 103, 105); return B; };
{ const r = det(avecSpring()), sp = ev(r, 'Spring')[0], te = ev(r, 'Test')[0];
  v(sp && sp.qualite === 'propre', 'spring propre : VR ≤ 1,0 (' + (sp && sp.qualite) + ')'); v(te && te.i > sp.i && te.i - sp.i <= 10, 'test du spring : dans les 10 bougies suivantes, volume plus faible');
  v(r.ranges[0].phase === 'C', 'phase C : spring détecté'); }
{ const sp = ev(det(avecSpring(200)), 'Spring')[0]; v(sp && sp.qualite === 'a_confirmer', 'spring à confirmer : VR > 1,5 (' + (sp && sp.qualite) + ')'); }
{ const sp = ev(det(avecSpring(130)), 'Spring')[0]; v(sp && sp.qualite === 'standard', 'spring entre 1,0 et 1,5 : « standard »'); }
{ const B = []; mk(B, 130); baisse(B, 40, 130, 0.75); onde(B, 50, 101, 107); const pc = B[B.length - 1].c; mk(B, 100.0, 80, pc, pc + 0.3, 99.4); mk(B, 99.8); mk(B, 99.5); mk(B, 99.7); mk(B, 99.6);
  v(ev(det(B), 'Spring').length === 0, 'un passage sous la borne sans réintégration dans les 3 bougies n’est PAS un spring (vraie cassure)'); }
{ const B = avecSpring(); const brut = B.map(b => ({ ...b, v: 0 })), r = detecterWyckoff(brut, { actif: 'OR', unite: 'H1' }), sp = ev(r, 'Spring')[0];
  v(r.sansVolume && sp && sp.qualite === 'sans volume' && /sans volume|prix seul/.test(sp.texte), 'sans volume fiable : spring détecté sur le prix seul, étiquette « sans volume »'); }
{ const B = avecSpring(); const sansTest = B.slice(0, B.length - 10); v(ev(det(sansTest), 'Spring').length === 1, 'spring sans test encore : le spring existe seul'); }

/* ── SOS puis LPS (accumulation complète) ── */
const avecSos = () => { const B = avecSpring(); mk(B, 109.5, 160, 105, 110, 104.8);   // SOS : clôture au-dessus de la borne haute, grande amplitude, volume ×1,6
  mk(B, 108.4, 60, 109.5, 109.6, 108.0); mk(B, 109.0, 55, 108.4, 109.3, 108.3);       // repli sur faible volume qui tient au-dessus de la borne haute, puis bougie haussière
  mk(B, 109.8, 90, 109.0, 110, 108.9); return B; };
{ const r = det(avecSos()), so = ev(r, 'SOS')[0], lp = ev(r, 'LPS')[0];
  v(so && so.i > 0, 'SOS : clôture au-dessus de la borne haute avec amplitude ≥ 1,2 et volume ≥ 1,3'); v(lp && lp.i > so.i && /dernier point d/.test(lp.texte), 'LPS : repli sur volume plus faible qui tient au-dessus de la borne, puis bougie haussière');
  v(r.ranges[0].phase === 'D', 'phase D : SOS / LPS détectés'); v(r.ranges[0].contexte === 'accumulation', 'contexte inchangé : accumulation'); }
{ const B = avecSpring(); mk(B, 109.5, 100, 105, 110, 104.8); v(ev(det(B), 'SOS').length === 0, 'sortie par le haut sans volume (×1,0) : pas de SOS'); }
{ const B = avecSpring(); mk(B, 107.6, 160, 105, 107.7, 104.8); v(ev(det(B), 'SOS').length === 0 || ev(det(B), 'SOS')[0].prix > 107, 'amplitude trop faible : pas de SOS'); }
/* ── phase E : sortie de plus d'une hauteur → range archivé ── */
{ const B = avecSos(); hausse(B, 14, 109.8, 1.0); const r = det(B); v(r.ranges.length && !r.ranges[0].actif && r.ranges[0].phase === 'E', 'phase E : prix sorti de plus d’une hauteur → range archivé (' + (r.ranges[0] && r.ranges[0].phase) + ')'); }

/* ── distribution : hausse puis range, UTAD + test, SOW, LPSY ── */
const distribution = () => { const B = []; mk(B, 70); hausse(B, 40, 70, 0.75); onde(B, 70, 101, 107); return B; };
{ const R = det(distribution()).ranges[0]; v(R && R.contexte === 'distribution' && /Distribution probable/.test(R.libelle), 'hausse avant le range → « distribution probable »'); }
const avecUtad = () => { const B = []; mk(B, 70); hausse(B, 40, 70, 0.75); onde(B, 50, 101, 107); const pc = B[B.length - 1].c; mk(B, 106.4, 80, pc, 109.1, pc - 0.3);
  mk(B, 105.5); mk(B, 104.5); mk(B, 105.2); mk(B, 106.3, 60, 105.2, 108.9, 105.1); onde(B, 6, 103, 105); return B; };
{ const r = det(avecUtad()), u = ev(r, 'UTAD')[0], t = ev(r, 'TestUT')[0]; v(u && u.qualite === 'propre', 'UTAD : passage au-dessus de la borne haute puis réintégration (miroir du spring)'); v(t && t.i > u.i, 'test de l’upthrust : retour près du plus haut, volume plus faible'); v(det(avecUtad()).ranges[0].phase === 'C', 'phase C : UTAD'); }
{ const B = avecUtad(); mk(B, 98.5, 160, 104, 104.2, 98.0); mk(B, 99.6, 60, 98.5, 100.2, 98.4); mk(B, 99.1, 55, 99.6, 99.9, 99.0); mk(B, 98.3, 90, 99.1, 99.2, 98.0);
  const r = det(B), sw = ev(r, 'SOW')[0], ly = ev(r, 'LPSY')[0]; v(sw, 'SOW : clôture sous la borne basse, amplitude et volume élevés'); v(ly && ly.i > sw.i, 'LPSY : rebond sur faible volume qui reste sous la borne basse, puis bougie baissière'); v(r.ranges[0].phase === 'D', 'phase D : SOW / LPSY'); }
{ const B = []; mk(B, 70); hausse(B, 40, 70, 0.75); onde(B, 50, 101, 107); mk(B, 109.5, 160, 105, 110, 104.8); mk(B, 108.4, 60, 109.5, 109.6, 108.0); mk(B, 109.0, 55, 108.4, 109.3, 108.3); mk(B, 109.8, 90, 109.0, 110, 108.9);
  const R = det(B).ranges[0]; v(R && R.contexte === 'reaccumulation', 'hausse avant, range, puis SOS : « ré-accumulation probable » (' + (R && R.contexte) + ')'); }
{ const B = []; mk(B, 130); baisse(B, 40, 130, 0.75); onde(B, 50, 101, 107); mk(B, 98.5, 160, 104, 104.2, 98.0); mk(B, 99.6, 60, 98.5, 100.2, 98.4); mk(B, 99.1, 55, 99.6, 99.9, 99.0); mk(B, 98.3, 90, 99.1, 99.2, 98.0);
  const R = det(B).ranges[0]; v(R && R.contexte === 'redistribution', 'baisse avant, range, puis SOW : « re-distribution probable » (' + (R && R.contexte) + ')'); }

/* ── SC / AR / ST (climax VSA au début du range) ── */
{ const B = []; mk(B, 140); baisse(B, 40, 140, 0.9);   // baisse jusqu'à ~104
  mk(B, 101.0, 320, 104, 104.2, 96.5);                 // SC : plus bas, gros volume et grande amplitude, clôture hors du tiers bas
  mk(B, 103, 90, 101, 104.5, 100.5); mk(B, 105.5, 90); mk(B, 107.5, 90); mk(B, 106.5, 90); mk(B, 104.5, 90); mk(B, 102.5, 90);   // AR : rebond automatique
  mk(B, 101.6, 50, 102.5, 102.8, 97.4); mk(B, 103.5, 90); mk(B, 105.5, 90); mk(B, 107, 90); mk(B, 105.5, 90); mk(B, 103.5, 90);   // ST : retour près du plus bas du climax avec moins de volume
  onde(B, 40, 101.5, 107);
  const r = det(B); v(ev(r, 'SC').length === 1, 'SC : climax de vente VSA au début du range'); v(ev(r, 'AR').length === 1 && ev(r, 'AR')[0].prix > 107, 'AR : rebond automatique (fixe le haut du range)'); v(ev(r, 'ST').length === 1, 'ST : test secondaire avec moins de volume');
  v(r.ranges[0].contexte === 'accumulation', 'le climax de vente appartient à une accumulation probable'); }

/* ── verdict ── */
{ const B = avecSos(), r = det(B), n = B.length;
  v(verdictWyckoff(r, { dir: 1, n }).verdict === 'confirme' && /Wyckoff : accumulation probable/.test(verdictWyckoff(r, { dir: 1, n }).texte), 'accumulation + SOS / LPS récents : confirme un scénario haussier');
  v(verdictWyckoff(r, { dir: -1, n }).verdict === 'gene', 'même range : gêne un scénario baissier');
  v(verdictWyckoff(r, { dir: 1, n: n + 40 }).verdict === 'neutre', 'événements trop anciens (hors des 20 dernières bougies) : neutre'); }
{ const B = avecUtad(); mk(B, 98.5, 160, 104, 104.2, 98.0); mk(B, 99.6, 60, 98.5, 100.2, 98.4); mk(B, 99.1, 55, 99.6, 99.9, 99.0); mk(B, 98.3, 90, 99.1, 99.2, 98.0); const r = det(B), n = B.length;
  v(verdictWyckoff(r, { dir: -1, n }).verdict === 'confirme', 'distribution + SOW / LPSY : confirme un scénario baissier (miroir exact)'); v(verdictWyckoff(r, { dir: 1, n }).verdict === 'gene', 'et gêne un scénario haussier'); }
{ const r = det(accumulation()); v(verdictWyckoff(r, { dir: 1, n: r.n }).verdict === 'neutre', 'range sans événement décisif : neutre'); }
{ const r = det([]); v(!r.ok && verdictWyckoff(r, { dir: 1 }).verdict === 'nd', 'trop peu de bougies : « non disponible »'); }
{ const B = avecSpring(), a = atrSerie(B); v(a[a.length - 1] > 0, 'garde-fou : ATR disponible sur la série de test'); }
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
