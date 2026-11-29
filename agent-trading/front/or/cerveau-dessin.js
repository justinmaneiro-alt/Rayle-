/* ═════════════ DESSIN SOBRE DU CERVEAU MARCHÉ (Wyckoff, VSA, zones de valeur) ═════════════
   Tout est fin et discret : jamais de grand rectangle coloré, jamais de plein écran. Couleurs neutres du thème Jarvis (gris-bleu, blanc cassé) ; même police que l'ICT.
   · Wyckoff : deux lignes pointillées fines (bornes du range), une étiquette « Accumulation probable · Phase C », de petites étiquettes d'événements (SC, AR, ST, Spring, Test, UT, SOS, SOW, LPS, LPSY),
     seulement pour le range actif et le dernier range archivé ;
   · VSA : petits marqueurs de 8 px au plus, au-dessus ou au-dessous de la bougie, seulement sur les 30 dernières bougies (le modèle les limite déjà) ;
   · Zones de valeur : lignes pointillées POC / VAH / VAL pour J-1 et S-1, étiquette courte au bord droit (« POC J-1 », « VAH S-1 », « POC libre »).
   Fonction de dessin pure : renvoie les zones cliquables (un appui ouvre l'explication, comme pour l'ICT). Téléphone et tablette : étiquettes abrégées, aucun chevauchement. */

const GRIS = '190,200,210', TEXTE = '232,238,242';
const ABREGE = Object.freeze({ Spring: 'Sp', Test: 'T', UT: 'UT', UTAD: 'UTAD', SOS: 'SOS', SOW: 'SOW', LPS: 'LPS', LPSY: 'LPSY', SC: 'SC', BC: 'BC', AR: 'AR', ST: 'ST' });
const LIBELLE_COURT = l => String(l).replace('Accumulation probable', 'Accum.').replace('Ré-accumulation probable', 'Ré-accum.').replace('Distribution probable', 'Distrib.').replace('Re-distribution probable', 'Re-distrib.').replace('Range indéterminé', 'Range').replace(' · Phase ', ' · ');

