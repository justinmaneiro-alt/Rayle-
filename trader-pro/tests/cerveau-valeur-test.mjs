/* Tests du bloc zones de valeur : POC / VAH / VAL sur une distribution connue, périodes J-1 et S-1 (crypto UTC, CME New York avec heure d'été), POC libre, verdict.
   Usage : node trader-pro/tests/cerveau-valeur-test.mjs */
import { profilVolume, periodes, niveauxValeur, verdictValeur, instantNY, familleDe, listeNiveaux } from '../../agent-trading/front/or/cerveau-valeur.js';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };
const M = 15 * 60e3, JOUR = 86400e3;
const iso = t => new Date(t).toISOString().slice(0, 16) + 'Z';

/* ── profil sur une distribution connue : volumes 1500 / 3000 / 2500 / 2000 / 1000 à 99, 100, 101, 102, 103 (chaque prix dans sa propre tranche) ── */
{ const B = []; let t = 0; const niv = [[99, 1500], [100, 3000], [101, 2500], [102, 2000], [103, 1000]];
  for (const [p, vol] of niv) for (let k = 0; k < 20; k++) B.push({ t: (t += M), o: p, h: p, l: p, c: p, v: vol / 20 });
  const P = profilVolume(B, { duree: M }), pas = (103 - 99) / 100;
  v(P && Math.abs(P.poc - 100.02) < pas, 'POC = le prix le plus échangé (100) : ' + (P && P.poc.toFixed(3)));
  v(P && P.total === 10000 && P.tranches === 100, 'volume total 10 000, 100 tranches');
  v(P && P.part >= 0.7 && P.val >= 99.99 && P.val <= 100.05 && P.vah > 101.9 && P.vah < 102.1, 'zone de valeur : 70 % du volume en partant du POC, VAL ≈ 100,0 et VAH ≈ 102,0 (' + (P && P.val.toFixed(2)) + ' – ' + (P && P.vah.toFixed(2)) + ')'); }
/* un seul prix très dominant : la zone de valeur se réduit à la tranche du POC */
{ const B = []; let t = 0; for (let k = 0; k < 50; k++) B.push({ t: (t += M), o: 100, h: 100, l: 100, c: 100, v: 100 }); for (let k = 0; k < 15; k++) B.push({ t: (t += M), o: 103, h: 103, l: 103, c: 103, v: 20 }); for (let k = 0; k < 15; k++) B.push({ t: (t += M), o: 99, h: 99, l: 99, c: 99, v: 20 });
  const P = profilVolume(B, { duree: M }); v(P && Math.abs(P.vah - P.val) <= 0.05 && Math.abs(P.poc - 100) < 0.05, 'volume dominant à un prix : VAL et VAH collés au POC'); }
/* répartition uniforme du volume d'une bougie sur son amplitude */
{ const B = []; let t = 0; for (let k = 0; k < 12; k++) B.push({ t: (t += M), o: 100, h: 104, l: 100, c: 102, v: 100 }); B.push({ t: (t += M), o: 100, h: 100.04, l: 99.96, c: 100, v: 1 });
  const P = profilVolume(B, { duree: M }); v(P && P.total === 1201 && P.poc >= 99.9 && P.poc < 100.2, 'bougies de 4 points à volume uniforme : le POC reste dans la tranche la plus chargée (' + (P && P.poc.toFixed(2)) + ')'); }
v(profilVolume([{ t: 1, o: 1, h: 2, l: 1, c: 1, v: 5 }], {}) === null, 'moins de 12 bougies : pas de profil');
v(profilVolume(Array.from({ length: 20 }, (_, i) => ({ t: i * M, o: 5, h: 6, l: 4, c: 5, v: 0 })), { duree: M }) === null, 'volume nul : pas de profil (jamais inventé)');
/* une période couverte à moins de 60 % n'a pas de profil (le POC serait celui d'un morceau de période) */
v(profilVolume(Array.from({ length: 20 }, (_, i) => ({ t: i * M, o: 100 + i, h: 100 + i, l: 100 + i, c: 100 + i, v: 10 })), { debut: 0, fin: 96 * M, duree: M }) === null, 'période couverte à 21 % seulement : pas de profil (« non disponible »)');
/* filtre de période : seules les bougies de [début, fin) comptent */
{ const B = []; for (let k = 0; k < 40; k++) B.push({ t: k * M, o: 100 + k, h: 100 + k, l: 100 + k, c: 100 + k, v: 10 }); const P = profilVolume(B, { debut: 20 * M, fin: 40 * M, duree: M }); v(P && P.bougies === 20 && P.bas === 120, 'la période retient seulement ses 20 bougies'); }

