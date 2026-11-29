/* ═════════════ BLOC 2 · WYCKOFF (accumulation / distribution) — fonctions pures, testées ═════════════
   Entrée : bougies closes d'UNE unité. Sortie : au plus deux ranges (l'actif et le dernier archivé), chacun avec ses bornes, son contexte (« probable » : jamais certain), sa phase A à E et ses événements :
   SC / BC, AR, ST, Spring / UT / UTAD, Test, SOS / SOW, LPS / LPSY. PS / PSY et BU ne sont pas détectés automatiquement (la spécification ne donne pas de règle chiffrée).
   Sans volume fiable : range, spring et UT sont détectés sur le prix seul (étiquette « sans volume ») ; les qualificatifs de volume sont ignorés ; SC / BC (qui sont des climax VSA) sont alors absents.
   Seuils : cerveau-config.js. Calcul à la clôture de bougie seulement. */
import { CERVEAU } from './cerveau-config.js';
import { atrSerie, relatifs, volumeFiable, centile, fr } from './cerveau-base.js';

const W = CERVEAU.wyckoff, R = W.range;

const NOM = Object.freeze({
  SC: 'SC (climax de vente)', BC: 'BC (climax d’achat)', AR: 'AR (rebond / réaction automatique)', ST: 'ST (test secondaire)', Spring: 'Spring', Test: 'Test du spring', UT: 'UT (upthrust)', UTAD: 'UTAD',
  TestUT: 'Test de l’upthrust', SOS: 'SOS (signe de force)', SOW: 'SOW (signe de faiblesse)', LPS: 'LPS (dernier point d’appui)', LPSY: 'LPSY'
});
export const nomWyckoff = code => NOM[code] || code;
export const CODES_WYCKOFF = Object.freeze(Object.keys(NOM));
const LIBELLE_CONTEXTE = Object.freeze({ accumulation: 'Accumulation probable', reaccumulation: 'Ré-accumulation probable', distribution: 'Distribution probable', redistribution: 'Re-distribution probable', indetermine: 'Range indéterminé' });

/* un range valide sur [s, e] ? bornes = 95e centile des plus hauts et 5e centile des plus bas */
function evaluerFenetre(B, A, s, e) {
  const L = e - s + 1, atr = A[e]; if (L < R.minBougies || !atr) return null;
  const hautes = [], basses = [];
  const ec = e - R.finDedans;   // les bornes sont tirées du CŒUR de la fenêtre (sans les 5 dernières bougies) : une cassure toute récente ne déplace pas les bornes
  for (let i = s; i <= ec; i++) { hautes.push(B[i].h); basses.push(B[i].l); }
  const H = centile(hautes, R.centileHaut), Lo = centile(basses, R.centileBas), h = H - Lo, hAtr = h / atr;
  if (!(hAtr >= R.hauteurMinAtr && hAtr <= R.hauteurMaxAtr)) return null;
  let dedans = 0; for (let i = s; i <= e; i++) if (B[i].c >= Lo && B[i].c <= H) dedans++;
  if (dedans / L < R.partDansRange) return null;
  for (let i = s; i < s + R.debutDedans; i++) if (B[i].c < Lo || B[i].c > H) return null;
  for (let i = e - R.finDedans + 1; i <= e; i++) if (B[i].c < Lo || B[i].c > H) return null;
  const touches = (val, cle) => { let n = 0, prec = false; for (let i = s; i <= ec; i++) { const t = Math.abs(B[i][cle] - val) <= R.toucheAtr * atr; if (t && !prec) n++; prec = t; } return n; };
  if (touches(H, 'h') < R.touchesMin || touches(Lo, 'l') < R.touchesMin) return null;
  return { s, e, H, Lo, h, hAtr, atr, L };
}
/* la plus longue fenêtre valide qui finit en e (pas de 3 bougies, puis affinée) */
function trouverFenetre(B, A, e) {
  if (e + 1 < R.minBougies) return null; const a = A[e]; if (!a) return null;
  let mn = Infinity, mx = -Infinity; for (let i = e - R.minBougies + 1; i <= e; i++) { if (B[i].l < mn) mn = B[i].l; if (B[i].h > mx) mx = B[i].h; }
  if ((mx - mn) > (R.hauteurMaxAtr + 2) * a) return null;   // pré-filtre : les 15 dernières bougies dépassent déjà la hauteur maximale
  const Lmax = Math.min(R.maxBougies, e + 1);
  for (let L = Lmax; L >= R.minBougies; L -= 3) {
    const w = evaluerFenetre(B, A, e - L + 1, e); if (!w) continue;
    for (let L2 = Math.min(Lmax, L + 2); L2 > L; L2--) { const w2 = evaluerFenetre(B, A, e - L2 + 1, e); if (w2) return w2; }
    return w;
  }
  return null;
}

