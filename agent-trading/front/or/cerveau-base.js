/* ═════════════ SOCLE COMMUN DES DÉTECTEURS DU CERVEAU MARCHÉ (pur, testé) ═════════════
   ATR, volume relatif, amplitude relative, volume fiable. Bougies : { t, o, h, l, c, v } rangées de la plus ancienne à la plus récente, TOUTES closes.
   Tout se calcule sur les bougies d'UNE seule unité. */
import { CERVEAU } from './cerveau-config.js';

/* ATR de Wilder ; tableau de même longueur que les bougies (null tant que la période n'est pas atteinte) */
export function atrSerie(B, periode = CERVEAU.base.atr) {
  const n = B.length, A = new Array(n).fill(null); if (n < periode + 1) return A;
  const tr = i => Math.max(B[i].h - B[i].l, Math.abs(B[i].h - B[i - 1].c), Math.abs(B[i].l - B[i - 1].c));
  let s = 0; for (let i = 1; i <= periode; i++) s += tr(i);
  A[periode] = s / periode; for (let i = periode + 1; i < n; i++) A[i] = (A[i - 1] * (periode - 1) + tr(i)) / periode;
  return A;
}
/* moyenne des `k` valeurs qui PRÉCÈDENT l'indice i (la bougie lue est exclue) ; null s'il en manque */
export function moyennePrecedente(X, i, k = CERVEAU.base.moyenne) {
  if (i < k) return null; let s = 0; for (let j = i - k; j < i; j++) { if (!Number.isFinite(X[j])) return null; s += X[j]; } return s / k;
}
/* VR et SR de chaque bougie (null quand l'historique manque, ou quand le volume est inconnu pour VR) */
export function relatifs(B, k = CERVEAU.base.moyenne) {
  const V = B.map(b => (Number.isFinite(b.v) ? b.v : NaN)), R = B.map(b => b.h - b.l), VR = new Array(B.length).fill(null), SR = new Array(B.length).fill(null);
  for (let i = k; i < B.length; i++) { const mv = moyennePrecedente(V, i, k), mr = moyennePrecedente(R, i, k); if (mv > 0 && Number.isFinite(V[i])) VR[i] = V[i] / mv; if (mr > 0) SR[i] = R[i] / mr; }
  return { VR, SR };
}
/* position de la clôture dans la bougie : 0 = au plus bas, 1 = au plus haut (0,5 pour une bougie plate) */
export const positionCloture = b => (b.h > b.l ? (b.c - b.l) / (b.h - b.l) : 0.5);
export const plusHaut = (B, i, k) => { let m = -Infinity; for (let j = Math.max(0, i - k + 1); j <= i; j++) if (B[j].h > m) m = B[j].h; return m; };
export const plusBas = (B, i, k) => { let m = Infinity; for (let j = Math.max(0, i - k + 1); j <= i; j++) if (B[j].l < m) m = B[j].l; return m; };

/* Le volume de cette unité est-il fiable ? Au moins 95 % des 200 dernières bougies ont un volume > 0 (sinon VSA et zones de valeur = « non disponible »). */
export function volumeFiable(B, { actifAvecVolume = true } = {}) {
  const C = CERVEAU.base.volumeFiable;
  if (!actifAvecVolume) return { fiable: false, raison: 'cet actif n’a pas de volume fiable (indice ou source sans volume réel)', part: 0 };
  const fin = B.slice(-C.fenetre); if (fin.length < 40) return { fiable: false, raison: 'trop peu de bougies pour juger le volume', part: 0 };
  const avec = fin.filter(b => Number.isFinite(b.v) && b.v > 0).length, part = avec / fin.length;
  return part >= C.partMinAvecVolume ? { fiable: true, raison: null, part } : { fiable: false, raison: `volume absent sur ${Math.round((1 - part) * 100)} % des ${fin.length} dernières bougies de cette unité`, part };
}
/* centile (interpolation linéaire) d'un tableau de nombres */
export function centile(X, q) {
  const S = [...X].filter(Number.isFinite).sort((a, b) => a - b); if (!S.length) return NaN;
  const p = (S.length - 1) * q, i = Math.floor(p), f = p - i; return i + 1 < S.length ? S[i] * (1 - f) + S[i + 1] * f : S[i];
}
export const arrondi = (x, d = 2) => (Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : null);
export const fr = (x, d = 1) => (Number.isFinite(x) ? Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[  ]/g, ' ') : '—');
