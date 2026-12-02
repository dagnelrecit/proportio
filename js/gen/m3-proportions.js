/**
 * Module 3 — Proportions et produit croisé
 * Révision (1re secondaire, gardée courte) : fractions équivalentes; extrêmes et moyens.
 * 2e secondaire : terme manquant par produit croisé, proportions avec une expression algébrique,
 * problèmes traduits par une proportion.
 */
import { makeQ, etape, choice, randInt, chance, shuffle, F, Frac, fmt, tn, texArgent, texReponse, fmtArgent, pgcd } from './util.js';

const fr = (a, b) => `\\frac{${a}}{${b}}`;

/* ------------------------------------------------------------------ */
/* Révision : fractions (rapports) équivalentes                        */
/* ------------------------------------------------------------------ */
function genEquivalentes(d) {
  let a, b;
  do { a = randInt(1, 9); b = randInt(2, 12); } while (a >= b * 2 || pgcd(a, b) !== 1 || a === b);
  if (d === 1) { // compléter
    const k = randInt(2, 8); const enHaut = chance(0.5);
    const tex = enHaut ? `${fr(a, b)} = ${fr('?', b * k)}` : `${fr(a, b)} = ${fr(a * k, '?')}`;
    const rep = enHaut ? a * k : b * k;
    return makeQ({
      prompt: 'Complète pour obtenir une fraction équivalente.', tex, answer: F(rep), answerTex: String(rep),
      alternatives: [{ code: 'additif', valeur: F(enHaut ? a + (b * k - b) : b + (a * k - a)) }],
      indice: `Par quel nombre a-t-on multiplié ${enHaut ? 'le dénominateur' : 'le numérateur'}? Fais la même chose à l'autre terme.`,
      steps: [etape(`${enHaut ? `Le dénominateur ${b}` : `Le numérateur ${a}`} a été multiplié par ${k}.`, enHaut ? `${b} \\times ${k} = ${b * k}` : `${a} \\times ${k} = ${a * k}`),
        etape(`On multiplie ${enHaut ? 'le numérateur' : 'le dénominateur'} par le même nombre.`, enHaut ? `${a} \\times ${k} = ${a * k}` : `${b} \\times ${k} = ${b * k}`),
        etape('Fractions équivalentes :', `${fr(a, b)} = ${fr(a * k, b * k)}`, { final: true })],
    });
  }
  if (d === 2) { // forment-elles une proportion?
    const k = randInt(2, 5); const vraie = chance(0.5);
    let c = a * k, e = b * k;
    if (!vraie) { if (chance(0.5)) { c = a + k; e = b + k; } else { e += choice([-1, 1]); } } // piège additif
    const pe = a * e, pm = b * c;
    return makeQ({
      prompt: 'Ces deux rapports forment-ils une <b>proportion</b>?', tex: `${fr(a, b)} \\quad\\text{et}\\quad ${fr(c, e)}`,
      answerType: 'choice', essais: 1,
      choices: [{ html: 'Oui, c\'est une proportion', diag: c - a === e - b && pe !== pm ? 'additif' : null }, { html: 'Non, ce n\'est pas une proportion' }],
      answer: pe === pm ? 0 : 1, answerTex: pe === pm ? '\\text{Oui}' : '\\text{Non}',
      indice: 'Compare le produit des extrêmes et le produit des moyens.',
      steps: [etape('Produit des extrêmes et produit des moyens :', `${a} \\times ${e} = ${pe} \\qquad ${b} \\times ${c} = ${pm}`),
        etape(pe === pm ? 'Les produits sont égaux : les rapports sont équivalents, c\'est une <b>proportion</b>.' : 'Les produits sont différents : ce <b>n\'est pas</b> une proportion.', '', { final: true })],
    });
  }
  // d === 3 : laquelle est équivalente?
  const k = randInt(2, 6);
  const bonne = [a * k, b * k];
  const pieges = [[a + k, b + k], [a * k, b * k + 1], [b * k, a * k], [a * k + k, b * k]].filter(([x, y]) => x * b !== y * a);
  const options = shuffle([bonne, ...shuffle(pieges).slice(0, 3)]);
  return makeQ({
    prompt: 'Quelle fraction est <b>équivalente</b> à celle-ci?', tex: fr(a, b), answerType: 'choice',
    choices: options.map(([x, y]) => ({ tex: fr(x, y), diag: x - a === y - b && x * b !== y * a ? 'additif' : (x === b * k && y === a * k ? 'rapportInverse' : null) })),
    answer: options.indexOf(bonne), answerTex: fr(bonne[0], bonne[1]),
    indice: 'Une fraction équivalente s\'obtient en MULTIPLIANT (ou en divisant) les deux termes par le même nombre.',
    steps: [etape(`On multiplie les deux termes par ${k}.`, `${fr(a, b)} = ${fr(`${a} \\times ${k}`, `${b} \\times ${k}`)} = ${fr(bonne[0], bonne[1])}`, { final: true })],
  });
}

