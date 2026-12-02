/**
 * Module 4 — Situations proportionnelles et inversement proportionnelles
 * Reconnaître le type de situation (contexte, table de valeurs, graphique) et le justifier;
 * coefficient de proportionnalité ou produit constant; règle (y = kx ou y = c/x); valeur manquante.
 */
import { makeQ, etape, choice, randInt, chance, shuffle, sample, F, Frac, fmt, tn, texReponse, egalTex } from './util.js';
import { tableValeurs, graphique } from './figures.js';

export const TYPES = { directe: 0, inverse: 1, autre: 2 };
const NOMS_TYPES = ['Proportionnelle (directe)', 'Inversement proportionnelle', 'Ni l\'une ni l\'autre (autre)'];
const COURTS = ['proportionnelle (directe)', 'inversement proportionnelle', 'autre (ni directe ni inverse)'];
/** Choix de type, avec diagnostic attaché aux mauvais choix (choisi selon la situation réelle). */
function choixTypes(type, sousType = '') {
  return NOMS_TYPES.map((html, i) => {
    let diag = null;
    if (i !== TYPES[type]) {
      if (i === 1 && sousType === 'decroissante') diag = 'decroissantInverse';
      else if (i === 0 && sousType === 'croissante') diag = 'croissantDirecte';
      else if (i === 0 && type === 'inverse') diag = 'confondreTypes';
      else if (i === 1 && type === 'directe') diag = 'confondreTypes';
    }
    return { html, diag };
  });
}

