/**
 * Module 1 — Rapports et taux
 * PDA, Arithmétique (sens de la proportionnalité) : reconnaître un rapport et un taux,
 * rapport réduit, taux unitaire, interpréter un rapport dans une situation.
 */
import { makeQ, etape, choice, randInt, shuffle, pgcd, reduire, fmt, tn, F, fracTexte, texRapport, texReponse, texArgent, chance, de } from './util.js';
import { tableauDonnees as tableau } from './figures.js';

/* ------------------------------------------------------------------ */
/* Rapport ou taux?                                                    */
/* ------------------------------------------------------------------ */
// [numérateur, dénominateur, 'rapport'|'taux', justification]
const PAIRES_MOTS = [
  ['Nombre de garçons au conseil des élèves', 'Nombre de filles au conseil des élèves', 'rapport', 'on compare deux nombres de personnes (même unité)'],
  ['Distance parcourue par une automobile', 'Durée du trajet', 'taux', 'on compare une distance et un temps (unités différentes)'],
  ['Taille d\'un joueur de basketball', 'Hauteur d\'un panier de basketball', 'rapport', 'on compare deux longueurs (même unité)'],
  ['Quantité de farine pour des biscuits', 'Nombre d\'œufs pour les biscuits', 'taux', 'on compare une masse et un nombre d\'œufs (unités différentes)'],
  ['Temps consacré aux devoirs', 'Temps consacré aux jeux vidéo', 'rapport', 'on compare deux durées (même unité)'],
  ['Quantité de savon à vaisselle', 'Quantité d\'eau', 'rapport', 'on compare deux volumes (même unité)'],
  ['Nombre de grammes de sucre', 'Prix d\'un gramme de sucre', 'taux', 'on compare une masse et un montant d\'argent (unités différentes)'],
  ['Taille d\'une personne', 'Poids d\'une personne', 'taux', 'on compare une longueur et une masse (unités différentes)'],
  ['Nombre de buts marqués', 'Nombre de matchs joués', 'taux', 'on compare des buts et des matchs : ce ne sont pas les mêmes « objets »'],
  ['Nombre d\'élèves qui ont réussi', 'Nombre total d\'élèves', 'rapport', 'on compare deux nombres d\'élèves (même unité)'],
  ['Prix payé', 'Nombre de litres d\'essence', 'taux', 'on compare un montant d\'argent et un volume (unités différentes)'],
  ['Nombre de battements du cœur', 'Nombre de minutes', 'taux', 'on compare des battements et un temps (unités différentes)'],
  ['Largeur d\'un écran', 'Hauteur de l\'écran', 'rapport', 'on compare deux longueurs (même unité)'],
  ['Nombre de pages lues', 'Temps de lecture', 'taux', 'on compare des pages et un temps (unités différentes)'],
];
// [num, uniteNum, den, uniteDen, type]
const PAIRES_NOMBRES = [
  () => [randInt(2, 9) * 15, 'km', randInt(2, 5), 'h', 'taux'],
  () => [randInt(8, 15), 'filles', randInt(8, 15), 'garçons', 'rapport', 'filles et garçons sont des élèves : même unité'],
  () => [randInt(12, 30), 'élèves', randInt(2, 6), 'équipes', 'taux'],
  () => [randInt(3, 9) * 25, 'mL de sirop', randInt(1, 4) * 250, 'mL d\'eau', 'rapport', 'deux volumes en mL'],
  () => [randInt(2, 9) + ',' + choice(['25', '50', '75']) + ' $', '', randInt(2, 6), 'kg', 'taux'],
  () => [randInt(140, 190), 'cm', randInt(200, 305), 'cm', 'rapport', 'deux longueurs en cm'],
  () => [randInt(60, 95), 'battements', 1, 'min', 'taux'],
  () => [randInt(3, 9) * 10, 'min de lecture', randInt(2, 6) * 10, 'min de sport', 'rapport', 'deux durées en minutes'],
];

