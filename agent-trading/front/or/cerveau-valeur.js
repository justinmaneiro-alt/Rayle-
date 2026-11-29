/* ═════════════ BLOC 4 · ZONES DE VALEUR (théorie des enchères) — fonctions pures, testées ═════════════
   Profil de volume de la JOURNÉE précédente (J-1) et de la SEMAINE précédente (S-1) à partir de bougies M15 (ou plus fines) : POC, VAH, VAL, POC libre.
   Ce sont des niveaux de prix, identiques sur toutes les unités (pas un mélange d'unités). Usage : jauger les CIBLES ; la cible dessinée d'un scénario ICT ne change jamais.
   Découpage : cryptos = jour 00 h → 00 h UTC, semaine lundi → dimanche UTC ; or, pétrole, indices = jour CME 18 h → 17 h heure de New York, semaine dimanche 18 h → vendredi 17 h (New York).
   Sans volume fiable : « non disponible ». Seuils : cerveau-config.js. */
import { CERVEAU } from './cerveau-config.js';
import { fr } from './cerveau-base.js';

const C = CERVEAU.valeur, JOUR = 86400e3;

/* ───── heure de New York (heure d'été comprise) sans bibliothèque : Intl ───── */
const FMT = typeof Intl !== 'undefined' ? new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : null;
function champsNY(t) { const o = {}; for (const p of FMT.formatToParts(new Date(t))) if (p.type !== 'literal') o[p.type] = +p.value; return o; }
const decalageNY = t => { const c = champsNY(t); return Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute, c.second) - Math.floor(t / 1000) * 1000; };
/* instant UTC d'une heure « murale » de New York (année, mois 1-12, jour, heure) */
export function instantNY(y, m, d, h) { let t = Date.UTC(y, m - 1, d, h) - decalageNY(Date.UTC(y, m - 1, d, h)); t = Date.UTC(y, m - 1, d, h) - decalageNY(t); return t; }
const dateNY = t => { const c = champsNY(t); return { y: c.year, m: c.month, d: c.day }; };
const jourPrecedent = ({ y, m, d }) => { const t = new Date(Date.UTC(y, m - 1, d) - JOUR); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
const jourSemaine = ({ y, m, d }) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();   // 0 = dimanche

/* Périodes J-1 et S-1 à l'instant `maintenant`. famille : 'crypto' ou 'cme' (or, pétrole, indices). Chaque période : { debut, fin } (ms, fin exclue). */
export function periodes(maintenant, famille) {
  if (famille === 'crypto') {
    const d = Math.floor(maintenant / JOUR), dow = (d + 3) % 7, lundi = (d - dow) * JOUR;   // le 1er janvier 1970 était un jeudi
    return { famille, j1: { debut: (d - 1) * JOUR, fin: d * JOUR, nom: 'J-1' }, s1: { debut: lundi - 7 * JOUR, fin: lundi, nom: 'S-1' } };
  }
  /* CME : session de la date d (lundi à vendredi) = de 18 h la veille (dimanche pour le lundi) à 17 h le jour d ; semaine = de la session du lundi à celle du vendredi */
  const fin = d => instantNY(d.y, d.m, d.d, 17), debut = d => { const v = jourPrecedent(d); return instantNY(v.y, v.m, v.d, 18); };
  let cur = dateNY(maintenant), j1 = null, s1 = null;
  for (let k = 0; k < 14 && (!j1 || !s1); k++, cur = jourPrecedent(cur)) {
    const dow = jourSemaine(cur); if (dow === 0 || dow === 6) continue;
    if (!j1 && fin(cur) <= maintenant) j1 = { debut: debut(cur), fin: fin(cur), nom: 'J-1' };
    if (!s1 && dow === 5 && fin(cur) <= maintenant) { let lundi = cur; for (let q = 0; q < 4; q++) lundi = jourPrecedent(lundi); s1 = { debut: debut(lundi), fin: fin(cur), nom: 'S-1' }; }
  }
  return { famille, j1, s1 };
}
export const familleDe = id => (['BTC', 'SOL', 'DOGE', 'ETH'].includes(String(id).toUpperCase()) ? 'crypto' : 'cme');

/* Profil de volume : le volume de chaque bougie est réparti uniformément de son bas à son haut dans des tranches de prix. POC = tranche la plus chargée ; zone de valeur : on part du POC et on
   ajoute la tranche voisine (au-dessus ou en dessous) la plus chargée jusqu'à 70 % du volume. */
export function profilVolume(B, { debut = -Infinity, fin = Infinity, duree = 15 * 60e3, tranches = C.tranches, part = C.partVolume } = {}) {
  const S = B.filter(b => b.t >= debut && b.t < fin && Number.isFinite(b.v) && b.v >= 0 && Number.isFinite(b.h) && Number.isFinite(b.l));
  if (S.length < C.minBougies) return null;
  const attendu = (fin - debut) / duree; if (Number.isFinite(attendu) && attendu > 0 && S.length / attendu < C.couvertureMin) return null;   // période trop mal couverte
  let bas = Infinity, haut = -Infinity; for (const b of S) { if (b.l < bas) bas = b.l; if (b.h > haut) haut = b.h; }
  if (!(haut > bas)) return null;
  const pas = (haut - bas) / tranches, V = new Array(tranches).fill(0); let total = 0;
  for (const b of S) {
    total += b.v; if (b.v <= 0) continue;
    if (b.h <= b.l) { V[Math.min(tranches - 1, Math.floor((b.l - bas) / pas))] += b.v; continue; }
    const i0 = Math.min(tranches - 1, Math.floor((b.l - bas) / pas)), i1 = Math.min(tranches - 1, Math.floor((b.h - bas) / pas));
    for (let i = i0; i <= i1; i++) { const a = Math.max(b.l, bas + i * pas), z = Math.min(b.h, bas + (i + 1) * pas); if (z > a) V[i] += b.v * (z - a) / (b.h - b.l); }
  }
  if (!(total > 0)) return null;
  let poc = 0; for (let i = 1; i < tranches; i++) if (V[i] > V[poc]) poc = i;
  let lo = poc, hi = poc, somme = V[poc];
  while (somme < part * total && (lo > 0 || hi < tranches - 1)) {
    const haut2 = hi < tranches - 1 ? V[hi + 1] : -1, bas2 = lo > 0 ? V[lo - 1] : -1;
    if (haut2 >= bas2) { hi++; somme += V[hi]; } else { lo--; somme += V[lo]; }
  }
  return { poc: bas + (poc + 0.5) * pas, vah: bas + (hi + 1) * pas, val: bas + lo * pas, bas, haut, total, bougies: S.length, tranches, part: somme / total, debut, fin, duree };
}

/* Niveaux de valeur à `maintenant` : J-1, S-1, avec POC libre (aucune bougie postérieure à la période ne l'a touché) */
export function niveauxValeur(M15, { maintenant, famille, atr = null, duree = 15 * 60e3 } = {}) {
  const P = periodes(maintenant, famille), out = { famille, j1: null, s1: null, raison: null };
  for (const [cle, p] of [['j1', P.j1], ['s1', P.s1]]) {
    if (!p) continue; const pr = profilVolume(M15, { debut: p.debut, fin: p.fin, duree }); if (!pr) continue;
    const tol = (atr || 0) * C.pocLibreTolerance, apres = M15.filter(b => b.t >= p.fin && b.t + duree <= maintenant);
    out[cle] = { ...pr, nom: p.nom, libre: !apres.some(b => b.h >= pr.poc - tol && b.l <= pr.poc + tol) };
  }
  if (!out.j1 && !out.s1) out.raison = 'Zones de valeur non disponibles : pas assez de bougies de 15 minutes avec volume sur la veille et la semaine précédente';
  return out;
}
export const listeNiveaux = N => { const L = []; for (const k of ['j1', 's1']) { const x = N && N[k]; if (!x) continue; L.push({ cle: k, nom: `POC ${x.nom}`, court: `POC ${x.nom}`, p: x.poc, type: 'POC', libre: x.libre }, { cle: k, nom: `VAH ${x.nom}`, court: `VAH ${x.nom}`, p: x.vah, type: 'VAH', libre: false }, { cle: k, nom: `VAL ${x.nom}`, court: `VAL ${x.nom}`, p: x.val, type: 'VAL', libre: false }); } return L; };

/* verdict d'un scénario (usage : cibles seulement).
   confirme : cible à ≤ 0,3 ATR d'un POC / VAH / VAL, ou POC libre dans le sens du scénario au niveau de la cible ou au-delà ; gêne : un POC entre l'entrée et la cible, dans le premier tiers du trajet. */
export function verdictValeur(N, { dir, entree, cible, atr, prix = null } = {}) {
  if (!N || (!N.j1 && !N.s1)) return { bloc: 'valeur', verdict: 'nd', texte: (N && N.raison) || 'Zones de valeur non disponibles' };
  if (!Number.isFinite(entree) || !Number.isFinite(cible) || !atr) return { bloc: 'valeur', verdict: 'nd', texte: 'Zones de valeur : scénario incomplet' };
  const L = listeNiveaux(N), tol = C.verdict.cibleAtr * atr;
  const proche = L.filter(x => Math.abs(x.p - cible) <= tol).sort((a, b) => Math.abs(a.p - cible) - Math.abs(b.p - cible))[0];
  const libre = L.filter(x => x.type === 'POC' && x.libre && (dir > 0 ? x.p >= cible - tol && x.p <= cible + C.libreAuDela * Math.abs(cible - entree) && (prix == null || x.p > prix) : x.p <= cible + tol && x.p >= cible - C.libreAuDela * Math.abs(cible - entree) && (prix == null || x.p < prix))).sort((a, b) => Math.abs(a.p - cible) - Math.abs(b.p - cible))[0];
  const tiers = entree + (cible - entree) * C.verdict.premierTiers, lo = Math.min(entree, tiers), hi = Math.max(entree, tiers);
  const obstacle = L.filter(x => x.type === 'POC' && x.p > lo && x.p < hi && (dir > 0 ? x.p > entree : x.p < entree)).sort((a, b) => Math.abs(a.p - entree) - Math.abs(b.p - entree))[0];
  const conf = proche || libre;
  if (conf && !obstacle) return { bloc: 'valeur', verdict: 'confirme', texte: proche ? `Zones de valeur : cible à ${fr(Math.abs(proche.p - cible) / atr, 1)} ATR du ${proche.nom} (${fr(proche.p, 1)})` : `Zones de valeur : ${libre.nom} libre (${fr(libre.p, 1)}) au niveau de la cible ou au-delà, comme un aimant`, niveau: proche || libre };
  if (obstacle && !conf) return { bloc: 'valeur', verdict: 'gene', texte: `Zones de valeur : ${obstacle.nom} (${fr(obstacle.p, 1)}) sur le premier tiers du trajet, obstacle proche`, niveau: obstacle };
  if (obstacle && conf) return { bloc: 'valeur', verdict: 'neutre', texte: `Zones de valeur : un obstacle (${obstacle.nom}) et un aimant (${(proche || libre).nom}) sur le trajet`, niveau: obstacle };
  return { bloc: 'valeur', verdict: 'neutre', texte: 'Zones de valeur : aucun niveau de valeur près de la cible ni sur le début du trajet' };
}