/* ------------------------------------------------------------------ */
/* Contextes                                                            */
/* ------------------------------------------------------------------ */
// { texte, type, sous (croissante/decroissante pour « autre »), test (la question à se poser) }
const CONTEXTES = [
  () => ({ texte: `Un gardien de nuit gagne ${choice([18, 20, 22])} $ de l'heure pour assurer la surveillance d'un édifice. On s'intéresse à la relation entre le nombre d'heures travaillées et son salaire.`, type: 'directe', test: 'Si on double le nombre d\'heures, le salaire double aussi.' }),
  () => ({ texte: `S'il travaille à vitesse constante, le fermier Gus a besoin de ${choice([3, 4, 5])} heures pour installer ${choice([100, 120])} m de clôture. On s'intéresse à la relation entre la longueur de clôture à installer et le temps nécessaire.`, type: 'directe', test: 'Si on triple la longueur de clôture, le temps est aussi triplé.' }),
  () => ({ texte: `Pour féliciter les élèves méritants d'une classe, une enseignante a acheté ${choice([4, 5, 6])} pizzas de ${choice([6, 8])} pointes chacune. On s'intéresse à la relation entre le nombre d'élèves méritants et le nombre de pointes de pizza que chacun aura.`, type: 'inverse', test: 'Si on double le nombre d\'élèves, chacun aura deux fois moins de pointes (divisé par 2).' }),
  () => ({ texte: `Carl participe à une course à relais de ${choice([30, 40, 60])} km. Chaque participant de l'équipe court exactement la même distance. On s'intéresse à la relation entre le nombre de coureurs dans l'équipe et la distance parcourue par chacun.`, type: 'inverse', test: 'Si on double le nombre de coureurs, chacun court la moitié de la distance.' }),
  () => ({ texte: `Un groupe d'amis a gagné ${fmt(choice([40000, 50000, 60000]))} $ à la loterie. Le montant est partagé également. On s'intéresse à la relation entre le nombre de personnes qui ont acheté le billet et le montant reçu par chacune.`, type: 'inverse', test: 'Si le nombre de personnes double, chacune reçoit la moitié du montant.' }),
  () => ({ texte: `Marie achète du ruban vendu ${choice(['1,50', '2,25', '0,80'])} $ le mètre. On s'intéresse à la relation entre la longueur de ruban achetée et le coût.`, type: 'directe', test: 'Si on achète 3 fois plus de ruban, on paie 3 fois plus cher.' }),
  () => ({ texte: `Un taxi demande ${choice(['3,50', '4,10', '3,75'])} $ au départ, puis ${choice(['1,75', '2,05'])} $ par kilomètre parcouru. On s'intéresse à la relation entre la distance parcourue et le prix de la course.`, type: 'autre', sous: 'croissante', test: 'Si on double la distance, le prix ne double pas, à cause du montant de départ. (Pour 0 km, on paie déjà quelque chose.)' }),
  () => ({ texte: `Pour parcourir ${choice([240, 300, 360])} km, une automobiliste peut rouler plus ou moins vite. On s'intéresse à la relation entre sa vitesse moyenne et la durée du trajet.`, type: 'inverse', test: 'Si on roule deux fois plus vite, le trajet dure deux fois moins de temps.' }),
  () => ({ texte: `Une piscine contient déjà ${choice([5000, 8000])} L d'eau. On la remplit avec un boyau qui ajoute ${choice([20, 25, 30])} L par minute. On s'intéresse à la relation entre le temps de remplissage et la quantité d'eau dans la piscine.`, type: 'autre', sous: 'croissante', test: 'Si on double le temps, la quantité d\'eau ne double pas : il y avait déjà de l\'eau au départ.' }),
  () => ({ texte: `Une chandelle de ${choice([20, 24, 30])} cm brûle à vitesse constante. On s'intéresse à la relation entre le temps écoulé et la hauteur de la chandelle.`, type: 'autre', sous: 'decroissante', test: 'Quand le temps double, la hauteur n\'est pas divisée par 2 : elle diminue toujours du même nombre de centimètres.' }),
  () => ({ texte: `Pour une fête, on prépare de la limonade : ${choice([2, 3])} tasses de sucre pour ${choice([8, 12])} tasses d'eau. On s'intéresse à la relation entre la quantité d'eau et la quantité de sucre, en gardant le même goût.`, type: 'directe', test: 'Si on double la quantité d\'eau, il faut doubler la quantité de sucre.' }),
  () => ({ texte: `Des ouvriers doivent repeindre une école. Ils travaillent tous au même rythme. On s'intéresse à la relation entre le nombre d'ouvriers et le nombre de jours pour finir le travail.`, type: 'inverse', test: 'Avec deux fois plus d\'ouvriers, le travail prend deux fois moins de jours.' }),
  () => ({ texte: `Après 12 minutes, une voiture a parcouru 24 km. Après 20 minutes, elle a parcouru 32 km, et après 28 minutes, 40 km. On s'intéresse à la relation entre le temps et la distance parcourue.`, type: 'autre', sous: 'croissante', test: 'Les rapports distance/temps ne sont pas égaux : 24/12 = 2, mais 32/20 = 1,6.' }),
  () => ({ texte: `Un forfait de cellulaire coûte ${choice([25, 30, 35])} $ par mois, peu importe le nombre de textos envoyés. On s'intéresse à la relation entre le nombre de textos et le prix payé.`, type: 'autre', sous: 'constante', test: 'Le prix ne change pas, peu importe le nombre de textos.' }),
];
function genTypeContexte(d) {
  const pool = d === 1 ? [0, 1, 2, 3, 5, 10, 11] : d === 2 ? [0, 2, 4, 5, 6, 7, 8, 11] : [3, 4, 6, 7, 8, 9, 12, 13];
  const c = CONTEXTES[choice(pool)]();
  return makeQ({
    prompt: `${c.texte}<br><b>De quel type de situation s'agit-il?</b>`, answerType: 'choice', choices: choixTypes(c.type, c.sous), answer: TYPES[c.type],
    answerTex: `\\text{${NOMS_TYPES[TYPES[c.type]]}}`, essais: 2,
    indice: 'Pose-toi la question : si on double la première quantité, est-ce que la deuxième double, est divisée par 2, ou ni l\'un ni l\'autre?',
    steps: [etape('On se demande ce qui arrive quand on double (ou triple) la première quantité.'), etape(c.test),
      etape(`C'est une situation <b>${COURTS[TYPES[c.type]]}</b>.`, '', { final: true })],
  });
}

