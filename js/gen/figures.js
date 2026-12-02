/**
 * figures.js — Tables de valeurs (HTML), graphiques et figures semblables (SVG).
 * Les couleurs suivent les variables CSS du thème (clair ou sombre).
 */
import { fmt } from './util.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Table de valeurs horizontale (comme dans les cahiers) : 2 rangées.
 * xs, ys : valeurs (nombres, Frac ou null pour la case à trouver).
 */
export function tableValeurs(nomX, nomY, xs, ys, { inconnue = '?' } = {}) {
  const cell = (v) => (v === null || v === undefined ? `<td class="tv-manque">${esc(inconnue)}</td>` : `<td>${esc(fmt(v))}</td>`);
  return `<div class="tv-wrap"><table class="tvals" aria-label="Table de valeurs">
    <tr><th scope="row">${esc(nomX)}</th>${xs.map(cell).join('')}</tr>
    <tr><th scope="row">${esc(nomY)}</th>${ys.map(cell).join('')}</tr></table></div>`;
}

/** Tableau simple à une rangée de données (ex. le temps de Maude). */
export function tableauDonnees(entetes, valeurs, titreLigne = '') {
  return `<div class="tv-wrap"><table class="tvals">
    <tr>${titreLigne ? '<th></th>' : ''}${entetes.map((e) => `<th scope="col">${esc(e)}</th>`).join('')}</tr>
    <tr>${titreLigne ? `<th scope="row">${esc(titreLigne)}</th>` : ''}${valeurs.map((v) => `<td>${esc(typeof v === 'number' ? fmt(v) : v)}</td>`).join('')}</tr></table></div>`;
}

/* ------------------------------------------------------------------ */
/* Graphique cartésien (1er quadrant)                                  */
/* ------------------------------------------------------------------ */
/** « Belle » graduation : pas de 1, 2, 5 × 10^n. */
function pasGraduation(max, cible = 5) {
  const brut = max / cible;
  const p = 10 ** Math.floor(Math.log10(brut));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= brut) || 10 * p;
}

/**
 * @param f        fonction x → y (ou null pour points seuls)
 * @param opts     { xmax, ymax, points: [[x,y]], nomX, nomY, etiquettes: true }
 */
export function graphique(f, { xmax, ymax, points = [], nomX = 'x', nomY = 'y', etiquettes = true, xmin = 0 } = {}) {
  const W = 380, H = 280, g = 52, d = 18, h = 20, b = 44;
  const pw = W - g - d, ph = H - h - b;
  const sx = (x) => g + ((x - xmin) / (xmax - xmin)) * pw;
  const sy = (y) => H - b - (y / ymax) * ph;
  const px = pasGraduation(xmax - xmin), py = pasGraduation(ymax);
  let s = '';
  // quadrillage et graduations
  for (let x = xmin; x <= xmax + 1e-9; x += px) {
    s += `<line x1="${sx(x)}" y1="${sy(0)}" x2="${sx(x)}" y2="${sy(ymax)}" class="gr-grille"/>`;
    s += `<text x="${sx(x)}" y="${sy(0) + 15}" text-anchor="middle" class="gr-grad">${esc(fmt(x))}</text>`;
  }
  for (let y = 0; y <= ymax + 1e-9; y += py) {
    s += `<line x1="${sx(xmin)}" y1="${sy(y)}" x2="${sx(xmax)}" y2="${sy(y)}" class="gr-grille"/>`;
    if (y) s += `<text x="${sx(xmin) - 6}" y="${sy(y) + 4}" text-anchor="end" class="gr-grad">${esc(fmt(y))}</text>`;
  }
  // axes
  s += `<line x1="${sx(xmin)}" y1="${sy(0)}" x2="${sx(xmax) + 10}" y2="${sy(0)}" class="gr-axe" marker-end="url(#fl)"/>`;
  s += `<line x1="${sx(xmin)}" y1="${sy(0)}" x2="${sx(xmin)}" y2="${sy(ymax) - 10}" class="gr-axe" marker-end="url(#fl)"/>`;
  s += `<text x="${(sx(xmin) + sx(xmax)) / 2}" y="${H - 8}" text-anchor="middle" class="gr-nom">${esc(nomX)}</text>`;
  s += `<text x="14" y="${(sy(0) + sy(ymax)) / 2}" text-anchor="middle" class="gr-nom" transform="rotate(-90 14 ${(sy(0) + sy(ymax)) / 2})">${esc(nomY)}</text>`;
  // courbe
  if (f) {
    const pts = [];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const x = xmin + ((xmax - xmin) * i) / n;
      const y = f(x);
      if (!isFinite(y) || y < -0.0001 || y > ymax * 1.02) { if (pts.length) pts.push(null); continue; }
      pts.push([sx(x), sy(y)]);
    }
    let dpath = '', lever = true;
    pts.forEach((p) => { if (!p) { lever = true; return; } dpath += `${lever ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)} `; lever = false; });
    s += `<path d="${dpath}" class="gr-courbe"/>`;
  }
  points.forEach(([x, y], i) => {
    s += `<circle cx="${sx(x)}" cy="${sy(y)}" r="4.5" class="gr-point gp${i % 3}"/>`;
    if (etiquettes) {
      const droite = sx(x) < W - 90;
      s += `<text x="${sx(x) + (droite ? 8 : -8)}" y="${sy(y) - 8}" text-anchor="${droite ? 'start' : 'end'}" class="gr-etiq">(${esc(fmt(x))}, ${esc(fmt(y))})</text>`;
    }
  });
  return `<svg class="figure graphique" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graphique de ${esc(nomY)} selon ${esc(nomX)}" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="gr-fleche"/></marker></defs>${s}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Figures semblables                                                  */
/* ------------------------------------------------------------------ */
function etiquette(x, y, t, anchor = 'middle', cls = 'fig-label') {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle" class="${cls}">${esc(t)}</text>`;
}
/** Étiquette à l'extérieur du côté PQ (polygone en sens horaire à l'écran). */
function cote(P, Q, t, off = 15) {
  const mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2, dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy);
  const nx = dy / L, ny = -dx / L;
  const anchor = Math.abs(nx) > 0.6 ? (nx > 0 ? 'start' : 'end') : 'middle';
  return etiquette(mx + nx * off, my + ny * off, t, anchor, t === '?' || /^[a-z]$/.test(t) ? 'fig-label fig-inconnue' : 'fig-label');
}