export function detecterWyckoff(B, { actif = null, unite = null, actifAvecVolume = true, vsa = null } = {}) {
  const n = B.length, vf = volumeFiable(B, { actifAvecVolume }), sansVolume = !vf.fiable;
  if (n < R.minBougies + 20) return { ok: false, disponible: false, raison: 'Wyckoff non disponible : trop peu de bougies (' + n + ')', ranges: [], n };
  const A = atrSerie(B), { VR, SR } = relatifs(B), trouves = [];
  let e = n - 1; while (e >= R.minBougies + 14 && trouves.length < 2 && e > n - 1 - W.balayageMax) { const w = trouverFenetre(B, A, e); if (w) { trouves.push(w); e = w.s - 1; } else e--; }
  const climax = (vsa && vsa.evenements) || [];
  const ranges = trouves.map((w, idx) => construireRange(B, A, VR, SR, w, { sansVolume, climax, n, idx, actif, unite }));
  /* le range le plus récent est « actif » s'il n'est pas sorti (phase E) et si sa fenêtre est récente ; les autres sont archivés */
  ranges.forEach((r, idx) => { r.actif = idx === 0 && r.phase !== 'E' && (n - 1 - r.iFin) <= W.actifMaxApres; r.id = (r.actif ? 'actif' : 'archive') + '|' + r.tDebut; });
  const out = []; let aA = false; for (const r of ranges) { if (r.actif) { if (aA) continue; aA = true; out.push(r); } else if (!out.some(x => !x.actif)) out.push(r); }
  return { ok: true, disponible: true, sansVolume, raison: sansVolume ? 'sans volume fiable : ' + vf.raison : null, ranges: out, n };
}