/* ------------------------------------------------------------------ */
/* Tables de valeurs                                                    */
/* ------------------------------------------------------------------ */
const NOMS_VARS = [['Var. ind.', 'Var. dép.'], ['x', 'y'], ['Nombre de billets', 'Prix ($)'], ['Temps (h)', 'Distance (km)'], ['Nombre de personnes', 'Part de chacun ($)'], ['Vitesse (km/h)', 'Durée (h)']];
const COEFS = { 1: [2, 3, 4, 5, 6, 10], 2: [1.5, 2.5, 7, 8, 12, 0.5], 3: [0.25, 1.2, 3.5, 7.5, 0.4, 2.4] };
const PRODUITS = { 1: [12, 24, 36, 60, 100], 2: [48, 72, 120, 180, 240], 3: [360, 500, 600, 1000, 2000] };

/** Génère une table { type, sous, xs, ys, k, c }. */
export function tableAuHasard(type, d, n = 5) {
  if (type === 'directe') {
    const k = F(choice(COEFS[d]));
    const xs = sample(d === 1 ? [1, 2, 3, 4, 5, 6, 8, 10] : [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20], n).sort((a, b) => a - b).map((v) => F(v));
    return { type, xs, ys: xs.map((x) => x.mul(k)), k, sous: 'croissante' };
  }
  if (type === 'inverse') {
    const c = choice(PRODUITS[d]);
    const divs = []; for (let i = 1; i <= c; i++) if (c % i === 0 && i <= 60 && c / i <= 2000) divs.push(i);
    const xs = sample(divs, Math.min(n, divs.length)).sort((a, b) => a - b).map((v) => F(v));
    return { type, xs, ys: xs.map((x) => F(c).div(x)), c: F(c), sous: 'decroissante' };
  }
  // autre : affine croissante, affine décroissante, ou ni l'un ni l'autre
  const forme = choice(['croissante', 'decroissante', 'decroissante', 'croissante']);
  let xs;
  for (;;) { // évite qu'un rapport ou un produit soit égal pour deux couples voisins (piège trompeur)
    xs = sample([0, 1, 2, 3, 4, 5, 6, 7, 9, 10], n).sort((a, b) => a - b).map((v) => F(v));
    const t = autreAvec(forme, xs);
    const ok = t.xs.every((x, i) => i === 0 || (!x.mul(t.ys[i]).eq(t.xs[i - 1].mul(t.ys[i - 1])) && (t.xs[i - 1].isZero() || !t.ys[i].div(x).eq(t.ys[i - 1].div(t.xs[i - 1])))));
    if (ok) return t;
  }
}
function autreAvec(forme, xs) {
  const type = 'autre';
  if (forme === 'croissante') { const k = F(randInt(2, 9)), b = F(randInt(5, 50)); return { type, xs, ys: xs.map((x) => x.mul(k).add(b)), sous: 'croissante', k, b }; }
  const k = F(choice([10, 25, 50, 20])), b = k.mul(randInt(10, 12));
  return { type, xs, ys: xs.map((x) => b.sub(x.mul(k))), sous: 'decroissante', k, b };
}
const ratioTex = (t) => t.xs.filter((x) => !x.isZero()).slice(0, 3).map((x) => { const j = t.xs.indexOf(x); return `\\frac{${tn(t.ys[j])}}{${tn(x)}} ${egalTex(t.ys[j].div(x))}`; }).join(' \\quad ');
const produitTex = (t) => t.xs.slice(0, 3).map((x, i) => `${tn(x)} \\times ${tn(t.ys[i])} = ${tn(x.mul(t.ys[i]))}`).join(' \\quad ');

function analyse(t) {
  if (t.type === 'directe') return [etape('On calcule le rapport y/x pour chaque colonne.', ratioTex(t)), etape(`Le rapport est toujours ${fmt(t.k)} : c'est une situation de <b>proportionnalité directe</b>.`, '', { final: true })];
  if (t.type === 'inverse') return [etape('Le rapport y/x n\'est pas constant. On calcule le produit x × y.', produitTex(t)), etape(`Le produit est toujours ${fmt(t.c)} : c'est une situation <b>inversement proportionnelle</b>.`, '', { final: true })];
  return [etape('On calcule le rapport y/x.', ratioTex(t)), etape('On calcule le produit x × y.', produitTex(t)),
    etape(`Ni le rapport ni le produit ne sont constants : c'est une situation <b>autre</b>${t.sous === 'decroissante' ? ' (y diminue toujours de la même quantité : ce n\'est pas une variation inverse)' : t.xs[0].isZero() ? ` (pour x = 0, y vaut ${fmt(t.ys[0])} et non 0)` : ''}.`, '', { final: true })];
}

