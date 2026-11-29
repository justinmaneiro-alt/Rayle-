/* ═════════════ RÉPONSES DE RAYLE SUR LE CERVEAU MARCHÉ (pur, testé) ═════════════
   À partir de la lecture du terminal (`TableauOr.ict.cerveau()`, outil `cerveau_marche`) et des fiches de connaissances, compose des réponses COURTES, en français, qui expliquent les chiffres simplement.
   Utilisé (1) comme réponse de secours quand l'IA n'est pas joignable (quota atteint, Worker coupé), (2) comme banc de test des neuf questions de référence.
   Règles : jamais « certain » (« probable »), jamais d'ordre, aucun chiffre inventé (tout vient de la lecture), les blocs qui se contredisent sont dits, les données sont datées (rapport COT, séries FRED),
   et seule l'unité AFFICHÉE est expliquée. Renvoie { texte, surligner: [{ prix, texte }] } ou null si la question n'est pas du ressort du cerveau marché. */
import { fichesPour } from '../point/fiches-cerveau.js';

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, ' ').replace(/\s+/g, ' ').trim();
const nb = (x, d = 1) => (Number.isFinite(x) ? Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[  ]/g, ' ') : '—');
const NOM_UNITE = { M15: 'M15', H1: 'H1', H4: 'H4', J: 'Daily' };
const NOM_ACTIF = { OR: 'l’or', NASDAQ: 'le Nasdaq 100', SP500: 'le S&P 500', BTC: 'le Bitcoin', SOL: 'Solana' };
const age = n => (n === 0 ? 'sur la dernière bougie' : `il y a ${n} bougie${n > 1 ? 's' : ''}`);
const entete = L => `En ${NOM_UNITE[L.unite] || L.unite} : `;
const FIN = ' C’est toi qui décides.';

