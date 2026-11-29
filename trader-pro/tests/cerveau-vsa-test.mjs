/* Tests du bloc VSA : les 5 signaux et leurs miroirs sur séries synthétiques, confirmation par la bougie suivante, rareté, volume non fiable, verdict.
   Usage : node trader-pro/tests/cerveau-vsa-test.mjs */
import { detecterVsa, raretes, verdictVsa, marqueursRecents, CODES_VSA } from '../../agent-trading/front/or/cerveau-vsa.js';
import { volumeFiable, atrSerie, relatifs } from '../../agent-trading/front/or/cerveau-base.js';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };

/* base : 40 dojis d'amplitude 2, volume 100, clôtures en sinusoïde (période 20) qui finit sur un SOMMET (haut) ou un CREUX (bas) :
   les extrêmes des 20 dernières bougies sont donc à ±6 autour de 100, soit environ 4 ATR d'écart (zones « haute » et « basse » bien séparées). */
const T0 = Date.UTC(2026, 10, 2), H4 = 4 * 3600e3;
const base = (fin = 'haut') => { const B = []; for (let i = 0; i < 40; i++) { const c = 100 + (fin === 'haut' ? 1 : -1) * 6 * Math.cos(2 * Math.PI * (i - 39) / 20); B.push({ t: T0 + i * H4, o: c, h: c + 1, l: c - 1, c, v: 100 }); } return B; };
const plus = (B, ...L) => { const R = [...B]; for (const x of L) R.push({ t: T0 + R.length * H4, ...x }); return R; };
const det = B => detecterVsa(B, { actif: 'OR', unite: 'H4' });
const codes = r => r.evenements.map(e => e.code + ':' + e.i);
const dernier = (r, code) => r.evenements.filter(e => e.code === code).pop();

/* ── socle ── */
{ const B = base(); const A = atrSerie(B); v(A[13] == null && A[14] > 0 && A[39] > 2 && A[39] < 5, 'ATR(14) : absent avant la 15e bougie, de l’ordre de 3 ensuite (' + (A[39] || 0).toFixed(2) + ')');
  const { VR, SR } = relatifs(plus(B, { o: 106, h: 107, l: 105, c: 106, v: 250 })); v(Math.abs(VR[40] - 2.5) < 1e-9 && Math.abs(SR[40] - 1) < 1e-9, 'VR = volume ÷ moyenne des 20 PRÉCÉDENTES (2,5), SR = 1'); }

/* ── climax de vente ── */
{ const r = det(plus(base('bas'), { o: 94, h: 94.3, l: 90, c: 92.3, v: 300 })), e = dernier(r, 'climax_vente');
  v(r.ok && e && e.i === 40 && e.qualite === 'confirme' && e.sens === 1 && e.vr === 3 && e.sr === 2.15, 'climax de vente : VR 3, SR 2,15, clôture hors du tiers bas → confirmé, haussier'); }
{ const B = plus(base('bas'), { o: 94, h: 94.3, l: 90, c: 90.5, v: 300 }), e = dernier(det(B), 'climax_vente');
  v(e && e.qualite === 'potentiel', 'climax de vente à clôture extrême, dernière bougie : « potentiel »');
  const e2 = dernier(det(plus(B, { o: 90.5, h: 92, l: 90.2, c: 91.5, v: 120 })), 'climax_vente'); v(e2 && e2.qualite === 'confirme', 'climax potentiel confirmé : la bougie suivante ne refait pas de plus bas');
  v(!dernier(det(plus(B, { o: 90.5, h: 91, l: 89.5, c: 90, v: 120 })), 'climax_vente'), 'climax potentiel infirmé : la bougie suivante refait un plus bas → ni affiché ni compté'); }