/* ── périodes ── */
{ const p = periodes(Date.UTC(2026, 10, 25, 10), 'crypto');   // mercredi 25 novembre 2026, 10 h UTC
  v(iso(p.j1.debut) === '2026-11-24T00:00Z' && iso(p.j1.fin) === '2026-11-25T00:00Z', 'crypto : J-1 = mardi 00 h → mercredi 00 h UTC (' + iso(p.j1.debut) + ')');
  v(iso(p.s1.debut) === '2026-11-16T00:00Z' && iso(p.s1.fin) === '2026-11-23T00:00Z', 'crypto : S-1 = lundi 16 → lundi 23 novembre 00 h UTC (' + iso(p.s1.debut) + ' → ' + iso(p.s1.fin) + ')');
  const d = periodes(Date.UTC(2026, 10, 22, 12), 'crypto'); v(iso(d.s1.debut) === '2026-11-09T00:00Z' && iso(d.s1.fin) === '2026-11-16T00:00Z', 'crypto : un dimanche appartient encore à la semaine qui finit (S-1 = 9 → 16 novembre)'); }
{ const p = periodes(Date.UTC(2026, 10, 24, 17), 'cme');   // mardi 24 nov. 12 h à New York (UTC−5) : la session de mardi est en cours
  v(iso(p.j1.debut) === '2026-11-22T23:00Z' && iso(p.j1.fin) === '2026-11-23T22:00Z', 'CME : J-1 = session du lundi, dimanche 18 h → lundi 17 h New York (' + iso(p.j1.debut) + ' → ' + iso(p.j1.fin) + ')');
  v(iso(p.s1.debut) === '2026-11-15T23:00Z' && iso(p.s1.fin) === '2026-11-20T22:00Z', 'CME : S-1 = dimanche 15 18 h → vendredi 20 17 h New York (' + iso(p.s1.debut) + ' → ' + iso(p.s1.fin) + ')'); }
{ const p = periodes(Date.UTC(2026, 6, 15, 14), 'cme');   // mercredi 15 juillet 2026 : heure d'été (UTC−4)
  v(iso(p.j1.debut) === '2026-07-13T22:00Z' && iso(p.j1.fin) === '2026-07-14T21:00Z', 'CME en heure d’été : J-1 = mardi 14 juillet, 18 h → 17 h New York = 22 h → 21 h UTC (' + iso(p.j1.debut) + ' → ' + iso(p.j1.fin) + ')');
  v(iso(p.s1.debut) === '2026-07-05T22:00Z' && iso(p.s1.fin) === '2026-07-10T21:00Z', 'CME en heure d’été : S-1 = 5 → 10 juillet (' + iso(p.s1.debut) + ' → ' + iso(p.s1.fin) + ')'); }
{ const p = periodes(Date.UTC(2026, 10, 28, 12), 'cme');   // samedi 28 novembre : la semaine de vendredi 27 vient de finir
  v(iso(p.j1.fin) === '2026-11-27T22:00Z' && iso(p.s1.fin) === '2026-11-27T22:00Z' && iso(p.s1.debut) === '2026-11-22T23:00Z', 'CME le week-end : J-1 et S-1 se terminent vendredi 17 h New York (' + iso(p.s1.debut) + ')');
  const q = periodes(Date.UTC(2026, 10, 23, 23, 30), 'cme'); v(iso(q.j1.fin) === '2026-11-23T22:00Z', 'CME : à 18 h 30 New York un lundi, J-1 est la session du lundi qui vient de finir à 17 h'); }
v(instantNY(2026, 11, 24, 17) === Date.UTC(2026, 10, 24, 22) && instantNY(2026, 7, 14, 17) === Date.UTC(2026, 6, 14, 21), 'conversion New York → UTC (hiver +5 h, été +4 h)');
v(familleDe('BTC') === 'crypto' && familleDe('OR') === 'cme' && familleDe('NASDAQ') === 'cme', 'famille de découpage par actif');