/**
 * Deux figures semblables côte à côte.
 * @param forme  'rectangle' | 'triangle' | 'trapeze'
 * @param dimsA  mesures de la figure A (pour le dessin : proportions réelles)
 * @param k      rapport de similitude (dessin seulement)
 * @param etA, etB  étiquettes des côtés (texte ou '' pour rien)
 */
export function figuresSemblables(forme, dimsA, dimsB, etA, etB, { nomA = 'A', nomB = 'B', semblables = true } = {}) {
  const W = 440, H = 240;
  // Échelle commune : la plus grande des deux figures occupe ~150 px
  const taille = (dims) => (forme === 'rectangle' ? Math.max(dims[0], dims[1]) : forme === 'triangle' ? Math.max(dims[0], dims[1]) : Math.max(dims[0], dims[1], dims[2]));
  // Chaque figure a sa propre échelle : la plus petite reste lisible (au moins 55 % de la grande).
  const tA = taille(dimsA), tB = taille(dimsB), tMax = Math.max(tA, tB);
  const echelle = (t) => Math.max(150 * t / tMax, 82) / t;
  const pasAEchelle = Math.min(tA, tB) / tMax < 82 / 150;
  let e;
  const dessin = (dims, et, x0, nom) => {
    e = echelle(taille(dims));
    let pts;
    if (forme === 'rectangle') {
      const [L, l] = dims.map((v) => v * e);
      pts = [[x0, 200 - l], [x0 + L, 200 - l], [x0 + L, 200], [x0, 200]];
      return poly(pts) + cote(pts[0], pts[1], et[0]) + cote(pts[3], pts[0], et[1]) + etiquette(x0 + L / 2, 200 - l / 2, nom, 'middle', 'fig-nom');
    }
    if (forme === 'triangle') { // triangle rectangle : base, hauteur, hypoténuse
      const [B, Hh] = dims.map((v) => v * e);
      pts = [[x0, 200 - Hh], [x0 + B, 200], [x0, 200]];
      return poly(pts) + cote(pts[2], pts[0], et[1]) + cote(pts[1], pts[2], et[0]) + cote(pts[0], pts[1], et[2] || '')
        + `<polyline points="${x0 + 10},200 ${x0 + 10},190 ${x0},190" class="fig-thin"/>` + etiquette(x0 + B / 3, 200 - Hh / 3, nom, 'middle', 'fig-nom');
    }
    // trapèze rectangle : grande base, petite base, hauteur
    const [GB, PB, Hh] = dims.map((v) => v * e);
    pts = [[x0, 200 - Hh], [x0 + PB, 200 - Hh], [x0 + GB, 200], [x0, 200]];
    return poly(pts) + cote(pts[0], pts[1], et[1]) + cote(pts[2], pts[3], et[0]) + cote(pts[3], pts[0], et[2])
      + etiquette(x0 + GB / 2.6, 200 - Hh / 2, nom, 'middle', 'fig-nom');
  };
  const largeur = (dims) => dims[0] * echelle(taille(dims));
  const wA = largeur(dimsA), wB = largeur(dimsB);
  const espace = Math.max(75, (W - wA - wB) / 3);
  const xA = Math.max(40, (W - wA - wB - espace) / 2);
  const xB = xA + wA + espace;
  return `<svg class="figure semblables" viewBox="0 0 ${W} ${H}" role="img" aria-label="Figure ${esc(nomA)} et figure ${esc(nomB)}${semblables ? ' (figures semblables)' : ''}" xmlns="http://www.w3.org/2000/svg">
    ${dessin(dimsA, etA, xA, nomA)}${dessin(dimsB, etB, xB, nomB)}${pasAEchelle ? `<text x="${W - 6}" y="${H - 6}" text-anchor="end" class="fig-caption">Figures pas à l'échelle</text>` : ''}</svg>`;
}
function poly(pts) { return `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" class="fig-shape"/>`; }
