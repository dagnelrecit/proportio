/**
 * feedback.js — Rétroaction constructive (modèle de Hattie et Timperley), version CONSERVATRICE.
 *
 *  Où vais-je?          → INTENTIONS : « Je suis capable de… » affichée pendant la série.
 *  Où en suis-je?       → diagnostiquer() : nomme l'erreur SEULEMENT si la réponse de l'élève correspond
 *                          exactement à une erreur typique calculée pour CETTE question (ex. raisonnement additif,
 *                          rapport inversé). Sinon : un indice de stratégie, en une phrase.
 *  Quelle est la suite? → prochaineEtape() : UNE seule piste dans le bilan, avec une série ciblée de 5 questions.
 *
 * Principe : mieux vaut un indice général juste qu'un diagnostic précis mais faux.
 * Les textes sont modifiables ici sans toucher au reste de l'application.
 */
import { Frac } from './math/frac.js';
import { lireNombre, lireRapport } from './math/check.js';

/** Intentions d'apprentissage (une par thème). */
export const INTENTIONS = {
  'm1/distinguer': 'Je suis capable de distinguer un rapport (même unité) d\'un taux (unités différentes).',
  'm1/reduire': 'Je suis capable de réduire un rapport en conservant son mode d\'écriture.',
  'm1/unitaire': 'Je suis capable d\'exprimer un taux sous la forme d\'un taux unitaire.',
  'm1/situation': 'Je suis capable de déterminer un rapport réduit dans une situation.',
  'm2/comparer': 'Je suis capable de comparer des rapports et des taux.',
  'm2/evolution': 'Je suis capable de dire si un taux a augmenté ou diminué en comparant des taux unitaires.',
  'm2/offre': 'Je suis capable de choisir la meilleure offre à l\'aide des taux unitaires.',
  'm3/equivalentes': 'Je suis capable de reconnaître et de compléter des fractions équivalentes (révision).',
  'm3/extremes': 'Je suis capable de repérer les extrêmes et les moyens d\'une proportion (révision).',
  'm3/croise': 'Je suis capable de trouver un terme manquant avec le produit des extrêmes et des moyens.',
  'm3/algebrique': 'Je suis capable de résoudre une proportion qui contient une expression algébrique.',
  'm3/probleme': 'Je suis capable de traduire une situation par une proportion et de la résoudre.',
  'm4/type_contexte': 'Je suis capable de reconnaître une situation proportionnelle, inverse ou autre à partir du contexte.',
  'm4/type_table': 'Je suis capable de reconnaître le type de situation à partir d\'une table de valeurs.',
  'm4/type_graphe': 'Je suis capable de reconnaître le type de situation à partir d\'un graphique.',
  'm4/justifier': 'Je suis capable de justifier le type de situation par un calcul (rapport ou produit constant).',
  'm4/coefficient': 'Je suis capable de calculer le coefficient de proportionnalité ou le produit constant.',
  'm4/regle': 'Je suis capable de trouver la règle (y = kx ou y = c/x) d\'une situation.',
  'm4/manquante': 'Je suis capable de trouver une valeur manquante dans une situation directe ou inverse.',
  'm5/similitude': 'Je suis capable de déterminer le rapport de similitude entre deux figures semblables.',
  'm5/mesure': 'Je suis capable de trouver une mesure manquante à l\'aide d\'une proportion.',
  'm5/semblables': 'Je suis capable de vérifier si deux figures sont semblables.',
};

/** Indice de stratégie (une phrase) quand aucune erreur précise n'est reconnue. */
const INDICES = {
  m1: 'Rapport : même unité. Taux : unités différentes. Pour réduire ou rendre unitaire, divise les deux termes par le même nombre.',
  m2: 'Pour comparer, ramène les rapports ou les taux à une même base (taux unitaires ou décimaux).',
  m3: 'Dans une proportion, le produit des extrêmes est égal au produit des moyens.',
  m4: 'Rapport y/x constant : directe. Produit x × y constant : inverse. Sinon : autre.',
  m5: 'Utilise les côtés homologues : mesure dans l\'image ÷ mesure correspondante dans la figure initiale.',
  ens: 'Relis bien l\'énoncé et vérifie chaque étape de ton calcul.',
};
export function indiceProcessus(q) {
  return q.indice || INDICES[q.module] || null;
}

