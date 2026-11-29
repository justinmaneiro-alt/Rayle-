/* ═════════════ BLOC 3 · VSA (analyse volume / amplitude / clôture) — fonctions pures, testées ═════════════
   Entrée : bougies closes d'UNE unité. Sortie : événements (type, actif, unité, bougie, prix, qualité, explication courte en français).
   Les 5 signaux : climax, volume d'arrêt, absence de demande, absence d'offre, effort sans résultat ; haussiers : climax de vente, volume d'arrêt en bas, absence d'offre, effort sans résultat au support ;
   baissiers : leurs miroirs. Un seul signal par bougie (priorité : climax > volume d'arrêt > effort > absence). Aucun volume fiable : « non disponible », jamais une valeur inventée.
   Calcul À LA CLÔTURE d'une bougie seulement (jamais au tick). Seuils : cerveau-config.js. */
import { CERVEAU } from './cerveau-config.js';
import { atrSerie, relatifs, positionCloture, plusHaut, plusBas, volumeFiable, fr } from './cerveau-base.js';

const V = CERVEAU.vsa, TIERS = V.climax.tiers;
const NOMS = Object.freeze({
  climax_vente: 'Climax de vente', climax_achat: 'Climax d’achat', volume_arret_bas: 'Volume d’arrêt (en bas)', volume_arret_haut: 'Volume d’arrêt (en haut)',
  absence_demande: 'Absence de demande', absence_offre: 'Absence d’offre', effort_haut: 'Effort sans résultat (en haut)', effort_bas: 'Effort sans résultat (en bas)'
});
const COURT = Object.freeze({ climax_vente: 'CV', climax_achat: 'CA', volume_arret_bas: 'VA', volume_arret_haut: 'VA', absence_demande: 'AD', absence_offre: 'AO', effort_haut: 'EF', effort_bas: 'EF' });
export const CODES_VSA = Object.freeze(Object.keys(NOMS));
export const SENS_VSA = Object.freeze({ climax_vente: 1, volume_arret_bas: 1, absence_offre: 1, effort_bas: 1, climax_achat: -1, volume_arret_haut: -1, absence_demande: -1, effort_haut: -1 });

/* contexte : { actif, unite, volume: { fiable, raison }, premium(prix) → bool, discount(prix) → bool } ; premium / discount viennent de l'ICT (facultatifs) */
export function detecterVsa(B, { actif = null, unite = null, actifAvecVolume = true, premium = null, discount = null } = {}) {
  const vf = volumeFiable(B, { actifAvecVolume });
  if (!vf.fiable) return { ok: false, disponible: false, raison: 'VSA non disponible : ' + vf.raison, evenements: [] };
  const n = B.length, k = CERVEAU.base.moyenne;
  if (n < k + 3) return { ok: false, disponible: false, raison: 'VSA non disponible : trop peu de bougies (' + n + ')', evenements: [] };
  const A = atrSerie(B), { VR, SR } = relatifs(B), E = [];
  for (let i = k; i < n; i++) {
    const b = B[i], a = A[i], vr = VR[i], sr = SR[i]; if (!a || vr == null || sr == null) continue;
    const p = positionCloture(b), bais = b.c < b.o, haus = b.c > b.o;
    let code = null, qualite = '', texte = '';
    const hi20 = plusHaut(B, i, V.fenetreExtreme), lo20 = plusBas(B, i, V.fenetreExtreme), hi10 = plusHaut(B, i, V.arret.fenetre), lo10 = plusBas(B, i, V.arret.fenetre);
    const ctxVol = () => `volume ×${fr(vr)}, amplitude ×${fr(sr)}`;   // formaté seulement quand un signal est trouvé (le formatage des nombres est le plus lent)
    if (bais && b.l <= lo20 && vr >= V.climax.vr && sr >= V.climax.sr) {
      code = 'climax_vente'; if (p > TIERS) { qualite = 'confirme'; texte = `${ctxVol()}, clôture hors du tiers bas : fin possible de la baisse.`; } else { qualite = 'potentiel'; texte = `${ctxVol()}, clôture à l’extrême : climax potentiel, confirmé si la bougie suivante ne refait pas de plus bas.`; }
    } else if (haus && b.h >= hi20 && vr >= V.climax.vr && sr >= V.climax.sr) {
      code = 'climax_achat'; if (p < 1 - TIERS) { qualite = 'confirme'; texte = `${ctxVol()}, clôture hors du tiers haut : fin possible de la hausse.`; } else { qualite = 'potentiel'; texte = `${ctxVol()}, clôture à l’extrême : climax potentiel, confirmé si la bougie suivante ne refait pas de plus haut.`; }
    } else if (bais && b.l <= lo10 && vr >= V.arret.vr && p >= V.arret.moitie) { code = 'volume_arret_bas'; qualite = 'confirme'; texte = `${ctxVol()}, bougie baissière qui clôture dans sa moitié haute au plus bas des ${V.arret.fenetre} dernières : les acheteurs absorbent.`; }
    else if (haus && b.h >= hi10 && vr >= V.arret.vr && p <= 1 - V.arret.moitie) { code = 'volume_arret_haut'; qualite = 'confirme'; texte = `${ctxVol()}, bougie haussière qui clôture dans sa moitié basse au plus haut des ${V.arret.fenetre} dernières : les vendeurs absorbent.`; }
    else if (vr >= V.effort.vr && sr <= V.effort.sr && b.h >= hi20 - V.effort.zoneAtr * a) { code = 'effort_haut'; qualite = 'confirme'; texte = `${ctxVol()} près d’un plus haut : beaucoup d’effort pour peu de résultat, les vendeurs absorbent.`; }
    else if (vr >= V.effort.vr && sr <= V.effort.sr && b.l <= lo20 + V.effort.zoneAtr * a) { code = 'effort_bas'; qualite = 'confirme'; texte = `${ctxVol()} près d’un plus bas : beaucoup d’effort pour peu de résultat, les acheteurs absorbent.`; }
    else if (i >= 2 && b.c > B[i - 1].c && sr <= V.absence.sr && b.v < B[i - 1].v && b.v < B[i - 2].v && (b.h >= hi20 - V.absence.zoneAtr * a || (premium && premium(b.c)))) {
      code = 'absence_demande'; qualite = 'a_confirmer'; texte = `hausse sur faible volume (×${fr(vr)}) et petite amplitude (×${fr(sr)}) en zone haute : la hausse n’est pas soutenue.`;
    } else if (i >= 2 && b.c < B[i - 1].c && sr <= V.absence.sr && b.v < B[i - 1].v && b.v < B[i - 2].v && (b.l <= lo20 + V.absence.zoneAtr * a || (discount && discount(b.c)))) {
      code = 'absence_offre'; qualite = 'a_confirmer'; texte = `baisse sur faible volume (×${fr(vr)}) et petite amplitude (×${fr(sr)}) en zone basse : la baisse n’est pas soutenue.`;
    }
    if (!code) continue;
    /* confirmation par la bougie suivante (si elle existe déjà) */
    const s = B[i + 1];
    if (code === 'climax_vente' && qualite === 'potentiel' && s) qualite = s.l >= b.l ? 'confirme' : 'non_confirme';
    if (code === 'climax_achat' && qualite === 'potentiel' && s) qualite = s.h <= b.h ? 'confirme' : 'non_confirme';
    if (code === 'absence_demande' && s) qualite = s.c < b.l ? 'confirme' : 'non_confirme';
    if (code === 'absence_offre' && s) qualite = s.c > b.h ? 'confirme' : 'non_confirme';
    if (qualite === 'non_confirme') continue;   // un signal infirmé par la bougie suivante n'est ni affiché ni compté
    E.push({ bloc: 'vsa', code, nom: NOMS[code], court: COURT[code], sens: SENS_VSA[code], i, t: b.t, prix: b.c, bas: b.l, haut: b.h, qualite, vr: Math.round(vr * 100) / 100, sr: Math.round(sr * 100) / 100, texte: `${NOMS[code]} : ${texte}`, actif, unite });
  }
  return { ok: true, disponible: true, raison: null, evenements: E, n };
}

