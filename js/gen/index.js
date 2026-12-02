/**
 * Registre des modules et des thèmes. Point d'entrée unique pour générer une question.
 * Le module « ens » (questions de l'enseignant) est construit à partir du contenu reçu de la feuille Google.
 */
import { THEMES as M1 } from './m1-rapports.js';
import { THEMES as M2 } from './m2-comparer.js';
import { THEMES as M3 } from './m3-proportions.js';
import { THEMES as M4 } from './m4-situations.js';
import { THEMES as M5 } from './m5-semblables.js';
import { questionDeFiche, slug } from './enseignant.js';
import { choice, shuffle } from './util.js';

export const MODULES = [
  { id: 'm1', num: 1, titre: 'Rapports et taux', resume: 'Rapport ou taux, rapport réduit, taux unitaire', themes: M1, couleur: 'var(--m1)' },
  { id: 'm2', num: 2, titre: 'Comparer des rapports et des taux', resume: '<, > ou =, augmentation ou diminution, meilleure offre', themes: M2, couleur: 'var(--m2)' },
  { id: 'm3', num: 3, titre: 'Proportions et produit croisé', resume: 'Révision, terme manquant, problèmes', themes: M3, couleur: 'var(--m3)' },
  { id: 'm4', num: 4, titre: 'Situations proportionnelles ou inverses', resume: 'Contexte, table, graphique, règle, valeur manquante', themes: M4, couleur: 'var(--m4)' },
  { id: 'm5', num: 5, titre: 'Figures semblables', resume: 'Rapport de similitude, mesure manquante', themes: M5, couleur: 'var(--m5)' },
];
export const MODULE_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));

/* ---------- Questions de l'enseignant ---------- */
export const PART_ENSEIGNANT = 0.35; // part des questions de l'enseignant quand il en a placé dans un thème existant
let FICHES = [];
const sacs = {};
export const MODULE_ENS = { id: 'ens', num: '✎', titre: 'Questions de mon enseignant·e', resume: 'Séries préparées pour ton groupe', themes: {}, couleur: 'var(--m6)', dynamique: true };
export function setContenu(fiches) {
  FICHES = Array.isArray(fiches) ? fiches.filter((f) => f && f.id && f.place) : [];
  MODULE_ENS.themes = {};
  FICHES.filter((f) => f.place.startsWith('ens/')).forEach((f) => {
    const t = f.place.slice(4);
    MODULE_ENS.themes[t] = MODULE_ENS.themes[t] || { label: f.serie || t, gen: null, fiches: [] };
    MODULE_ENS.themes[t].fiches.push(f);
  });
  if (Object.keys(MODULE_ENS.themes).length) MODULE_BY_ID.ens = MODULE_ENS; else delete MODULE_BY_ID.ens;
}
export const fichesDe = (place) => FICHES.filter((f) => f.place === place);
export const aDesSeriesEnseignant = () => Object.keys(MODULE_ENS.themes).length > 0;
/** Tous les modules affichés (les 5 modules + celui de l'enseignant s'il y a du contenu). */
export const modulesAffiches = () => (aDesSeriesEnseignant() ? [...MODULES, MODULE_ENS] : MODULES);
export { slug };

function pigerFiche(place) {
  const liste = fichesDe(place);
  if (!liste.length) return null;
  if (!sacs[place] || !sacs[place].length) sacs[place] = shuffle(liste.map((f) => f.id));
  const id = sacs[place].pop();
  return liste.find((f) => f.id === id) || null;
}

export function themeLabel(moduleId, themeId) {
  return MODULE_BY_ID[moduleId]?.themes[themeId]?.label || (moduleId === 'ens' ? 'Question de l\'enseignant·e' : themeId);
}

/**
 * Génère une question.
 * @param moduleId, themeId
 * @param difficulty 1 à 3
 */
export function generate(moduleId, themeId, difficulty = 2) {
  const place = `${moduleId}/${themeId}`;
  const fiches = fichesDe(place);
  if (moduleId === 'ens' || (fiches.length && Math.random() < PART_ENSEIGNANT)) {
    const f = pigerFiche(place);
    if (f) {
      try {
        return { ...questionDeFiche(f), module: moduleId, theme: themeId, themeLabel: themeLabel(moduleId, themeId), difficulty: Number(f.difficulte) || difficulty, uid: Math.random().toString(36).slice(2) };
      } catch (e) { console.warn('Question de l\'enseignant ignorée', f.id, e); }
    }
    if (moduleId === 'ens') throw new Error('Cette série ne contient pas de question valide.');
  }
  const theme = MODULE_BY_ID[moduleId].themes[themeId];
  for (let i = 0; i < 12; i++) {
    try {
      const q = nettoyer(theme.gen(difficulty));
      return { ...q, module: moduleId, theme: themeId, themeLabel: theme.label, difficulty, uid: Math.random().toString(36).slice(2) };
    } catch (e) { console.warn('Générateur : nouvel essai', moduleId, themeId, e); }
  }
  throw new Error(`Impossible de générer une question (${moduleId}/${themeId})`);
}

/** Retire les « erreurs typiques » qui donneraient la bonne réponse (ou qui se répètent). */
function nettoyer(q) {
  const vus = new Set();
  const egal = (a) => (q.answerType === 'ratio' ? a.rapport && a.rapport[0] * q.answer[1] === a.rapport[1] * q.answer[0] : a.valeur !== undefined && q.answer && a.valeur.eq && a.valeur.eq(q.answer));
  q.alternatives = (q.alternatives || []).filter((a) => {
    if (egal(a)) return false;
    const cle = a.code + '|' + (a.valeur ? a.valeur.toString() : (a.rapport || []).join(':'));
    if (vus.has(cle)) return false;
    vus.add(cle); return true;
  });
  return q;
}

/** Défi mixte : favorise les thèmes les moins réussis. stats : { 'm2/offre': {n, ok} } */
export function pickMixed(stats = {}, allowed = null) {
  const all = [];
  for (const m of MODULES) for (const t of Object.keys(m.themes)) {
    if (allowed && !allowed.includes(m.id)) continue;
    const s = stats[`${m.id}/${t}`];
    const rate = s && s.n >= 3 ? s.ok / s.n : 0.6;
    all.push({ m: m.id, t, w: (m.themes[t].revision ? 0.5 : 1) * (0.4 + (1 - rate) * 1.6) });
  }
  const total = all.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  for (const x of all) { r -= x.w; if (r <= 0) return x; }
  return choice(all);
}
