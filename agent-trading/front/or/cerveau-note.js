/* ═════════════ NOTE DES SCÉNARIOS ICT (pur, testé) ═════════════
   Pour chaque scénario ICT (direction, entrée, invalidation, cible, actif, unité), chaque bloc applicable rend un verdict : confirme / neutre / gêne / non disponible, avec une phrase courte qui contient les chiffres.
   FORT = au moins 2 « confirme » et aucun « gêne » ; FAIBLE = plus de « gêne » que de « confirme » ; MOYEN = tous les autres cas (y compris 0 confirme et 0 gêne).
   « non disponible », « non compté » (hors unité) et « non applicable » comptent comme neutres. La note ne filtre jamais, ne masque jamais et ne modifie jamais l'entrée, l'invalidation ou la cible :
   les scénarios renvoyés sont des COPIES enrichies (note, verdicts, rang), leurs prix sont ceux de l'ICT.
   Au plus deux scénarios sont dessinés : le principal (meilleure note ; à note égale, le plus proche du prix) et l'alternatif (le suivant, de préférence de direction opposée) ; les autres restent dans la liste. */
import { CERVEAU } from './cerveau-config.js';

const N = CERVEAU.note;
export const BLOCS = Object.freeze(['cot', 'wyckoff', 'vsa', 'valeur', 'intermarche']);
export const NOM_BLOC = Object.freeze({ cot: 'COT', wyckoff: 'Wyckoff', vsa: 'VSA', valeur: 'Zones de valeur', intermarche: 'Intermarché' });
export const SYMBOLE = Object.freeze({ confirme: '✔', gene: '✖', neutre: '–', nd: '–', nc: '–', na: '–' });
export const ORDRE_NOTE = Object.freeze({ FORT: 3, MOYEN: 2, FAIBLE: 1 });

/* note à partir de la liste des verdicts ({ bloc, verdict }) */
export function noteDe(verdicts) {
  const c = verdicts.filter(v => v.verdict === 'confirme').length, g = verdicts.filter(v => v.verdict === 'gene').length;
  return c >= N.fortMinConfirme && g === 0 ? 'FORT' : g > c ? 'FAIBLE' : 'MOYEN';
}
export const compte = verdicts => ({ confirme: verdicts.filter(v => v.verdict === 'confirme').length, gene: verdicts.filter(v => v.verdict === 'gene').length });

/* phrase « pourquoi » : une phrase qui nomme ce qui porte et ce qui gêne */
export function pourquoi(note, verdicts) {
  const nom = v => NOM_BLOC[v.bloc], pour = verdicts.filter(v => v.verdict === 'confirme').map(nom), contre = verdicts.filter(v => v.verdict === 'gene').map(nom);
  const liste = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0]);
  if (note === 'FORT') return `${liste(pour)} vont dans le sens du scénario et rien ne le gêne.`;
  if (note === 'FAIBLE') return `${liste(contre)} ${contre.length > 1 ? 'vont' : 'va'} à contre-courant${pour.length ? `, malgré ${liste(pour)}` : ''} : scénario à contre-courant d’une partie des indices, pas une interdiction.`;
  if (pour.length || contre.length) return `${pour.length ? liste(pour) + (pour.length > 1 ? ' soutiennent' : ' soutient') : ''}${pour.length && contre.length ? ', mais ' : ''}${contre.length ? liste(contre) + (contre.length > 1 ? ' gênent' : ' gêne') : ''} : lecture partagée.`;
  return 'Aucun bloc ne tranche : lecture neutre.';
}

/* Note un scénario ICT. `verdictsParBloc` : { cot, wyckoff, vsa, valeur, intermarche } (chacun { bloc, verdict, texte }). Renvoie une COPIE : les champs ICT (dir, zone, cible, invalidation…) ne sont pas touchés. */
export function noterScenario(sc, verdictsParBloc) {
  const V = BLOCS.map(b => verdictsParBloc[b] || { bloc: b, verdict: 'nd', texte: NOM_BLOC[b] + ' : non disponible' }), note = noteDe(V);
  return { ...sc, note, pourquoiNote: pourquoi(note, V), verdictsNote: V, comptes: compte(V) };
}

/* distance du scénario au prix (zone d'entrée) pour départager deux notes égales */
const distanceZone = (sc, prix) => (!sc.zone || !Number.isFinite(prix) ? Infinity : prix >= sc.zone.bas && prix <= sc.zone.haut ? 0 : Math.min(Math.abs(prix - sc.zone.bas), Math.abs(prix - sc.zone.haut)));
/* Classe les scénarios notés : principal = meilleure note (à égalité, le plus proche du prix) ; alternatif = le suivant, de préférence de direction opposée.
   Si l'ICT n'en propose qu'un, on n'en invente pas un second. Les autres ne sont pas supprimés : ils restent dans `autres` (détail ou liste), simplement non dessinés.
   Les lettres A / B suivent le rang (A = principal) ; la lettre d'origine de l'ICT est conservée dans `lettreIct`. */
export function classerScenarios(notes, prix) {
  const L = [...notes].sort((a, b) => (ORDRE_NOTE[b.note] - ORDRE_NOTE[a.note]) || (distanceZone(a, prix) - distanceZone(b, prix)));
  if (!L.length) return { principal: null, alternatif: null, autres: [], tous: [] };
  const principal = L[0], reste = L.slice(1), alternatif = reste.find(s => s.dir === -principal.dir) || reste[0] || null, autres = reste.filter(s => s !== alternatif);
  const marque = (s, rang, lettre) => ({ ...s, lettreIct: s.lettreIct || s.lettre, lettre, rang, id: lettre });
  const P = marque(principal, 'principal', 'A'), Al = alternatif ? marque(alternatif, 'alternatif', 'B') : null;
  return { principal: P, alternatif: Al, autres: autres.map(s => ({ ...s, lettreIct: s.lettreIct || s.lettre, rang: 'autre' })), tous: [P, ...(Al ? [Al] : []), ...autres] };
}
/* détail affiché au toucher : entrée, invalidation, cible, pourquoi, puis ✔ confirme, ✖ gêne, – neutre ou non disponible avec la phrase chiffrée de chaque bloc */
export function detail(sc, dec = 1) {
  const f = x => (Number.isFinite(x) ? Number(x).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/[  ]/g, ' ') : '—');
  return { titre: `Scénario ${sc.lettre} · ${sc.note}`, entree: sc.zone ? `${f(sc.zone.bas)} à ${f(sc.zone.haut)}` : '—', invalidation: sc.invalidation ? sc.invalidation.texte || f(sc.invalidation.prix) : '—', cible: sc.cible ? f(sc.cible.p) : '—', pourquoi: sc.pourquoiNote,
    blocs: sc.verdictsNote.map(v => ({ bloc: v.bloc, nom: NOM_BLOC[v.bloc], symbole: SYMBOLE[v.verdict] || '–', verdict: v.verdict, texte: v.texte })) };
}
