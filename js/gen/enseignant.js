/**
 * enseignant.js — Questions créées par les enseignants (onglet « 📝 Mes questions » de l'espace enseignant).
 * Chaque question est une fiche simple; on la transforme ici en question jouable.
 *
 * Fiche : { id, place ('ens/<série>' ou un thème existant, ex. 'm3/probleme'), serie, type ('choix'|'nombre'|'rapport'),
 *           enonce, tableau, choix[], reponse, unite, tolerance, explication, indice, difficulte }
 * Tout le texte est échappé (aucun HTML permis); les segments \( … \) sont affichés en notation mathématique.
 */
import { Frac } from '../math/frac.js';
import { lireNombre, lireRapport } from '../math/check.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Texte de l'enseignant → HTML sûr : échappé, retours de ligne, segments \( … \) en LaTeX (rendus par KaTeX). */
export function texteSur(t) {
  return String(t ?? '').split(/(\\\(.+?\\\))/s).map((seg) => {
    const m = /^\\\((.+)\\\)$/s.exec(seg);
    return m ? `<span class="tex" data-tex="${esc(m[1])}"></span>` : esc(seg).replace(/\n/g, '<br>');
  }).join('');
}

/** Lit un tableau écrit en texte : « Temps (h) : 0,5 ; 2 ; ? | Distance (km) : 35 ; 70 ; 210 ». */
export function lireTableau(t) {
  const rangs = String(t || '').split('|').map((r) => r.trim()).filter(Boolean);
  if (!rangs.length) return null;
  const lignes = rangs.map((r) => {
    const i = r.lastIndexOf(':');
    const nom = i > 0 ? r.slice(0, i).trim() : '';
    const vals = (i > 0 ? r.slice(i + 1) : r).split(';').map((v) => v.trim());
    return { nom, vals };
  });
  return lignes.length >= 1 && lignes.length <= 3 ? lignes : null;
}
function tableauHtml(lignes) {
  return `<div class="tv-wrap"><table class="tvals">${lignes.map((l) => `<tr>${l.nom ? `<th scope="row">${esc(l.nom)}</th>` : ''}${l.vals.map((v) => (v === '?' || v === '' ? `<td class="tv-manque">${esc(v || '?')}</td>` : `<td>${esc(v)}</td>`)).join('')}</tr>`).join('')}</table></div>`;
}

export const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'serie';

/** Vérifie une fiche (aussi utilisé par l'espace enseignant avant l'envoi). Renvoie une liste d'erreurs. */
export function verifierFiche(f) {
  const err = [];
  if (!String(f.enonce || '').trim()) err.push('L\'énoncé est vide.');
  if (f.type === 'choix') {
    const c = (f.choix || []).filter((x) => String(x).trim());
    if (c.length < 2) err.push('Il faut au moins 2 choix.');
    const r = Number(f.reponse);
    if (!Number.isInteger(r) || r < 0 || r >= c.length) err.push('Indique quel choix est la bonne réponse.');
  } else if (f.type === 'nombre') {
    const r = lireNombre(f.reponse);
    if (r.erreur) err.push('La bonne réponse doit être un nombre (ex. 12, 2,5 ou 3/4).');
  } else if (f.type === 'rapport') {
    const r = lireRapport(f.reponse);
    if (r.erreur || !r.a.isInt() || !r.b.isInt()) err.push('La bonne réponse doit être un rapport d\'entiers (ex. 3 : 4).');
  } else err.push('Type de question inconnu.');
  if (f.tableau && !lireTableau(f.tableau)) err.push('Le tableau est mal écrit (ex. Temps (h) : 1 ; 2 ; ? | Distance (km) : 60 ; 120 ; 180).');
  return err;
}

const pgcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

/** Fiche → question jouable (même format que les générateurs). */
export function questionDeFiche(f) {
  const tab = f.tableau ? lireTableau(f.tableau) : null;
  const explication = String(f.explication || '').split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const steps = explication.length ? explication.map((l, i) => ({ label: texteSur(l), final: i === explication.length - 1 })) : [];
  const base = {
    prompt: texteSur(f.enonce), html: tab ? tableauHtml(tab) : '', steps, indice: f.indice ? String(f.indice) : '',
    custom: true, ficheId: f.id, source: String(f.enonce || '').slice(0, 300), alternatives: [],
  };
  if (f.type === 'choix') {
    const choix = (f.choix || []).map((x) => String(x)).filter((x) => x.trim());
    const ordre = choix.map((_, i) => i).sort(() => Math.random() - 0.5);
    const bon = Number(f.reponse);
    return { ...base, answerType: 'choice', choices: ordre.map((i) => ({ html: texteSur(choix[i]) })), answer: ordre.indexOf(bon),
      answerTex: '', answerHtml: texteSur(choix[bon]), essais: choix.length <= 2 ? 1 : 2 };
  }
  if (f.type === 'rapport') {
    const r = lireRapport(f.reponse);
    const g = pgcd(r.a.n, r.b.n);
    return { ...base, answerType: 'ratio', notation: r.notation, answer: [r.a.n / g, r.b.n / g], answerTex: `${r.a.n / g} ${r.notation === '/' ? '/' : ':'} ${r.b.n / g}`,
      alternatives: [{ code: 'rapportInverse', rapport: [r.b.n / g, r.a.n / g] }] };
  }
  const r = lireNombre(f.reponse);
  const tol = Number(String(f.tolerance || '').replace(',', '.'));
  const v = r.valeur;
  return { ...base, answerType: 'number', answer: v, unit: f.unite ? String(f.unite).slice(0, 20) : '',
    tolerance: isFinite(tol) && tol > 0 ? tol : undefined,
    answerTex: `${v.isInt() || v.isDecimal(3) ? v.toDecimalString().replace(',', '{,}') : `\\frac{${v.n}}{${v.d}}`}${f.unite ? `\\text{ ${String(f.unite).slice(0, 20).replace(/[{}\\$%&#_^~]/g, '')}}` : ''}` };
}

export { Frac };