/* ------------------------------------------------------------------ */
/* Révision : extrêmes et moyens                                        */
/* ------------------------------------------------------------------ */
function genExtremes(d) {
  let a, b, k;
  do { a = randInt(1, 9); b = randInt(2, 9); } while (a === b);
  k = randInt(2, 5);
  const c = a * k, e = b * k;
  const ecr = chance(0.5) ? 'points' : 'fraction';
  const tex = ecr === 'points' ? `${a} : ${b} = ${c} : ${e}` : `${fr(a, b)} = ${fr(c, e)}`;
  if (d === 1) {
    const opts = [[`${a}\\text{ et }${e}`, true], [`${b}\\text{ et }${c}`, false], [`${a}\\text{ et }${c}`, false], [`${b}\\text{ et }${e}`, false]];
    const q = chance(0.5) ? 'extrêmes' : 'moyens';
    const bon = q === 'extrêmes' ? 0 : 1;
    const ordre = shuffle([0, 1, 2, 3]);
    return makeQ({
      prompt: `Dans cette proportion, quels sont les <b>${q}</b>?`, tex, answerType: 'choice',
      choices: ordre.map((i) => ({ tex: opts[i][0], diag: (q === 'extrêmes' && i === 1) || (q === 'moyens' && i === 0) ? 'extremesMoyens' : null })),
      answer: ordre.indexOf(bon), answerTex: opts[bon][0],
      indice: ecr === 'points' ? 'Dans a : b = c : d, les extrêmes sont aux bouts (a et d), les moyens au milieu (b et c).' : 'Dans a/b = c/d, les extrêmes sont a et d (en diagonale), les moyens b et c.',
      steps: [etape(ecr === 'points' ? 'Dans a : b = c : d, les <b>extrêmes</b> sont a et d (aux bouts) et les <b>moyens</b> sont b et c (au milieu).' : 'Dans a/b = c/d, les <b>extrêmes</b> sont a et d, et les <b>moyens</b> sont b et c.'),
        etape(`Ici, les extrêmes sont ${a} et ${e}; les moyens sont ${b} et ${c}.`, '', { final: true })],
    });
  }
  const q = chance(0.5) ? 'extrêmes' : 'moyens';
  const rep = q === 'extrêmes' ? a * e : b * c;
  return makeQ({
    prompt: `Calcule le <b>produit des ${q}</b> de cette proportion.${d === 3 ? ' <span class="muted small">(Rappel : dans une proportion, il est égal au produit des ' + (q === 'extrêmes' ? 'moyens' : 'extrêmes') + '.)</span>' : ''}`,
    tex, answer: F(rep), answerTex: String(rep),
    alternatives: [{ code: 'extremesMoyensCalc', valeur: F(q === 'extrêmes' ? a * c : b * e) }, { code: 'extremesMoyensCalc', valeur: F(q === 'extrêmes' ? b * e : a * c) }],
    indice: 'Repère d\'abord les extrêmes (aux bouts) et les moyens (au milieu).',
    steps: [etape(`Extrêmes : ${a} et ${e}. Moyens : ${b} et ${c}.`),
      etape(`Produit des ${q} :`, q === 'extrêmes' ? `${a} \\times ${e} = ${a * e}` : `${b} \\times ${c} = ${b * c}`, { final: true }),
      etape('Vérification : les deux produits sont égaux, c\'est bien une proportion.', `${a} \\times ${e} = ${b} \\times ${c} = ${a * e}`)],
  });
}

