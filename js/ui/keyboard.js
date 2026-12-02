/**
 * keyboard.js — Clavier virtuel disposé comme une calculatrice (identique sur ordinateur, Chromebook, iPad et cellulaire).
 * Modes : 'number' (nombre, décimal, fraction) et 'ratio' (ajoute la touche « : »).
 */
import { h, escapeHtml } from './render.js';

export function buildKeyboard(input, { mode = 'number' } = {}) {
  const kb = h('div', { class: `mathkb mathkb-${mode}`, role: 'group', 'aria-label': 'Clavier numérique' });
  const insert = (txt) => {
    const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? input.value.length;
    input.value = input.value.slice(0, s) + txt + input.value.slice(e);
    const pos = s + txt.length;
    input.focus({ preventScroll: true }); input.setSelectionRange(pos, pos);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const deplacer = (d) => { const p = Math.max(0, Math.min(input.value.length, (input.selectionStart ?? 0) + d)); input.focus({ preventScroll: true }); input.setSelectionRange(p, p); };
  const effacer = () => {
    const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? s;
    if (s === e && s > 0) { input.value = input.value.slice(0, s - 1) + input.value.slice(e); input.setSelectionRange(s - 1, s - 1); }
    else { input.value = input.value.slice(0, s) + input.value.slice(e); input.setSelectionRange(s, s); }
    input.focus({ preventScroll: true }); input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const key = (label, action, cls = '', title = '') => {
    const b = h('button', { type: 'button', class: `k ${cls}`, title: title || label, 'aria-label': title || label }, label);
    b.style.minHeight = '46px';
    b.addEventListener('pointerdown', (ev) => ev.preventDefault()); // garde le focus dans le champ
    b.addEventListener('click', action);
    return b;
  };
  const num = (d) => key(d, () => insert(d), 'k-num');
  const op = (l, t, title) => key(l, () => insert(t), 'k-op', title);
  const grid = h('div', { class: 'kgrid' });
  Object.assign(grid.style, { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '.35rem', maxWidth: '420px' });
  const add = (...ks) => ks.forEach((k) => grid.appendChild(k));
  add(num('7'), num('8'), num('9'), key('⌫', effacer, 'k-del', 'effacer'));
  add(num('4'), num('5'), num('6'), mode === 'ratio' ? op(':', ' : ', 'deux-points (rapport)') : op('a/b', '/', 'fraction'));
  add(num('1'), num('2'), num('3'), mode === 'ratio' ? op('a/b', '/', 'fraction') : op('−', '-', 'moins'));
  add(num('0'), op(',', ',', 'virgule décimale'), key('←', () => deplacer(-1), 'k-nav', 'curseur à gauche'), key('→', () => deplacer(1), 'k-nav', 'curseur à droite'));
  kb.appendChild(grid);
  return kb;
}

/** Vrai sur tablette ou cellulaire tactile. */
export const isTouch = () => window.matchMedia('(pointer: coarse)').matches;
export { escapeHtml };