/* ── climax d'achat (miroir) ── */
{ const r = det(plus(base('haut'), { o: 106, h: 110, l: 105.7, c: 107.7, v: 300 })), e = dernier(r, 'climax_achat'); v(e && e.qualite === 'confirme' && e.sens === -1, 'climax d’achat : confirmé, baissier');
  const B = plus(base('haut'), { o: 106, h: 110, l: 105.7, c: 109.5, v: 300 }); v(dernier(det(B), 'climax_achat').qualite === 'potentiel', 'climax d’achat à clôture extrême : potentiel');
  v(dernier(det(plus(B, { o: 109.5, h: 109.8, l: 108, c: 108.5, v: 100 })), 'climax_achat').qualite === 'confirme', 'climax d’achat confirmé : pas de nouveau plus haut'); }
/* ── volume d'arrêt ── */
{ const e = dernier(det(plus(base('bas'), { o: 94, h: 94.5, l: 92.5, c: 93.8, v: 170 })), 'volume_arret_bas'); v(e && e.sens === 1 && e.vr === 1.7, 'volume d’arrêt en bas : baissière, VR 1,7, clôture dans la moitié haute → les acheteurs absorbent');
  const h = dernier(det(plus(base('haut'), { o: 106, h: 107.5, l: 105.5, c: 106.2, v: 170 })), 'volume_arret_haut'); v(h && h.sens === -1, 'volume d’arrêt en haut (miroir) : les vendeurs absorbent');
  const c = det(plus(base('bas'), { o: 94, h: 94.3, l: 90, c: 92.3, v: 300 })); v(!dernier(c, 'volume_arret_bas') && !!dernier(c, 'climax_vente'), 'si les critères du climax sont remplis, l’étiquette climax l’emporte'); }
/* ── absence de demande / d'offre ── */
{ const B = plus(base('haut'), { o: 106, h: 107.2, l: 106.2, c: 107, v: 60 }), e = dernier(det(B), 'absence_demande');
  v(e && e.qualite === 'a_confirmer' && e.sens === -1, 'absence de demande en zone haute : à confirmer tant que la bougie suivante manque');
  v(dernier(det(plus(B, { o: 107, h: 107, l: 105.5, c: 106, v: 100 })), 'absence_demande').qualite === 'confirme', 'absence de demande confirmée : la suivante clôture sous son bas');
  v(!dernier(det(plus(B, { o: 107, h: 108, l: 107, c: 107.9, v: 100 })), 'absence_demande'), 'absence de demande infirmée : la suivante monte → retirée');
  v(!dernier(det(plus(base('haut'), { o: 106, h: 107.2, l: 106.2, c: 107, v: 130 })), 'absence_demande'), 'volume pas inférieur aux deux précédentes : pas d’absence de demande'); }
{ const B = plus(base('bas'), { o: 94, h: 94.2, l: 93.2, c: 93.4, v: 60 }), e = dernier(det(B), 'absence_offre');
  v(e && e.qualite === 'a_confirmer' && e.sens === 1, 'absence d’offre en zone basse : à confirmer');
  v(dernier(det(plus(B, { o: 93.4, h: 95.5, l: 93.4, c: 95, v: 100 })), 'absence_offre').qualite === 'confirme', 'absence d’offre confirmée : la suivante clôture au-dessus de son haut');
  v(!dernier(det(plus(B, { o: 93.4, h: 93.5, l: 92, c: 92.2, v: 100 })), 'absence_offre'), 'absence d’offre infirmée → retirée'); }
/* ── effort sans résultat ── */
{ const h = dernier(det(plus(base('haut'), { o: 106, h: 107, l: 105.7, c: 106.5, v: 200 })), 'effort_haut'); v(h && h.sens === -1 && h.vr === 2, 'effort sans résultat près d’un plus haut : baissier');
  const b = dernier(det(plus(base('bas'), { o: 94, h: 94.3, l: 93, c: 93.5, v: 200 })), 'effort_bas'); v(b && b.sens === 1, 'effort sans résultat près d’un plus bas : haussier');
  v(!['effort_haut', 'effort_bas'].some(c => dernier(det(plus(base('haut'), { o: 100, h: 100.6, l: 99.4, c: 100.1, v: 200 })), c)), 'effort au milieu de la plage : non affiché'); }