export function dessinerCerveau(ctx, T, m, { xDeT, yDe, barres = [], ecran = (typeof window !== 'undefined' ? window.innerWidth : 1200), reserve = null, evite = [] } = {}) {
  const cadres = []; cadres.libelles = 0; if (!m || barres.length < 3) return cadres;
  const tel = ecran < 700, fs = tel ? 9 : 10, F = (gras = false) => `${gras ? 'bold ' : ''}${fs}px system-ui, 'Segoe UI', sans-serif`, ok = (...v) => v.every(q => q != null && Number.isFinite(q));
  const dern = barres[barres.length - 1], av = barres[barres.length - 2], xL = xDeT(dern.t), pas = Math.max(2, xL - xDeT(av.t)), xFin = Math.min(T.width - 2, xL + 3 * pas);
  const pris = []; if (reserve) pris.push({ x: 0, y: 0, w: Math.min(T.width, reserve.w), h: reserve.h }); pris.push({ x: Math.max(0, T.width - 100), y: 0, w: 100, h: 54 }); for (const c of evite) if (Number.isFinite(c.x) && Number.isFinite(c.w)) pris.push({ x: c.x, y: c.y, w: c.w, h: c.h });   // les carrés de l'ICT ne sont jamais recouverts
  const libre = r => !pris.some(p => r.x < p.x + p.w && r.x + r.w > p.x && r.y < p.y + p.h && r.y + r.h > p.y) && r.x >= 0 && r.x + r.w <= T.width && r.y >= 0 && r.y + r.h <= T.height;
  const mesure = (t, gras = false) => { ctx.font = F(gras); return ctx.measureText(t).width; };
  /* pose une étiquette de texte à la première position libre parmi les candidats (décalages verticaux) ; renvoie son rectangle ou null */
  const poser = (texte, x, y, { gras = false, alpha = 0.92, alignDroite = false, essais = [0, -1, 1, -2, 2, -3, 3] } = {}) => {
    const w = mesure(texte, gras) + 4, h = fs + 3;
    for (const k of essais) { const r = { x: alignDroite ? x - w : x - w / 2, y: y + k * (h + 1), w, h }; if (!libre(r)) continue;
      pris.push(r); ctx.font = F(gras); ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,12,16,.85)'; ctx.strokeText(texte, r.x + 2, r.y + fs); ctx.fillStyle = `rgba(${TEXTE},${alpha})`; ctx.fillText(texte, r.x + 2, r.y + fs); ctx.lineWidth = 1; cadres.libelles++; return r; }
    return null;
  };
  const frame = (r, objet) => { if (r) cadres.push({ kind: 'cerveau', famille: 'cerveau', x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h, objet, carre: true, g: { p: objet.p, texte: objet.nom, detail: objet.bulle } }); };
  ctx.textBaseline = 'alphabetic'; ctx.setLineDash([]); ctx.lineWidth = 1;

  /* ── zones de valeur : lignes fines pointillées, étiquette au bord droit (neutre) ── */
  const lignes = (m.valeur || []).filter(x => !(tel && x.cle === 's1' && x.type !== 'POC')).map(x => ({ ...x, y: yDe(x.p) })).filter(x => ok(x.y) && x.y > 4 && x.y < T.height - 4).sort((a, b) => a.y - b.y);
  for (const x of lignes) {
    const poc = x.type === 'POC'; ctx.strokeStyle = `rgba(${GRIS},${poc ? 0.55 : 0.32})`; ctx.lineWidth = 1; ctx.setLineDash(poc ? [2, 4] : [1, 5]); ctx.beginPath(); ctx.moveTo(0, Math.round(x.y) + 0.5); ctx.lineTo(T.width, Math.round(x.y) + 0.5); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const x of lignes) {
    const nom = x.type === 'POC' && x.libre ? (tel ? 'POC libre' : `POC libre ${x.cle === 'j1' ? 'J-1' : 'S-1'}`) : (tel ? x.court.replace('-1', '') : x.court);
    const r = poser(nom, T.width - 8, x.y - fs - 4, { alpha: x.type === 'POC' ? 0.85 : 0.6, alignDroite: true, essais: [0, 1, -1, 2, -2] });
    frame(r, { kind: 'cerveau', famille: 'valeur', nom: `${x.nom}${x.libre ? ' (POC libre)' : ''}`, p: x.p, unite: m.unite, bulle: [`${x.nom} : ${Number(x.p).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}`, x.libre ? 'POC libre : aucune bougie ne l’a encore revisité, il agit souvent comme un aimant.' : 'Niveau de prix, identique sur toutes les unités.', 'Les niveaux de valeur jaugent les cibles ; la cible du scénario ICT ne change jamais.'] });
  }

  /* ── Wyckoff : bornes, étiquette de phase, événements ── */
  for (const r of m.wyckoff || []) {
    const x0 = Math.max(0, ok(xDeT(r.tDebut)) ? xDeT(r.tDebut) : 0), x1 = r.actif || r.tFin == null ? xFin : Math.min(xFin, Math.max(x0 + 10, xDeT(r.tFin))), yH = yDe(r.borneHaute), yB = yDe(r.borneBasse);
    if (!ok(yH, yB, x0, x1) || x1 <= x0 + 6 || Math.max(yH, yB) < 0 || Math.min(yH, yB) > T.height) continue;
    ctx.strokeStyle = `rgba(${GRIS},${r.actif ? 0.7 : 0.4})`; ctx.lineWidth = 1; ctx.setLineDash([6, 4]);
    for (const y of [yH, yB]) { if (y < 0 || y > T.height) continue; ctx.beginPath(); ctx.moveTo(x0, Math.round(y) + 0.5); ctx.lineTo(x1, Math.round(y) + 0.5); ctx.stroke(); } ctx.setLineDash([]);
    const lib = (tel ? LIBELLE_COURT(r.libelle) : r.libelle) + (r.sansVolume ? (tel ? ' · sans vol.' : ' · sans volume') : '') + (r.actif ? '' : ' (archivé)'), yTop = Math.min(yH, yB);
    const rl = poser(lib, x0 + 2 + mesure(lib) / 2, yTop - fs - 6, { alpha: r.actif ? 0.9 : 0.6, essais: [0, 1, 2, -1] });
    frame(rl, { kind: 'cerveau', famille: 'wyckoff', nom: r.libelle, p: (r.borneHaute + r.borneBasse) / 2, unite: m.unite, bulle: [`${r.libelle}${r.sansVolume ? ' (sans volume)' : ''}`, `Bornes du range : ${Number(r.borneBasse).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} à ${Number(r.borneHaute).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}`, 'Toujours « probable » : la phase n’est certaine qu’après coup.'] });
    for (const e of r.evenements) {
      const x = xDeT(e.t), y = yDe(e.prix); if (!ok(x, y) || x < 0 || x > T.width) continue;
      const nom = tel ? (ABREGE[e.court] || e.court) : e.court;
      ctx.strokeStyle = `rgba(${GRIS},.8)`; ctx.beginPath(); ctx.moveTo(x, y + (e.bas ? 2 : -2)); ctx.lineTo(x, y + (e.bas ? 6 : -6)); ctx.stroke();
      const rr = poser(nom, x, e.bas ? y + 7 : y - fs - 9, { gras: true, alpha: r.actif ? 0.95 : 0.65, essais: e.bas ? [0, 1, 2, 3] : [0, -1, -2, -3] });
      frame(rr, { kind: 'cerveau', famille: 'wyckoff', nom: e.nom, p: e.prix, unite: m.unite, bulle: [e.texte, e.qualite && e.qualite !== 'standard' ? `Qualité : ${String(e.qualite).replace('a_confirmer', 'à confirmer')}` : null, 'Lecture de l’unité affichée seulement.'].filter(Boolean) });
    }
  }

  /* ── VSA : petits triangles de 8 px, pleins si le signal est confirmé, creux sinon ── */
  const T8 = tel ? 7 : 8;
  for (const s of m.vsa || []) {
    const x = xDeT(s.t); if (!ok(x) || x < 2 || x > T.width - 2) continue; const haussier = s.sens > 0, y = haussier ? yDe(s.bas) : yDe(s.haut); if (!ok(y)) continue;
    const y0 = haussier ? y + 4 : y - 4, y1 = haussier ? y0 + T8 : y0 - T8, r = { x: x - T8 / 2 - 2, y: Math.min(y0, y1) - 1, w: T8 + 4, h: T8 + 2 }; if (r.y < 0 || r.y + r.h > T.height) continue;
    const plein = s.qualite === 'confirme'; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x - T8 / 2, y1); ctx.lineTo(x + T8 / 2, y1); ctx.closePath();
    ctx.fillStyle = `rgba(${TEXTE},${plein ? 0.85 : 0.18})`; ctx.strokeStyle = `rgba(${TEXTE},.95)`; ctx.lineWidth = 1; if (plein) ctx.fill(); ctx.stroke();
    cadres.push({ kind: 'cerveau', famille: 'vsa', x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h, carre: true, objet: { kind: 'cerveau', famille: 'vsa', nom: s.nom, p: haussier ? s.bas : s.haut, unite: m.unite, bulle: [s.texte, s.qualite === 'a_confirmer' ? 'À confirmer : la bougie suivante dira.' : s.qualite === 'potentiel' ? 'Potentiel : confirmé si la bougie suivante ne refait pas d’extrême.' : 'Confirmé par la bougie suivante ou par ses propres critères.', haussier ? 'Signal haussier.' : 'Signal baissier.'] }, g: { p: haussier ? s.bas : s.haut, texte: s.nom, detail: [s.texte] } });
  }
  return cadres;
}