function genDistinguer(d) {
  let num, den, type, pourquoi;
  if (d === 1 || (d === 3 && chance(0.5))) {
    const p = choice(d === 3 ? PAIRES_MOTS.slice(6) : PAIRES_MOTS.slice(0, 8));
    [num, den, type, pourquoi] = p;
  } else {
    const p = choice(PAIRES_NOMBRES)();
    num = `${p[0]}${p[1] ? ' ' + p[1] : ''}`; den = `${p[2]} ${p[3]}`; type = p[4];
    pourquoi = p[5] || 'les deux quantités ont des unités différentes';
  }
  const ok = type === 'rapport' ? 0 : 1;
  return makeQ({
    prompt: 'Cette fraction représente-t-elle un <b>rapport</b> ou un <b>taux</b>?',
    html: `<div class="qfrac">${fracTexte(num, den)}</div>`,
    answerType: 'choice', essais: 1,
    choices: [{ html: 'Un rapport', diag: ok === 1 ? 'tauxRapport' : null }, { html: 'Un taux', diag: ok === 0 ? 'tauxRapport' : null }],
    answer: ok, answerTex: `\\text{Un ${type}}`,
    source: `${num} / ${den}`,
    steps: [
      etape('Un <b>rapport</b> compare deux quantités de <b>même nature</b> (même unité). Un <b>taux</b> compare deux quantités de nature <b>différente</b> (unités différentes).'),
      etape(`Ici, ${pourquoi}.`),
      etape(`C'est donc un <b>${type}</b>.`, '', { final: true }),
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Réduire un rapport (conserver le mode d'écriture)                   */
/* ------------------------------------------------------------------ */
function paireReduite(max = 9) {
  let a, b;
  do { a = randInt(1, max); b = randInt(1, max); } while (a === b || pgcd(a, b) !== 1);
  return [a, b];
}
function genReduire(d) {
  const notation = choice([':', '/']);
  let a, b, p, q, k, etapes;
  if (d < 3 || chance(0.5)) {
    [p, q] = paireReduite(d === 1 ? 7 : 12);
    k = d === 1 ? randInt(2, 6) : choice([6, 8, 9, 12, 15, 18, 25, 50]);
    a = p * k; b = q * k;
    etapes = [etape(`On cherche le PGCD de ${a} et ${b} : c'est ${k}.`, `\\text{PGCD}(${a},\\ ${b}) = ${k}`),
      etape(`On divise les deux termes par ${k}.`, `${texRapport(a, b, notation)} = ${texRapport(`${a} \\div ${k}`, `${b} \\div ${k}`, notation)}`)];
  } else { // décimaux : on multiplie d'abord pour obtenir des entiers
    [p, q] = paireReduite(9);
    const m = choice([2, 4, 5]);
    const ad = F(p * m, 10), bd = F(q * m, 10);
    a = ad; b = bd;
    etapes = [etape('On multiplie d\'abord les deux termes par 10 pour obtenir des nombres entiers.', `${texRapport(ad, bd, notation)} = ${texRapport(p * m, q * m, notation)}`),
      etape(`On divise ensuite par le PGCD, ${m}.`, `${texRapport(p * m, q * m, notation)} = ${texRapport(p, q, notation)}`)];
  }
  return makeQ({
    prompt: `Réduis le rapport suivant. <b>Conserve le mode d'écriture.</b>`,
    tex: texRapport(a, b, notation),
    answerType: 'ratio', notation, answer: [p, q], answerTex: texRapport(p, q, notation),
    alternatives: [{ code: 'rapportInverse', rapport: [q, p] }],
    indice: 'Cherche le plus grand nombre qui divise les deux termes (le PGCD).',
    steps: [...etapes, etape('Rapport réduit :', texRapport(p, q, notation), { final: true })],
  });
}

/* ------------------------------------------------------------------ */
/* Taux unitaire                                                       */
/* ------------------------------------------------------------------ */
// Chaque contexte renvoie { num, den, uN, uD, unite (du taux), dec (arrondi permis), argent }
const TAUX = [
  (d) => { const u = choice(d === 1 ? [60, 75, 80, 90] : [72, 84, 96, 105]); const t = randInt(2, d === 3 ? 7 : 4); return { num: u * t, den: t, uN: 'km', uD: 'h', unite: 'km/h' }; },
  (d) => { const u = choice([125, 250, 375, 750, 450]); const t = randInt(2, 8); return { num: u * t, den: t, uN: 'kW', uD: 'h', unite: 'kW/h' }; },
  (d) => { const u = randInt(18, 32); const t = randInt(3, 8); return { num: u * t, den: t, uN: 'élèves', uD: 'groupes', unite: 'élèves/groupe' }; },
  (d) => { const u = d === 1 ? randInt(30, 60) : choice([42.5, 45, 37.5, 62.5]); const t = choice([2, 3, 4, 5, 8]); return { num: F(u).mul(t), den: t, uN: 'km', uD: 'h', unite: 'km/h' }; },
  (d) => { const cents = d === 1 ? choice([25, 50, 75, 125, 150]) : randInt(15, 95); const n = randInt(4, 12); return { num: F(cents * n, 100), den: n, uN: '$', uD: 'muffins', unite: '$/muffin', argent: true }; },
  (d) => { const u = choice([13, 15, 26, 45, 65]); const s = randInt(3, 9); return { num: u * s, den: s, uN: 'habitants', uD: 'km^2', unite: 'habitants/km²' }; },
  (d) => { const u = choice([25, 45, 50, 125]); const l = choice([2, 4, 5]); return { num: u * l, den: l, uN: 'g', uD: 'L', unite: 'g/L' }; },
  (d) => { const u = choice([1.2, 1.25, 1.4, 1.5]); const s = choice([10, 15, 20]); return { num: F(u).mul(s), den: s, uN: 'battements', uD: 's', unite: 'battements/s' }; },
  (d) => { const u = choice([12, 15, 18, 24]); const c = choice([2.5, 1.5, 0.5]); return { num: F(u).mul(F(c)), den: F(c), uN: 'pages', uD: 'h', unite: 'pages/h' }; },
  (d) => { const prix = choice([10.5, 12.6, 4.8, 7.2]); const n = choice([6, 12, 24]); return { num: F(prix), den: n, uN: '$', uD: 'bonbons', unite: '$/bonbon', argent: true }; },
];
function genUnitaire(d) {
  const c = choice(d === 1 ? TAUX.slice(0, 4) : d === 2 ? TAUX.slice(2, 8) : TAUX.slice(3))(d);
  const num = F(c.num), den = F(c.den);
  const rep = num.div(den);
  const affNum = c.argent ? `${texArgent(num)}\\,\\$` : `${tn(num)}\\ \\text{${c.uN}}`;
  const affDen = `${tn(den)}\\ ${c.uD === 'km^2' ? '\\text{km}^2' : `\\text{${c.uD}}`}`;
  const tol = c.argent ? 0.0051 : undefined;
  return makeQ({
    prompt: `Réécris ce taux sous la forme d'un <b>taux unitaire</b>${c.argent ? ' (arrondis au cent près au besoin)' : ''}.`,
    tex: `\\frac{${affNum}}{${affDen}} = \\ ?`,
    answerType: 'number', answer: rep, tolerance: tol, unit: c.unite,
    answerTex: `${texReponse(rep)}\\text{ ${c.unite.replace('$', '\\$').replace('²', '')}}${c.unite.includes('²') ? '^2' : ''}`,
    alternatives: [{ code: 'tauxInverse', valeur: den.div(num) }],
    indice: `Un taux unitaire a 1 comme dénominateur : divise les deux termes par ${fmt(den)}.`,
    steps: [
      etape('Un taux unitaire est un taux dont le deuxième terme (le dénominateur) est 1.'),
      etape(`On divise les deux termes par ${fmt(den)}.`, `\\frac{${affNum}}{${affDen}} = \\frac{${affNum} \\div ${tn(den)}}{${affDen} \\div ${tn(den)}}`),
      etape('Taux unitaire :', `${texReponse(rep)}\\text{ ${c.unite.replace('$', '\\$').replace('²', '')}}${c.unite.includes('²') ? '^2' : ''}`, { final: true }),
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Rapport réduit dans une situation                                   */
/* ------------------------------------------------------------------ */
const ACTIVITES = ['Course', 'Lecture', 'Devoirs', 'Réseaux sociaux', 'Garder des enfants', 'Musique'];
const SITUATIONS = [
  () => { // classe : filles / garçons / total
    const [p, q] = paireReduite(5); const k = randInt(2, 4); const f = p * k, g = q * k;
    const v = choice([['filles', 'garçons', f, g], ['garçons', 'filles', g, f], ['filles', 'élèves au total', f, f + g], ['garçons', 'élèves au total', g, f + g]]);
    const alt = v[1] === 'élèves au total' ? [{ code: 'partieTout', rapport: reduire(v[2], v[3] - v[2]) }] : [{ code: 'partieTout', rapport: reduire(v[2], f + g) }];
    return { texte: `Dans une classe, il y a ${f} filles et ${g} garçons. Quel est le rapport du nombre de ${v[0]} au nombre ${de(v[1])}?`, a: v[2], b: v[3], alt,
      etapes: v[1] === 'élèves au total' ? [etape(`Nombre total d'élèves : ${f} + ${g} = ${f + g}.`)] : [] };
  },
  () => { // mémoire
    const T = choice([32, 64, 128]); const u = T / choice([4, 8, 16]) * randInt(1, 3);
    return { texte: `Sur un appareil de ${T} Go de mémoire, ${u} Go sont utilisés. Le reste est inutilisé. Quel est le rapport de la mémoire inutilisée à la mémoire utilisée?`, a: T - u, b: u,
      etapes: [etape(`Mémoire inutilisée : ${T} − ${u} = ${T - u} Go.`)], alt: [{ code: 'partieTout', rapport: reduire(T - u, T) }] };
  },
  () => { // dé
    const f = choice([6, 8, 10, 12, 20]); const m = choice(f % 3 === 0 ? [3] : [2, 5].filter((x) => f % x === 0));
    const mult = f / m;
    return { texte: `On lance un dé à ${f} faces numérotées de 1 à ${f}. Quel est le rapport du nombre de faces qui sont des multiples de ${m} au nombre de faces qui ne le sont pas?`, a: mult, b: f - mult,
      etapes: [etape(`Multiples de ${m} : ${Array.from({ length: mult }, (_, i) => (i + 1) * m).join(', ')} (${mult} faces). Les autres : ${f} − ${mult} = ${f - mult} faces.`)], alt: [{ code: 'partieTout', rapport: reduire(mult, f) }] };
  },
  () => { // examens
    const n1 = choice([55, 60, 65, 70, 75]); const gain = choice([5, 10, 15]);
    return { texte: `À mon 1<sup>er</sup> examen de mathématique, j'ai eu ${n1} %. Au 2<sup>e</sup>, j'ai eu ${n1 + gain} %. Quel est le rapport entre mon amélioration et ma note au 1<sup>er</sup> examen?`, a: gain, b: n1,
      etapes: [etape(`Amélioration : ${n1 + gain} − ${n1} = ${gain} points.`)], alt: [{ code: 'partieTout', rapport: reduire(gain, n1 + gain) }] };
  },
  () => { // recette
    const [p, q] = paireReduite(5); const k = choice([2, 3, 4]);
    return { texte: `Une recette de punch demande ${p * k * 250} mL de jus de fruits pour ${q * k * 250} mL d'eau pétillante. Quel est le rapport de la quantité de jus à la quantité d'eau pétillante?`, a: p * k * 250, b: q * k * 250, etapes: [], alt: [{ code: 'partieTout', rapport: reduire(p * k * 250, (p + q) * k * 250) }] };
  },
  () => { // temps de Maude (tableau)
    const acts = shuffle(ACTIVITES).slice(0, 5);
    const temps = acts.map(() => choice([30, 45, 60, 75, 90, 120, 150, 180, 210, 240, 360, 720]));
    let i, j;
    do { i = randInt(0, 4); j = randInt(0, 4); } while (i === j || temps[i] === temps[j]);
    return { texte: `Voici le temps (en minutes) que Maude a consacré à différentes activités cette semaine. Compare le temps de <b>${acts[i]}</b> au temps de <b>${acts[j]}</b> à l'aide d'un rapport réduit.`,
      html: tableau(acts, temps, 'Temps (min)'), a: temps[i], b: temps[j], etapes: [], alt: [] };
  },
];
function genSituation(d) {
  const s = choice(d === 1 ? [SITUATIONS[0], SITUATIONS[4], SITUATIONS[5]] : d === 2 ? SITUATIONS.slice(0, 6) : [SITUATIONS[1], SITUATIONS[2], SITUATIONS[3], SITUATIONS[5]])();
  const [p, q] = reduire(s.a, s.b);
  const k = pgcd(s.a, s.b);
  return makeQ({
    prompt: `${s.texte}<br><span class="muted small">Réponds par un rapport réduit (ex. 2 : 3).</span>`,
    html: s.html || '',
    answerType: 'ratio', notation: ':', answer: [p, q], answerTex: `${p} : ${q}`,
    alternatives: [{ code: 'rapportInverse', rapport: [q, p] }, ...(s.alt || [])],
    indice: 'Écris d\'abord les deux quantités dans l\'ordre demandé (la première mentionnée en premier), puis réduis.',
    steps: [...s.etapes,
      etape('On écrit les quantités dans l\'ordre de la question.', `${tn(s.a)} : ${tn(s.b)}`),
      ...(k > 1 ? [etape(`On divise les deux termes par leur PGCD, ${k}.`, `${tn(s.a)} : ${tn(s.b)} = ${p} : ${q}`)] : []),
      etape('Rapport réduit :', `${p} : ${q}`, { final: true })],
  });
}

export const THEMES = {
  distinguer: { label: 'Rapport ou taux?', gen: genDistinguer },
  reduire: { label: 'Réduire un rapport', gen: genReduire },
  unitaire: { label: 'Taux unitaire', gen: genUnitaire },
  situation: { label: 'Rapport réduit en situation', gen: genSituation },
};