/* fréquence de chaque type de signal sur les `n` dernières bougies (contrôle de rareté : moins de 5 %) */
export function raretes(E, n) {
  const R = {}; for (const c of CODES_VSA) R[c] = 0; for (const e of E) R[e.code]++;
  const part = {}; for (const c of CODES_VSA) part[c] = n ? R[c] / n : 0;
  return { nombres: R, parts: part, ok: CODES_VSA.every(c => part[c] < V.rareteMax) };
}

/* seuls les signaux des 30 dernières bougies portent un marqueur à l'écran */
export const marqueursRecents = (E, n) => E.filter(e => e.i >= n - V.marqueursRecents);

/* verdict d'un scénario : signaux des 10 dernières bougies à 1 ATR ou moins de la zone d'entrée ou du prix ; dans le sens → confirme, opposé → gêne, les deux ou aucun → neutre */
export function verdictVsa(res, { dir, zone = null, prix = null, atr = null, n = null } = {}) {
  if (!res || !res.ok) return { bloc: 'vsa', verdict: 'nd', texte: (res && res.raison) || 'VSA non disponible' };
  const nn = n ?? res.n, a = atr || 0, D = V.verdict.distanceAtr * a, E = res.evenements.filter(e => e.i >= nn - V.verdict.fenetre);
  const proches = E.filter(e => (zone ? e.haut >= zone.bas - D && e.bas <= zone.haut + D : false) || (Number.isFinite(prix) ? e.haut >= prix - D && e.bas <= prix + D : false));
  const pour = proches.filter(e => e.sens === dir), contre = proches.filter(e => e.sens === -dir), age = e => nn - 1 - e.i;
  const dit = e => `${e.nom.toLowerCase()} ${age(e) === 0 ? 'sur la dernière bougie' : 'il y a ' + age(e) + ' bougie' + (age(e) > 1 ? 's' : '')} (volume ×${fr(e.vr)})`;
  if (pour.length && !contre.length) return { bloc: 'vsa', verdict: 'confirme', texte: 'VSA : ' + dit(pour[pour.length - 1]) + ' dans le sens du scénario', evenements: pour };
  if (contre.length && !pour.length) return { bloc: 'vsa', verdict: 'gene', texte: 'VSA : ' + dit(contre[contre.length - 1]) + ' à contre-sens du scénario', evenements: contre };
  if (pour.length && contre.length) return { bloc: 'vsa', verdict: 'neutre', texte: 'VSA : signaux dans les deux sens près de la zone (' + pour.length + ' pour, ' + contre.length + ' contre)', evenements: [...pour, ...contre] };
  return { bloc: 'vsa', verdict: 'neutre', texte: 'VSA : aucun signal récent près de la zone', evenements: [] };
}
