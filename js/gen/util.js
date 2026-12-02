/**
 * util.js — Outils partagés par les générateurs : hasard, nombres exacts (fractions), mise en forme à la québécoise.
 */
import { Frac } from '../math/frac.js';

export { Frac };
export const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const chance = (p) => Math.random() < p;
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sample = (arr, k) => shuffle(arr).slice(0, k);
export function pgcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }
export const F = (x, d) => (d === undefined ? Frac.of(x) : new Frac(x, d));

/** Nombre (Frac ou nombre) → texte : « 2,5 », « 750 », « 1 250 ». Arrondi à `dec` décimales au besoin. */
export function fmt(x, dec = 3) {
  const v = x instanceof Frac ? x.toNumber() : Number(x);
  const r = Math.round(v * 10 ** dec) / 10 ** dec;
  const [ent, frac] = String(Math.abs(r)).split('.');
  const entier = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (r < 0 ? '−' : '') + entier + (frac ? ',' + frac : '');
}
/** Argent : « 2,50 $ ». */
export const fmtArgent = (x) => {
  const v = x instanceof Frac ? x.toNumber() : Number(x);
  const [e, d] = Math.abs(v).toFixed(2).split('.');
  return (v < 0 ? '−' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + d + ' $';
};
/** Montant d'argent en LaTeX, toujours 2 décimales : 10{,}50 */
export const texArgent = (x) => (x instanceof Frac ? x.toNumber() : Number(x)).toFixed(2).replace('.', '{,}');
/** Nombre en LaTeX (virgule décimale). */
export const tn = (x, dec = 3) => fmt(x, dec).replace(',', '{,}').replace(/\u202f/g, '\\,').replace('−', '-');
/** « = 1{,}5 » si la valeur est exacte (2 décimales au plus), sinon « \approx 2{,}86 ». */
export const egalTex = (f) => { f = Frac.of(f); return f.isInt() || f.isDecimal(3) ? `= ${tn(f)}` : `\\approx ${tn(Math.round(f.toNumber() * 100) / 100, 2)}`; };
/** Fraction (Frac) en LaTeX, en décimal si l'écriture est courte. */
export function texFrac(f, style = 'auto') {
  f = Frac.of(f);
  if (f.isInt()) return String(f.n);
  if (style === 'auto' && f.isDecimal(2)) return tn(f);
  return `${f.n < 0 ? '-' : ''}\\frac{${Math.abs(f.n)}}{${f.d}}`;
}
/** Réponse « lisible » pour l'élève : décimal si court, sinon fraction et valeur arrondie. */
export function texReponse(f, unite = '') {
  f = Frac.of(f);
  const u = unite ? `\\text{ ${unite}}` : '';
  if (f.isInt() || f.isDecimal(2)) return tn(f) + u;
  return `\\frac{${f.n}}{${f.d}} \\approx ${tn(Math.round(f.toNumber() * 100) / 100, 2)}${u}`;
}

/** Encapsule du LaTeX pour une consigne (rendu par KaTeX). */
export const T = (latex) => `\\(${latex}\\)`;
/** Fraction en mots (HTML) : numérateur sur dénominateur. */
export const fracTexte = (num, den) => `<span class="frac-txt"><span>${num}</span><span>${den}</span></span>`;
/** Rapport en LaTeX dans la notation demandée. */
const tx = (v) => (typeof v === 'string' ? v : tn(v));
export const texRapport = (a, b, notation = ':') => (notation === '/' ? `\\frac{${tx(a)}}{${tx(b)}}` : `${tx(a)} : ${tx(b)}`);

/** Question complète avec valeurs par défaut. */
export function makeQ(base) {
  return { answerType: 'number', steps: [], alternatives: [], ...base };
}
/** Étape de démarche. */
export const etape = (label, tex = '', extra = {}) => ({ label, tex, ...extra });

/** Accord simple : « 1 élève », « 3 élèves ». */
export const pluriel = (n, sing, plur = sing + 's') => `${fmt(n)} ${Math.abs(Number(n)) <= 1 ? sing : plur}`;

/** « de » ou « d' » devant un mot. */
export const de = (mot) => (/^[aeéèêiîoôuhy]/i.test(mot) ? `d'${mot}` : `de ${mot}`);
/** Rapport réduit (entiers). */
export function reduire(a, b) { const g = pgcd(a, b); return [a / g, b / g]; }