/* ------------------------------------------------------------------ */
/* Terme manquant par produit croisé                                   */
/* ------------------------------------------------------------------ */
/** Proportion a/b = c/e avec un terme inconnu en position pos (0 = a, 1 = b, 2 = c, 3 = e). */
export function termeManquant(t, pos) {
  const [a, b, c, e] = t.map((v) => F(v));
  // inconnue = (produit des deux termes « en diagonale » connus) / terme opposé
  const diag = { 0: [b, c, e], 1: [a, e, c], 2: [a, e, b], 3: [b, c, a] }[pos];
  return { valeur: diag[0].mul(diag[1]).div(diag[2]), facteurs: diag };
}
function genCroise(d) {
  let t, pos, rep;
  for (;;) {
    pos = randInt(0, 3);
    if (d === 1) { const a = randInt(1, 9), b = randInt(2, 12), k = randInt(2, 9); t = [a, b, a * k, b * k]; if (chance(0.5)) t = [a * k, b * k, a, b]; }
    else if (d === 2) { const a = randInt(2, 15), b = randInt(2, 15), k = choice([1.5, 2.5, 0.5, 3.5, 4]); t = [a, b, F(a).mul(F(k)), F(b).mul(F(k))]; if (chance(0.4)) t = [F(a).mul(F(k)).toNumber(), b * 2, a, b * 2 / k]; }
    else { const a = randInt(2, 40), b = randInt(2, 40), c = randInt(2, 40); t = [a, b, c, F(b).mul(c).div(a)]; }
    t = t.map((v) => F(v));
    if (t.some((x) => x.isZero())) continue;
    rep = termeManquant(t, pos).valeur;
    if (d < 3 && !(rep.isInt() || rep.isDecimal(1))) continue;
    if (t.some((x, i) => i !== pos && !(x.isInt() || x.isDecimal(1)))) continue;
    if (rep.toNumber() > 2000) continue;
    break;
  }
  const lettre = choice(['x', 'y', 'a', 'b', 'c', 'd', 'z']);
  const aff = t.map((x, i) => (i === pos ? lettre : tn(x)));
  const { facteurs } = termeManquant(t, pos);
  const [f1, f2, div] = facteurs.map((x) => tn(x));
  // erreurs typiques : mauvaise paire multipliée; raisonnement additif
  const alt = [];
  const [A, B, C, E] = t;
  const autres = [0, 1, 2, 3].filter((i) => i !== pos);
  // produit des deux termes « du même côté » ou de la même fraction, divisé par le 3e
  const mauvaise = (i, j, k) => t[i].mul(t[j]).div(t[k]);
  const combinaisons = [[autres[0], autres[1], autres[2]], [autres[0], autres[2], autres[1]], [autres[1], autres[2], autres[0]]];
  combinaisons.forEach(([i, j, k]) => { const v = mauvaise(i, j, k); if (!v.eq(rep)) alt.push({ code: 'croiseMauvais', valeur: v }); });
  const add = { 0: C.sub(E.sub(B)), 1: E.sub(C.sub(A)), 2: A.add(E.sub(B)), 3: B.add(C.sub(A)) }[pos];
  if (!add.eq(rep)) alt.push({ code: 'additif', valeur: add });
  return makeQ({
    prompt: `Trouve la valeur de \\(${lettre}\\) à l'aide d'un produit croisé.`,
    tex: `${fr(aff[0], aff[1])} = ${fr(aff[2], aff[3])}`, variable: lettre,
    answer: rep, answerTex: `${lettre} = ${texReponse(rep)}`, alternatives: alt,
    indice: 'Produit des extrêmes = produit des moyens : multiplie les deux nombres en diagonale, puis divise par le troisième.',
    steps: [
      etape('Produit croisé : le produit des extrêmes est égal au produit des moyens.', `${aff[0]} \\times ${aff[3]} = ${aff[1]} \\times ${aff[2]}`),
      etape(`On isole \\(${lettre}\\) : on multiplie les deux nombres en diagonale, puis on divise par le nombre qui est en diagonale avec \\(${lettre}\\).`, `${lettre} = \\frac{${f1} \\times ${f2}}{${div}}`),
      etape('On calcule.', `${lettre} = \\frac{${tn(facteurs[0].mul(facteurs[1]))}}{${div}} = ${texReponse(rep)}`),
      etape('Validation : on remplace et on vérifie que les deux rapports sont égaux.', `${fr(i0(t, pos, rep, 0), i0(t, pos, rep, 1))} = ${fr(i0(t, pos, rep, 2), i0(t, pos, rep, 3))} \\ \\checkmark`, { final: true }),
    ],
  });
}
const i0 = (t, pos, rep, i) => (i === pos ? texReponse(rep).split(' \\approx')[0] : tn(t[i]));