function construireRange(B, A, VR, SR, w, { sansVolume, climax, n, actif, unite }) {
  const { e, H, Lo, h, atr } = w, s1 = w.s, mid = (H + Lo) / 2, vol = i => (sansVolume ? null : VR[i]), EV = [];
  const ajoute = (code, i, prix, qualite, texte) => { EV.push({ bloc: 'wyckoff', code, nom: NOM[code], court: code === 'TestUT' ? 'Test' : code, i, t: B[i].t, prix, qualite, texte: `${NOM[code]} : ${texte}`, actif, unite }); return EV[EV.length - 1]; };
  const aS = i => A[i] || atr;
  /* contexte d'abord (le nom UT / UTAD en dépend) */
  const recul = Math.min(W.contexte.bougies, s1 - 1); let mv = 0; if (recul >= W.contexte.minBougies) mv = (B[s1 - 1].c - B[s1 - 1 - recul].c) / (A[s1] || atr);
  const montee = mv >= W.contexte.mouvementAtr, baisse = mv <= -W.contexte.mouvementAtr;
  /* une tendance précède : son extrême (le climax) est le vrai début du range, pas le passage de la tendance à travers les bornes */
  let s = s1; if (montee || baisse) { const fin = Math.min(e, s1 + R.debutTendance); for (let i = s1; i <= fin; i++) if (baisse ? B[i].l < B[s].l : B[i].h > B[s].h) s = i; }
  /* SC / BC puis AR et ST (climax VSA au début du range ou juste avant) */
  const dansDebut = c => c.i >= s - W.climaxAvant && c.i <= s + W.climaxApres;
  const sc = climax.find(c => c.code === 'climax_vente' && dansDebut(c)), bc = climax.find(c => c.code === 'climax_achat' && dansDebut(c));
  let AR = null, ST = null;
  if (sc && !sansVolume) {
    ajoute('SC', sc.i, B[sc.i].l, sc.qualite, `climax de vente (volume ×${fr(sc.vr)}) au début du range : fin possible de la baisse.`);
    let m = -Infinity, ia = -1; for (let i = sc.i + 1; i <= Math.min(n - 1, sc.i + W.arAbsent); i++) if (B[i].h > m) { m = B[i].h; ia = i; }
    if (ia > sc.i) { AR = ia; ajoute('AR', ia, B[ia].h, '', 'rebond automatique après le climax : il fixe le haut du range.'); }
    if (AR != null) for (let j = AR + 1; j < n; j++) if (B[j].l <= B[sc.i].l + W.test.distanceAtr * aS(j) && B[j].c >= B[sc.i].l && (VR[j] == null || VR[j] < sc.vr)) { ST = j; ajoute('ST', j, B[j].l, '', 'retour près du plus bas du climax avec moins de volume : l’offre s’épuise.'); break; }
  } else if (bc && !sansVolume) {
    ajoute('BC', bc.i, B[bc.i].h, bc.qualite, `climax d’achat (volume ×${fr(bc.vr)}) au début du range : fin possible de la hausse.`);
    let m = Infinity, ia = -1; for (let i = bc.i + 1; i <= Math.min(n - 1, bc.i + W.arAbsent); i++) if (B[i].l < m) { m = B[i].l; ia = i; }
    if (ia > bc.i) { AR = ia; ajoute('AR', ia, B[ia].l, '', 'réaction automatique après le climax : elle fixe le bas du range.'); }
    if (AR != null) for (let j = AR + 1; j < n; j++) if (B[j].h >= B[bc.i].h - W.test.distanceAtr * aS(j) && B[j].c <= B[bc.i].h && (VR[j] == null || VR[j] < bc.vr)) { ST = j; ajoute('ST', j, B[j].h, '', 'retour près du plus haut du climax avec moins de volume : la demande s’épuise.'); break; }
  }
  /* les événements ne sont lus que pendant la vie du range : jusqu'à la première clôture sortie de plus d'une hauteur (ensuite, c'est la tendance, pas le range) */
  let lim = n - 1; for (let k = e + 1; k < n; k++) if (B[k].c > H + W.sortieHauteurs * h || B[k].c < Lo - W.sortieHauteurs * h) { lim = k; break; }
  /* Spring (+ test) et UT / UTAD (+ test) */
  const sp = W.spring; let i = s + R.evenementsApres;
  const test = (sens, pointe, iReint, vrPointe) => {   // sens +1 : test du spring ; −1 : test de l'UT
    for (let j = iReint + 1; j <= Math.min(lim, iReint + W.test.fenetre); j++) {
      const proche = sens > 0 ? B[j].l <= pointe + W.test.distanceAtr * aS(j) && B[j].c >= pointe : B[j].h >= pointe - W.test.distanceAtr * aS(j) && B[j].c <= pointe;
      if (proche && (sansVolume || vrPointe == null || (VR[j] != null && VR[j] < vrPointe))) return j;
    } return -1;
  };
  const springs = [], uts = [];
  while (i <= lim) {
    const a = aS(i);
    if (B[i].l < Lo - sp.depassementAtr * a) {
      let r = -1; for (let j = i; j <= Math.min(n - 1, i + sp.reintegration); j++) if (B[j].c >= Lo && B[j].c <= H) { r = j; break; }
      if (r >= 0) { const vr = vol(i), q = sansVolume ? 'sans volume' : vr <= sp.vrPropre ? 'propre' : vr > sp.vrAConfirmer ? 'a_confirmer' : 'standard';
        const ev = ajoute('Spring', i, B[i].l, q, `passage sous le bas du range (${fr(Lo, 2)}) puis réintégration${sansVolume ? ' (prix seul, sans volume)' : ` avec un volume ×${fr(vr)} : ${q === 'propre' ? 'spring propre' : q === 'a_confirmer' ? 'spring à confirmer' : 'spring à surveiller'}`}.`);
        const t = test(1, B[i].l, r, vr); let evT = null; if (t >= 0) evT = ajoute('Test', t, B[t].l, '', 'retour près du plus bas du spring sans clôture dessous' + (sansVolume ? '.' : ', avec moins de volume : l’offre est tarie.'));
        springs.push({ ev, test: evT, i, r }); i = Math.max(r + 1, i + W.delaiEntreEvenements); continue; }
    }
    i++;
  }
  i = s + R.evenementsApres;
  while (i <= lim) {
    const a = aS(i);
    if (B[i].h > H + sp.depassementAtr * a) {
      let r = -1; for (let j = i; j <= Math.min(n - 1, i + sp.reintegration); j++) if (B[j].c <= H && B[j].c >= Lo) { r = j; break; }
      if (r >= 0) { const vr = vol(i), q = sansVolume ? 'sans volume' : vr <= sp.vrPropre ? 'propre' : vr > sp.vrAConfirmer ? 'a_confirmer' : 'standard', distrib = montee;
        const code = distrib ? 'UTAD' : 'UT', ev = ajoute(code, i, B[i].h, q, `passage au-dessus du haut du range (${fr(H, 2)}) puis réintégration${sansVolume ? ' (prix seul, sans volume)' : ` avec un volume ×${fr(vr)}`}.`);
        const t = test(-1, B[i].h, r, vr); let evT = null; if (t >= 0) evT = ajoute('TestUT', t, B[t].h, '', 'retour près du plus haut de l’upthrust sans clôture au-dessus' + (sansVolume ? '.' : ', avec moins de volume : la demande est tarie.'));
        uts.push({ ev, test: evT, i, r }); i = Math.max(r + 1, i + W.delaiEntreEvenements); continue; }
    }
    i++;
  }
  /* SOS / SOW puis LPS / LPSY */
  const sos = [], sow = []; const ss = W.sos;
  for (let k = s + R.evenementsApres; k <= lim; k++) {
    const ok = SR[k] != null && SR[k] >= ss.sr && (sansVolume || (VR[k] != null && VR[k] >= ss.vr));
    if (ok && B[k].c > H && !uts.some(u => k >= u.i && k <= u.r) && !sos.some(q => k - q.i < W.delaiEntreEvenements)) { const ev = ajoute('SOS', k, B[k].c, sansVolume ? 'sans volume' : '', `clôture au-dessus du haut du range avec une amplitude ×${fr(SR[k])}${sansVolume ? ' (prix seul, sans volume)' : ` et un volume ×${fr(VR[k])}`} : la demande prend le contrôle.`); sos.push(ev); }
    if (ok && B[k].c < Lo && !springs.some(u => k >= u.i && k <= u.r) && !sow.some(q => k - q.i < W.delaiEntreEvenements)) { const ev = ajoute('SOW', k, B[k].c, sansVolume ? 'sans volume' : '', `clôture sous le bas du range avec une amplitude ×${fr(SR[k])}${sansVolume ? ' (prix seul, sans volume)' : ` et un volume ×${fr(VR[k])}`} : l’offre prend le contrôle.`); sow.push(ev); }
  }
  const lps = [], lpsy = [];
  for (const so of sos) { const k = so.i, fin = Math.min(lim, k + W.lps.fenetre);
    for (let j = k + 2; j <= fin; j++) { if (!(B[j].c > B[j].o)) continue; const rep = []; for (let q = k + 1; q < j; q++) rep.push(q);
      const bas = Math.min(...rep.map(q => B[q].l)); if (bas < mid) break; const moy = sansVolume ? null : rep.reduce((x, q) => x + (VR[q] ?? 0), 0) / rep.length;
      if (!sansVolume && !(moy < VR[k])) continue; const iBas = rep.reduce((m, q) => (B[q].l < B[m].l ? q : m), rep[0]);
      lps.push(ajoute('LPS', iBas, B[iBas].l, bas >= H ? 'au-dessus de la borne' : 'dans le range', `repli qui tient ${bas >= H ? 'au-dessus du haut du range' : 'au-dessus du milieu du range'}${sansVolume ? '' : ` sur un volume moyen ×${fr(moy)} inférieur à celui du SOS`}, puis bougie haussière : dernier point d’appui.`)); break; } }
  for (const so of sow) { const k = so.i, fin = Math.min(lim, k + W.lps.fenetre);
    for (let j = k + 2; j <= fin; j++) { if (!(B[j].c < B[j].o)) continue; const rep = []; for (let q = k + 1; q < j; q++) rep.push(q);
      const haut = Math.max(...rep.map(q => B[q].h)); if (haut > mid) break; const moy = sansVolume ? null : rep.reduce((x, q) => x + (VR[q] ?? 0), 0) / rep.length;
      if (!sansVolume && !(moy < VR[k])) continue; const iHaut = rep.reduce((m, q) => (B[q].h > B[m].h ? q : m), rep[0]);
      lpsy.push(ajoute('LPSY', iHaut, B[iHaut].h, haut <= Lo ? 'sous la borne' : 'dans le range', `rebond qui reste ${haut <= Lo ? 'sous le bas du range' : 'sous le milieu du range'}${sansVolume ? '' : ` sur un volume moyen ×${fr(moy)} inférieur à celui du SOW`}, puis bougie baissière : dernier point d’offre.`)); break; } }
  /* contexte : nom probable */
  const sortieHaut = B[n - 1].c > H, sortieBas = B[n - 1].c < Lo;
  let contexte = 'indetermine';
  if (montee) contexte = sos.length || sortieHaut ? 'reaccumulation' : 'distribution';
  else if (baisse) contexte = sow.length || sortieBas ? 'redistribution' : 'accumulation';
  /* phase : E sortie de plus d'une hauteur ; D SOS / SOW / LPS / LPSY ; C spring ou UT ; A climax + AR sans ST ; B sinon */
  const der = B[n - 1].c, sorti = der > H + W.sortieHauteurs * h || der < Lo - W.sortieHauteurs * h;
  const phase = sorti ? 'E' : (sos.length || sow.length || lps.length || lpsy.length) ? 'D' : (springs.length || uts.length) ? 'C' : ((sc || bc) && AR != null && ST == null && !sansVolume) ? 'A' : 'B';
  EV.sort((a, b) => a.i - b.i);
  return { s, iDebut: s, iFin: e, tDebut: B[s].t, tFin: B[e].t, borneHaute: H, borneBasse: Lo, hauteur: h, hauteurAtr: Math.round(w.hAtr * 10) / 10, bougies: e - s + 1, contexte, phase, sansVolume,
    libelle: `${LIBELLE_CONTEXTE[contexte]} · Phase ${phase}`, evenements: EV, springs, uts, sos, sow, lps, lpsy, actif: false };
}