/* ── niveaux, POC libre ── */
{ const now = Date.UTC(2026, 10, 25, 10), P = periodes(now, 'crypto'), B = [];
  for (let t = P.j1.debut; t < P.j1.fin; t += M) { const p = 100 + ((t - P.j1.debut) / M % 8) * 0.5; B.push({ t, o: p, h: p + 0.4, l: p - 0.4, c: p, v: 50 + (p === 101 ? 400 : 0) }); }
  for (let t = P.s1.debut; t < P.s1.fin; t += M) { const p = 95 + ((t - P.s1.debut) / M % 6); B.push({ t, o: p, h: p + 0.5, l: p - 0.5, c: p, v: 40 + (p === 97 ? 300 : 0) }); }
  B.sort((a, b) => a.t - b.t); const N = niveauxValeur(B, { maintenant: now, famille: 'crypto', atr: 1 });
  v(N.j1 && N.s1 && N.j1.poc > 100.5 && N.j1.poc < 101.5, 'niveaux J-1 : POC dans la tranche à gros volume (' + (N.j1 && N.j1.poc.toFixed(2)) + ')'); v(N.s1 && Math.abs(N.s1.poc - 97) < 1, 'niveaux S-1 : POC ≈ 97 (' + (N.s1 && N.s1.poc.toFixed(2)) + ')');
  v(N.j1.libre === true && N.s1.libre === true, 'aucune bougie après la période n’a touché le POC : POC libre');
  const apres = [...B, { t: now - 2 * M, o: 100.7, h: 100.9, l: 100.5, c: 100.7, v: 10 }]; const N2 = niveauxValeur(apres, { maintenant: now, famille: 'crypto', atr: 1 }); v(N2.j1.libre === false, 'une bougie postérieure touche le POC de J-1 : il n’est plus libre');
  v(listeNiveaux(N).length === 6 && listeNiveaux(N).every(x => Number.isFinite(x.p)), 'liste : POC, VAH, VAL pour J-1 et S-1');
  const rien = niveauxValeur([], { maintenant: now, famille: 'crypto', atr: 1 }); v(!rien.j1 && !rien.s1 && /non disponibles/.test(rien.raison), 'sans bougies : « non disponible »'); }

/* ── verdict (usage : cibles seulement) ── */
const N = { j1: { nom: 'J-1', poc: 3650, vah: 3680, val: 3620, libre: false }, s1: { nom: 'S-1', poc: 3830, vah: 3860, val: 3600, libre: true } };
const Nsans = { j1: N.j1, s1: { ...N.s1, libre: false } };
{ const a = 10;
  const c1 = verdictValeur(N, { dir: 1, entree: 3660, cible: 3682, atr: a, prix: 3660 });
  v(c1.verdict === 'confirme' && /0,2 ATR/.test(c1.texte), 'cible à 0,2 ATR du VAH J-1 : confirme (' + c1.texte + ')');
  const c2 = verdictValeur(N, { dir: 1, entree: 3700, cible: 3800, atr: a, prix: 3690 });
  v(c2.verdict === 'confirme' && /POC S-1 libre/.test(c2.texte), 'POC libre S-1 (3830) dans le sens du scénario, au-delà de la cible : confirme (' + c2.texte + ')');
  const c3 = verdictValeur(Nsans, { dir: 1, entree: 3640, cible: 3800, atr: a, prix: 3640 });
  v(c3.verdict === 'gene' && c3.texte.includes('3 650'), 'POC J-1 (3650) dans le premier tiers du trajet 3640 → 3800 : gêne, avec le chiffre (' + c3.texte + ')');
  v(verdictValeur(Nsans, { dir: 1, entree: 3640, cible: 3800, atr: a, prix: 3640 }).niveau.p === 3650, 'l’obstacle nommé est le POC J-1');
  v(verdictValeur(N, { dir: 1, entree: 3640, cible: 3800, atr: a, prix: 3640 }).verdict === 'neutre', 'un obstacle ET un aimant sur le trajet : neutre');
  v(verdictValeur(Nsans, { dir: 1, entree: 3700, cible: 3790, atr: a, prix: 3700 }).verdict === 'neutre', 'rien près de la cible ni sur le premier tiers : neutre');
  v(verdictValeur(Nsans, { dir: -1, entree: 3700, cible: 3622, atr: a, prix: 3700 }).verdict === 'confirme', 'scénario baissier, cible à 0,2 ATR du VAL J-1 : confirme (miroir)');
  v(verdictValeur(Nsans, { dir: -1, entree: 3640, cible: 3500, atr: a, prix: 3640 }).verdict === 'neutre', 'scénario baissier : le POC J-1 (3650) est derrière l’entrée : neutre');
  v(verdictValeur(Nsans, { dir: -1, entree: 3660, cible: 3500, atr: a, prix: 3660 }).verdict === 'gene', 'scénario baissier : POC J-1 (3650) dans le premier tiers : gêne (miroir)');
  v(verdictValeur(N, { dir: 1, entree: 3700, cible: 3800, atr: a, prix: 3700 }).verdict === 'confirme' && verdictValeur({ ...N, s1: { ...N.s1, poc: 4300 } }, { dir: 1, entree: 3700, cible: 3800, atr: a, prix: 3700 }).verdict === 'neutre', 'un POC libre trop loin au-delà de la cible (plus d’un trajet) ne compte pas');
  v(verdictValeur({ j1: null, s1: null, raison: 'Zones de valeur non disponibles : pas assez de bougies' }, { dir: 1, entree: 1, cible: 2, atr: 1 }).verdict === 'nd', 'sans niveaux : non disponible'); }
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