/* ------------------------------------------------------------------ */
/* Proportions avec une expression algébrique (ex. x/(x − 2) = 4/3)    */
/* ------------------------------------------------------------------ */
const signe = (p) => (p < 0 ? `- ${-p}` : `+ ${p}`);
/** Coefficient devant une variable : 1x → x, −1x → −x. */
const cf = (k, v) => (k === 1 ? v : k === -1 ? `-${v}` : `${k}${v}`);
function genAlgebrique(d) {
  const v = choice(['x', 'x', 'y', 'n']);
  for (let essai = 0; essai < 200; essai++) {
    let tex, sol, etapes;
    if (d === 1) { // (x + p)/a = b/c
      const a = randInt(2, 9), c = randInt(2, 9), b = randInt(1, 12) * (c % a === 0 ? 1 : 1);
      if ((a * b) % c) continue;
      const p = randInt(-9, 9) || 3;
      sol = F(a * b / c - p);
      if (sol.toNumber() <= 0) continue;
      tex = `${fr(`${v} ${signe(p)}`, a)} = ${fr(b, c)}`;
      etapes = [etape('Produit croisé :', `${c}(${v} ${signe(p)}) = ${a} \\times ${b}`),
        etape('On distribue et on calcule.', `${cf(c, v)} ${signe(c * p)} = ${a * b}`),
        etape('On isole l\'inconnue.', `${cf(c, v)} = ${a * b - c * p} \\quad\\Rightarrow\\quad ${v} = ${tn(sol)}`)];
    } else if (d === 2) { // a/(x + p) = b/c
      const b = randInt(1, 9), c = randInt(2, 12), a = randInt(1, 12);
      if ((a * c) % b) continue;
      const p = randInt(-9, 9) || -2;
      sol = F(a * c / b - p);
      if (sol.toNumber() <= 0 || b === c) continue;
      tex = `${fr(a, `${v} ${signe(p)}`)} = ${fr(b, c)}`;
      etapes = [etape('Produit croisé :', `${a} \\times ${c} = ${b}(${v} ${signe(p)})`),
        etape('On distribue et on calcule.', `${a * c} = ${cf(b, v)} ${signe(b * p)}`),
        etape('On isole l\'inconnue.', `${cf(b, v)} = ${a * c - b * p} \\quad\\Rightarrow\\quad ${v} = ${tn(sol)}`)];
    } else { // x/(x + p) = a/b  ou  (q − x)/(x + p) = a/b
      const a = randInt(1, 9), b = randInt(1, 9), p = randInt(-12, 12);
      if (a === b || !p) continue;
      const forme = chance(0.5) ? 'x' : 'q';
      if (forme === 'x') { // b x = a (x + p) → (b − a) x = a p
        if ((a * p) % (b - a)) continue;
        sol = F(a * p / (b - a));
        if (sol.toNumber() <= 0 || sol.toNumber() + p === 0) continue;
        tex = `${fr(v, `${v} ${signe(p)}`)} = ${fr(a, b)}`;
        etapes = [etape('Produit croisé :', `${cf(b, v)} = ${a}(${v} ${signe(p)})`), etape('On distribue.', `${cf(b, v)} = ${cf(a, v)} ${signe(a * p)}`),
          etape('On regroupe les termes en ' + v + ' et on isole.', `${cf(b - a, v)} = ${a * p} \\quad\\Rightarrow\\quad ${v} = ${tn(sol)}`)];
      } else { // b (q − x) = a (x + p) → bq − ap = (a + b) x
        const q = randInt(1, 20);
        if ((b * q - a * p) % (a + b)) continue;
        sol = F((b * q - a * p) / (a + b));
        if (sol.toNumber() <= 0 || sol.toNumber() + p === 0) continue;
        tex = `${fr(`${q} - ${v}`, `${v} ${signe(p)}`)} = ${fr(a, b)}`;
        etapes = [etape('Produit croisé :', `${b}(${q} - ${v}) = ${a}(${v} ${signe(p)})`), etape('On distribue.', `${b * q} - ${cf(b, v)} = ${cf(a, v)} ${signe(a * p)}`),
          etape('On regroupe et on isole.', `${b * q - a * p} = ${cf(a + b, v)} \\quad\\Rightarrow\\quad ${v} = ${tn(sol)}`)];
      }
    }
    return makeQ({
      prompt: `Résous cette proportion à l'aide du produit croisé : trouve la valeur de \\(${v}\\).`, tex, variable: v,
      answer: sol, answerTex: `${v} = ${tn(sol)}`,
      indice: 'Fais le produit croisé en gardant les parenthèses, distribue, puis isole l\'inconnue.',
      steps: [...etapes, etape('Valide ta réponse en la remplaçant dans la proportion de départ.', '', { final: true })],
    });
  }
  return genCroise(2);
}