function genTypeTable(d) {
  const type = choice(['directe', 'inverse', 'autre', 'autre']);
  const t = tableAuHasard(type, d);
  const [nx, ny] = choice(NOMS_VARS.slice(0, 2));
  return makeQ({
    prompt: 'Détermine si cette table de valeurs représente une situation <b>proportionnelle</b>, <b>inversement proportionnelle</b> ou <b>autre</b>.',
    html: tableValeurs(nx, ny, t.xs, t.ys), answerType: 'choice', choices: choixTypes(t.type, t.sous), answer: TYPES[t.type],
    answerTex: `\\text{${NOMS_TYPES[TYPES[t.type]]}}`, source: `x: ${t.xs.map((x) => fmt(x)).join(', ')} | y: ${t.ys.map((x) => fmt(x)).join(', ')}`,
    indice: 'Vérifie avec au moins 3 couples : le rapport y/x est-il constant? Sinon, le produit x × y est-il constant?',
    steps: analyse(t),
  });
}

/* ------------------------------------------------------------------ */
/* Graphiques                                                           */
/* ------------------------------------------------------------------ */
function genTypeGraphe(d) {
  const type = choice(['directe', 'inverse', 'autre']);
  let f, pts, xmax, ymax, sous = '', explication;
  if (type === 'directe') {
    const k = choice([0.5, 0.75, 1.5, 2, 3]); xmax = 10; ymax = Math.ceil(k * 10 / 5) * 5;
    const x1 = choice([2, 4]), x2 = choice([6, 8]);
    f = (x) => k * x; pts = [[x1, k * x1], [x2, k * x2]];
    explication = [etape('Le graphique est une <b>droite</b> qui <b>passe par l\'origine</b> (0, 0).'),
      etape(`Vérification avec les points : ${fmt(pts[0][1])} ÷ ${pts[0][0]} = ${fmt(k)} et ${fmt(pts[1][1])} ÷ ${pts[1][0]} = ${fmt(k)}.`),
      etape('C\'est une situation de <b>proportionnalité directe</b>.', '', { final: true })];
  } else if (type === 'inverse') {
    const c = choice([8, 12, 16, 20, 24]); xmax = 10; ymax = c <= 12 ? 14 : 26;
    const divs = [1, 2, 4, 3, 6, 8].filter((x) => c % x === 0 && c / x <= ymax && x <= 10);
    const [x1, x2] = sample(divs, 2).sort((a, b) => a - b);
    f = (x) => c / x; pts = [[x1, c / x1], [x2, c / x2]];
    explication = [etape('Le graphique est une <b>courbe</b> qui descend de moins en moins vite et ne touche jamais les axes.'),
      etape(`Vérification avec les points : ${x1} × ${fmt(c / x1)} = ${c} et ${x2} × ${fmt(c / x2)} = ${c}. Le produit est constant.`),
      etape('C\'est une situation <b>inversement proportionnelle</b>.', '', { final: true })];
  } else {
    xmax = 10;
    if (chance(0.5)) { const k = choice([1, 1.5, 2]), b = choice([2, 3, 4, 5]); ymax = Math.ceil((k * 10 + b) / 5) * 5; f = (x) => k * x + b; pts = [[2, 2 * k + b], [6, 6 * k + b]]; sous = 'croissante';
      explication = [etape(`Le graphique est une droite, mais elle <b>ne passe pas par l'origine</b> : quand x = 0, y = ${b}.`), etape('C\'est une situation <b>autre</b> (on parle aussi de situation partielle).', '', { final: true })]; }
    else { const k = choice([1, 2, 1.5]), b = choice([12, 15, 20]); ymax = Math.ceil(b / 5) * 5 + 5; f = (x) => b - k * x; pts = [[2, b - 2 * k], [6, b - 6 * k]]; sous = 'decroissante';
      explication = [etape('Le graphique descend, mais c\'est une <b>droite</b> : y diminue toujours de la même quantité.'), etape(`Vérification : ${pts[0][0]} × ${fmt(pts[0][1])} = ${fmt(pts[0][0] * pts[0][1])}, mais ${pts[1][0]} × ${fmt(pts[1][1])} = ${fmt(pts[1][0] * pts[1][1])}. Le produit n'est pas constant.`), etape('Ce n\'est pas une situation inversement proportionnelle : c\'est une situation <b>autre</b>.', '', { final: true })]; }
  }
  return makeQ({
    prompt: 'Quel type de situation ce graphique représente-t-il?',
    svg: graphique(f, { xmax, ymax, points: d === 1 ? [] : pts, etiquettes: d > 1, xmin: type === 'inverse' ? 0 : 0 }),
    answerType: 'choice', choices: choixTypes(type, sous), answer: TYPES[type], answerTex: `\\text{${NOMS_TYPES[TYPES[type]]}}`,
    source: `graphique ${type}${sous ? ' ' + sous : ''}`,
    indice: 'Directe : droite qui passe par (0, 0). Inverse : courbe qui descend sans toucher les axes, avec x × y constant.',
    steps: explication,
  });
}

