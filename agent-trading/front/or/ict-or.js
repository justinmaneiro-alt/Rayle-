/* ═════════════ ANALYSE ICT EN UN CLIC : colle (bouton collé au graphique, couches, rapport de la semaine, voix, registre forward, statistiques) ═════════════
   Calculs : ict-v1.js (scellé SHA-256) ; fréquences : ict-stats.json (Dukascopy, mesurées avec n et base). « Interprétation de l'ICT, définitions variables selon les sources. »
   Rayle décrit : jamais « achète » ni « vends ». Registre forward en ajout seul (rayle_or_ict_forward). */
import * as I from './ict-v1.js';
import * as V2 from './ict-v2.js';
import { lectureIct, resumeIct, resumeCarte } from './ict-lecture.js';
import { objetsIct, badgeIct, LEGENDE_ICT } from './ict-objets.js';
import { scenariosIct, resumeScenarios, voixScenarios } from './ict-scenarios.js';
import { taillePoliceCarre } from './ict-carres.js';
import { creerCerveau } from './cerveau-or.js';
import { COUCHES_CERVEAU } from './cerveau-calcul.js';
const CLE_FWD = 'rayle_or_ict_forward', CLE_REG = 'rayle_or_ict_reglages', H = 3600e3;
/* v2 : cinq couches, toutes calculées sur l'UNITÉ du graphique (ict-v2). Le registre forward et les mesures restent ceux d'ict-v1 (H1 seulement). */
export const COUCHES_ICT = Object.freeze({ ictLiquidite: 'ICT · liquidité (EQH / EQL, PDH / PDL, sessions)', ictStructure: 'ICT · structure (ITH / ITL de l\'unité)', ictFvg: 'ICT · FVG / order blocks', ictPd: 'ICT · premium / discount (équilibre)', ictTemps: 'ICT · temps (killzones, minuit New York)' });
const CLE_ETAT = 'rayle_ict_etat';   // global (pas de suffixe d'actif) : l'état de l'ICT revient après un rechargement, un changement d'unité ou d'actif
const lire = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nb = (x, d = 0) => (x == null || !Number.isFinite(x) ? '—' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[  ]/g, ' '));
const pc = x => (x == null ? '—' : Math.round(x * 100) + ' %');
const hp = t => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const hhmm = t => I.hhmmParis(t);
/* phrase de mesure honnête pour un élément (jamais un mot fort si la mesure ne dépasse pas le hasard) */
export function phraseMesureIct(stats, groupe, famille) {
  const X = stats && stats[groupe] && stats[groupe][famille]; if (!X) return 'mesure indisponible pour cet élément';
  const L = [];
  for (const [fen, nom] of [['long', '2015–2025'], ['recent', '18 derniers mois']]) {
    const x = X[fen]; if (!x) continue;
    if (groupe === 'zones') { if (!x.assez) { L.push(`${nom} : pas assez de données (${x.nTouches} retours, il en faut 30)`); continue; } L.push(`${nom} (${x.nTouches} retours) : la zone a tenu ${pc(x.taux)} des fois contre ${pc(x.base)} pour des zones au hasard de même largeur, ${x.distingue === 'mieux' ? 'mieux que le hasard' : x.distingue === 'moins bien' ? 'moins bien que le hasard' : 'pas de différence nette'}`); }
    else if (groupe === 'directionnels') { const h = x.h12; if (!x.assez || !h) { L.push(`${nom} : pas assez de données (${x.n} cas)`); continue; } L.push(`${nom} (${x.n} cas) : ${pc(h.part)} des issues tranchées vont dans le sens attendu contre ${pc(h.basePart)} pour la base, ${h.distingue === 'mieux' ? 'mieux que la base' : h.distingue === 'moins bien' ? 'moins bien que la base (le prix a plutôt continué)' : 'pas de différence nette'}`); }
    else { if (!x.assez) { L.push(`${nom} : pas assez de données`); continue; } L.push(`${nom} : étendue moyenne ${nb(x.moyenne, 2)} ATR contre ${nb(x.base, 2)} hors de la fenêtre${x.distingue === 'mieux' ? ' (plus agitée)' : x.distingue === 'moins bien' ? ' (plus calme)' : ''}`); }
  }
  return L.join(' ; ');
}
export function creerIct({ racine, moteur, graph, structure, parler = () => {}, maintenant = () => Date.now(), fetchFn = (...a) => fetch(...a), stats = null, auto = true } = {}) {
  const E = { stats, reg: { max: 8, ...lire(CLE_REG, {}) }, registre: lire(CLE_FWD, []), an: null, B: null, cle: '', rapport: null, vus: new Set(), pret: false, an2: null, cle2: '', legende: false, ui: null, bulle: null, pref: { actif: false, mode: 'essentiel', ...lire(CLE_ETAT, {}) }, carteOuverte: false, legendeOuverte: false, modeleCourant: null };
  /* cerveau marché : COT, Wyckoff, VSA, zones de valeur, intermarché → NOTE des scénarios ICT (jamais un filtre) ; calcul à la clôture de bougie seulement */
  E.cerv = creerCerveau({ moteur, graph, maintenant, fetchFn, auto, racine });
  /* ict-v2 : bougies de l'unité affichée (moteur.serie()), closes seulement, ATR de cette unité ; jamais une autre unité */
  function analyser2() {
    const S = moteur.S, u = S.periode, ser = (moteur.serie ? moteur.serie() : []) || [], B = ser.slice(-1500), ms = (V2.UNITES[u] || {}).ms; if (!ms || B.length < 40) { E.an2 = null; E.cle2 = ''; return false; }
    const n = maintenant(), cle = `${u}|${B.length}|${B[B.length - 1].t}|${Math.floor(n / ms)}`; if (cle === E.cle2 && E.an2) { E.an2.prix = S.prix ?? E.an2.prix; return false; }
    E.cle2 = cle; E.an2 = V2.analyser(B, { unite: u, maintenant: n, prix: S.prix ?? null }); return true;
  }
  /* Complet : le calcul porte sur TOUTES les bougies chargées (portée illimitée, ~60 ms), on ne dessine que la plage visible */
  function analyseLarge() {
    const S = moteur.S, ser = (moteur.serie ? moteur.serie() : []) || [], B = ser.slice(-1500); if (!E.an2 || !E.an2.ok) return null;
    if (E.cleW === E.cle2 && E.anW) { E.anW.prix = S.prix ?? E.anW.prix; return E.anW; }
    E.cleW = E.cle2; try { E.anW = V2.analyser(B, { unite: S.periode, maintenant: maintenant(), prix: S.prix ?? null, R: { ...V2.P, portee: 100000 } }); } catch (e) { E.anW = null; } return E.anW;
  }
  /* plage visible du graphique (indices dans la série de l'analyse, retrouvés par l'heure) */
  function fenetreVisible(an) {
    try { const pl = graph.plageVisible && graph.plageVisible(); if (!pl || pl.t0 == null || pl.t1 == null) return null; const B = an.bougies; let i0 = B.findIndex(b => b.t >= pl.t0); if (i0 < 0) i0 = B.length - 1; let i1 = -1; for (let k = B.length - 1; k >= 0; k--) if (B[k].t <= pl.t1) { i1 = k; break; } if (i1 < 0) return null; return { i0, i1: Math.max(i0 + 1, i1) }; } catch (e) { return null; }
  }
  const lectureDe = (opts = {}) => { analyser2(); const an = E.an2; if (!an) return null; const a2 = opts.biais && !an.biaisDuJour ? { ...an, biaisDuJour: an._biais } : an; return lectureIct(a2, { actif: opts.actif ?? null, dec: opts.dec ?? 2, mode: opts.mode || E.pref.mode, couches: couchesActives() }); };
  const est = () => racine && racine.querySelector('[data-ict]');
  async function chargerStats() { if (E.stats) return; try { const r = await fetchFn(new URL('./ict-stats.json', import.meta.url).href, { cache: 'no-store' }); if (r.ok) E.stats = await r.json(); } catch (e) { /* sans les statistiques : « indisponibles » */ } }
  const couches = () => graph.couches(), actif = () => Object.keys(COUCHES_ICT).some(k => couches()[k]);
  function analyser() {
    const st = structure && structure.etat && structure.etat(), A = st && st.A; if (!A || !A.B || A.B.length < 150) return false;
    const B = A.B, cle = `${B.length}|${B[B.length - 1].t}`; if (cle === E.cle && E.an) return false; E.cle = cle; E.B = B; E.an = I.analyser(B, { periode: H }); return true;
  }
  /* ───── modèle dessiné : la liste d'objets NOMMÉS d'ict-objets.js (la même que lit Rayle avec lecture_ict) ───── */
  const couchesActives = () => { const c = couches(); return { ictLiquidite: !!c.ictLiquidite, ictStructure: !!c.ictStructure, ictFvg: !!c.ictFvg, ictPd: !!c.ictPd, ictTemps: !!c.ictTemps }; };
  function modele() {
    analyser2(); const an = E.an2; if (!an || !an.ok) return null; const prix = moteur.S.prix ?? an.prix, complet = E.pref.mode === 'complet', SC0 = scenariosIct(an, { prix }), anU = complet ? (analyseLarge() || an) : an; E.cerv.calculer(an); const SC = E.cerv.noter(SC0, an, prix, couches()); E.scenarios = SC;
    const R = objetsIct(anU, { mode: E.pref.mode, couches: couchesActives(), prix, fenetre: complet ? fenetreVisible(anU) : null, scenarios: SC });
    const M = { objets: R.objets, pastilles: R.pastilles, mode: E.pref.mode, unite: an.nom, atr: R.atr, badge: badgeIct(an), fenetre: R.fenetre, cerveau: E.cerv.modele(couches()) }; E.modeleCourant = M; return M;
  }
  /* ───── interface DOM par-dessus le graphique : badge d'UNE ligne + ⓘ (carte fermée par défaut), bouton « ? Légende » (fermée par défaut), UNE bulle d'objet ───── */
  const fsEcran = () => taillePoliceCarre(typeof window !== 'undefined' ? window.innerWidth : 1200);
  /* sous la rangée « Tendance … · volatilité … » et sous la barre d'outils (tablette, téléphone) : jamais par-dessus */
  function basEntetes() {
    let y = 6; try { const h = graph.conteneur(), hr = h.getBoundingClientRect(); for (const s of ['.tp-ma-legende', '.tp-aides', '.tp-ligne-boutons']) { const e = document.querySelector(s); if (!e) continue; const b = e.getBoundingClientRect(); if (b.width > 0 && b.height > 0) y = Math.max(y, b.bottom - hr.top + 4); } } catch (e) { /* */ }
    return Math.round(y);
  }
  /* place libre en haut du graphique (badge + barre d'outils) : la même avec ou sans ICT, pour que l'échelle de prix ne bouge pas quand on allume l'ICT */
  function reserver() { try { if (graph.reserverHaut) graph.reserverHaut(basEntetes() + 38); } catch (e) { /* graphique pas prêt */ } }
  function creerUI() {
    if (E.ui) return E.ui; const hote = graph.conteneur && graph.conteneur(); if (!hote || typeof document === 'undefined') return null;
    if (!document.querySelector('style[data-ict-css]')) { const st = document.createElement('style'); st.setAttribute('data-ict-css', ''); st.textContent = `.ict-ui{position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none;z-index:6;font-family:system-ui,'Segoe UI',sans-serif;color:#e8eef2}.ict-ui>*{position:absolute;pointer-events:auto}
.ict-badge{left:8px;top:58px;display:flex;align-items:center;gap:6px;max-width:min(520px,calc(100% - 130px));padding:3px 4px 3px 10px;border:1px solid var(--ict-c,#26a69a);border-radius:16px;background:rgba(8,12,16,.9);font-weight:700;line-height:1.3;white-space:nowrap}.ict-badge span{overflow:hidden;text-overflow:ellipsis}
.ict-i{flex:none;width:28px;height:28px;border:0;border-radius:50%;background:rgba(160,175,185,.18);color:#e8eef2;font:inherit;font-size:1.1em;cursor:pointer;line-height:1;padding:0}
.ict-carte{left:8px;top:96px;max-width:min(560px,calc(100% - 16px));padding:8px 11px;border:1px solid rgba(160,175,185,.5);border-radius:8px;background:rgba(8,12,16,.94);line-height:1.4}.ict-carte b{display:block;margin-bottom:2px}.ict-carte p{margin:3px 0}.ict-carte[hidden],.ict-leg[hidden],.ict-bulle[hidden]{display:none}
.ict-leg-b{left:8px;bottom:56px;padding:5px 10px;border:1px solid rgba(160,175,185,.5);border-radius:16px;background:rgba(8,12,16,.9);color:#e8eef2;font:inherit;font-weight:600;cursor:pointer;min-height:30px}
.ict-leg{left:8px;bottom:92px;max-width:min(360px,calc(100% - 16px));padding:8px 11px;border:1px solid rgba(160,175,185,.5);border-radius:8px;background:rgba(8,12,16,.95);line-height:1.5}.ict-leg i{display:inline-block;width:12px;height:12px;margin-right:7px;vertical-align:middle;border-radius:3px}
.ict-bulle{left:8px;top:96px;width:min(360px,calc(100% - 16px));max-height:60%;overflow:auto;padding:9px 12px;border:1px solid rgba(160,175,185,.6);border-radius:8px;background:rgba(8,12,16,.97);line-height:1.4;z-index:9}.ict-bulle h4{margin:0 0 3px;font-size:1.05em}.ict-bulle div.l{margin:1px 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ict-bulle button{margin:6px 6px 0 0;padding:6px 10px;border:1px solid rgba(143,208,227,.6);border-radius:6px;background:rgba(143,208,227,.12);color:#e8eef2;font:inherit;cursor:pointer}`; document.head.appendChild(st); }
    const ui = document.createElement('div'); ui.className = 'ict-ui'; ui.innerHTML = '<div class="ict-badge" data-ict-badge><span data-ict-badge-t></span><button type="button" class="ict-i" data-ict-i aria-label="Détail de la lecture ICT" title="Détail de la lecture">ⓘ</button></div><div class="ict-carte" data-ict-carte hidden></div><button type="button" class="ict-leg-b" data-ict-leg-b aria-expanded="false">? Légende</button><div class="ict-leg" data-ict-leg hidden><div data-ict-leg-corps></div></div><div class="ict-bulle" data-ict-bulle hidden></div>';
    hote.appendChild(ui); E.ui = ui; window.addEventListener('resize', () => { try { rendreUI(); } catch (e) { /* */ } }); const q = s => ui.querySelector(s);
    q('[data-ict-i]').addEventListener('click', ev => { ev.stopPropagation(); const o = q('[data-ict-carte]').hidden; fermerTout(); if (o) { E.carteOuverte = true; rendreUI(); } });
    q('[data-ict-leg-b]').addEventListener('click', ev => { ev.stopPropagation(); const o = q('[data-ict-leg]').hidden; fermerTout(); if (o) { E.legendeOuverte = true; rendreUI(); } });
    q('[data-ict-bulle]').addEventListener('click', ev => { const b = ev.target.closest('[data-ict-bulle-x],[data-ict-explique]'); if (!b) return; if (b.hasAttribute('data-ict-bulle-x')) fermerBulle(); else expliquer(E.bulle); });
    /* un appui (sans glisser) sur un objet ICT ou son carré ouvre SA bulle (une seule à la fois) ; un appui ailleurs ferme la bulle, la carte et la légende */
    let bas = null; hote.addEventListener('pointerdown', ev => { bas = { x: ev.clientX, y: ev.clientY, t: Date.now() }; }, true);
    hote.addEventListener('pointerup', ev => { if (!bas || !actif()) { bas = null; return; } const d = Math.hypot(ev.clientX - bas.x, ev.clientY - bas.y); bas = null; if (d > 6 || ev.target.closest('.ict-ui>*')) return;
      const r = hote.getBoundingClientRect(), c = graph.ictCadreA && graph.ictCadreA(ev.clientX - r.left, ev.clientY - r.top); fermerTout(); if (c && c.objet) ouvrirBulle({ ...c.objet, autres: c.autres || c.objet.autres || [] }); rendreUI(); }, true);
    return ui;
  }
  function fermerTout() { E.carteOuverte = false; E.legendeOuverte = false; fermerBulle(); }
  /* la bulle : 4 lignes au plus (le nom, le statut et le prix, une ou deux raisons) ; « Rayle, explique » donne le reste */
  function lignesBulle(o) {
    if (o.kind === 'cerveau' && o.bulle) return o.bulle.slice(0, 5);   // couches du cerveau marché : l'explication de l'objet touché
    if (o.kind === 'scenario' && o.bulle) return o.bulle.slice(0, o.note ? 12 : 4);   // scénario noté : entrée, invalidation, cible, pourquoi, puis ✔ / ✖ / – de chaque bloc
    const prix = o.prix || (o.niveaux ? o.niveaux.map(n => n.nom).join(' · ') : o.bas != null ? `${nb(o.bas, 1)} à ${nb(o.haut, 1)}` : o.p != null ? nb(o.p, 1) : ''), pq = (o.pourquoi || []).filter(Boolean), aussi = (o.autres || []).length ? 'Aussi : ' + o.autres.join(' · ') : null;
    return [`Statut : ${o.statut || '—'}${prix ? ' · ' + prix : ''}`, pq[0], aussi || pq[1]].filter(Boolean).slice(0, 3);
  }
  function ouvrirBulle(o) { const ui = creerUI(); if (!ui) return; try { if (graph.fermerInfo) graph.fermerInfo(); } catch (e) { /* */ } E.bulle = o; E.carteOuverte = false; E.legendeOuverte = false; const b = ui.querySelector('[data-ict-bulle]');
    b.innerHTML = `<h4>${esc(o.nom)}</h4>${lignesBulle(o).map(l => `<div class="l">${esc(l)}</div>`).join('')}<div><button type="button" data-ict-explique>Rayle, explique</button><button type="button" data-ict-bulle-x aria-label="Fermer">✕</button></div>`; b.hidden = false; rendreUI(); }
  function fermerBulle() { E.bulle = null; if (E.ui) E.ui.querySelector('[data-ict-bulle]').hidden = true; }
  /* « Rayle, explique » : la question part à Rayle comme si Justin l'avait écrite, avec l'objet et l'unité affichée */
  function expliquer(o) { if (!o) return false; const texte = `Rayle, explique-moi « ${o.nom} » sur le graphique ${o.unite || ''} : c'est quoi, pourquoi est-il tracé, et qu'est-ce que ça veut dire ?`; let envoye = false;
    for (const w of [typeof window !== 'undefined' ? window : null, typeof window !== 'undefined' && window.parent !== window ? window.parent : null]) { try { if (w && w.RayleBus && w.RayleBus.demander('rayle:demande', texte)) { envoye = true; break; } } catch (e) { /* page parente inaccessible */ } }
    try { window.dispatchEvent(new CustomEvent('rayle:ict-explique', { detail: { texte, objet: o.nom, unite: o.unite } })); } catch (e) { /* */ }
    E.derniereQuestion = texte; if (envoye) fermerBulle(); else if (E.ui) { const b = E.ui.querySelector('[data-ict-bulle]'); b.insertAdjacentHTML('beforeend', `<p>Ouvre Rayle pour poser la question : « ${esc(texte)} »</p>`); } return envoye; }
  /* MA200 de l'unité affichée (moyenne simple des 200 dernières clôtures), pour la ligne « MA200 : prix en dessous » de la carte */
  function ma200() { try { const S = moteur.serie ? moteur.serie() : []; if (!S || S.length < 200) return null; let s = 0; for (const b of S.slice(-200)) s += b.c; const ma = s / 200, px = moteur.S.prix ?? S[S.length - 1].c; return { ma, prix: px, position: px >= ma ? 'au-dessus' : 'en dessous' }; } catch (e) { return null; } }
  function rendreUI() {
    const ui = actif() ? creerUI() : E.ui; if (!ui) return; const on = actif(), an = E.an2; ui.style.display = on && an && an.ok ? '' : 'none'; if (!on || !an || !an.ok) { fermerTout(); return; }
    const fs = fsEcran(); ui.style.fontSize = fs + 'px'; try { const h = graph.conteneur(), r = h.getBoundingClientRect(); ui.style.bottom = 'auto'; ui.style.height = Math.max(160, Math.min(h.clientHeight, window.innerHeight - r.top - 6)) + 'px'; } catch (e) { /* */ }
    const bd = badgeIct(an), badge = ui.querySelector('[data-ict-badge]'), q = s => ui.querySelector(s); q('[data-ict-badge-t]').textContent = bd.texte; badge.style.setProperty('--ict-c', bd.sens === 'haussiere' ? '#26a69a' : bd.sens === 'baissiere' ? '#ef5350' : '#9aa4ae');
    const top = basEntetes(); badge.style.top = top + 'px'; const bas = top + badge.offsetHeight + 4; for (const s of ['[data-ict-carte]', '[data-ict-bulle]']) q(s).style.top = bas + 'px';
    const carte = q('[data-ict-carte]'), L = lectureDe({ actif: null, mode: E.pref.mode }), C = L ? resumeCarte(L, { ma: ma200(), scenarios: E.scenarios || null }) : null; carte.hidden = !E.carteOuverte || !C; if (C) carte.innerHTML = `<b>${esc(C.titre)}</b>${C.lignes.map(l => `<p>${esc(l)}</p>`).join('')}`; q('[data-ict-i]').setAttribute('aria-expanded', String(!!E.carteOuverte));
    const leg = q('[data-ict-leg]'); leg.hidden = !E.legendeOuverte; q('[data-ict-leg-b]').setAttribute('aria-expanded', String(!!E.legendeOuverte)); q('[data-ict-leg-corps]').innerHTML = LEGENDE_ICT.map(([k, t]) => `<div><i style="background:${k === 'haut' ? 'rgba(38,166,154,.95)' : k === 'bas' ? 'rgba(239,83,80,.95)' : k === 'ligne' ? '#eef2f6' : 'transparent;border:1px solid #9aa4ae'}"></i>${esc(t)}</div>`).join('');
  }
  function sauverPref() { ecrire(CLE_ETAT, E.pref); }
  function marge() { /* la marge à droite (18 bougies) est gérée par le graphique : graph.ict() */ }
  const evenement = () => { try { window.dispatchEvent(new CustomEvent('rayle:ict-etat', { detail: { actif: actif(), mode: E.pref.mode } })); } catch (e) { /* */ } };
  /* réglage Essentiel / Complet */
  function regler(mode) { if (mode !== 'essentiel' && mode !== 'complet') return E.pref.mode; E.pref.mode = mode; sauverPref(); maj(true); evenement(); return mode; }
  /* ── registre forward (ajout seul) : FVG, order blocks, balayages et manipulations nés dans les 3 dernières bougies, puis résultat à 6, 12 et 24 bougies ── */
  const issue = (B, i, dir, a, N) => { const ref = B[i].c, haut = ref + 1.5 * a, bas = ref - 1.5 * a; for (let k = i + 1; k <= Math.min(B.length - 1, i + N); k++) { const b = B[k], hit = dir > 0 ? b.h >= haut : b.l <= bas, adv = dir > 0 ? b.l <= bas : b.h >= haut; if (adv) return -1; if (hit) return 1; } return 0; };
  function registre() {
    const an = E.an, B = E.B; if (!an) return; const ev = [];
    for (const z of an.fvg) ev.push({ id: z.id, famille: `fvg_${z.dir > 0 ? 'haussier' : 'baissier'}`, dir: z.dir, i: z.i });
    for (const z of an.ob) ev.push({ id: z.id, famille: `order_block_${z.dir > 0 ? 'haussier' : 'baissier'}`, dir: z.dir, i: z.i });
    for (const l of an.liquidites) if (l.tSweep != null && ['PDH', 'PDL'].includes(l.nom)) { const i = B.findIndex(b => b.t === l.tSweep); if (i > 0) ev.push({ id: l.id + '|sweep', famille: `balayage_${l.nom}`, dir: l.cote === 'BSL' ? -1 : 1, i }); }
    for (const e of an.amd) if (e.manipulation) ev.push({ id: e.id, famille: 'judas_swing_londres', dir: e.manipulation.cote === 'haut' ? -1 : 1, i: e.manipulation.i });
    const A = atrArr(B);
    for (const e of ev) { if (B.length - 1 - e.i > 3 || E.registre.some(x => x.kind === 'evenement' && x.id === e.id) || !A[e.i]) continue; E.registre.push({ kind: 'evenement', id: e.id, famille: e.famille, dir: e.dir, t: B[e.i].t, ref: B[e.i].c, atr: A[e.i], notee: maintenant() }); }
    for (const e of E.registre.filter(x => x.kind === 'evenement')) { const i = B.findIndex(b => b.t === e.t); if (i < 0) continue; for (const h of [6, 12, 24]) { if (E.registre.some(x => x.kind === 'resultat' && x.id === e.id && x.h === h) || B.length - 1 < i + h) continue; E.registre.push({ kind: 'resultat', id: e.id, h, issue: issue(B, i, e.dir, e.atr, h), notee: maintenant() }); } }
    if (E.registre.length > 4000) E.registre.splice(0, E.registre.length - 4000); ecrire(CLE_FWD, E.registre);
  }
  function atrArr(B) { const o = new Array(B.length).fill(null); let s = 0; const tr = i => Math.max(B[i].h - B[i].l, Math.abs(B[i].h - B[i - 1].c), Math.abs(B[i].l - B[i - 1].c)); for (let i = 1; i < B.length; i++) { s += tr(i); if (i > 14) s -= tr(i - 14); if (i >= 14) o[i] = s / 14; } return o; }
  /* ── bouton « Analyse ICT » : un clic calcule et dessine, un second clic efface ── */
  function basculer(v) {
    const on = v == null ? !actif() : !!v; const o = {}; for (const k of Object.keys(COUCHES_ICT)) o[k] = on; if (on) for (const k of Object.keys(COUCHES_CERVEAU)) o[k] = true; graph.couches(o);
    for (const c of racine.querySelectorAll('[data-couche]')) if (c.dataset.couche in COUCHES_ICT || (on && c.dataset.couche in COUCHES_CERVEAU)) c.checked = on;
    E.pref.actif = on; sauverPref(); if (on) { analyser(); analyser2(); E.rapport = rapportV2(); } maj(true); evenement(); return on;
  }
  /* rapport du panneau et résumé parlé : ict-v2, sur l'unité du graphique (même texte que l'outil `lecture_ict` de Rayle) */
  function rapportV2() { const L = lectureDe({ actif: null, dec: 2 }); if (!L) return { titre: 'Lecture ICT', lignes: ['Pas assez de bougies closes sur cette unité pour lire l\'ICT.'], texte: 'Pas assez de bougies closes sur cette unité pour lire l\'ICT.' }; const t = resumeIct(L); return { titre: `Lecture ICT ${L.unite || ''}`.trim(), lignes: t.split(/(?<=\.) /), texte: t, lecture: L }; }
  function maj(force = false) { const change = analyser() || force, ch2 = analyser2(); if (E.an && (change || force)) { if (!E.pret) { E.pret = true; } registre(); } if (!E.rapport || ch2 || force) E.rapport = rapportV2(); graph.ict(actif() ? modele() : null); marge(); rendreUI(); majBouton(); rendre(); }
  function majBouton() { for (const b of racine.querySelectorAll('[data-a="ict-un-clic"]')) { b.classList.toggle('actif', actif()); b.setAttribute('aria-pressed', String(actif())); } }
  /* ── panneau : rapport de la semaine ── */
  function resumeStats() {
    const st = E.stats; if (!st) return 'Mesures : chargement…'; const dist = [];
    for (const g of ['zones', 'directionnels', 'killzones']) for (const f of Object.keys(st[g] || {})) for (const fen of ['recent', 'long']) { const x = st[g][f][fen]; if (!x) continue; if (g === 'directionnels') { for (const k of ['h6', 'h12', 'h24']) if (x[k] && x[k].distingue && x[k].distingue !== 'non') { dist.push(`${f} ${fen} ${x[k].distingue}`); break; } } else if (x.distingue && x.distingue !== 'non') dist.push(`${f} ${fen} ${x.distingue}`); }
    const nbBalayage = dist.filter(d => /^balayage_/.test(d) && /moins bien/.test(d)).length;
    return `Mesures (Dukascopy, calculées le ${st.calcule}, ${st.nEssais} essais, correction de Holm) : ${dist.length} résultats se distinguent du hasard ; parmi eux, après un balayage du plus haut / bas de la veille ou de la semaine le prix a plutôt CONTINUÉ que retourné (${nbBalayage} cas « moins bien que la base »), les killzones se distinguent par leur agitation (étendue des bougies), les zones (FVG, order blocks, breakers, OTE) ne se distinguent presque pas des zones tirées au hasard. Cette lecture ne sépare pas l'effet de la tendance du moment.`;
  }
  function rendre() {
    const el = est(); if (!el) return; const R = E.rapport;
    const L = el.querySelector('[data-ict-rapport]'); if (L) { if (R && actif()) { L.hidden = false; L.innerHTML = `<h3>${esc(R.titre)}</h3><ul>${R.lignes.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`; } else { L.hidden = true; L.innerHTML = ''; } }
    const st = el.querySelector('[data-ict-stats]'); if (st) st.textContent = moteur.S.periode === 'H1' ? resumeStats().replace(/^Mesures/, 'Mesures ict-v1 (H1 seulement)') : `Mesures : les statistiques mesurées (ict-stats.json) ne concernent que le H1 (ict-v1). Aucune mesure n'existe pour le ${V2.nomUnite(moteur.S.periode)} : les éléments affichés sont des descriptions, pas des taux de réussite.`;
    const sl = el.querySelector('[data-ict-max]'); if (sl) { sl.value = E.reg.max; const o = el.querySelector('[data-ict-max-val]'); if (o) o.textContent = String(E.reg.max); }
    const r = el.querySelector('[data-ict-reg]'); if (r) { const evs = E.registre.filter(x => x.kind === 'evenement'), res = E.registre.filter(x => x.kind === 'resultat'); r.textContent = `Registre forward : ${evs.length} événement${evs.length > 1 ? 's' : ''} noté${evs.length > 1 ? 's' : ''}, ${res.length} résultat${res.length > 1 ? 's' : ''} à 6, 12 ou 24 bougies (ajout seul, hors journal manuel).`; }
  }
  /* ── voix : « Analyse ICT de la semaine » ── */
  function parlerRapport() { analyser2(); E.rapport = rapportV2(); return E.rapport.texte; }
  const commande = texte => { const n = String(texte || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, ' ');
    if (/\bquels? scenarios?\b|\bscenarios? ict\b|\bles scenarios (a|b)\b/.test(n)) { if (!actif()) basculer(true); analyser2(); const a = E.an2; if (!a || !a.ok) return 'Pas assez de bougies closes sur cette unité pour proposer un scénario.'; const px = moteur.S.prix ?? a.prix; return voixScenarios(E.cerv.noter(scenariosIct(a, { prix: px }), a, px, couches()), a.nom); }
    if (/\bict (complet|essentiel)\b/.test(n)) { const m = /complet/.test(n) ? 'complet' : 'essentiel'; if (!actif()) basculer(true); regler(m); return `ICT ${m}.`; }
    if (/\b(cache|masque|efface|desactive) (l )?ict\b/.test(n)) { basculer(false); return 'J\'ai caché l\'ICT.'; }
    if (/\b(affiche|montre|active|mets) (l )?ict\b/.test(n)) { basculer(true); return `ICT affiché en ${E.pref.mode}.`; } if (/analyse ict|ict de la semaine|rapport ict|efface l analyse ict|masque l analyse ict|ferme l analyse ict/.test(n)) { if (/efface|masque|ferme/.test(n)) { basculer(false); return 'J\'ai effacé l\'analyse ICT du graphique.'; } if (!actif()) basculer(true); else maj(true); return parlerRapport(); } return null; };
  const el0 = est(); if (el0) {
    el0.addEventListener('input', ev => { const s = ev.target.closest('[data-ict-max]'); if (s) { E.reg.max = +s.value; ecrire(CLE_REG, E.reg); maj(true); } });
    el0.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'ict-lire') { const t = parlerRapport(); try { parler(t); } catch (e) { /* */ } } else if (b.dataset.a === 'ict-legende') { E.legendeOuverte = !E.legendeOuverte; b.setAttribute('aria-pressed', String(E.legendeOuverte)); rendreUI(); } });
  }
  for (const b of racine.querySelectorAll('[data-a="ict-un-clic"]')) b.addEventListener('click', () => { basculer(); });
  if (E.pref.actif && !actif()) { try { const o = {}; for (const k of [...Object.keys(COUCHES_ICT), ...Object.keys(COUCHES_CERVEAU)]) o[k] = true; graph.couches(o); for (const c of racine.querySelectorAll('[data-couche]')) if (c.dataset.couche in COUCHES_ICT) c.checked = true; } catch (e) { /* graphique pas prêt */ } }
  let minuterie = null, resv = null; if (auto) { chargerStats().then(() => maj(true)); minuterie = setInterval(() => { try { if (actif()) maj(); } catch (e) { /* */ } }, 30000); resv = setInterval(reserver, 1500); setTimeout(reserver, 300); try { window.addEventListener('resize', reserver); } catch (e) { /* */ } }
  /* Complet : quand la plage visible change (défilement, zoom), les objets sont recalculés pour ce qui est à l'écran (anti-rebond de 150 ms dans le graphique) */
  graph.surPlage = () => { if (actif() && E.pref.mode === 'complet') { try { graph.ict(modele()); rendreUI(); } catch (e) { /* graphique pas prêt */ } } };
  return { maj, basculer, commande, rapport: () => { analyser2(); return rapportV2(); }, rapportV1: () => { analyser(); return E.an ? I.rapport(E.an, { maintenant: maintenant() }) : null; }, lecture: lectureDe, scenarios: () => { analyser2(); if (!E.an2 || !E.an2.ok) return { scenarios: [] }; const px = moteur.S.prix ?? E.an2.prix; return E.cerv.noter(scenariosIct(E.an2, { prix: px }), E.an2, px, couches()); }, cerveau: () => { analyser2(); const an = E.an2 && E.an2.ok ? E.an2 : null, px = an ? moteur.S.prix ?? an.prix : null, S = an ? E.cerv.noter(scenariosIct(an, { prix: px }), an, px, couches()) : null; return E.cerv.lecture(an, S); }, cerveauApi: E.cerv, reaffirmer() { if (E.pref.actif && !actif()) { try { const o = {}; for (const k of [...Object.keys(COUCHES_ICT), ...Object.keys(COUCHES_CERVEAU)]) o[k] = true; graph.couches(o); for (const c of racine.querySelectorAll('[data-couche]')) if (c.dataset.couche in COUCHES_ICT) c.checked = true; } catch (e) { /* */ } } maj(true); }, activer: basculer, mode: regler, etatIct: () => ({ actif: actif(), mode: E.pref.mode, carte: !!E.carteOuverte, legende: !!E.legendeOuverte }), reserver, fermerTout, ouvrirBulle, bulle: () => E.bulle, expliquer, derniereQuestion: () => E.derniereQuestion || null, analyse: () => { analyser2(); return E.an2; }, modele, unite: () => moteur.S.periode, parlerRapport, chargerStats, phraseMesure: (g, f) => phraseMesureIct(E.stats, g, f), actif, etat: () => ({ an: E.an, registre: E.registre.slice(), reg: E.reg, stats: E.stats, rapport: E.rapport }), injecter(stats) { E.stats = stats; }, detruire() { clearInterval(minuterie); clearInterval(resv); } };
}