/* ------------------------------------------------------------------ */
/* Problèmes : traduire par une proportion                              */
/* ------------------------------------------------------------------ */
// Chaque problème : { texte, a, b (rapport connu a/b), c ou e connu, unite, argent }
const PROBLEMES = [
  () => { const n = choice([4, 5, 6, 8]); const p = F(choice([150, 200, 250, 300, 360]), 100); const m = choice([10, 12, 15, 20, 24]);
    return { texte: `Le prix de ${n} pommes est de ${fmtArgent(p)}. Quel serait le prix de ${m} pommes?`, nomA: 'prix ($)', nomB: 'pommes', a: p, b: n, e: m, unite: '$', argent: true }; },
  () => { const deb = choice([6.6, 7.5, 8, 9.5]); const t = choice([12.5, 15, 8, 6]);
    return { texte: `Le débit d'une pomme de douche est de ${fmt(deb)} L par minute. Combien de temps (en minutes) faut-il pour qu'il en coule ${fmt(F(deb).mul(F(t)))} L?`, nomA: 'litres', nomB: 'minutes', a: F(deb), b: 1, c: F(deb).mul(F(t)), unite: 'min', inverseCherche: true }; },
  () => { const s = choice([10, 11, 12]); const tot = choice([85, 99, 66, 132]);
    return { texte: `Dans une boisson gazeuse, il y a ${s} g de sucre par 100 mL. Quelle est la capacité (en mL) d'un contenant qui renferme ${tot} g de sucre?`, nomA: 'sucre (g)', nomB: 'boisson (mL)', a: s, b: 100, c: tot, unite: 'mL', inverseCherche: true }; },
  () => { const o = randInt(2, 4); let an; do { an = randInt(3, 5); } while (an === o); const v = choice([600, 750, 900, 1200]);
    return { texte: `Dans un jus de fruits, il y a ${o} parts de jus d'orange pour ${an} parts de jus d'ananas. Combien de millilitres de jus d'orange faut-il pour ${v} mL de jus d'ananas?`, nomA: 'orange (mL)', nomB: 'ananas (mL)', a: o, b: an, e: v, unite: 'mL' }; },
  () => { const vit = choice([96, 90, 105, 84]); const h = choice([2.4, 1.5, 3.5, 2.25]);
    return { texte: `Une voiture roule à ${vit} km/h. Quelle distance parcourt-elle en ${fmt(h)} h?`, nomA: 'distance (km)', nomB: 'temps (h)', a: vit, b: 1, e: F(h), unite: 'km' }; },
  () => { const ech = choice([25000, 50000, 20000]); const cm = choice([3, 4.5, 6, 7.5]);
    return { texte: `Sur une carte à l'échelle 1 : ${fmt(ech)}, deux villages sont à ${fmt(cm)} cm l'un de l'autre. Quelle est la distance réelle, en kilomètres?`, nomA: 'carte (cm)', nomB: 'réel (cm)', a: 1, b: ech, c: F(cm), unite: 'km', conversion: 100000 }; },
  () => { const t = choice([15.5, 16, 17.25, 18]); const h = choice([12, 15, 18, 22]);
    return { texte: `Zoé gagne ${fmtArgent(t)} de l'heure au dépanneur. Combien gagne-t-elle pour ${h} heures de travail?`, nomA: 'salaire ($)', nomB: 'heures', a: F(t), b: 1, e: h, unite: '$', argent: true }; },
  () => { const f = choice([2, 3]); const p = choice([12, 16, 24]); const voulu = choice([20, 30, 36, 40]);
    return { texte: `Une recette de crêpes demande ${f} tasses de farine pour ${p} crêpes. Combien de tasses de farine faut-il pour ${voulu} crêpes?`, nomA: 'farine (tasses)', nomB: 'crêpes', a: f, b: p, e: voulu, unite: 'tasses' }; },
];
function genProbleme(d) {
  const pool = d === 1 ? [0, 3, 4, 6, 7] : d === 2 ? [0, 1, 2, 3, 4, 6, 7] : [1, 2, 5, 3, 0];
  const s = PROBLEMES[choice(pool)]();
  const a = F(s.a), b = F(s.b);
  let rep, tex, etape2;
  if (s.c !== undefined) { // on connaît le numérateur du 2e rapport : x au dénominateur
    rep = b.mul(F(s.c)).div(a);
    tex = `\\frac{${tn(a)}}{${tn(b)}} = \\frac{${tn(s.c)}}{x}`;
    etape2 = `x = \\frac{${tn(b)} \\times ${tn(s.c)}}{${tn(a)}} = ${tn(rep, 2)}`;
  } else {
    rep = a.mul(F(s.e)).div(b);
    tex = `\\frac{${tn(a)}}{${tn(b)}} = \\frac{x}{${tn(s.e)}}`;
    etape2 = `x = \\frac{${tn(a)} \\times ${tn(s.e)}}{${tn(b)}} = ${s.argent ? texArgent(rep) : tn(rep, 2)}`;
  }
  let finale = rep;
  const etapes = [
    etape(`On définit l'inconnue et on écrit une proportion en gardant le même ordre dans les deux rapports (${s.nomA} sur ${s.nomB}).`, tex),
    etape('Produit croisé, puis on isole x.', etape2),
  ];
  if (s.conversion) { finale = rep.div(s.conversion); etapes.push(etape('On convertit les centimètres en kilomètres (1 km = 100 000 cm).', `${tn(rep)}\\text{ cm} = ${tn(finale)}\\text{ km}`)); }
  etapes.push(etape('Réponse :', `${s.argent ? texArgent(finale) + '\\,\\$' : tn(finale, 2) + '\\text{ ' + s.unite + '}'}`, { final: true }));
  const alt = [];
  if (s.e !== undefined) { const add = F(s.e).sub(b).add(a); if (!add.eq(finale)) alt.push({ code: 'additif', valeur: add }); const inv = b.mul(F(s.e)).div(a); if (!inv.eq(finale)) alt.push({ code: 'croiseMauvais', valeur: inv }); }
  else { const inv = a.mul(F(s.c)).div(b); if (!inv.eq(finale) && !s.conversion) alt.push({ code: 'croiseMauvais', valeur: inv }); }
  return makeQ({
    prompt: `${s.texte}<br><span class="muted small">Traduis la situation par une proportion, puis résous-la par un produit croisé.</span>`,
    answer: finale, unit: s.unite, tolerance: s.argent ? 0.0051 : undefined, alternatives: alt,
    answerTex: s.argent ? `${texArgent(finale)}\\,\\$` : `${texReponse(finale)}\\text{ ${s.unite}}`,
    indice: `Écris deux rapports dans le même ordre (${s.nomA} sur ${s.nomB}) et place x à la bonne place.`,
    steps: etapes,
  });
}

export const THEMES = {
  equivalentes: { label: 'Révision : fractions équivalentes', gen: genEquivalentes, revision: true },
  extremes: { label: 'Révision : extrêmes et moyens', gen: genExtremes, revision: true },
  croise: { label: 'Terme manquant (produit croisé)', gen: genCroise },
  algebrique: { label: 'Proportions avec une inconnue algébrique', gen: genAlgebrique },
  probleme: { label: 'Problèmes de proportion', gen: genProbleme },
};