/* ------------------------------------------------------------------ */
/* Justifier (comment le sais-tu?)                                      */
/* ------------------------------------------------------------------ */
function genJustifier(d) {
  const type = choice(['directe', 'inverse', 'autre']);
  const t = tableAuHasard(type, Math.min(d, 2), 4);
  const [nx, ny] = choice(NOMS_VARS.slice(0, 2));
  const opts = {
    directe: [
      { html: `Le rapport \\(\\frac{y}{x}\\) est toujours le même : il vaut ${fmt(t.k || 0)}.`, ok: type === 'directe' },
      { html: 'Quand x augmente, y augmente aussi.', diag: 'croissantDirecte' },
      { html: 'Le produit \\(x \\times y\\) est toujours le même.', diag: 'confondreTypes' },
    ],
    inverse: [
      { html: `Le produit \\(x \\times y\\) est toujours le même : il vaut ${fmt(t.c || 0)}.`, ok: type === 'inverse' },
      { html: 'Quand x augmente, y diminue.', diag: 'decroissantInverse' },
      { html: 'Le rapport \\(\\frac{y}{x}\\) est toujours le même.', diag: 'confondreTypes' },
    ],
    autre: [
      { html: 'Ni le rapport \\(\\frac{y}{x}\\) ni le produit \\(x \\times y\\) ne sont constants.', ok: type === 'autre' },
      { html: t.sous === 'decroissante' ? 'Quand x augmente, y diminue : elle est inversement proportionnelle.' : 'Quand x augmente, y augmente : elle est proportionnelle.', diag: t.sous === 'decroissante' ? 'decroissantInverse' : 'croissantDirecte' },
      { html: 'Les valeurs de y changent toujours de la même quantité : elle est proportionnelle.', diag: 'croissantDirecte' },
    ],
  }[type];
  const extra = { html: 'On ne peut pas le savoir avec une table de valeurs.' };
  const liste = shuffle([...opts, extra]);
  return makeQ({
    prompt: `Cette table représente une situation <b>${COURTS[TYPES[type]]}</b>. <b>Quelle justification est correcte?</b>`,
    html: tableValeurs(nx, ny, t.xs, t.ys), answerType: 'choice', choices: liste, answer: liste.findIndex((o) => o.ok),
    answerTex: '\\text{Voir la justification ci-dessous}',
    indice: 'Une bonne justification utilise un calcul fait sur plusieurs couples (rapport ou produit), pas seulement le sens de variation.',
    steps: analyse(t),
  });
}

