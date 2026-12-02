/**
 * Module 5 — Figures semblables
 * Rapport de similitude entre deux figures semblables; mesure manquante à l'aide d'une proportion;
 * reconnaître des figures semblables (piège du raisonnement additif).
 */
import { makeQ, etape, choice, randInt, chance, F, Frac, fmt, tn, texReponse, egalTex } from './util.js';
import { figuresSemblables } from './figures.js';

const FORMES = ['rectangle', 'triangle', 'trapeze'];
const NOMS = { rectangle: 'rectangles', triangle: 'triangles rectangles', trapeze: 'trapèzes rectangles' };
const RAPPORTS = { 1: [F(2), F(3), F(4), F(1, 2)], 2: [F(3, 2), F(5, 2), F(1, 2), F(3), F(1, 4)], 3: [F(3, 2), F(5, 2), F(2, 5), F(3, 4), F(5, 4), F(2, 3), F(4, 3)] };

/** Mesures entières de la figure A, compatibles avec k (pour obtenir des mesures « propres » pour B). */
function mesuresA(forme, k) {
  const kf = Frac.of(k);
  const mult = kf.d; // multiples du dénominateur de k → mesures de B entières ou à une décimale
  const n = forme === 'trapeze' ? 3 : 2;
  for (;;) {
    let m = Array.from({ length: n }, () => mult * randInt(1, Math.max(2, Math.floor(16 / mult))));
    if (forme === 'trapeze') m = [Math.max(...m) + mult, Math.min(...m), m[1]]; // grande base > petite base
    if (forme === 'rectangle' && m[0] === m[1]) continue;
    if (m.some((x) => x < 2 || x > 24)) continue;
    if (Math.max(...m) / Math.min(...m) > 3) continue; // formes pas trop aplaties (lisibles)
    return { m: m.map((x) => F(x)), k: kf };
  }
}

function etiquettes(forme, m, inconnu = -1, nom = '') {
  return m.map((x, i) => (i === inconnu ? nom || '?' : `${fmt(x)} cm`));
}