const principal = L => (L.scenarios || []).find(s => s.rang === 'principal') || (L.scenarios || [])[0] || null;
const choisir = (L, texte) => { const n = norm(texte), S = L.scenarios || []; return (/\b(b|alternatif|autre|second)\b/.test(n) && S.find(s => s.rang === 'alternatif')) || (/\b(a|principal)\b/.test(n) && S.find(s => s.rang === 'principal')) || principal(L); };
const NOM_BLOC = { cot: 'COT', wyckoff: 'Wyckoff', vsa: 'VSA', valeur: 'Zones de valeur', intermarche: 'Intermarché' };
const court = (t, n = 150) => { const s = String(t); if (s.length <= n) return s; const c = s.slice(0, n), i = Math.max(c.lastIndexOf(' ; '), c.lastIndexOf(', '), c.lastIndexOf(' ')); return c.slice(0, i > 60 ? i : n).replace(/[ ,;:(]+$/, '') + '…'; };
const phraseBloc = b => court(b.texte.replace(/^[A-Za-zéèÉ ]+ : /, ''));
const liste = L => L.slice(0, 2).map(phraseBloc).join(' ; ');

/* ───── les neuf réponses ───── */
function pourquoi(L, q) {
  const s = choisir(L, q); if (!s) return { texte: entete(L) + 'il n’y a rien de propre en ce moment sur cet actif et cette unité : aucun scénario ICT à noter.' + FIN, surligner: [] };
  const pour = s.blocs.filter(b => b.verdict === 'confirme'), contre = s.blocs.filter(b => b.verdict === 'gene');
  const sens = s.direction === 'haussier' ? 'acheteur' : 'vendeur', note = s.note;
  let t = entete(L) + `le scénario ${sens} ${s.lettre} est noté ${note}. `;
  if (note === 'FORT') t += `${pour.length} blocs vont dans son sens et aucun ne le gêne : ${liste(pour)}. `;
  else if (note === 'FAIBLE') t += `Il est plutôt à contre-courant : ${liste(contre)}${pour.length ? ` ; ce qui le soutient quand même : ${liste(pour)}` : ''}. Ce n’est pas une interdiction, c’est un scénario qui va contre une partie des indices. `;
  else t += pour.length || contre.length ? `Lecture partagée : ${pour.length ? 'pour : ' + liste(pour) : 'rien ne le confirme'}${contre.length ? ' ; contre : ' + liste(contre) : ''}. ` : 'Aucun bloc ne tranche. ';
  if (note !== 'FORT') t += 'Je ne dis pas « fort » : il faudrait au moins deux blocs favorables et aucun contraire. ';
  return { texte: t.trim() + ' Une possibilité, pas une prévision.' + FIN, surligner: [{ prix: s.entree.bas, texte: 'entrée ' + s.lettre }, { prix: s.invalidation, texte: 'invalidation ' + s.lettre }] };
}
function gene(L, q) {
  const s = choisir(L, q); if (!s) return { texte: entete(L) + 'il n’y a rien de propre en ce moment sur cet actif et cette unité.' + FIN, surligner: [] };
  const contre = s.blocs.filter(b => b.verdict === 'gene'), nd = s.blocs.filter(b => ['nd', 'nc'].includes(b.verdict));
  let t = entete(L) + (contre.length ? `ce qui gêne le scénario ${s.lettre} : ${liste(contre)}. ` : `rien ne gêne le scénario ${s.lettre} parmi les blocs lus. `);
  if (nd.length) t += `Je n’ai pas pu lire : ${nd.map(b => NOM_BLOC[b.bloc] || b.bloc).join(', ')} (non disponible ou non compté ici, ils comptent comme neutres). `;
  return { texte: t.trim() + FIN, surligner: [] };
}
function cot(L) {
  const c = L.cot; if (!c || c.indisponible) return { texte: `${entete(L)}${c && c.indisponible ? c.indisponible : 'le COT n’est pas disponible'}.${FIN}`, surligner: [] };
  const compte = ['H4', 'J'].includes(L.unite) ? '' : ` Je ne le compte pas en ${NOM_UNITE[L.unite]} : c’est un vent de fond, lu en H4 et Daily.`;
  return { texte: `${entete(L)}${c.resume} Le COT n’est pas un signal d’entrée, c’est un vent de fond.${compte}${FIN}`, surligner: [] };
}
function accumulation(L) {
  const W = L.wyckoff; if (!W || W.indisponible) return { texte: `${entete(L)}${W && W.indisponible ? W.indisponible : 'Wyckoff n’est pas disponible'}.${FIN}`, surligner: [] };
  const R = W.ranges.find(r => r.actif) || W.ranges[0]; if (!R) return { texte: entete(L) + 'je ne vois pas de range net en ce moment : pas de lecture Wyckoff.' + FIN, surligner: [] };
  const ev = R.evenements.slice(-3).map(e => `${e.type} ${age(e.age)}`).join(', ');
  return { texte: `${entete(L)}${R.libelle.replace(' · ', ', ')} : c’est probable, jamais certain, la phase ne se confirme qu’après coup. Bornes du range : ${nb(R.borneBasse)} à ${nb(R.borneHaute)}${ev ? '. Derniers événements : ' + ev : ''}${W.sansVolume ? '. Lecture sur le prix seul, sans volume fiable' : ''}.${FIN}`, surligner: [{ prix: R.borneBasse, texte: 'bas du range' }, { prix: R.borneHaute, texte: 'haut du range' }] };
}
function definition(q) {
  const F = fichesPour(q, { max: 1 }); if (!F.length) return null; const f = F[0];
  return { texte: `${f.nom} : ${f.definition} ${f.pieges ? 'Quand ça échoue : ' + f.pieges : ''}`.trim(), surligner: [], fiche: f.id };
}
function montrer(L, q) {
  const n = norm(q), W = L.wyckoff; if (!W || W.indisponible) return { texte: `${entete(L)}${W && W.indisponible ? W.indisponible : 'Wyckoff n’est pas disponible'}.${FIN}`, surligner: [] };
  const code = /spring/.test(n) ? 'Spring' : /utad|upthrust/.test(n) ? 'UTAD' : /\bsos\b/.test(n) ? 'SOS' : /\bsow\b/.test(n) ? 'SOW' : /lpsy/.test(n) ? 'LPSY' : /\blps\b/.test(n) ? 'LPS' : /\btest\b/.test(n) ? 'Test' : null;
  const E = W.ranges.flatMap(r => r.evenements.map(e => ({ ...e, range: r.libelle }))).filter(e => !code || e.type === code || (code === 'UTAD' && /^UT/.test(e.type)) || (code === 'Spring' && e.type === 'Spring')).sort((a, b) => a.age - b.age);
  const e = E[0]; if (!e) return { texte: `${entete(L)}je ne vois pas de ${code ? code.toLowerCase() : 'événement Wyckoff'} sur cette unité en ce moment.${FIN}`, surligner: [] };
  return { texte: `${entete(L)}je te montre le ${e.type.toLowerCase()} : à ${nb(e.prix, 2)}, ${age(e.age)}${e.qualite && !['standard', ''].includes(e.qualite) ? ` (${String(e.qualite).replace('a_confirmer', 'à confirmer')})` : ''}, contexte : ${e.range.replace(' · ', ', ').replace(/^./, m => m.toLowerCase())}. Je pose un repère sur le graphique.${FIN}`, surligner: [{ prix: e.prix, texte: e.type }] };
}
function vsa(L, q) {
  const V = L.vsa; if (!V || V.indisponible) return { texte: `${entete(L)}${V && V.indisponible ? V.indisponible : 'le VSA n’est pas disponible'} : sans volume fiable, je ne lis pas l’absence de demande.${FIN}`, surligner: [] };
  const n = norm(q), filtre = /absence de demande/.test(n) ? /absence de demande/i : /absence d.offre/.test(n) ? /absence d.offre/i : /effort/.test(n) ? /effort/i : /climax/.test(n) ? /climax/i : null;
  const S = V.signauxRecents.filter(s => !filtre || filtre.test(s.type));
  if (!S.length) return { texte: `${entete(L)}non, pas ${filtre ? (/absence de demande/.test(n) ? 'd’absence de demande' : /absence d.offre/.test(n) ? 'd’absence d’offre' : 'de signal de ce type') : 'de signal VSA'} sur les 30 dernières bougies.${FIN}`, surligner: [] };
  const s = S[S.length - 1];
  return { texte: `${entete(L)}oui : ${s.type.toLowerCase()} ${age(s.age)}${s.qualite === 'a_confirmer' ? ', à confirmer par la bougie suivante' : s.qualite === 'potentiel' ? ', potentiel' : ''}. ${s.texte.replace(/^[^:]+: /, '')}${FIN}`, surligner: [] };
}
function poc(L, q) {
  const V = L.valeur; if (!V || V.indisponible) return { texte: `${entete(L)}${V && V.indisponible ? V.indisponible : 'les zones de valeur ne sont pas disponibles'}.${FIN}`, surligner: [] };
  const n = norm(q), semaine = /semaine/.test(n) || !/veille|jour|hier/.test(n), x = semaine ? V.s1 : V.j1, nom = semaine ? 'de la semaine précédente (S-1)' : 'de la veille (J-1)';
  if (!x) return { texte: `${entete(L)}je n’ai pas le profil ${nom} : pas assez de bougies M15 avec volume.${FIN}`, surligner: [] };
  return { texte: `${entete(L)}le POC ${nom} est à ${nb(x.poc, 2)}, la zone de valeur va de ${nb(x.val, 2)} à ${nb(x.vah, 2)}. ${x.pocLibre ? 'Le POC est libre : le prix ne l’a pas revisité, il agit souvent comme un aimant.' : 'Le prix l’a déjà revisité.'} Ce sont des niveaux de prix, valables sur toutes les unités.${FIN}`, surligner: [{ prix: x.poc, texte: semaine ? 'POC S-1' : 'POC J-1' }] };
}
function dollar(L, q) {
  const I = L.intermarche; if (!I || I.indisponible) return { texte: `${entete(L)}${I && I.indisponible ? I.indisponible : 'l’intermarché n’est pas disponible'}.${FIN}`, surligner: [] };
  const n = norm(q), reel = /taux reel/.test(n), f = I.facteurs.find(x => (reel ? /reel/.test(x.nom) : /dollar|taux/.test(x.nom)));
  if (!f) return { texte: `${entete(L)}${I.resume}${FIN}`, surligner: [] };
  const sens = f.direction === 'baisse' ? 'en baisse' : f.direction === 'hausse' ? 'en hausse' : 'plat';
  const aide = !f.active ? 'La relation est inactive en ce moment : je ne la compte pas, le dollar n’aide ni ne gêne vraiment l’or d’après les chiffres récents.' : f.direction === 'baisse' ? 'La relation est active, et un dollar en baisse aide plutôt l’or.' : f.direction === 'hausse' ? 'La relation est active, et un dollar en hausse gêne plutôt l’or.' : 'La relation est active mais le dollar est plat : pas d’effet net.';
  return { texte: `${entete(L)}${f.nom} ${sens} sur 5 jours, corrélation avec l’actif ${nb(f.correlation, 2)} sur 60 jours (donnée du ${f.donneeDu}). ${aide}${['H1', 'H4', 'J'].includes(L.unite) ? '' : ' En M15 je ne le compte pas, c’est une information.'}${FIN}`, surligner: [] };
}

/* ───── routage : renvoie null si la question n'est pas du ressort du cerveau marché ───── */
export function repondreCerveau(question, L) {
  const n = norm(question); if (!n) return null;
  if (!L || L.indisponible) { if (/(scenario|spring|cot|poc|accumulation|distribution|absence de|zone de valeur|wyckoff|vsa)/.test(n)) return { texte: 'Je ne peux pas lire le graphique en ce moment : ' + ((L && L.raison) || 'le terminal n’est pas ouvert') + '.' + FIN, surligner: [] }; return null; }
  if (/\b(c est quoi|qu est ce que|explique|definition|ca veut dire quoi|c est quoi un)\b/.test(n) && fichesPour(question, { max: 1 }).length && !/scenario/.test(n)) return definition(question);
  if (/montre|affiche|fais voir|ou est le (spring|utad|sos|sow|lps)/.test(n) && /(spring|utad|upthrust|\bsos\b|\bsow\b|\blps|\btest\b|climax|range)/.test(n)) return montrer(L, question);
  if (/pourquoi/.test(n) && /(scenario|setup|fort|moyen|faible)/.test(n)) return pourquoi(L, question);
  if (/(qu est ce qui|ce qui|qui) (me )?(gene|bloque|contredit|va contre)/.test(n) || /\bgene\b/.test(n) && /scenario/.test(n)) return gene(L, question);
  if (/\bcot\b|commitments|commerciaux|positionnement des fonds/.test(n)) return cot(L);
  if (/(accumulation|distribution|wyckoff|spring|phase [a-e]\b|re ?accumulation)/.test(n)) return accumulation(L);
  if (/absence de demande|absence d.offre|effort sans resultat|climax|volume d.arret|\bvsa\b/.test(n)) return vsa(L, question);
  if (/\bpoc\b|zone de valeur|\bvah\b|\bval\b|profil de volume/.test(n)) return poc(L, question);
  if (/dollar|taux reel|taux (de |nominal |a )?10 ans|intermarche/.test(n)) return dollar(L, question);
  return null;
}