/* ── rien de spécial ── */
{ const r = det(plus(base('haut'), { o: 106, h: 107, l: 105, c: 106, v: 105 })); v(r.ok && r.evenements.length === 0, 'bougie ordinaire : aucun signal'); }
/* ── volume non fiable ── */
{ const sans = base().map(b => ({ ...b, v: 0 })), r = det(sans); v(!r.ok && !r.disponible && /non disponible/.test(r.raison) && r.evenements.length === 0, 'volume absent : « non disponible », aucun événement');
  const partiel = base().map((b, i) => (i % 4 === 0 ? { ...b, v: 0 } : b)); v(!volumeFiable(partiel).fiable && /25 %/.test(volumeFiable(partiel).raison), 'plus de 5 % de bougies sans volume : volume non fiable (25 % annoncé)');
  v(!detecterVsa(base(), { actifAvecVolume: false }).ok && /pas de volume fiable/.test(detecterVsa(base(), { actifAvecVolume: false }).raison), 'actif sans volume fiable (indice) : « non disponible »');
  v(!det(base().slice(0, 12)).ok, 'trop peu de bougies : non disponible'); }
/* ── rareté sur 500 bougies synthétiques ordinaires + quelques signaux ── */
{ let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, B = []; let c = 100;
  for (let i = 0; i < 500; i++) { const o = c; c = o + (rnd() - 0.5) * 2; const h = Math.max(o, c) + rnd() * 0.6, l = Math.min(o, c) - rnd() * 0.6; B.push({ t: T0 + i * H4, o, h, l, c, v: 100 + rnd() * 40 }); }
  const r = det(B), R = raretes(r.evenements, 500); v(R.ok && CODES_VSA.every(k => R.parts[k] < 0.05), 'rareté : chaque signal sous 5 % des bougies (' + JSON.stringify(R.nombres) + ')');
  v(marqueursRecents(r.evenements, 500).every(e => e.i >= 470), 'marqueurs : seulement les 30 dernières bougies'); }
/* ── verdict d'un scénario ── */
{ const B = plus(base('bas'), { o: 94, h: 94.5, l: 92.5, c: 93.8, v: 170 }), r = det(B), a = atrSerie(B)[40];
  const zone = { bas: 92, haut: 94 };
  v(verdictVsa(r, { dir: 1, zone, prix: 93.8, atr: a }).verdict === 'confirme', 'verdict haussier avec volume d’arrêt dans la zone : confirme');
  v(verdictVsa(r, { dir: -1, zone, prix: 93.8, atr: a }).verdict === 'gene', 'même signal pour un scénario baissier : gêne');
  v(verdictVsa(r, { dir: 1, zone: { bas: 130, haut: 131 }, prix: 131, atr: a }).verdict === 'neutre', 'signal loin de la zone (plus de 1 ATR) : neutre');
  v(/VSA : volume d’arrêt/.test(verdictVsa(r, { dir: 1, zone, prix: 93.8, atr: a }).texte) && /×1,7/.test(verdictVsa(r, { dir: 1, zone, prix: 93.8, atr: a }).texte), 'la phrase du verdict contient les chiffres (volume ×1,7)');
  const deux = det(plus(base('bas'), { o: 94, h: 94.5, l: 92.5, c: 93.8, v: 170 }, { o: 93.8, h: 94, l: 92.9, c: 93.0, v: 60 })); // arrêt haussier puis absence d'offre haussière : même sens
  v(verdictVsa(deux, { dir: 1, zone, prix: 93, atr: a }).verdict === 'confirme', 'deux signaux dans le même sens : confirme');
  v(verdictVsa({ ok: false, raison: 'VSA non disponible : volume' }, { dir: 1 }).verdict === 'nd', 'sans volume : verdict « non disponible »'); }
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
