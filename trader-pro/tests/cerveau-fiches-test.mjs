/* Tests des fiches du cerveau marché : champs complets, phrase vocale ≤ 25 mots, droits d'auteur (pas de longue citation), chargement ciblé.
   Usage : node trader-pro/tests/cerveau-fiches-test.mjs */
import { toutesLesFiches, CHAMPS_FICHE, FICHIERS_CERVEAU, fichesPour, ficheParId, texteFiche, parserFiches } from '../point/fiches-cerveau.js';
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };
const F = toutesLesFiches();
v(F.length >= 28, 'au moins 28 fiches (une par concept) : ' + F.length);
v(new Set(F.map(f => f.id)).size === F.length, 'identifiants uniques');
for (const f of F) {
  v(CHAMPS_FICHE.every(c => f[c] && f[c].length >= 3), f.id + ' : les 11 champs sont remplis');
  v(f.phrase_vocale.split(/\s+/).length <= 25, f.id + ' : phrase vocale ≤ 25 mots (' + f.phrase_vocale.split(/\s+/).length + ')');
  v(f.definition.split(/(?<=[.!?])\s+/).length <= 4, f.id + ' : définition de 4 phrases au plus');
  v(!/«[^»]{80,}»/.test(Object.values(f).join(' ')), f.id + ' : aucune longue citation');
  v(!/\bp\.\s?\d|\bpage \d/i.test(f.sources), f.id + ' : sources = titre et auteur, sans page');
  v(!/ordre d'achat|achète|vends\b/i.test(f.phrase_vocale), f.id + ' : la voix ne donne aucun ordre');
}
v(FICHIERS_CERVEAU.every(id => F.some(f => f.fichier === id)), 'chaque fichier du cerveau contient des fiches');
for (const id of ['cot-rapport', 'cot-index', 'wyckoff-spring', 'wyckoff-utad', 'wyckoff-sos-sow', 'wyckoff-lps', 'wyckoff-phases', 'vsa-climax', 'vsa-absence-demande', 'vsa-absence-offre', 'vsa-effort-resultat', 'vsa-volume-arret', 'valeur-principe', 'valeur-poc-libre', 'inter-or-dollar', 'inter-or-taux-reel', 'inter-relation-active', 'note-scenarios']) v(!!ficheParId(id), 'fiche présente : ' + id);
/* chiffres des fiches = chiffres de la configuration (voir cerveau-config.js) */
const cle = id => ficheParId(id).reconnaitre;
v(/156/.test(cle('cot-index')) && /52 semaines/.test(cle('cot-index')) && /80/.test(cle('cot-index')) && /20/.test(cle('cot-index')), 'cot-index : 52 / 156 semaines, 80 et 20');
v(/0,1 ATR/.test(cle('wyckoff-spring')) && /1,0/.test(cle('wyckoff-spring')) && /1,5/.test(cle('wyckoff-spring')), 'spring : 0,1 ATR, VR 1,0 et 1,5');
v(/2,0/.test(cle('vsa-climax')) && /1,5/.test(cle('vsa-climax')), 'climax : VR 2,0 et SR 1,5');
v(/70 %/.test(cle('valeur-principe')) && /100 tranches/.test(cle('valeur-principe')), 'valeur : 70 % et 100 tranches');
v(/−0,30/.test(cle('inter-relation-active')) && /60 jours/.test(cle('inter-relation-active')), 'intermarché : −0,30 sur 60 jours');
/* chargement ciblé : jamais tout d'un coup */
v(fichesPour('c’est quoi un spring ?')[0].id === 'wyckoff-spring', 'question « spring » → fiche spring en premier');
v(fichesPour('où est le POC de la semaine ?').some(f => f.id === 'valeur-principe'), 'question POC → fiche valeur');
v(fichesPour('que dit le COT sur l’or ?').some(f => f.id === 'cot-rapport'), 'question COT → fiche COT');
v(fichesPour('il y a de l’absence de demande ?')[0].id === 'vsa-absence-demande', 'question absence de demande → fiche VSA');
v(fichesPour('le dollar aide l’or ?').some(f => f.id === 'inter-or-dollar'), 'question dollar → fiche intermarché');
v(fichesPour('blabla').length === 0, 'question sans rapport : aucune fiche');
v(fichesPour('spring poc cot dollar vsa climax range phase', { max: 4 }).length === 4, 'au plus 4 fiches par question');
v(fichesPour('', { concepts: ['wyckoff-lps', 'inconnu'] }).map(f => f.id).join() === 'wyckoff-lps', 'concepts vus sur le graphique : seulement les fiches qui existent');
v(texteFiche(ficheParId('wyckoff-spring')).length < 1800, 'une fiche tient dans moins de 1 800 caractères (modèle local)');
v(parserFiches('rien').length === 0, 'texte sans fiche : liste vide');
console.log(ko ? ko + ' échec(s) sur ' + (ok + ko) : 'tous les tests passent (' + ok + ')'); process.exit(ko ? 1 : 0);
