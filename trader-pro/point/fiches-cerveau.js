/* ═════════════ FICHES DU CERVEAU MARCHÉ (pur, testé) ═════════════
   Les fichiers docs/connaissances/08…13 contiennent une fiche par concept (« ### fiche : id »), avec les champs id, nom, bloc, definition, reconnaitre, unites,
   annonce_souvent, pieges, lien_ict, phrase_vocale, sources. Ce module les découpe pour que Rayle ne charge QUE les fiches utiles (concepts vus sur le graphique + concept demandé),
   jamais les six fichiers d'un coup : les modèles gratuits et le modèle local ont un contexte court. */
import { CONNAISSANCES } from './connaissances-data.js';
export const CHAMPS_FICHE = Object.freeze(['id', 'nom', 'bloc', 'definition', 'reconnaitre', 'unites', 'annonce_souvent', 'pieges', 'lien_ict', 'phrase_vocale', 'sources']);
export const FICHIERS_CERVEAU = Object.freeze(['cot', 'wyckoff', 'vsa', 'valeur', 'intermarche', 'note-scenarios']);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, ' ').replace(/\s+/g, ' ');

export function parserFiches(texte) {
  const F = [];
  for (const bloc of String(texte || '').split(/^### fiche : /m).slice(1)) {
    const f = {};
    for (const l of bloc.split('\n')) { const m = /^- ([a-z_]+) : (.*)$/.exec(l); if (m) f[m[1]] = m[2].trim(); }
    F.push(f);
  }
  return F;
}
let cache = null;
export function toutesLesFiches() {
  if (cache) return cache;
  cache = []; for (const c of CONNAISSANCES) if (FICHIERS_CERVEAU.includes(c.id)) for (const f of parserFiches(c.texte)) cache.push({ ...f, fichier: c.id });
  return cache;
}
export const ficheParId = id => toutesLesFiches().find(f => f.id === id) || null;

/* mots de la question qui désignent un concept (fiche), du plus précis au plus général */
const MOTS = [
  ['wyckoff-spring', /\bspring\b/], ['wyckoff-test', /\btest du spring\b/], ['wyckoff-utad', /\b(utad|upthrust)\b/], ['wyckoff-sos-sow', /\b(sos|sow|signe de (force|faiblesse))\b/], ['wyckoff-lps', /\b(lps|lpsy|dernier point d appui)\b/],
  ['vsa-absence-demande', /\babsence de demande\b/], ['vsa-absence-offre', /\babsence d offre\b/], ['vsa-effort-resultat', /\beffort\b/], ['vsa-volume-arret', /\bvolume d arret\b/], ['vsa-climax', /\bclimax\b/],
  ['wyckoff-range', /\brange\b/], ['wyckoff-phases', /\b(phase|accumulation|distribution|re ?accumulation|re ?distribution)\b/], ['wyckoff-principe', /\bwyckoff\b/], ['vsa-principe', /\bvsa\b/],
  ['valeur-poc-libre', /\bpoc libre\b/], ['valeur-acceptation', /\b(acceptation|rejet)\b/], ['valeur-principe', /\b(poc|vah|val|zone de valeur|profil)\b/],
  ['cot-index', /\bindex\b/], ['cot-commerciaux', /\bcommerciaux\b/], ['cot-speculateurs', /\b(speculateurs|non commerciaux)\b/], ['cot-variation', /\bvariation\b/], ['cot-rapport', /\b(cot|cftc|commitments)\b/],
  ['inter-or-taux-reel', /\btaux reels?\b/], ['inter-or-dollar', /\bdollar\b/], ['inter-indices-taux', /\btaux\b/], ['inter-relation-active', /\brelation (active|inactive)\b|\bintermarche\b/],
  ['note-scenarios', /\b(note|fort|faible|gene|confirme|pourquoi ce scenario)\b/]
];
/* fiches à charger : celles des concepts demandés (ex. événements vus sur le graphique) puis celles que la question désigne ; au plus `max` */
export function fichesPour(question, { concepts = [], max = 4 } = {}) {
  const q = norm(question), ids = [];
  for (const id of concepts) if (ficheParId(id) && !ids.includes(id)) ids.push(id);
  for (const [id, re] of MOTS) if (re.test(q) && !ids.includes(id)) ids.push(id);
  return ids.slice(0, max).map(ficheParId).filter(Boolean);
}
/* texte compact d'une fiche pour le contexte du modèle (sans les sources : elles sont dans le fichier) */
export const texteFiche = f => `${f.nom} (${f.bloc}) : ${f.definition} Reconnaître : ${f.reconnaitre} Unités : ${f.unites} Annonce souvent : ${f.annonce_souvent} Pièges : ${f.pieges} Lien ICT : ${f.lien_ict}`;