/** Erreurs typiques : message (une phrase), série ciblée pour s'exercer, nom pour l'enseignant. */
export const ERREURS = {
  tauxRapport:          { msg: 'Regarde les unités : mêmes unités → rapport; unités différentes → taux.', pratique: { m: 'm1', t: 'distinguer', d: 2 }, nom: 'la différence entre un rapport et un taux' },
  rapportInverse:       { msg: 'Tes termes sont inversés : écris les quantités dans l\'ordre de la question (la première nommée en premier).', pratique: { m: 'm1', t: 'situation', d: 1 }, nom: 'l\'ordre des termes d\'un rapport' },
  partieTout:           { msg: 'Vérifie ce qu\'on compare : une partie à une autre partie, ou une partie au tout (le total)?', pratique: { m: 'm1', t: 'situation', d: 2 }, nom: 'partie-partie ou partie-tout' },
  tauxInverse:          { msg: 'Tu as divisé dans le mauvais sens : dans un taux unitaire, le 2e terme (le dénominateur) doit valoir 1.', pratique: { m: 'm1', t: 'unitaire', d: 1 }, nom: 'le sens de la division dans un taux unitaire' },
  mauvaisPaquet:        { msg: 'Ton calcul est bon, mais ce n\'est pas la meilleure offre : la meilleure est celle dont le prix unitaire est le plus PETIT.', pratique: { m: 'm2', t: 'offre', d: 2 }, nom: 'le choix de la meilleure offre' },
  additif:              { msg: 'Tu as ajouté (ou enlevé) la même quantité. Dans une proportion, on MULTIPLIE (ou on divise) par le même nombre.', pratique: { m: 'm3', t: 'croise', d: 1 }, nom: 'le raisonnement additif (au lieu de multiplicatif)' },
  extremesMoyens:       { msg: 'Les extrêmes sont aux bouts (a et d dans a : b = c : d); les moyens sont au milieu (b et c).', pratique: { m: 'm3', t: 'extremes', d: 1 }, nom: 'les extrêmes et les moyens' },
  extremesMoyensCalc:   { msg: 'Tu as multiplié deux termes qui ne vont pas ensemble : les extrêmes sont a et d, les moyens b et c.', pratique: { m: 'm3', t: 'extremes', d: 1 }, nom: 'les extrêmes et les moyens' },
  croiseMauvais:        { msg: 'Dans le produit croisé, on multiplie les deux nombres EN DIAGONALE, puis on divise par le nombre qui est en diagonale avec l\'inconnue.', pratique: { m: 'm3', t: 'croise', d: 1 }, nom: 'le produit croisé' },
  decroissantInverse:   { msg: 'Ce n\'est pas parce que y diminue quand x augmente que la situation est inverse : vérifie si le produit x × y est constant.', pratique: { m: 'm4', t: 'type_table', d: 2 }, nom: '« ça diminue, donc c\'est inverse »' },
  croissantDirecte:     { msg: 'Ce n\'est pas parce que y augmente quand x augmente que la situation est proportionnelle : vérifie si le rapport y/x est constant.', pratique: { m: 'm4', t: 'type_table', d: 1 }, nom: '« ça augmente, donc c\'est proportionnel »' },
  confondreTypes:       { msg: 'Directe : le RAPPORT y/x est constant (y = kx). Inverse : le PRODUIT x × y est constant (y = c/x).', pratique: { m: 'm4', t: 'justifier', d: 1 }, nom: 'la différence entre directe et inverse' },
  coefInverse:          { msg: 'Le coefficient de proportionnalité se calcule y ÷ x (et non x ÷ y).', pratique: { m: 'm4', t: 'coefficient', d: 1 }, nom: 'le calcul du coefficient de proportionnalité' },
  inverseTraiteDirect:  { msg: 'Cette situation est INVERSEMENT proportionnelle : quand une quantité augmente, l\'autre diminue. Utilise le produit constant.', pratique: { m: 'm4', t: 'manquante', d: 2 }, nom: 'une situation inverse traitée comme directe' },
  directTraiteInverse:  { msg: 'Cette situation est proportionnelle (directe) : utilise le rapport constant y/x, pas le produit.', pratique: { m: 'm4', t: 'manquante', d: 1 }, nom: 'une situation directe traitée comme inverse' },
  similitudeInverse:    { msg: 'Tu as utilisé le rapport à l\'envers : de A à B, on fait mesure dans B ÷ mesure dans A.', pratique: { m: 'm5', t: 'similitude', d: 1 }, nom: 'le sens du rapport de similitude' },
  similitudeDifference: { msg: 'Le rapport de similitude est un QUOTIENT (B ÷ A), pas une différence.', pratique: { m: 'm5', t: 'similitude', d: 1 }, nom: 'le rapport de similitude (quotient)' },
  additifFigures:       { msg: 'Ajouter la même longueur à chaque côté ne donne pas une figure semblable : il faut multiplier chaque côté par le même nombre.', pratique: { m: 'm5', t: 'semblables', d: 1 }, nom: 'le raisonnement additif avec les figures' },
};

