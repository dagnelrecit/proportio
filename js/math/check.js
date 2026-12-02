/**
 * check.js — Correction des réponses, avec tolérance.
 * Statuts :
 *   'correct'    bonne réponse
 *   'incorrect'  mauvaise réponse (compte comme un essai)
 *   'nonreduit'  rapport équivalent mais pas réduit (compte comme un essai, message précis)
 *   'invalid'    écriture illisible (ne compte PAS comme un essai : l'élève corrige sa frappe)
 * notes : rappels affichés même si la réponse est acceptée.
 */
import { Frac } from './frac.js';

const pgcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const NOMBRE = String.raw`-?\d[\d\s  ]*(?:[.,]\d+)?|-?[.,]\d+`;

/** Lit un nombre écrit par l'élève : « 12 », « 2,5 », « 1 250 », « 3/4 », « x = 4 », « 750 km/h », « 2,50 $ ». */
export function lireNombre(texte) {
  let s = String(texte ?? '').trim().replace(/[−–]/g, '-');
  s = s.replace(/^[a-zA-Z]\s*=\s*/, '');
  if (!s) return { erreur: 'Écris ta réponse.' };
  const m = new RegExp(`^(${NOMBRE})(?:\\s*/\\s*(${NOMBRE}))?\\s*([^\\d]*)$`).exec(s);
  if (!m) return { erreur: 'Écris un seul nombre (ex. 12, 2,5 ou 3/4).' };
  const unite = m[3].trim();
  if (unite && !/^[a-zA-Zàâçéèêëîïôûùüÿ$%²³°/.\s'’]+$/i.test(unite)) return { erreur: 'Écris un seul nombre (ex. 12, 2,5 ou 3/4).' };
  const brut = (x) => x.replace(/[\s  ]/g, '').replace(/^(-?)[.,]/, '$10,');
  try {
    let v = Frac.fromDecimalString(brut(m[1]));
    if (m[2] !== undefined) {
      const d = Frac.fromDecimalString(brut(m[2]));
      if (d.isZero()) return { erreur: 'Le dénominateur ne peut pas être 0.' };
      v = v.div(d);
      return { valeur: v, fraction: true, unite };
    }
    return { valeur: v, fraction: false, unite };
  } catch (e) { return { erreur: 'Écris un seul nombre.' }; }
}

/** Lit un rapport : « 3 : 4 », « 3:4 », « 3/4 », « 3 sur 4 ». Renvoie { a, b, notation }. */
export function lireRapport(texte) {
  const s = String(texte ?? '').trim().replace(/[−–]/g, '-').replace(/\s+sur\s+/i, '/');
  const m = new RegExp(`^(${NOMBRE})\\s*([:/])\\s*(${NOMBRE})$`).exec(s);
  if (!m) return { erreur: 'Écris un rapport sous la forme a : b (ex. 3 : 4).' };
  const v = (x) => Frac.fromDecimalString(x.replace(/[\s  ]/g, ''));
  const a = v(m[1]), b = v(m[3]);
  if (b.isZero()) return { erreur: 'Le deuxième terme ne peut pas être 0.' };
  return { a, b, notation: m[2] };
}

export function checkNumber(q, input) {
  const r = lireNombre(input);
  if (r.erreur) return { status: 'invalid', message: r.erreur };
  const exp = Frac.of(q.answer);
  const v = r.valeur, notes = [];
  if (v.eq(exp)) {
    if (r.fraction && exp.isInt()) notes.push(`On peut écrire simplement ${exp.n}.`);
    return { status: 'correct', notes, valeur: v };
  }
  // Tolérance : arrondi au centième (ou tolérance propre à la question, ex. au cent près pour l'argent)
  const tol = q.tolerance ?? (exp.isDecimal(2) ? 0 : 0.0051);
  if (tol && Math.abs(v.toNumber() - exp.toNumber()) <= tol + 1e-9) {
    return { status: 'correct', notes: [`Réponse acceptée (valeur arrondie). Valeur exacte : ${exp.isDecimal(3) ? exp.toDecimalString() : `${exp.n}/${exp.d} ≈ ${(Math.round(exp.toNumber() * 1000) / 1000).toString().replace('.', ',')}`}.`], valeur: v };
  }
  return { status: 'incorrect', valeur: v };
}

export function checkRatio(q, input) {
  const r = lireRapport(input);
  if (r.erreur) {
    // Un seul nombre : accepté seulement s'il correspond à un rapport a : 1 (rappel de l'écriture)
    return { status: 'invalid', message: r.erreur };
  }
  const [A, B] = q.answer; // entiers réduits
  const egal = r.a.mul(B).eq(r.b.mul(A));
  const notes = [];
  if (q.notation && r.notation !== q.notation) notes.push(`Rappel : conserve le mode d'écriture de la question (${q.notation === ':' ? 'a : b' : 'a/b'}).`);
  if (egal) {
    const entiers = r.a.isInt() && r.b.isInt();
    if (entiers && pgcd(r.a.n, r.b.n) === 1) return { status: 'correct', notes, rapport: r };
    return { status: 'nonreduit', hint: entiers
      ? `Ton rapport est équivalent, mais il n'est pas réduit : divise les deux termes par leur PGCD (${pgcd(r.a.n, r.b.n)}).`
      : 'Ton rapport est équivalent, mais il doit s\'écrire avec des nombres entiers les plus petits possible.', rapport: r };
  }
  return { status: 'incorrect', rapport: r };
}

export function checkChoice(q, selected) {
  if (selected === null || selected === undefined) return { status: 'invalid', message: 'Choisis une réponse.' };
  return selected === q.answer ? { status: 'correct' } : { status: 'incorrect' };
}

/** Point d'entrée unique. */
export function checkAnswer(q, input) {
  switch (q.answerType) {
    case 'number': return checkNumber(q, input);
    case 'ratio': return checkRatio(q, input);
    case 'choice': return checkChoice(q, input);
    default: return { status: 'invalid', message: 'Type de question inconnu' };
  }
}