/* ------------------------------------------------------------------ */
/* Coefficient de proportionnalité ou produit constant                  */
/* ------------------------------------------------------------------ */
function genCoefficient(d) {
  const type = d === 1 ? 'directe' : choice(['directe', 'inverse']);
  const t = tableAuHasard(type, d, 4);
  const [nx, ny] = choice(NOMS_VARS.slice(0, 2));
  const directe = type === 'directe';
  const rep = directe ? t.k : t.c;
  const alt = directe ? [{ code: 'coefInverse', valeur: F(1).div(t.k) }] : [{ code: 'confondreTypes', valeur: t.ys[0].div(t.xs[0]) }];
  return makeQ({
    prompt: directe
      ? 'Cette table représente une situation de proportionnalité directe. Quel est le <b>coefficient de proportionnalité</b> (la valeur de \\(k\\) dans \\(y = kx\\))?'
      : 'Cette table représente une situation inversement proportionnelle. Quel est le <b>produit constant</b> (la valeur de \\(c\\) dans \\(y = \\frac{c}{x}\\))?',
    html: tableValeurs(nx, ny, t.xs, t.ys), answer: rep, alternatives: alt, variable: directe ? 'k' : 'c',
    answerTex: `${directe ? 'k' : 'c'} = ${texReponse(rep)}`,
    indice: directe ? 'Divise une valeur de y par la valeur de x correspondante (y ÷ x).' : 'Multiplie une valeur de x par la valeur de y correspondante (x × y).',
    steps: directe
      ? [etape('Le coefficient de proportionnalité est le rapport y/x (on divise y par x).', ratioTex(t)), etape('Coefficient :', `k = ${tn(rep)}`, { final: true })]
      : [etape('Le produit constant est x × y.', produitTex(t)), etape('Produit constant :', `c = ${tn(rep)}`, { final: true })],
  });
}

/* ------------------------------------------------------------------ */
/* Trouver la règle                                                     */
/* ------------------------------------------------------------------ */
function genRegle(d) {
  const type = d === 1 ? 'directe' : choice(['directe', 'inverse']);
  const t = tableAuHasard(type, Math.min(d, 2), 4);
  const directe = type === 'directe';
  const html = tableValeurs('x', 'y', t.xs, t.ys);
  if (d === 3) {
    const rep = directe ? t.k : t.c;
    return makeQ({
      prompt: `Complète la règle de cette situation ${directe ? 'de proportionnalité directe' : 'inversement proportionnelle'}.`,
      html, prefixTex: directe ? 'y = \\boxed{\\ ?\\ }\\, x \\qquad ?=' : 'y = \\frac{\\boxed{\\ ?\\ }}{x} \\qquad ?=',
      answer: rep, answerTex: directe ? `y = ${tn(rep)}x` : `y = \\frac{${tn(rep)}}{x}`,
      alternatives: directe ? [{ code: 'coefInverse', valeur: F(1).div(rep) }] : [{ code: 'confondreTypes', valeur: t.ys[0].div(t.xs[0]) }],
      indice: directe ? 'Dans y = kx, k est le rapport y ÷ x.' : 'Dans y = c/x, c est le produit x × y.',
      steps: directe ? [etape('On calcule le coefficient k = y ÷ x.', ratioTex(t)), etape('Règle :', `y = ${tn(rep)}x`, { final: true })]
        : [etape('On calcule le produit constant c = x × y.', produitTex(t)), etape('Règle :', `y = \\frac{${tn(rep)}}{x}`, { final: true })],
    });
  }
  const x0 = t.xs[0], y0 = t.ys[0];
  let options;
  if (directe) {
    options = [
      { tex: `y = ${tn(t.k)}x`, ok: true },
      { tex: `y = \\frac{${tn(t.k)}}{x}`, diag: 'confondreTypes' },
      { tex: `y = x ${y0.sub(x0).isNeg() ? '-' : '+'} ${tn(y0.sub(x0).abs())}`, diag: 'additif' },
      { tex: `y = \\frac{x}{${tn(t.k)}}`, diag: 'coefInverse' },
    ];
  } else {
    options = [
      { tex: `y = \\frac{${tn(t.c)}}{x}`, ok: true },
      { tex: `y = ${tn(y0.div(x0))}x`, diag: 'confondreTypes' },
      { tex: `y = ${tn(t.c)} - x`, diag: 'decroissantInverse' },
      { tex: `y = \\frac{x}{${tn(t.c)}}`, diag: 'coefInverse' },
    ];
  }
  const vus = new Set(); options = options.filter((o) => !vus.has(o.tex) && vus.add(o.tex));
  const liste = shuffle(options);
  const ok = liste.find((o) => o.ok);
  return makeQ({
    prompt: 'Quelle règle correspond à cette table de valeurs?', html, answerType: 'choice', choices: liste, answer: liste.indexOf(ok), answerTex: ok.tex,
    indice: 'Teste chaque règle avec deux couples de la table.',
    steps: directe ? [etape('Le rapport y/x est constant : la règle est de la forme y = kx.', ratioTex(t)), etape('Règle :', `y = ${tn(t.k)}x`, { final: true })]
      : [etape('Le produit x × y est constant : la règle est de la forme y = c/x.', produitTex(t)), etape('Règle :', `y = \\frac{${tn(t.c)}}{x}`, { final: true })],
  });
}