/** Félicitation brève centrée sur la stratégie. */
const PROCESSUS = {
  m1: 'Bonne lecture des quantités.',
  'm1/reduire': 'Rapport bien réduit.',
  m2: 'Bonne comparaison.',
  m3: 'Produit croisé bien appliqué.',
  'm3/equivalentes': 'Bon raisonnement multiplicatif.',
  m4: 'Bonne analyse de la situation.',
  'm4/justifier': 'Justification solide.',
  m5: 'Côtés homologues bien utilisés.',
};
export function felicitation(q) { return PROCESSUS[`${q.module}/${q.theme}`] || PROCESSUS[q.module] || null; }

/* ================================================================== */
/* Diagnostic                                                          */
/* ================================================================== */
function procheDe(v, alt, q) {
  const a = Frac.of(alt);
  if (v.eq(a)) return true;
  const tol = q.tolerance ?? (a.isDecimal(2) ? 0 : 0.0051);
  return tol > 0 && Math.abs(v.toNumber() - a.toNumber()) <= tol + 1e-9;
}

/**
 * Diagnostique une réponse incorrecte. Renvoie { code, msg } ou null.
 * Conservateur : un seul diagnostic possible, sinon rien.
 */
export function diagnostiquer(q, input) {
  try {
    const codes = new Set();
    if (q.answerType === 'choice') {
      const c = q.choices && q.choices[input];
      if (c && c.diag && ERREURS[c.diag]) codes.add(c.diag);
    } else if (q.answerType === 'number') {
      const r = lireNombre(input);
      if (r.erreur) return null;
      if (procheDe(r.valeur, q.answer, q)) return null;
      (q.alternatives || []).forEach((a) => { if (a.valeur !== undefined && procheDe(r.valeur, a.valeur, q)) codes.add(a.code); });
    } else if (q.answerType === 'ratio') {
      const r = lireRapport(input);
      if (r.erreur) return null;
      (q.alternatives || []).forEach((a) => { if (a.rapport && r.a.mul(a.rapport[1]).eq(r.b.mul(a.rapport[0]))) codes.add(a.code); });
    }
    if (codes.size !== 1) return null; // ambigu ou inconnu : on n'affirme rien
    const code = [...codes][0];
    return ERREURS[code] ? { code, msg: ERREURS[code].msg } : null;
  } catch (e) { return null; }
}

/** Coup de pouce facultatif au 1er essai : la 1re étape de la démarche, si elle ne donne pas la réponse. */
export function premiereEtape(q) {
  const s = q.steps || [];
  if (s.length < 3 || s[0].final) return null;
  return s[0];
}

/** Bilan : UNE seule prochaine étape. results : [{ q, success, diag }] */
export function prochaineEtape(results) {
  const compte = {};
  results.forEach((r) => { if (r.diag) compte[r.diag] = (compte[r.diag] || 0) + 1; });
  const top = Object.entries(compte).sort((a, b) => b[1] - a[1])[0];
  if (top && ERREURS[top[0]]) {
    const e = ERREURS[top[0]];
    return { type: 'erreur', texte: `Ce qui t'a le plus fait trébucher : ${e.nom}${top[1] > 1 ? ` (${top[1]} fois)` : ''}.`, rappel: e.msg, pratique: e.pratique };
  }
  const echecs = {};
  results.filter((r) => !r.success).forEach((r) => { const k = `${r.q.module}/${r.q.theme}`; echecs[k] = echecs[k] || { n: 0, q: r.q }; echecs[k].n++; });
  const pire = Object.values(echecs).sort((a, b) => b.n - a.n)[0];
  if (pire && pire.n >= 2) {
    return { type: 'theme', texte: `Le thème à revoir : ${pire.q.themeLabel.toLowerCase()}.`, rappel: indiceProcessus(pire.q), pratique: pire.q.module === 'ens' ? null : { m: pire.q.module, t: pire.q.theme, d: pire.q.difficulty } };
  }
  const n = results.length, ok = results.filter((r) => r.success).length;
  if (n && ok / n >= 0.8) {
    const q = results[results.length - 1].q;
    const intention = INTENTIONS[`${q.module}/${q.theme}`];
    return { type: 'reussite', texte: intention ? `Bravo : ${intention.charAt(0).toLowerCase()}${intention.slice(1)}` : 'Très bonne série!', rappel: 'Prochain défi : essaie la difficulté suivante ou le défi mixte.' };
  }
  return null;
}