/* verdict d'un scénario (dir : +1 haussier, −1 baissier) : événements des 20 dernières bougies, ranges actif et archivé */
export function verdictWyckoff(res, { dir, n = null } = {}) {
  if (!res || !res.ok) return { bloc: 'wyckoff', verdict: 'nd', texte: (res && res.raison) || 'Wyckoff non disponible' };
  const nn = n ?? res.n, F = W.verdict.fenetre, recent = e => e && e.i >= nn - F, age = e => nn - 1 - e.i, plur = a => (a > 1 ? 's' : '');
  const pour = [], contre = [];
  for (const r of res.ranges) {
    const acc = r.contexte === 'accumulation' || r.contexte === 'reaccumulation', dis = r.contexte === 'distribution' || r.contexte === 'redistribution';
    const signes = acc
      ? [...r.springs.filter(q => q.test && recent(q.test)).map(q => ({ e: q.test, t: `${q.ev.qualite === 'propre' ? 'spring propre' : q.ev.qualite === 'a_confirmer' ? 'spring à confirmer' : 'spring'} puis test` })), ...r.sos.filter(recent).map(e => ({ e, t: 'SOS' })), ...r.lps.filter(recent).map(e => ({ e, t: 'LPS' }))]
      : dis ? [...r.uts.filter(q => q.test && recent(q.test)).map(q => ({ e: q.test, t: `${q.ev.code} puis test` })), ...r.sow.filter(recent).map(e => ({ e, t: 'SOW' })), ...r.lpsy.filter(recent).map(e => ({ e, t: 'LPSY' }))] : [];
    if (!signes.length) continue; const s = signes.sort((a, b) => b.e.i - a.e.i)[0], item = { r, s };
    ((acc ? 1 : -1) === dir ? pour : contre).push(item);
  }
  const phrase = it => `${LIBELLE_CONTEXTE[it.r.contexte].toLowerCase()} (phase ${it.r.phase}), ${it.s.t} il y a ${age(it.s.e)} bougie${plur(age(it.s.e))}`;
  if (pour.length && !contre.length) return { bloc: 'wyckoff', verdict: 'confirme', texte: 'Wyckoff : ' + phrase(pour[0]) + (res.sansVolume ? ' (sans volume)' : ''), ranges: pour.map(x => x.r) };
  if (contre.length && !pour.length) return { bloc: 'wyckoff', verdict: 'gene', texte: 'Wyckoff : ' + phrase(contre[0]) + ' à contre-sens du scénario' + (res.sansVolume ? ' (sans volume)' : ''), ranges: contre.map(x => x.r) };
  const r0 = res.ranges[0];
  return { bloc: 'wyckoff', verdict: 'neutre', texte: r0 ? `Wyckoff : ${LIBELLE_CONTEXTE[r0.contexte].toLowerCase()} (phase ${r0.phase}), aucun événement décisif dans les ${F} dernières bougies${res.sansVolume ? ' (sans volume)' : ''}` : 'Wyckoff : aucun range repéré', ranges: [] };
}