/* ------------------------------------------------------------------ */
/* Valeur manquante                                                     */
/* ------------------------------------------------------------------ */
const INVERSES = [
  () => { const o = choice([4, 6, 8]); const j = choice([12, 15, 18]); const o2 = choice([3, 5, 9, 10, 12].filter((x) => (o * j) % x === 0 && x !== o)) || 12;
    return { texte: `${o} ouvriers mettent ${j} jours pour repeindre une école. Combien de jours mettraient ${o2} ouvriers, s'ils travaillent au même rythme?`, x1: o, y1: j, x2: o2, unite: 'jours', vx: 'ouvriers', vy: 'jours' }; },
  () => { const v = choice([60, 80, 90]); const h = choice([2, 3, 4]); const v2 = choice([40, 45, 72, 100, 120].filter((x) => (v * h) % x === 0 && x !== v)) || 120;
    return { texte: `À ${v} km/h, un trajet dure ${h} h. Combien de temps durera le même trajet à ${v2} km/h?`, x1: v, y1: h, x2: v2, unite: 'h', vx: 'vitesse (km/h)', vy: 'durée (h)' }; },
  () => { const p = choice([4, 5, 6]); const m = choice([6000, 8000, 10000]); const p2 = choice([8, 10, 12, 3].filter((x) => (p * m) % x === 0 && x !== p));
    return { texte: `Un gain de loterie est partagé également : à ${p} personnes, chacune reçoit ${fmt(m)} $. Combien chacune recevrait-elle si elles étaient ${p2}?`, x1: p, y1: m, x2: p2, unite: '$', vx: 'personnes', vy: 'part ($)' }; },
  () => { const tot = choice([2000, 1500, 3000]); const e = choice([20, 25, 30]); const e2 = choice([10, 40, 50, 15].filter((x) => tot % x === 0 && x !== e));
    return { texte: `Pour la fête de ton petit frère, tu partages une bouteille de ${fmt(tot / 1000)} L de boisson en portions égales : avec ${e} enfants, chacun reçoit ${fmt(tot / e)} mL. Combien de millilitres chaque enfant recevrait-il s'ils étaient ${e2}?`, x1: e, y1: tot / e, x2: e2, unite: 'mL', vx: 'enfants', vy: 'portion (mL)' }; },
];
function genManquante(d) {
  if (d === 3 && chance(0.5)) { // contexte inversement proportionnel
    const s = choice(INVERSES)();
    const c = F(s.x1).mul(F(s.y1)); const rep = c.div(s.x2);
    return makeQ({
      prompt: `${s.texte}<br><span class="muted small">Attention : détermine d'abord le type de situation.</span>`, answer: rep, unit: s.unite,
      answerTex: `${texReponse(rep)}\\text{ ${s.unite.replace('$', '\\$')}}`,
      alternatives: [{ code: 'inverseTraiteDirect', valeur: F(s.y1).mul(F(s.x2)).div(F(s.x1)) }, { code: 'additif', valeur: F(s.y1).add(F(s.x2)).sub(F(s.x1)) }],
      indice: `Si le nombre de ${s.vx.split(' ')[0]} augmente, est-ce que l'autre quantité augmente ou diminue? Calcule le produit constant.`,
      steps: [etape(`Plus il y a de ${s.vx.split(' (')[0]}, moins il faut de ${s.vy.split(' (')[0]} : la situation est <b>inversement proportionnelle</b>. Le produit est constant.`),
        etape('Produit constant :', `c = ${tn(s.x1)} \\times ${tn(s.y1)} = ${tn(c)}`),
        etape('On divise le produit constant par la nouvelle valeur.', `y = \\frac{${tn(c)}}{${tn(s.x2)}} = ${texReponse(rep)}`),
        etape('Réponse :', `${texReponse(rep)}\\text{ ${s.unite.replace('$', '\\$')}}`, { final: true })],
    });
  }
  const type = d === 1 ? 'directe' : choice(['directe', 'inverse']);
  const t = tableAuHasard(type, d, 4);
  const i = randInt(1, t.xs.length - 1);
  const surY = chance(0.75);
  const xs = t.xs.map((x, j) => (j === i && !surY ? null : x));
  const ys = t.ys.map((y, j) => (j === i && surY ? null : y));
  const rep = surY ? t.ys[i] : t.xs[i];
  const [x0, y0] = [t.xs[0], t.ys[0]];
  const alt = [];
  if (type === 'directe' && surY) { alt.push({ code: 'directTraiteInverse', valeur: x0.mul(y0).div(t.xs[i]) }, { code: 'additif', valeur: y0.add(t.xs[i].sub(x0)) }); }
  if (type === 'inverse' && surY) { alt.push({ code: 'inverseTraiteDirect', valeur: y0.mul(t.xs[i]).div(x0) }); }
  if (type === 'inverse' && !surY) { alt.push({ code: 'inverseTraiteDirect', valeur: x0.mul(t.ys[i]).div(y0) }); }
  const etapes = type === 'directe'
    ? [etape('Le rapport y/x est constant : situation de proportionnalité directe.', `k = \\frac{${tn(y0)}}{${tn(x0)}} = ${tn(t.k)}`),
      surY ? etape('On multiplie x par le coefficient.', `y = ${tn(t.k)} \\times ${tn(t.xs[i])} = ${tn(rep)}`) : etape('On divise y par le coefficient.', `x = \\frac{${tn(t.ys[i])}}{${tn(t.k)}} = ${tn(rep)}`)]
    : [etape('Le produit x × y est constant : situation inversement proportionnelle.', `c = ${tn(x0)} \\times ${tn(y0)} = ${tn(t.c)}`),
      surY ? etape('On divise le produit constant par x.', `y = \\frac{${tn(t.c)}}{${tn(t.xs[i])}} = ${tn(rep)}`) : etape('On divise le produit constant par y.', `x = \\frac{${tn(t.c)}}{${tn(t.ys[i])}} = ${tn(rep)}`)];
  return makeQ({
    prompt: 'Trouve la valeur manquante dans cette table de valeurs.', html: tableValeurs('x', 'y', xs, ys), answer: rep,
    answerTex: tn(rep), alternatives: alt,
    indice: 'Détermine d\'abord le type de situation (rapport constant ou produit constant).',
    steps: [...etapes, etape('Valeur manquante :', tn(rep), { final: true })],
  });
}

export const THEMES = {
  type_contexte: { label: 'Type de situation (contexte)', gen: genTypeContexte },
  type_table: { label: 'Type de situation (table de valeurs)', gen: genTypeTable },
  type_graphe: { label: 'Type de situation (graphique)', gen: genTypeGraphe },
  justifier: { label: 'Justifier le type de situation', gen: genJustifier },
  coefficient: { label: 'Coefficient ou produit constant', gen: genCoefficient },
  regle: { label: 'Trouver la règle', gen: genRegle },
  manquante: { label: 'Valeur manquante', gen: genManquante },
};