/* ------------------------------------------------------------------ */
/* Rapport de similitude                                                */
/* ------------------------------------------------------------------ */
function genSimilitude(d) {
  const forme = choice(FORMES);
  const { m: A, k } = mesuresA(forme, choice(RAPPORTS[d]));
  const B = A.map((x) => x.mul(k));
  if (B.some((x) => !(x.isInt() || x.isDecimal(1)))) return genSimilitude(d);
  const i = randInt(0, A.length - 1);
  return makeQ({
    prompt: `Les ${NOMS[forme]} A et B sont semblables. Quel est le <b>rapport de similitude</b> de la figure A à la figure B?<br><span class="muted small">Réponds par un nombre (ex. 2, 0,5 ou 2/3).</span>`,
    svg: figuresSemblables(forme, A.map((x) => x.toNumber()), B.map((x) => x.toNumber()), etiquettes(forme, A), etiquettes(forme, B)),
    answer: k, variable: 'k', answerTex: `k = ${texReponse(k)}`,
    alternatives: [{ code: 'similitudeInverse', valeur: F(1).div(k) }, { code: 'similitudeDifference', valeur: B[i].sub(A[i]) }],
    indice: 'Le rapport de similitude se calcule avec deux côtés homologues : mesure de la figure image (B) ÷ mesure de la figure initiale (A).',
    steps: [
      etape('On choisit une paire de côtés <b>homologues</b> (qui se correspondent).', `\\text{A : } ${tn(A[i])}\\text{ cm} \\quad \\longleftrightarrow \\quad \\text{B : } ${tn(B[i])}\\text{ cm}`),
      etape('Rapport de similitude de A à B = mesure dans B ÷ mesure correspondante dans A.', `k = \\frac{${tn(B[i])}}{${tn(A[i])}} = ${texReponse(k)}`),
      etape(k.cmp(1) > 0 ? 'k > 1 : la figure B est un agrandissement de A.' : 'k < 1 : la figure B est une réduction de A.', '', { final: true }),
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Mesure manquante                                                     */
/* ------------------------------------------------------------------ */
function genMesure(d) {
  const forme = choice(FORMES);
  const { m: A, k } = mesuresA(forme, choice(RAPPORTS[d]));
  const B = A.map((x) => x.mul(k));
  if (B.some((x) => !(x.isInt() || x.isDecimal(1)))) return genMesure(d);
  const lettre = choice(['x', 'y', 'a', 'm']);
  // côté connu (j) et côté inconnu (i), éventuellement dans la figure A (plus difficile)
  const i = randInt(0, A.length - 1); let j; do { j = randInt(0, A.length - 1); } while (j === i);
  const dansA = d === 3 && chance(0.5);
  const etA = A.map((x, n) => (n === i ? (dansA ? lettre : `${fmt(x)} cm`) : n === j ? `${fmt(x)} cm` : ''));
  const etB = B.map((x, n) => (n === i ? (dansA ? `${fmt(x)} cm` : lettre) : n === j ? `${fmt(x)} cm` : ''));
  const rep = dansA ? A[i] : B[i];
  const [Ai, Aj, Bi, Bj] = [dansA ? lettre : tn(A[i]), tn(A[j]), dansA ? tn(B[i]) : lettre, tn(B[j])];
  const alt = [];
  if (!dansA) { alt.push({ code: 'additif', valeur: A[i].add(B[j].sub(A[j])) }, { code: 'similitudeInverse', valeur: A[i].mul(A[j]).div(B[j]) }); }
  else { alt.push({ code: 'additif', valeur: B[i].sub(B[j].sub(A[j])) }, { code: 'similitudeInverse', valeur: B[i].mul(B[j]).div(A[j]) }); }
  if (d === 3 && !dansA && chance(0.4)) { // périmètre
    const pA = A.reduce((s, x) => s.add(x), F(0));
    const perimA = forme === 'rectangle' ? pA.mul(2) : null;
    if (perimA) {
      const pB = perimA.mul(k);
      return makeQ({
        prompt: `Les rectangles A et B sont semblables. Le périmètre du rectangle A est ${fmt(perimA)} cm. Quel est le périmètre du rectangle B?`,
        svg: figuresSemblables(forme, A.map((x) => x.toNumber()), B.map((x) => x.toNumber()), [`${fmt(A[0])} cm`, ''], [`${fmt(B[0])} cm`, '']),
        answer: pB, unit: 'cm', answerTex: `${tn(pB)}\\text{ cm}`, alternatives: [{ code: 'additif', valeur: perimA.add(B[0].sub(A[0])) }, { code: 'similitudeInverse', valeur: perimA.div(k) }],
        indice: 'Dans des figures semblables, les périmètres sont dans le même rapport que les côtés.',
        steps: [etape('Rapport de similitude (côtés homologues) :', `k = \\frac{${tn(B[0])}}{${tn(A[0])}} = ${texReponse(k)}`),
          etape('Les périmètres sont dans le même rapport que les côtés : on multiplie par k.', `P_B = ${tn(perimA)} \\times ${texReponse(k)} = ${tn(pB)}\\text{ cm}`, { final: true })],
      });
    }
  }
  return makeQ({
    prompt: `Les ${NOMS[forme]} A et B sont semblables. Trouve la mesure \\(${lettre}\\) à l'aide d'une proportion.`,
    svg: figuresSemblables(forme, A.map((x) => x.toNumber()), B.map((x) => x.toNumber()), etA, etB),
    answer: rep, unit: 'cm', variable: lettre, answerTex: `${lettre} = ${tn(rep)}\\text{ cm}`, alternatives: alt,
    indice: 'Écris une proportion avec les côtés homologues, dans le même ordre : (côté de B) / (côté de A) = (côté de B) / (côté de A).',
    steps: [
      etape('On écrit une proportion avec les côtés homologues (B sur A, des deux côtés).', `\\frac{${Bi}}{${Ai}} = \\frac{${Bj}}{${Aj}}`),
      etape('Produit croisé, puis on isole l\'inconnue.', dansA ? `${lettre} = \\frac{${tn(B[i])} \\times ${tn(A[j])}}{${tn(B[j])}} = ${tn(rep)}` : `${lettre} = \\frac{${tn(A[i])} \\times ${tn(B[j])}}{${tn(A[j])}} = ${tn(rep)}`),
      etape('Mesure manquante :', `${lettre} = ${tn(rep)}\\text{ cm}`, { final: true }),
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Ces figures sont-elles semblables?                                   */
/* ------------------------------------------------------------------ */
function genSemblables(d) {
  const L = randInt(3, 9), l = randInt(2, L - 1);
  const sembl = chance(0.5);
  let L2, l2, piege = false;
  if (sembl) { const k = choice(d === 1 ? [2, 3] : [1.5, 2.5, 2, 3]); L2 = F(L).mul(F(k)); l2 = F(l).mul(F(k)); }
  else if (chance(0.6)) { const a = randInt(2, 5); L2 = F(L + a); l2 = F(l + a); piege = true; } // on a ajouté la même longueur
  else { const k = choice([2, 3]); L2 = F(L * k); l2 = F(l * k + choice([-1, 1])); }
  const rL = L2.div(L), rl = l2.div(l);
  return makeQ({
    prompt: 'Ces deux rectangles sont-ils <b>semblables</b>?',
    svg: figuresSemblables('rectangle', [L, l], [L2.toNumber(), l2.toNumber()], [`${L} cm`, `${l} cm`], [`${fmt(L2)} cm`, `${fmt(l2)} cm`], { semblables: sembl }),
    answerType: 'choice', essais: 1, choices: [{ html: 'Oui, ils sont semblables', diag: piege ? 'additifFigures' : null }, { html: 'Non, ils ne sont pas semblables' }],
    answer: sembl ? 0 : 1, answerTex: `\\text{${sembl ? 'Oui' : 'Non'}}`,
    indice: 'Calcule le rapport des longueurs, puis celui des largeurs : sont-ils égaux?',
    steps: [
      etape('Rapport des longueurs et rapport des largeurs :', `\\frac{${tn(L2)}}{${L}} ${egalTex(rL)} \\qquad \\frac{${tn(l2)}}{${l}} ${egalTex(rl)}`),
      etape(rL.eq(rl) ? 'Les rapports sont égaux : les rectangles sont <b>semblables</b>.' : `Les rapports sont différents : les rectangles <b>ne sont pas semblables</b>.${piege ? ' Ajouter la même longueur à chaque côté ne donne pas une figure semblable : il faut <b>multiplier</b> chaque côté par le même nombre.' : ''}`, '', { final: true }),
    ],
  });
}

export const THEMES = {
  similitude: { label: 'Rapport de similitude', gen: genSimilitude },
  mesure: { label: 'Mesure manquante (figures semblables)', gen: genMesure },
  semblables: { label: 'Figures semblables ou non?', gen: genSemblables },
};
