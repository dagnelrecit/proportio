/**
 * teacher.js — Espace enseignant (enseignant.html), sur le modèle d'Algèbre² :
 * identifiant + NIP, onglets Élèves, Thèmes difficiles, Soutien ciblé, Mes questions, Mes groupes,
 * Écoles*, Enseignants*, Mon compte (* administrateur).
 */
import { CONFIG } from './config.js';
import { MODULES, MODULE_BY_ID, themeLabel, slug } from './gen/index.js';
import { questionDeFiche, verifierFiche } from './gen/enseignant.js';
import { h, escapeHtml as e, toast, fmtDuree, fmtDate, pct, renderMath, texSpan, inlineMath } from './ui/render.js';
import * as S from './storage.js';
import * as B from './badges.js';
import { surveillerMisesAJour } from './maj.js';
import { ERREURS } from './feedback.js';

const app = document.getElementById('app');
const T = {
  token: null, session: null, lignes: [], groupes: [], ecoles: [], orphelins: [], enseignants: [], questions: [], devoirs: [],
  tab: 'eleves', f: { groupe: '', eleve: '', module: '', du: '', au: '' },
};
try { const v = JSON.parse(sessionStorage.getItem('prp:ens') || 'null'); if (v) { T.token = v.token; T.session = v.session; } } catch (err) { /* rien */ }
/* Arrivée depuis le hub : jeton signé dans l'adresse (#hub=…). Les comptes, écoles, groupes et NIP se gèrent alors dans le hub. */
const versHub = () => { if (S.HUB) location.href = S.HUB + 'enseignant.html'; };
(() => {
  let m; try { m = /(?:^|[#&])hub=([\w.-]+)/.exec(location.hash); } catch (err) { return; }
  if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* ok */ }
  try {
    const p = JSON.parse(decodeURIComponent(escape(atob(m[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/')))));
    if ((p.r !== 't' && p.r !== 'a') || Date.now() > p.exp) return;
    T.token = m[1]; T.session = { role: p.r === 'a' ? 'admin' : 'enseignant', nom: p.nom || p.id, hub: true };
    sessionStorage.setItem('prp:ens', JSON.stringify({ token: T.token, session: T.session }));
  } catch (err) { /* jeton illisible : connexion normale */ }
})();
const enHub = () => !!(T.session && T.session.hub);

S.initApparence(document.getElementById('btnTheme'), document.getElementById('btnLecture'));
surveillerMisesAJour();

/* ---------- Outils ---------- */
const nomEcole = (id) => (T.ecoles.find((x) => x.id === id) || {}).nom || S.nomEcole(id);
function nomGroupe(g) {
  const [ec, num] = String(g).split('-');
  return ec === 'LOCAL' ? `Groupe ${num}` : `${nomEcole(ec)} · ${num}`;
}
const ini = (code) => S.initialesAffichees((S.decouperCode(code) || {}).initiales || code);
const tauxClasse = (r) => (r >= 80 ? 'good' : r < 60 ? 'weak' : 'mid');
const apiT = (action, data = {}, delai) => S.api(action, { token: T.token, ...data }, delai);

/** Bouton à confirmer en deux clics (pas de boîte de dialogue). */
function deuxClics(btn, action, texte = 'Confirmer?') {
  let arme = false, minuterie;
  const libelle = btn.textContent;
  btn.addEventListener('click', async () => {
    if (!arme) { arme = true; btn.textContent = texte; btn.classList.add('arme'); minuterie = setTimeout(() => { arme = false; btn.textContent = libelle; btn.classList.remove('arme'); }, 4000); return; }
    clearTimeout(minuterie); btn.disabled = true;
    try { await action(); } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = libelle; btn.classList.remove('arme'); arme = false; }
  });
}

function majEntete() {
  const qui = document.getElementById('qui'), out = document.getElementById('btnDeconnexion');
  const connecte = !!T.session;
  qui.hidden = !connecte; out.hidden = !connecte;
  if (connecte) qui.textContent = `${T.session.role === 'admin' ? '🛡️' : '🧑‍🏫'} ${T.session.nom}`;
  if (connecte && enHub()) out.textContent = '← Hub';
  out.onclick = async () => {
    if (enHub()) { sessionStorage.removeItem('prp:ens'); T.token = null; T.session = null; versHub(); return; }
    if (!S.LOCAL && T.token) { try { await apiT('logout'); } catch (err) { /* rien */ } }
    sessionStorage.removeItem('prp:ens'); T.token = null; T.session = null; vueConnexion();
  };
}

/* ================= Connexion ================= */
function vueConnexion() {
  majEntete();
  app.innerHTML = `
    <form class="card login-card narrow" id="fNip" autocomplete="on">
      <div style="font-size:2.4rem" aria-hidden="true">🔐</div>
      <h1>Espace enseignant</h1>
      <p class="muted">Connecte-toi avec ton identifiant et ton NIP.</p>
      <label class="field"><span>Identifiant</span><input id="inId" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="ex. dcyr" ${S.LOCAL ? 'value="admin"' : ''}></label>
      <label class="field"><span>NIP</span><input id="inNip" class="nip-input" type="password" inputmode="numeric" maxlength="12" autocomplete="current-password"></label>
      <p class="form-error" id="err" role="alert"></p>
      <button class="btn btn-primary btn-lg" id="btnNip">Entrer</button>
      <p class="aide" style="margin-top:.8rem">${S.LOCAL ? '📴 Mode local : NIP défini dans <code>js/config.js</code> (NIP_LOCAL). Seuls les résultats de cet appareil sont visibles.' : 'Pas de compte? <button type="button" class="link" id="lienDemande">Demander un compte enseignant</button>'}</p>
    </form>`;
  const lien = app.querySelector('#lienDemande');
  if (lien) lien.onclick = vueDemande;
  const f = app.querySelector('#fNip');
  (S.LOCAL ? f.querySelector('#inNip') : f.querySelector('#inId')).focus();
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const id = f.querySelector('#inId').value.trim(), nip = f.querySelector('#inNip').value.trim();
    const btn = f.querySelector('#btnNip'); btn.disabled = true;
    try {
      if (S.LOCAL) {
        if (nip !== String(CONFIG.NIP_LOCAL)) throw new Error('NIP incorrect.');
        T.session = { id: 'admin', role: 'admin', nom: 'Mode local' }; T.token = 'local';
      } else {
        const r = await S.api('login', { identifiant: id, pin: nip });
        T.token = r.token; T.session = r.session;
      }
      sessionStorage.setItem('prp:ens', JSON.stringify({ token: T.token, session: T.session }));
      charger();
    } catch (err) { f.querySelector('#err').textContent = err.message; btn.disabled = false; }
  });
}

/* ================= Demande de compte (approuvée par l'administrateur) ================= */
async function vueDemande() {
  app.innerHTML = `
    <form class="card login-card narrow" id="fDemande" autocomplete="off">
      <div style="font-size:2.4rem" aria-hidden="true">🧑‍🏫</div>
      <h1>Demander un compte</h1>
      <p class="muted small">Ta demande sera envoyée à l'administrateur. Tu pourras te connecter dès qu'elle sera approuvée.</p>
      <label class="field"><span>Ton nom (visible par l'administrateur)</span><input name="nom" maxlength="60" placeholder="ex. Mme Tremblay" required></label>
      <label class="field"><span>École</span><select name="ecole" required><option value="">Chargement…</option></select></label>
      <label class="field"><span>Identifiant de connexion</span><input name="identifiant" maxlength="20" autocapitalize="off" spellcheck="false" placeholder="ex. mtremblay" required>
        <small>2 à 20 caractères : lettres minuscules, chiffres, point ou tiret.</small></label>
      <div class="field-row">
        <label class="field"><span>NIP (4 à 8 chiffres)</span><input name="pin" type="password" inputmode="numeric" maxlength="8" required></label>
        <label class="field"><span>Confirme ton NIP</span><input name="pin2" type="password" inputmode="numeric" maxlength="8" required></label>
      </div>
      <label class="field"><span>Ton courriel <em>(facultatif)</em></span><input name="courriel" type="email" maxlength="120" placeholder="pour être avisé·e de l'approbation">
        <small>Utilisé seulement pour t'aviser quand ton compte est activé.</small></label>
      <p class="form-error" id="err" role="alert"></p>
      <button class="btn btn-primary btn-lg" id="btnEnvoyer">Envoyer ma demande</button>
      <p class="aide" style="margin-top:.8rem"><button type="button" class="link" id="retour">← Retour à la connexion</button></p>
    </form>`;
  const f = app.querySelector('#fDemande');
  f.querySelector('#retour').onclick = vueConnexion;
  const ecoles = await S.chargerEcoles();
  f.ecole.innerHTML = ecoles.length
    ? '<option value="">— Choisis ton école —</option>' + ecoles.map((x) => `<option value="${e(x.id)}">${e(x.nom)}</option>`).join('')
    : '<option value="">Aucune école n\'est encore créée</option>';
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const err = f.querySelector('#err');
    if (d.pin !== d.pin2) { err.textContent = 'Les deux NIP ne sont pas identiques.'; return; }
    if (!/^(?:[\p{L}'’ -]|\.(?= |$))+$/u.test(String(d.nom || '').trim().replace(/\s+/g, ' '))) { err.textContent = 'Ton nom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes (ex. Mme Tremblay).'; return; }
    const btn = f.querySelector('#btnEnvoyer'); btn.disabled = true; btn.textContent = 'Envoi…';
    try {
      await S.api('teacherSignup', { nom: d.nom, ecole: d.ecole, identifiant: d.identifiant.trim().toLowerCase(), pin: d.pin, courriel: d.courriel });
      app.innerHTML = `<div class="card login-card narrow"><div style="font-size:2.4rem" aria-hidden="true">📨</div><h1>Demande envoyée!</h1>
        <p>L'administrateur a été avisé. Dès que ta demande sera approuvée, tu pourras te connecter avec l'identifiant <b>${e(d.identifiant.trim().toLowerCase())}</b> et ton NIP${d.courriel ? ' (tu recevras aussi un courriel)' : ''}.</p>
        <button class="btn btn-primary" id="ok">Retour à la connexion</button></div>`;
      app.querySelector('#ok').onclick = vueConnexion;
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Envoyer ma demande'; }
  });
}

/* ================= Chargement ================= */
async function charger() {
  majEntete();
  app.innerHTML = '<div class="card loading">Chargement des résultats…</div>';
  try {
    if (S.LOCAL) {
      T.lignes = S.tentativesLocales().map(normaliser);
      T.groupes = [...new Set(T.lignes.map((l) => l.groupe))].map((g) => ({ groupe: g, enseignant: 'admin', nomEnseignant: 'Mode local', resultats: T.lignes.filter((l) => l.groupe === g).length }));
      T.ecoles = []; T.orphelins = []; T.enseignants = [];
      const c = S.store.get(S.CLE_CONTENU_LOCAL, { questions: [], devoirs: [] });
      T.questions = c.questions || []; T.devoirs = c.devoirs || [];
    } else {
      const admin = T.session.role === 'admin';
      const [res, grp, ens, cont] = await Promise.all([apiT('getResults', {}, 45000), apiT('listGroups'), admin && !enHub() ? apiT('listTeachers') : Promise.resolve(null), apiT('listContent').catch(() => ({ questions: [], devoirs: [] }))]);
      T.questions = cont.questions || []; T.devoirs = cont.devoirs || [];
      T.lignes = (res.lignes || []).map(normaliser);
      T.groupes = grp.groupes || []; T.ecoles = grp.ecoles || []; T.orphelins = grp.orphelins || [];
      T.enseignants = ens ? ens.enseignants : (grp.enseignants || []);
    }
    vueTableau();
  } catch (err) {
    if (/session expirée/i.test(err.message)) {
      const hub = enHub(); sessionStorage.removeItem('prp:ens'); T.session = null; toast(err.message, 'warn');
      if (hub && S.HUB) { setTimeout(versHub, 1200); return; }
      vueConnexion(); return;
    }
    app.innerHTML = `<div class="card"><p class="form-error">Impossible de charger les données : ${e(err.message)}</p><button class="btn btn-primary" id="re">Réessayer</button></div>`;
    app.querySelector('#re').onclick = charger;
  }
}
function normaliser(a) {
  const c = S.decouperCode(a.code) || {};
  return { ...a, groupe: a.groupe || c.groupe || '', initiales: c.initiales || '', resultat: Number(a.resultat) || 0, temps: Number(a.temps) || 0, essais: Number(a.essais) || 0 };
}

/* ================= Tableau de bord ================= */
const ONGLETS = [
  ['eleves', '👥 Élèves'], ['themes', '🔥 Thèmes difficiles'], ['soutien', '🎯 Soutien ciblé'], ['questions', '📝 Mes questions'], ['groupes', '🏫 Mes groupes', 'cloud'],
  ['ecoles', '🏛️ Écoles', 'admin'], ['enseignants', '🧑‍🏫 Enseignants', 'admin'], ['compte', '⚙️ Mon compte'],
];
function vueTableau() {
  const admin = T.session.role === 'admin';
  app.innerHTML = `
    <div class="teacher-head">
      <div><p class="eyebrow">Espace enseignant</p><h1>Bonjour ${e(T.session.nom)}</h1></div>
      <button class="btn btn-ghost" id="btnActualiser">↻ Actualiser</button>
    </div>
    <nav class="tabs" role="tablist">${ONGLETS.filter(([, , cond]) => !cond || (cond === 'admin' ? admin && !S.LOCAL && !enHub() : !S.LOCAL))
      .map(([id, lib]) => { const n = id === 'enseignants' ? T.enseignants.filter((x) => x.enAttente).length : 0;
        return `<button role="tab" data-tab="${id}" aria-selected="${T.tab === id}" class="${T.tab === id ? 'active' : ''}">${lib}${n ? ` <span class="compteur">${n}</span>` : ''}</button>`; }).join('')}</nav>
    ${admin && T.tab !== 'enseignants' && T.enseignants.some((x) => x.enAttente) ? `<p class="mode-local">📨 ${T.enseignants.filter((x) => x.enAttente).length} demande(s) de compte enseignant en attente : <button class="link" id="voirDemandes">voir les demandes</button></p>` : ''}
    <div id="corps"></div>`;
  app.querySelector('#btnActualiser').onclick = charger;
  const vd = app.querySelector('#voirDemandes'); if (vd) vd.onclick = () => { T.tab = 'enseignants'; vueTableau(); };
  app.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { T.tab = b.dataset.tab; vueTableau(); }; });
  ({ eleves: ongletEleves, themes: ongletThemes, soutien: ongletSoutien, questions: ongletQuestions, groupes: ongletGroupes, ecoles: ongletEcoles, enseignants: ongletEnseignants, compte: ongletCompte })[T.tab]();
}

/* ---------- Filtres communs ---------- */
function filtrer() {
  const f = T.f;
  const du = f.du ? new Date(f.du + 'T00:00:00') : null, au = f.au ? new Date(f.au + 'T23:59:59') : null;
  return T.lignes.filter((a) => (!f.groupe || a.groupe === f.groupe) && (!f.eleve || a.code === f.eleve) && (!f.module || a.module === f.module)
    && (!du || new Date(a.date) >= du) && (!au || new Date(a.date) <= au));
}
function filtresHtml() {
  const f = T.f;
  const groupes = [...new Set([...T.groupes.map((g) => g.groupe), ...T.lignes.map((l) => l.groupe)])].filter(Boolean).sort();
  const eleves = [...new Set(T.lignes.filter((a) => !f.groupe || a.groupe === f.groupe).map((a) => a.code))].sort();
  return `<div class="card filters">
    <label>Groupe<select data-f="groupe"><option value="">Tous</option>${groupes.map((g) => `<option value="${e(g)}" ${f.groupe === g ? 'selected' : ''}>${e(nomGroupe(g))}</option>`).join('')}</select></label>
    <label>Élève<select data-f="eleve"><option value="">Tous</option>${eleves.map((c) => `<option value="${e(c)}" ${f.eleve === c ? 'selected' : ''}>${e(f.groupe ? ini(c) : S.codeAffiche(c))}</option>`).join('')}</select></label>
    <label>Module<select data-f="module"><option value="">Tous</option>${MODULES.map((m) => `<option value="${m.id}" ${f.module === m.id ? 'selected' : ''}>${m.num}. ${e(m.titre)}</option>`).join('')}<option value="ens" ${f.module === 'ens' ? 'selected' : ''}>✎ Questions de l'enseignant·e</option></select></label>
    <label>Du<input type="date" data-f="du" value="${e(f.du)}"></label>
    <label>Au<input type="date" data-f="au" value="${e(f.au)}"></label>
    <button class="btn btn-ghost" id="fReset">Réinitialiser</button>
  </div>`;
}
function lierFiltres(corps, redessiner) {
  corps.querySelectorAll('[data-f]').forEach((el) => { el.onchange = () => { T.f[el.dataset.f] = el.value; if (el.dataset.f === 'groupe') T.f.eleve = ''; redessiner(); }; });
  corps.querySelector('#fReset').onclick = () => { T.f = { groupe: '', eleve: '', module: '', du: '', au: '' }; redessiner(); };
}

function agreger(lignes) {
  const par = new Map();
  for (const a of lignes) {
    if (!par.has(a.code)) par.set(a.code, { code: a.code, groupe: a.groupe, n: 0, ok: 0, first: 0, temps: 0, last: '', themes: {} });
    const s = par.get(a.code);
    s.n++; if (a.resultat > 0) s.ok++; if (a.resultat === 1) s.first++; s.temps += a.temps;
    if (!s.last || a.date > s.last) s.last = a.date;
    const k = `${a.module}/${a.theme}`;
    (s.themes[k] = s.themes[k] || { n: 0, ok: 0 }).n++; if (a.resultat > 0) s.themes[k].ok++;
  }
  return [...par.values()].map((s) => ({ ...s, faibles: Object.entries(s.themes).filter(([, t]) => t.n >= 3 && t.ok / t.n < 0.6).sort((x, y) => x[1].ok / x[1].n - y[1].ok / y[1].n).map(([k]) => k) }))
    .sort((a, b) => a.groupe.localeCompare(b.groupe) || a.code.localeCompare(b.code));
}
const nomSerie = (t) => (T.questions.find((q) => q.place === 'ens/' + t) || {}).serie || t;
const etiquetteTheme = (k) => { const [m, t] = k.split('/'); return m === 'ens' ? `✎ · ${nomSerie(t)}` : `M${MODULE_BY_ID[m]?.num || '?'} · ${themeLabel(m, t)}`; };
/** Modules affichés dans les tableaux : les 5 modules + les questions de l'enseignant s'il y en a. */
const modulesTableau = (lignes) => (lignes.some((a) => a.module === 'ens') ? [...MODULES, { id: 'ens', num: '✎', titre: 'Questions de l\'enseignant·e', themes: {} }] : MODULES);

/* ---------- 👥 Élèves ---------- */
function ongletEleves() {
  const corps = document.getElementById('corps');
  const lignes = filtrer();
  const rangs = agreger(lignes);
  const n = lignes.length, ok = lignes.filter((a) => a.resultat > 0).length, first = lignes.filter((a) => a.resultat === 1).length;
  const tm = n ? lignes.reduce((s, a) => s + a.temps, 0) / n : 0;
  const groupes = [...new Set(lignes.map((a) => a.groupe))].sort();
  corps.innerHTML = `${filtresHtml()}
    <div class="kpis">
      <div class="kpi big"><b>${rangs.length}</b><span>élèves actifs</span></div>
      <div class="kpi big"><b>${n}</b><span>exercices complétés</span></div>
      <div class="kpi big"><b>${pct(ok, n)} %</b><span>taux de réussite</span></div>
      <div class="kpi big"><b>${pct(first, n)} %</b><span>réussis du 1<sup>er</sup> coup</span></div>
      <div class="kpi big"><b>${fmtDuree(tm)}</b><span>temps moyen / question</span></div>
    </div>
    <div class="card"><h2>Réussite par groupe et par module</h2>
      ${groupes.length ? `<div class="tbl-wrap"><table class="tbl heatmap"><thead><tr><th>Groupe</th>${modulesTableau(lignes).map((m) => `<th title="${e(m.titre)}">${m.id === 'ens' ? '✎' : 'M' + m.num}</th>`).join('')}</tr></thead><tbody>
      ${groupes.map((g) => `<tr><th>${e(nomGroupe(g))}</th>${modulesTableau(lignes).map((m) => {
        const ma = lignes.filter((a) => a.groupe === g && a.module === m.id);
        if (!ma.length) return '<td class="heat none">—</td>';
        const r = pct(ma.filter((a) => a.resultat > 0).length, ma.length);
        return `<td class="heat" style="--r:${r}" title="${ma.length} exercices">${r} %</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">Aucune donnée pour ces filtres.</p>'}
    </div>
    <div class="card">
      <h2>Résultats par élève <span class="muted small">— clique sur un élève pour ouvrir sa fiche</span></h2>
      ${rangs.length ? `<div class="tbl-wrap"><table class="tbl students">
        <thead><tr><th>Groupe</th><th>Élève</th><th>Exercices</th><th>Réussite</th><th>1<sup>er</sup> coup</th><th>Temps moyen</th><th>Thèmes en difficulté</th><th>Dernière activité</th></tr></thead>
        <tbody>${rangs.map((r) => { const t = pct(r.ok, r.n); return `<tr class="clickable" data-code="${e(r.code)}">
          <td>${e(nomGroupe(r.groupe))}</td><td><b>${e(ini(r.code))}</b></td><td>${r.n}</td>
          <td><span class="rate ${tauxClasse(t)}">${t} %</span></td><td>${pct(r.first, r.n)} %</td><td>${fmtDuree(r.temps / r.n)}</td>
          <td>${r.faibles.length ? r.faibles.slice(0, 3).map((k) => `<span class="weak-tag">${e(etiquetteTheme(k))}</span>`).join(' ') : '<span class="muted">—</span>'}</td>
          <td class="muted">${fmtDate(r.last)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Aucune tentative pour ces filtres.</p>'}
    </div>
    <div id="fiche"></div>`;
  lierFiltres(corps, ongletEleves);
  corps.querySelectorAll('tr[data-code]').forEach((tr) => { tr.onclick = () => ficheEleve(tr.dataset.code, lignes); });
}

async function ficheEleve(code, lignes) {
  const box = document.getElementById('fiche');
  const miens = lignes.filter((a) => a.code === code).sort((a, b) => (a.date < b.date ? 1 : -1));
  const themes = {};
  miens.forEach((a) => { const k = `${a.module}/${a.theme}`; const t = themes[k] = themes[k] || { n: 0, ok: 0, t: 0 }; t.n++; t.t += a.temps; if (a.resultat > 0) t.ok++; });
  box.innerHTML = `<div class="card detail">
    <div class="card-head"><h2>${e(ini(code))} — ${e(nomGroupe((S.decouperCode(code) || {}).groupe || ''))}</h2><button class="btn btn-ghost" id="fermer">Fermer</button></div>
    ${S.LOCAL ? '' : '<p id="etatCompte" class="muted">Vérification du compte…</p>'}
    ${(() => { const l = erreursFrequentes(miens); return l.length ? `<h3>💡 Ses erreurs fréquentes</h3>${erreursHtml(l, false)}` : ''; })()}
    ${(() => { const dv = T.devoirs.filter((d) => d.groupe === (S.decouperCode(code) || {}).groupe && (!d.eleves.length || d.eleves.includes(code)));
      return dv.length ? `<h3>📌 Pratiques assignées</h3><ul class="liste-devoirs">${dv.map((d) => { const st = etatDevoirEleve(d, code); return `<li>${e(d.titre)} — ${st.fait ? `<span class="rate ${tauxClasse(st.score)}">fait · ${st.score} %</span>` : st.n ? `<span class="muted">commencé (${st.n}/${d.n})</span>` : '<span class="muted">pas encore commencé</span>'}</li>`; }).join('')}</ul>` : ''; })()}
    <p><button class="btn btn-accent btn-sm" id="assignerEleve">🎯 Assigner une pratique ciblée à cet élève</button></p>
    <div class="t-grid">
      <div><h3>Par thème</h3><table class="tbl"><thead><tr><th>Thème</th><th>Essais</th><th>Réussite</th><th>Temps moy.</th></tr></thead><tbody>
        ${Object.entries(themes).sort().map(([k, t]) => { const r = pct(t.ok, t.n); return `<tr><td>${e(etiquetteTheme(k))}</td><td>${t.n}</td><td><span class="rate ${tauxClasse(r)}">${r} %</span></td><td>${fmtDuree(t.t / t.n)}</td></tr>`; }).join('')}
      </tbody></table></div>
      <div><h3>Dernières réponses</h3><div class="tbl-wrap tall"><table class="tbl small"><thead><tr><th>Date</th><th>Question</th><th>Réponse</th><th>Attendu</th><th></th></tr></thead><tbody>
        ${miens.slice(0, 80).map((a) => `<tr><td class="muted">${fmtDate(a.date)}</td><td>${e(a.question)}</td><td>${e(a.reponse)}</td><td>${e(a.attendu)}</td><td>${a.resultat === 1 ? '✓' : a.resultat === 2 ? '↻' : '✕'}</td></tr>`).join('')}
      </tbody></table></div></div>
    </div></div>`;
  box.querySelector('#fermer').onclick = () => { box.innerHTML = ''; };
  box.querySelector('#assignerEleve').onclick = () => {
    const faibles = Object.entries(themes).filter(([k, t]) => !k.startsWith('ens/') && t.n >= 2 && t.ok / t.n < CONFIG.SEUIL_DIFFICULTE / 100).map(([k]) => k);
    T.prefill = { groupe: (S.decouperCode(code) || {}).groupe, eleves: [code], themes: faibles.slice(0, 4), titre: 'Pratique ciblée' };
    T.tab = 'soutien'; vueTableau();
  };
  box.scrollIntoView({ behavior: 'smooth' });
  if (S.LOCAL) return;
  try {
    const info = await apiT('studentInfo', { code });
    const p = box.querySelector('#etatCompte');
    const pr = info.progression || {};
    p.innerHTML = `Compte : ${enHub() ? '🔗 géré par le hub' : info.nipDefini ? '🔑 NIP défini' : '⚠️ aucun NIP (l\'élève en choisira un à sa prochaine connexion)'}${info.maj ? ` · progression mise à jour le ${fmtDate(info.maj)}` : ''}<br>⭐ Niveau ${B.niveau(pr.xp)} (${pr.xp || 0} XP) · 🔥 ${B.serieJours(pr.jours)} jour(s) de suite · 🏅 ${(pr.badges || []).length} badge(s) ${(pr.badges || []).map((id) => (B.BADGES.find((b) => b.id === id) || {}).icone || '').join(' ')} `;
    if (info.nipDefini && !enHub()) {
      const b = h('button', { class: 'btn btn-sm btn-ghost danger' }, 'Réinitialiser le NIP');
      p.appendChild(b);
      deuxClics(b, async () => { await apiT('resetStudentPin', { code }); toast('NIP réinitialisé : l\'élève en choisira un nouveau. Sa progression est conservée.', 'ok', 5000); ficheEleve(code, lignes); });
    }
  } catch (err) { box.querySelector('#etatCompte').textContent = err.message; }
}

/* ---------- Erreurs fréquentes (diagnostiquées par l'application) ---------- */
function erreursFrequentes(lignes) {
  const par = {};
  lignes.forEach((a) => {
    if (!a.erreur || !ERREURS[a.erreur]) return;
    const x = par[a.erreur] = par[a.erreur] || { code: a.erreur, n: 0, eleves: new Set() };
    x.n++; x.eleves.add(a.code);
  });
  return Object.values(par).sort((a, b) => b.n - a.n);
}
function erreursHtml(liste, avecEleves = true) {
  if (!liste.length) return '<p class="muted">Aucune erreur fréquente reconnue pour ces filtres. (Les réponses enregistrées avant cette mise à jour n\'ont pas de diagnostic.)</p>';
  const max = liste[0].n;
  return `<ul class="hard erreurs">${liste.slice(0, 8).map((x) => { const info = ERREURS[x.code]; return `<li><span><b>${e(info.nom.charAt(0).toUpperCase() + info.nom.slice(1))}</b><br><span class="muted small">${e(info.msg)}</span></span>
    <span class="mini-bar"><span style="width:${Math.round((100 * x.n) / max)}%"></span></span><b>${x.n}×${avecEleves ? `<br><span class="muted small">${x.eleves.size} élève${x.eleves.size > 1 ? 's' : ''}</span>` : ''}</b></li>`; }).join('')}</ul>`;
}

/* ---------- 🔥 Thèmes difficiles ---------- */
function ongletThemes() {
  const corps = document.getElementById('corps');
  const lignes = filtrer();
  const groupes = [...new Set(lignes.map((a) => a.groupe))].sort();
  const cles = [];
  MODULES.forEach((m) => Object.keys(m.themes).forEach((t) => cles.push(`${m.id}/${t}`)));
  const stat = (filtre) => { const l = lignes.filter(filtre); return { n: l.length, ok: l.filter((a) => a.resultat > 0).length }; };
  const lignesThemes = cles.map((k) => ({ k, ...stat((a) => `${a.module}/${a.theme}` === k) })).filter((x) => x.n);
  const pires = [...lignesThemes].filter((x) => x.n >= 5).sort((a, b) => a.ok / a.n - b.ok / b.n).slice(0, 8);
  corps.innerHTML = `${filtresHtml()}
    <div class="card"><h2>💡 Erreurs fréquentes${T.f.groupe ? ` — ${e(nomGroupe(T.f.groupe))}` : ''}</h2>
      <p class="muted small">Erreurs reconnues avec certitude par l'application dans les réponses des élèves. Choisis un groupe dans les filtres pour préparer ta mini-leçon.</p>
      ${erreursHtml(erreursFrequentes(lignes))}
    </div>
    <div class="card"><h2>Thèmes à cibler en mini-leçon</h2>
      ${pires.length ? `<ul class="hard">${pires.map((x) => { const r = pct(x.ok, x.n); return `<li><span>${e(etiquetteTheme(x.k))} <span class="muted small">(${x.n} essais)</span></span><span class="mini-bar"><span style="width:${r}%"></span></span><b>${r} %</b></li>`; }).join('')}</ul>` : '<p class="muted">Pas encore assez de données (5 essais par thème).</p>'}
    </div>
    <div class="card"><h2>Carte de chaleur : thème × groupe</h2>
      ${lignesThemes.length ? `<div class="tbl-wrap"><table class="tbl heatmap"><thead><tr><th>Thème</th>${groupes.map((g) => `<th>${e(nomGroupe(g))}</th>`).join('')}</tr></thead><tbody>
      ${lignesThemes.map((x) => `<tr><th>${e(etiquetteTheme(x.k))}</th>${groupes.map((g) => { const s = stat((a) => a.groupe === g && `${a.module}/${a.theme}` === x.k); if (!s.n) return '<td class="heat none">—</td>'; const r = pct(s.ok, s.n); return `<td class="heat" style="--r:${r}" title="${s.n} essais">${r} %</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>` : '<p class="muted">Aucune donnée pour ces filtres.</p>'}
    </div>`;
  lierFiltres(corps, ongletThemes);
}

/* ================================================================== */
/* Contenu de l'enseignant : enregistrement (feuille Google ou appareil) */
/* ================================================================== */
const uidLocal = (p) => p + Math.random().toString(36).slice(2, 14);
async function enregistrer(genre, objet) { // genre : 'question' | 'devoir'
  if (S.LOCAL) {
    const c = S.store.get(S.CLE_CONTENU_LOCAL, { questions: [], devoirs: [] });
    const liste = genre === 'question' ? (c.questions = c.questions || []) : (c.devoirs = c.devoirs || []);
    const o = { ...objet, id: objet.id || uidLocal(genre === 'question' ? 'q' : 'd'), proprietaire: 'admin', creeLe: objet.creeLe || new Date().toISOString() };
    if (genre === 'question' && (!o.groupes || !o.groupes.length)) o.groupes = ['*'];
    const i = liste.findIndex((x) => x.id === o.id);
    if (i >= 0) liste[i] = o; else liste.push(o);
    S.store.set(S.CLE_CONTENU_LOCAL, c);
    return o.id;
  }
  const r = await apiT(genre === 'question' ? 'saveQuestion' : 'saveAssignment', genre === 'question' ? { question: objet } : { devoir: objet });
  return r.id;
}
async function supprimer(genre, id) {
  if (S.LOCAL) {
    const c = S.store.get(S.CLE_CONTENU_LOCAL, { questions: [], devoirs: [] });
    if (genre === 'question') c.questions = (c.questions || []).filter((x) => x.id !== id); else c.devoirs = (c.devoirs || []).filter((x) => x.id !== id);
    S.store.set(S.CLE_CONTENU_LOCAL, c);
    return;
  }
  await apiT(genre === 'question' ? 'deleteQuestion' : 'deleteAssignment', { id });
}
/** Groupes que l'enseignant peut viser (ceux de « Mes groupes »; en mode local : ceux vus sur l'appareil). */
const mesGroupes = () => [...new Set([...T.groupes.map((g) => g.groupe), ...(S.LOCAL ? T.lignes.map((l) => l.groupe) : [])])].filter(Boolean).sort();

/* ================================================================== */
/* 🎯 Soutien ciblé                                                     */
/* ================================================================== */
/** État d'une pratique assignée pour un élève : nombre de réponses, faite (série complète), score. */
function etatDevoirEleve(d, code) {
  const l = T.lignes.filter((a) => a.devoir === d.id && a.code === code);
  const fait = l.length >= d.n;
  const r = l.slice(-d.n);
  const score = r.length ? Math.round((100 * r.reduce((s, a) => s + (a.resultat === 1 ? 1 : a.resultat === 2 ? 0.5 : 0), 0)) / r.length) : 0;
  return { n: l.length, fait, score };
}
const seuil = () => CONFIG.SEUIL_DIFFICULTE / 100;
/** Élèves en difficulté : thèmes sous le seuil (avec assez d'essais), du plus faible au moins faible. */
function elevesEnDifficulte(lignes) {
  const min = CONFIG.MIN_ESSAIS_DIFFICULTE;
  return agreger(lignes).map((r) => {
    const faibles = Object.entries(r.themes).filter(([k, t]) => !k.startsWith('ens/') && t.n >= min && t.ok / t.n < seuil())
      .sort((x, y) => x[1].ok / x[1].n - y[1].ok / y[1].n).map(([k, t]) => ({ k, n: t.n, taux: pct(t.ok, t.n) }));
    const erreurs = erreursFrequentes(lignes.filter((a) => a.code === r.code));
    return { ...r, faiblesDetail: faibles, erreur: erreurs[0] || null, global: pct(r.ok, r.n) };
  }).filter((r) => r.faiblesDetail.length || (r.n >= 10 && r.ok / r.n < seuil()))
    .sort((a, b) => b.faiblesDetail.length - a.faiblesDetail.length || a.global - b.global);
}

function ongletSoutien() {
  const corps = document.getElementById('corps');
  const lignes = filtrer();
  const groupes = [...new Set(lignes.map((a) => a.groupe))].sort();
  const enDiff = elevesEnDifficulte(lignes);
  const S100 = CONFIG.SEUIL_DIFFICULTE;
  // Groupes en difficulté : thèmes où le groupe est sous le seuil
  const cles = []; MODULES.forEach((m) => Object.keys(m.themes).forEach((t) => cles.push(`${m.id}/${t}`)));
  const parGroupe = groupes.map((g) => {
    const lg = lignes.filter((a) => a.groupe === g);
    const themes = cles.map((k) => { const l = lg.filter((a) => `${a.module}/${a.theme}` === k); return { k, n: l.length, taux: pct(l.filter((a) => a.resultat > 0).length, l.length), eleves: new Set(l.map((a) => a.code)).size }; })
      .filter((x) => x.n >= 8 && x.taux < S100).sort((a, b) => a.taux - b.taux);
    const nbEnDiff = enDiff.filter((r) => r.groupe === g).length;
    return { g, n: lg.length, taux: pct(lg.filter((a) => a.resultat > 0).length, lg.length), themes, nbEnDiff, nbEleves: new Set(lg.map((a) => a.code)).size };
  });
  const dv = T.devoirs.filter((d) => !T.f.groupe || d.groupe === T.f.groupe);
  corps.innerHTML = `${filtresHtml()}
    <div class="card">
      <h2>🏫 Groupes : thèmes à reprendre en classe</h2>
      <p class="muted small">Thèmes où le groupe réussit moins de ${S100} % (au moins 8 essais). Seuil modifiable dans <code>js/config.js</code> (SEUIL_DIFFICULTE).</p>
      ${parGroupe.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Groupe</th><th>Réussite</th><th>Élèves à soutenir</th><th>Thèmes sous le seuil</th></tr></thead><tbody>
      ${parGroupe.map((x) => `<tr><td><b>${e(nomGroupe(x.g))}</b></td><td><span class="rate ${tauxClasse(x.taux)}">${x.taux} %</span></td>
        <td>${x.nbEnDiff} / ${x.nbEleves}</td>
        <td>${x.themes.length ? x.themes.slice(0, 5).map((t) => `<button class="weak-tag btn-tag" data-cible-groupe="${e(x.g)}" data-cible-theme="${e(t.k)}" title="Assigner une pratique sur ce thème à tout le groupe">${e(etiquetteTheme(t.k))} · ${t.taux} %</button>`).join(' ') : '<span class="muted">—</span>'}</td></tr>`).join('')}
      </tbody></table></div><p class="muted small">Clique sur un thème pour préparer une pratique pour tout le groupe.</p>` : '<p class="muted">Aucune donnée pour ces filtres.</p>'}
    </div>
    <div class="card">
      <h2>🧑‍🎓 Élèves à soutenir <span class="muted small">(${enDiff.length})</span></h2>
      <p class="muted small">Élèves qui réussissent moins de ${S100} % dans au moins un thème (${CONFIG.MIN_ESSAIS_DIFFICULTE} essais ou plus). Coche des élèves d'un même groupe, puis crée une pratique ciblée : ils la verront en haut de leur page d'accueil.</p>
      ${enDiff.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Groupe</th><th>Élève</th><th>Réussite</th><th>Thèmes à reprendre</th><th>Erreur la plus fréquente</th></tr></thead><tbody>
      ${enDiff.map((r) => `<tr><td><input type="checkbox" data-sel="${e(r.code)}" data-groupe="${e(r.groupe)}" aria-label="Choisir ${e(ini(r.code))}"></td>
        <td>${e(nomGroupe(r.groupe))}</td><td><b>${e(ini(r.code))}</b></td><td><span class="rate ${tauxClasse(r.global)}">${r.global} %</span> <span class="muted small">(${r.n})</span></td>
        <td>${r.faiblesDetail.slice(0, 3).map((t) => `<span class="weak-tag" data-theme="${e(t.k)}">${e(etiquetteTheme(t.k))} · ${t.taux} %</span>`).join(' ') || '<span class="muted">réussite globale faible</span>'}</td>
        <td>${r.erreur ? e(ERREURS[r.erreur.code].nom) + ` <span class="muted small">(${r.erreur.n}×)</span>` : '<span class="muted">—</span>'}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="actions" style="justify-content:flex-start"><button class="btn btn-accent" id="assignerSel" disabled>🎯 Pratique ciblée pour les élèves cochés</button><span class="muted small" id="selInfo"></span></div>` : '<p class="muted">Aucun élève sous le seuil pour ces filtres. 🎉</p>'}
    </div>
    <div id="formDevoir"></div>
    <div class="card">
      <div class="card-head"><h2>📌 Pratiques assignées</h2><button class="btn btn-ghost btn-sm" id="nouvelleDevoir">+ Nouvelle pratique</button></div>
      ${dv.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pratique</th><th>Groupe</th><th>Pour</th><th>Thèmes</th><th>Échéance</th><th>Faite par</th><th>Score moyen</th><th></th></tr></thead><tbody>
      ${dv.map((d) => {
        const cibles = d.eleves && d.eleves.length ? d.eleves : [...new Set(T.lignes.filter((a) => a.groupe === d.groupe).map((a) => a.code))];
        const etats = cibles.map((c) => ({ c, ...etatDevoirEleve(d, c) }));
        const faits = etats.filter((x) => x.fait);
        const moy = faits.length ? Math.round(faits.reduce((s, x) => s + x.score, 0) / faits.length) : null;
        return `<tr class="${d.actif === false ? 'inactif' : ''}"><td><b>${e(d.titre)}</b>${d.message ? `<br><span class="muted small">💬 ${e(d.message)}</span>` : ''}</td><td>${e(nomGroupe(d.groupe))}</td>
          <td>${d.eleves && d.eleves.length ? d.eleves.map((c) => e(ini(c))).join(', ') : 'tout le groupe'}</td>
          <td class="small">${(d.themes || []).map((k) => e(etiquetteTheme(k))).join('<br>')}<br><span class="muted">${d.n} questions</span></td>
          <td>${e(d.echeance || '—')}</td>
          <td title="${e(etats.map((x) => `${ini(x.c)} : ${x.fait ? x.score + ' %' : x.n ? 'commencé' : 'pas commencé'}`).join('\n'))}">${faits.length} / ${cibles.length || '?'}${etats.some((x) => !x.fait) ? `<br><span class="muted small">À faire : ${etats.filter((x) => !x.fait).slice(0, 6).map((x) => e(ini(x.c))).join(', ')}${etats.filter((x) => !x.fait).length > 6 ? '…' : ''}</span>` : ''}</td>
          <td>${moy === null ? '—' : `<span class="rate ${tauxClasse(moy)}">${moy} %</span>`}</td>
          <td class="actions-cell"><button class="btn btn-sm btn-ghost" data-basculer="${e(d.id)}">${d.actif === false ? 'Réactiver' : 'Désactiver'}</button><button class="btn btn-sm btn-ghost danger" data-suppr-devoir="${e(d.id)}">Supprimer</button></td></tr>`;
      }).join('')}</tbody></table></div>` : '<p class="muted">Aucune pratique assignée pour l\'instant.</p>'}
    </div>`;
  lierFiltres(corps, ongletSoutien);
  const sel = () => [...corps.querySelectorAll('[data-sel]:checked')];
  const maj = () => {
    const s = sel(); const grp = new Set(s.map((c) => c.dataset.groupe));
    const b = corps.querySelector('#assignerSel'); if (!b) return;
    b.disabled = !s.length || grp.size > 1;
    corps.querySelector('#selInfo').textContent = grp.size > 1 ? 'Choisis des élèves d\'un seul groupe.' : s.length ? `${s.length} élève(s) choisi(s)` : '';
  };
  corps.querySelectorAll('[data-sel]').forEach((c) => { c.onchange = maj; });
  const bs = corps.querySelector('#assignerSel');
  if (bs) bs.onclick = () => {
    const s = sel(); const codes = s.map((c) => c.dataset.sel);
    const themes = []; s.forEach((c) => c.closest('tr').querySelectorAll('[data-theme]').forEach((t) => { if (!themes.includes(t.dataset.theme)) themes.push(t.dataset.theme); }));
    formulaireDevoir({ groupe: s[0].dataset.groupe, eleves: codes, themes: themes.slice(0, 4), titre: 'Pratique ciblée' });
  };
  corps.querySelectorAll('[data-cible-groupe]').forEach((b) => { b.onclick = () => formulaireDevoir({ groupe: b.dataset.cibleGroupe, eleves: [], themes: [b.dataset.cibleTheme], titre: `Reprise : ${themeLabel(...b.dataset.cibleTheme.split('/'))}` }); });
  corps.querySelector('#nouvelleDevoir').onclick = () => formulaireDevoir({ groupe: T.f.groupe || mesGroupes()[0] || '', eleves: [], themes: [] });
  corps.querySelectorAll('[data-basculer]').forEach((b) => { b.onclick = async () => { const d = T.devoirs.find((x) => x.id === b.dataset.basculer); try { await enregistrer('devoir', { ...d, actif: d.actif === false }); toast('Pratique mise à jour.', 'ok'); charger(); } catch (err) { toast(err.message, 'err'); } }; });
  corps.querySelectorAll('[data-suppr-devoir]').forEach((b) => deuxClics(b, async () => { await supprimer('devoir', b.dataset.supprDevoir); toast('Pratique supprimée.', 'ok'); charger(); }));
  if (T.prefill) { const p = T.prefill; T.prefill = null; formulaireDevoir(p); }
}

function formulaireDevoir(p) {
  const box = document.getElementById('formDevoir');
  const groupes = mesGroupes();
  if (!groupes.length) { box.innerHTML = '<div class="card"><p class="mode-local">Crée d\'abord un groupe (onglet 🏫 Mes groupes).</p></div>'; return; }
  const elevesDe = (g) => [...new Set(T.lignes.filter((a) => a.groupe === g).map((a) => a.code))].sort();
  const dessiner = (groupe) => {
    const eleves = elevesDe(groupe);
    box.innerHTML = `<form class="card form-devoir" id="fDevoir">
      <div class="card-head"><h2>🎯 Nouvelle pratique ciblée</h2><button type="button" class="btn btn-ghost btn-sm" id="annulerDevoir">Annuler</button></div>
      <div class="field-row">
        <label class="field"><span>Groupe</span><select name="groupe">${groupes.map((g) => `<option value="${e(g)}" ${g === groupe ? 'selected' : ''}>${e(nomGroupe(g))}</option>`).join('')}</select></label>
        <label class="field"><span>Titre (vu par les élèves)</span><input name="titre" maxlength="60" value="${e(p.titre || 'Pratique ciblée')}" required></label>
      </div>
      <fieldset class="chips"><legend>Pour qui? <span class="muted small">(aucun élève coché = tout le groupe)</span></legend>
        ${eleves.length ? eleves.map((c) => `<label class="chip"><input type="checkbox" name="eleve" value="${e(c)}" ${(p.eleves || []).includes(c) ? 'checked' : ''}><span>${e(ini(c))}</span></label>`).join('') : '<span class="muted small">Aucun élève actif dans ce groupe pour l\'instant : la pratique ira à tout le groupe.</span>'}
      </fieldset>
      <fieldset class="chips themes-choix"><legend>Thèmes</legend>
        ${MODULES.map((m) => `<div class="groupe-themes"><b>${m.num}. ${e(m.titre)}</b>${Object.keys(m.themes).map((t) => { const k = `${m.id}/${t}`; return `<label class="chip"><input type="checkbox" name="theme" value="${k}" ${(p.themes || []).includes(k) ? 'checked' : ''}><span>${e(m.themes[t].label)}</span></label>`; }).join('')}</div>`).join('')}
      </fieldset>
      <div class="field-row">
        <label class="field"><span>Nombre de questions</span><select name="n">${[5, 8, 10, 12, 15, 20].map((n) => `<option ${n === (p.n || 10) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="field"><span>Difficulté</span><select name="difficulte"><option value="prog">Progressive</option><option value="1">Facile (pour reprendre la base)</option><option value="2">Moyen</option><option value="3">Difficile</option></select></label>
        <label class="field"><span>Échéance (facultatif)</span><input type="date" name="echeance"></label>
      </div>
      <label class="field"><span>Message aux élèves (facultatif)</span><input name="message" maxlength="200" placeholder="ex. On revoit le produit croisé avant l'examen!"></label>
      <p class="form-error" id="errDevoir"></p>
      <button class="btn btn-primary">Assigner la pratique</button>
    </form>`;
    const f = box.querySelector('#fDevoir');
    f.groupe.onchange = () => { p = { ...p, eleves: [] }; dessiner(f.groupe.value); };
    box.querySelector('#annulerDevoir').onclick = () => { box.innerHTML = ''; };
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = new FormData(f);
      const d = { groupe: fd.get('groupe'), eleves: fd.getAll('eleve'), themes: fd.getAll('theme'), titre: fd.get('titre'), n: Number(fd.get('n')), difficulte: fd.get('difficulte'), echeance: fd.get('echeance'), message: fd.get('message'), actif: true };
      if (!d.themes.length) { f.querySelector('#errDevoir').textContent = 'Choisis au moins un thème.'; return; }
      const b = f.querySelector('button.btn-primary'); b.disabled = true;
      try { await enregistrer('devoir', d); toast(`Pratique assignée à ${d.eleves.length ? d.eleves.length + ' élève(s)' : 'tout le groupe'}.`, 'ok', 4000); charger(); }
      catch (err) { f.querySelector('#errDevoir').textContent = err.message; b.disabled = false; }
    });
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  dessiner(p.groupe && groupes.includes(p.groupe) ? p.groupe : groupes[0]);
}

/* ================================================================== */
/* 📝 Mes questions                                                    */
/* ================================================================== */
const TYPES_Q = { choix: 'Choix multiple', nombre: 'Réponse numérique', rapport: 'Rapport (a : b)' };
function placeLibelle(place) {
  const [m, t] = String(place).split('/');
  return m === 'ens' ? `✎ Série « ${nomSerie(t)} »` : `Mêlée au thème : M${MODULE_BY_ID[m]?.num || '?'} · ${themeLabel(m, t)}`;
}
function ongletQuestions() {
  const corps = document.getElementById('corps');
  const stats = {};
  T.lignes.filter((a) => a.fiche).forEach((a) => { const s = stats[a.fiche] = stats[a.fiche] || { n: 0, ok: 0 }; s.n++; if (a.resultat > 0) s.ok++; });
  const parPlace = {};
  T.questions.forEach((q) => { (parPlace[q.place] = parPlace[q.place] || []).push(q); });
  corps.innerHTML = `
    <div class="card">
      <div class="card-head"><h2>📝 Mes questions</h2><button class="btn btn-primary btn-sm" id="nouvelleQ">+ Nouvelle question</button></div>
      <p class="muted small">Tes questions s'ajoutent à celles générées par l'application. Une question placée dans une <b>série</b> apparaît dans la carte « ✎ Questions de mon enseignant·e » des élèves; une question placée dans un <b>thème existant</b> y est mêlée (environ 1 question sur 3). Les élèves ne voient que les questions des groupes que tu choisis.${S.LOCAL ? ' <b>Mode local :</b> les questions restent sur cet appareil.' : ''}</p>
    </div>
    <div id="formQ"></div>
    ${Object.keys(parPlace).length ? Object.entries(parPlace).sort().map(([place, qs]) => `<div class="card">
      <h3>${e(placeLibelle(place))} <span class="muted small">(${qs.length})</span></h3>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Énoncé</th><th>Type</th><th>Groupes</th><th>Réussite</th><th>Active</th><th></th></tr></thead><tbody>
      ${qs.map((q) => { const st = stats[q.id]; return `<tr class="${q.actif === false ? 'inactif' : ''}"><td>${e(String(q.enonce).slice(0, 140))}${String(q.enonce).length > 140 ? '…' : ''}</td><td>${e(TYPES_Q[q.type] || q.type)}</td>
        <td class="small">${(q.groupes || []).map((g) => (g === '*' ? 'tous' : e(nomGroupe(g)))).join('<br>')}</td>
        <td>${st ? `<span class="rate ${tauxClasse(pct(st.ok, st.n))}">${pct(st.ok, st.n)} %</span> <span class="muted small">(${st.n})</span>` : '<span class="muted">—</span>'}</td>
        <td><label class="switch"><input type="checkbox" data-actif-q="${e(q.id)}" ${q.actif !== false ? 'checked' : ''}><span>${q.actif !== false ? 'oui' : 'non'}</span></label></td>
        <td class="actions-cell"><button class="btn btn-sm btn-ghost" data-modif-q="${e(q.id)}">Modifier</button><button class="btn btn-sm btn-ghost" data-copie-q="${e(q.id)}">Dupliquer</button><button class="btn btn-sm btn-ghost danger" data-suppr-q="${e(q.id)}">Supprimer</button></td></tr>`; }).join('')}
      </tbody></table></div></div>`).join('') : '<div class="card"><p class="muted">Aucune question pour l\'instant. Clique sur « + Nouvelle question ».</p></div>'}`;
  corps.querySelector('#nouvelleQ').onclick = () => formulaireQuestion({ type: 'nombre', place: 'ens/', groupes: mesGroupes(), difficulte: 2, choix: ['', '', '', ''], reponse: '' });
  corps.querySelectorAll('[data-modif-q]').forEach((b) => { b.onclick = () => formulaireQuestion({ ...T.questions.find((q) => q.id === b.dataset.modifQ) }); });
  corps.querySelectorAll('[data-copie-q]').forEach((b) => { b.onclick = () => { const q = { ...T.questions.find((x) => x.id === b.dataset.copieQ) }; delete q.id; formulaireQuestion(q); }; });
  corps.querySelectorAll('[data-actif-q]').forEach((cb) => { cb.onchange = async () => { const q = T.questions.find((x) => x.id === cb.dataset.actifQ); try { await enregistrer('question', { ...q, actif: cb.checked }); charger(); } catch (err) { toast(err.message, 'err'); } }; });
  corps.querySelectorAll('[data-suppr-q]').forEach((b) => deuxClics(b, async () => { await supprimer('question', b.dataset.supprQ); toast('Question supprimée.', 'ok'); charger(); }));
}

function formulaireQuestion(q) {
  const box = document.getElementById('formQ');
  const groupes = mesGroupes();
  const admin = T.session.role === 'admin';
  const series = [...new Set(T.questions.filter((x) => x.place.startsWith('ens/')).map((x) => x.serie || x.place.slice(4)))];
  const estSerie = String(q.place || '').startsWith('ens/');
  box.innerHTML = `<form class="card form-question" id="fQ" autocomplete="off">
    <div class="card-head"><h2>${q.id ? 'Modifier la question' : 'Nouvelle question'}</h2><button type="button" class="btn btn-ghost btn-sm" id="annulerQ">Annuler</button></div>
    <div class="q-grille"><div>
      <div class="field-row">
        <label class="field"><span>Où la placer?</span><select name="ou"><option value="serie" ${estSerie ? 'selected' : ''}>Dans une série de l'enseignant·e</option><option value="theme" ${!estSerie ? 'selected' : ''}>Mêlée à un thème existant</option></select></label>
        <label class="field" data-si="serie"><span>Nom de la série</span><input name="serie" maxlength="40" list="listeSeries" value="${e(q.serie || '')}" placeholder="ex. Révision examen"><datalist id="listeSeries">${series.map((x) => `<option value="${e(x)}">`).join('')}</datalist></label>
        <label class="field" data-si="theme"><span>Thème</span><select name="theme">${MODULES.map((m) => `<optgroup label="${m.num}. ${e(m.titre)}">${Object.keys(m.themes).map((t) => `<option value="${m.id}/${t}" ${q.place === `${m.id}/${t}` ? 'selected' : ''}>${e(m.themes[t].label)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      </div>
      <fieldset class="chips"><legend>Type de réponse</legend>${Object.entries(TYPES_Q).map(([k, l]) => `<label class="chip"><input type="radio" name="type" value="${k}" ${q.type === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
      <label class="field"><span>Énoncé</span><textarea name="enonce" rows="4" maxlength="1000" required placeholder="ex. Le prix de 6 pommes est de 2,50 $. Quel serait le prix de 20 pommes?">${e(q.enonce || '')}</textarea>
        <small>Pour écrire des mathématiques : entoure-les de \\( et \\), ex. \\( \\frac{3}{4} = \\frac{x}{20} \\).</small></label>
      <label class="field"><span>Table de valeurs <em>(facultatif)</em></span><input name="tableau" maxlength="400" value="${e(q.tableau || '')}" placeholder="Temps (h) : 0,5 ; 2 ; 3 ; ? | Distance (km) : 35 ; ? ; 210 ; 350">
        <small>Une rangée par « | », les valeurs séparées par « ; », « ? » pour une case vide.</small></label>
      <div data-si-type="choix"><p class="muted small">Choix de réponse (2 à 6) : coche la bonne réponse.</p>
        ${Array.from({ length: 6 }, (_, i) => `<div class="choix-ligne"><input type="radio" name="bon" value="${i}" ${String(q.reponse) === String(i) ? 'checked' : ''} aria-label="Bonne réponse ${i + 1}"><input name="choix${i}" maxlength="200" value="${e((q.choix || [])[i] || '')}" placeholder="Choix ${String.fromCharCode(65 + i)}${i < 2 ? '' : ' (facultatif)'}"></div>`).join('')}
      </div>
      <div class="field-row" data-si-type="nombre rapport">
        <label class="field"><span>Bonne réponse</span><input name="reponse" maxlength="40" value="${q.type !== 'choix' ? e(q.reponse || '') : ''}" placeholder="ex. 8,33 ou 3/4 (rapport : 3 : 4)"></label>
        <label class="field" data-si-type="nombre"><span>Unité <em>(facultatif)</em></span><input name="unite" maxlength="20" value="${e(q.unite || '')}" placeholder="$, km, mL…"></label>
        <label class="field" data-si-type="nombre"><span>Écart accepté <em>(facultatif)</em></span><input name="tolerance" maxlength="10" value="${e(q.tolerance ?? '')}" placeholder="ex. 0,01"></label>
      </div>
      <label class="field"><span>Indice <em>(affiché après une erreur)</em></span><input name="indice" maxlength="300" value="${e(q.indice || '')}" placeholder="ex. Écris une proportion en gardant le même ordre."></label>
      <label class="field"><span>Démarche <em>(une étape par ligne, affichée après la réponse)</em></span><textarea name="explication" rows="4" maxlength="1500" placeholder="\\( \\frac{2,50}{6} = \\frac{x}{20} \\)&#10;\\( x = \\frac{2,50 \\times 20}{6} \\approx 8,33 \\)">${e(q.explication || '')}</textarea></label>
      <div class="field-row">
        <label class="field"><span>Difficulté</span><select name="difficulte">${[1, 2, 3].map((d) => `<option value="${d}" ${Number(q.difficulte) === d ? 'selected' : ''}>${['Facile', 'Moyen', 'Difficile'][d - 1]}</option>`).join('')}</select></label>
      </div>
      <fieldset class="chips"><legend>Groupes qui verront la question</legend>
        ${admin && !S.LOCAL ? `<label class="chip"><input type="checkbox" name="groupe" value="*" ${(q.groupes || []).includes('*') ? 'checked' : ''}><span>Tous les groupes</span></label>` : ''}
        ${S.LOCAL ? '<span class="muted small">Mode local : tous les groupes de cet appareil.</span>' : groupes.length ? groupes.map((g) => `<label class="chip"><input type="checkbox" name="groupe" value="${e(g)}" ${(q.groupes || []).includes(g) ? 'checked' : ''}><span>${e(nomGroupe(g))}</span></label>`).join('') : '<span class="muted small">Crée d\'abord un groupe (onglet 🏫 Mes groupes).</span>'}
      </fieldset>
      <p class="form-error" id="errQ"></p>
      <button class="btn btn-primary">${q.id ? 'Enregistrer les modifications' : 'Ajouter la question'}</button>
    </div>
    <aside class="apercu"><p class="eyebrow">Aperçu élève</p><div id="apercuQ" class="card qcard"></div></aside></div>
  </form>`;
  const f = box.querySelector('#fQ');
  const lire = () => {
    const fd = new FormData(f);
    const type = fd.get('type') || 'nombre';
    const ou = fd.get('ou');
    const serie = String(fd.get('serie') || '').trim();
    return {
      id: q.id, type, place: ou === 'serie' ? 'ens/' + slug(serie || 'serie') : fd.get('theme'), serie: ou === 'serie' ? serie : '',
      enonce: fd.get('enonce'), tableau: fd.get('tableau'), choix: Array.from({ length: 6 }, (_, i) => fd.get('choix' + i) || '').filter((x) => x.trim()),
      reponse: type === 'choix' ? String(Math.max(0, Array.from({ length: 6 }, (_, i) => fd.get('choix' + i) || '').filter((x, i) => i <= Number(fd.get('bon') ?? -1)).filter((x) => x.trim()).length - 1)) : fd.get('reponse'),
      bonCoche: fd.get('bon') !== null && String(fd.get('choix' + fd.get('bon')) || '').trim() !== '',
      unite: type === 'nombre' ? fd.get('unite') : '', tolerance: type === 'nombre' ? fd.get('tolerance') : '', indice: fd.get('indice'), explication: fd.get('explication'),
      difficulte: Number(fd.get('difficulte')), groupes: S.LOCAL ? ['*'] : fd.getAll('groupe'), actif: q.actif !== false,
    };
  };
  const apercu = () => {
    const d = lire();
    f.querySelectorAll('[data-si]').forEach((el) => { el.hidden = el.dataset.si !== f.ou.value; });
    f.querySelectorAll('[data-si-type]').forEach((el) => { el.hidden = !el.dataset.siType.split(' ').includes(d.type); });
    const err = verifierFiche(d);
    if (d.type === 'choix' && !d.bonCoche) err.push('Coche la bonne réponse.');
    const zone = f.querySelector('#apercuQ');
    if (err.length) { zone.innerHTML = `<p class="muted small">${err.map(e).join('<br>')}</p>`; return err; }
    try {
      const qq = questionDeFiche({ ...d, id: 'apercu' });
      zone.innerHTML = `<p class="qprompt">${qq.prompt}</p>${qq.html || ''}
        ${qq.answerType === 'choice' ? `<div class="choices">${qq.choices.map((c, i) => `<div class="choice"><span class="choice-key">${String.fromCharCode(65 + i)}</span><span class="choice-txt">${c.html}</span></div>`).join('')}</div>`
          : `<div class="input-row"><input class="answer-input" disabled placeholder="${qq.answerType === 'ratio' ? 'ex. 3 : 4' : 'Écris un nombre…'}">${qq.unit ? `<span class="input-unite">${e(qq.unit)}</span>` : ''}</div>`}
        <p class="small"><b>Bonne réponse :</b> ${qq.answerHtml || texSpan(qq.answerTex || '')}</p>
        ${qq.steps.length ? `<ol class="steps">${qq.steps.map((st) => `<li><div class="step-label">${st.label}</div></li>`).join('')}</ol>` : ''}`;
      renderMath(zone);
    } catch (ex) { zone.innerHTML = `<p class="form-error">${e(ex.message)}</p>`; }
    return [];
  };
  f.addEventListener('input', apercu);
  f.addEventListener('change', apercu);
  apercu();
  box.querySelector('#annulerQ').onclick = () => { box.innerHTML = ''; };
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = apercu();
    const d = lire();
    if (f.ou.value === 'serie' && !d.serie) err.push('Donne un nom à la série.');
    if (!S.LOCAL && !d.groupes.length) err.push('Choisis au moins un groupe.');
    if (err.length) { f.querySelector('#errQ').textContent = err.join(' '); return; }
    delete d.bonCoche;
    const b = f.querySelector('button.btn-primary'); b.disabled = true;
    try { await enregistrer('question', d); toast(q.id ? 'Question modifiée.' : 'Question ajoutée.', 'ok'); charger(); }
    catch (ex) { f.querySelector('#errQ').textContent = ex.message; b.disabled = false; }
  });
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- 🏫 Mes groupes ---------- */
function ongletGroupes() {
  const corps = document.getElementById('corps');
  const admin = T.session.role === 'admin';
  const hub = enHub();
  const actives = hub ? [] : T.ecoles.filter((x) => x.actif);
  const proprios = [{ identifiant: 'admin', nom: 'Administrateur' }, ...T.enseignants.filter((x) => x.actif)];
  corps.innerHTML = `
    <form class="card form-inline" id="fGroupe">
      <h2>Créer un groupe</h2>
      ${actives.length ? `
      <label>École<select name="ecole" required>${actives.map((x) => `<option value="${e(x.id)}">${e(x.nom)}</option>`).join('')}</select></label>
      <label>Numéro<input name="numero" inputmode="numeric" maxlength="4" placeholder="201" required></label>
      ${admin ? `<label>Enseignant<select name="proprietaire">${proprios.map((p) => `<option value="${e(p.identifiant)}">${e(p.nom)}</option>`).join('')}</select></label>` : ''}
      <button class="btn btn-primary">Créer</button>
      <p class="muted small">Les élèves choisissent l'école dans une liste, puis entrent ce numéro et leurs initiales. Dans une école, un numéro n'appartient qu'à un seul enseignant.</p>`
      : `<p class="mode-local">${hub ? '🔗 Les groupes, les écoles et les NIP se gèrent dans le hub. Ici : résultats et suivi.' : admin ? 'Crée d\'abord une école dans l\'onglet 🏛️ Écoles.' : 'Aucune école active : demande à l\'administrateur d\'en créer une.'}</p>`}
    </form>
    <div class="card"><h2>${admin ? 'Tous les groupes' : 'Mes groupes'}</h2>
      ${T.groupes.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Groupe</th><th>Enseignant</th><th>Tentatives</th><th>Actions</th></tr></thead><tbody>
      ${T.groupes.slice().sort((a, b) => a.groupe.localeCompare(b.groupe)).map((g) => `<tr>
        <td><b>${e(nomGroupe(g.groupe))}</b> <span class="muted small">${e(g.groupe)}</span></td>
        <td>${admin && !hub ? `<select data-reattribuer="${e(g.groupe)}">${proprios.map((p) => `<option value="${e(p.identifiant)}" ${p.identifiant === g.enseignant ? 'selected' : ''}>${e(p.nom)}</option>`).join('')}</select>` : e(g.nomEnseignant)}</td>
        <td>${g.resultats}</td>
        <td class="actions-cell"><button class="btn btn-sm btn-ghost danger" data-effacer="${e(g.groupe)}">Effacer les résultats</button>${hub ? '' : `<button class="btn btn-sm btn-ghost danger" data-supprimer="${e(g.groupe)}">Supprimer le groupe</button>`}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="muted">Aucun groupe pour l\'instant.</p>'}
      <p class="muted small">« Effacer les résultats » garde le groupe et les NIP des élèves. « Supprimer le groupe » retire aussi les comptes élèves. Pense à exporter le CSV avant (⚙️ Mon compte).</p>
    </div>
    ${admin && T.orphelins.length ? `<div class="card"><h2>Résultats orphelins</h2><p class="muted small">Tentatives dont le groupe n'existe plus : attribue-les à un enseignant pour les revoir, ou efface-les.</p>
      <table class="tbl"><tbody>${T.orphelins.map((o) => `<tr><td>${e(o.groupe)}</td><td>${o.resultats} tentatives</td><td><select data-reattribuer="${e(o.groupe)}"><option value="">Attribuer à…</option>${proprios.map((p) => `<option value="${e(p.identifiant)}">${e(p.nom)}</option>`).join('')}</select></td><td><button class="btn btn-sm btn-ghost danger" data-effacer="${e(o.groupe)}">Effacer</button></td></tr>`).join('')}</tbody></table></div>` : ''}`;
  const f = corps.querySelector('#fGroupe');
  if (f.querySelector('[name=numero]')) f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    try { await apiT('createGroup', d); toast(`Groupe ${d.numero} créé.`, 'ok'); charger(); } catch (err) { toast(err.message, 'err'); }
  });
  corps.querySelectorAll('[data-reattribuer]').forEach((sel) => { sel.onchange = async () => { if (!sel.value) return; try { await apiT('reassignGroup', { groupe: sel.dataset.reattribuer, proprietaire: sel.value }); toast('Groupe réattribué.', 'ok'); charger(); } catch (err) { toast(err.message, 'err'); } }; });
  corps.querySelectorAll('[data-effacer]').forEach((b) => deuxClics(b, async () => { const r = await apiT('deleteGroup', { groupe: b.dataset.effacer, resultatsSeulement: true }); toast(`${r.supprimees} tentative(s) effacée(s).`, 'ok'); charger(); }));
  corps.querySelectorAll('[data-supprimer]').forEach((b) => deuxClics(b, async () => { await apiT('deleteGroup', { groupe: b.dataset.supprimer }); toast('Groupe supprimé.', 'ok'); charger(); }, 'Supprimer vraiment?'));
}

/* ---------- 🏛️ Écoles (administrateur) ---------- */
function ongletEcoles() {
  const corps = document.getElementById('corps');
  corps.innerHTML = `
    <form class="card form-inline" id="fEcole"><h2>Ajouter une école</h2>
      <label>Code court<input name="id" maxlength="6" placeholder="ESL" style="text-transform:uppercase" required></label>
      <label>Nom visible par les élèves<input name="nom" maxlength="80" placeholder="École secondaire du Lac" required></label>
      <button class="btn btn-primary">Ajouter</button>
      <p class="muted small">Le code (2 à 6 lettres ou chiffres) fait partie du code des élèves (ex. ESL-201-DL) : il ne change plus. Le nom peut être modifié.</p>
    </form>
    <div class="card"><h2>Écoles</h2>
      ${T.ecoles.length ? `<table class="tbl"><thead><tr><th>Code</th><th>Nom</th><th>Groupes</th><th>Active</th><th></th></tr></thead><tbody>
      ${T.ecoles.map((x) => `<tr><td><code class="code">${e(x.id)}</code></td>
        <td><input class="inline-input" data-renommer="${e(x.id)}" value="${e(x.nom)}" maxlength="80"></td><td>${x.groupes}</td>
        <td><label class="switch"><input type="checkbox" data-active="${e(x.id)}" ${x.actif ? 'checked' : ''}><span>${x.actif ? 'oui' : 'non'}</span></label></td>
        <td>${x.groupes ? '' : `<button class="btn btn-sm btn-ghost danger" data-suppr="${e(x.id)}">Supprimer</button>`}</td></tr>`).join('')}
      </tbody></table>` : '<p class="muted">Aucune école. Ajoute tes écoles avant de créer des groupes.</p>'}
    </div>`;
  corps.querySelector('#fEcole').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    try { await apiT('saveSchool', { nouveau: true, id: d.id.toUpperCase(), nom: d.nom }); toast('École ajoutée.', 'ok'); charger(); } catch (err) { toast(err.message, 'err'); }
  });
  corps.querySelectorAll('[data-renommer]').forEach((inp) => { inp.onchange = async () => { try { await apiT('saveSchool', { id: inp.dataset.renommer, nom: inp.value }); toast('Nom modifié.', 'ok'); } catch (err) { toast(err.message, 'err'); } }; });
  corps.querySelectorAll('[data-active]').forEach((cb) => { cb.onchange = async () => { try { await apiT('saveSchool', { id: cb.dataset.active, actif: cb.checked }); charger(); } catch (err) { toast(err.message, 'err'); } }; });
  corps.querySelectorAll('[data-suppr]').forEach((b) => deuxClics(b, async () => { await apiT('deleteSchool', { id: b.dataset.suppr }); toast('École supprimée.', 'ok'); charger(); }));
}

/* ---------- 🧑‍🏫 Enseignants (administrateur) ---------- */
function ongletEnseignants() {
  const corps = document.getElementById('corps');
  const attente = T.enseignants.filter((x) => x.enAttente);
  const comptes = T.enseignants.filter((x) => !x.enAttente);
  corps.innerHTML = `
    ${attente.length ? `<div class="card demandes"><h2>📨 Demandes en attente (${attente.length})</h2>
      <table class="tbl"><thead><tr><th>Nom</th><th>Identifiant</th><th>École indiquée</th><th>Courriel</th><th>Demandé le</th><th></th></tr></thead><tbody>
      ${attente.map((x) => `<tr><td><b>${e(x.nom)}</b></td><td><code>${e(x.identifiant)}</code></td><td>${e(x.ecole)}</td><td>${e(x.courriel) || '<span class="muted">—</span>'}</td><td class="muted">${fmtDate(x.creeLe)}</td>
        <td class="actions-cell"><button class="btn btn-sm btn-primary" data-approuver="${e(x.identifiant)}">✓ Approuver</button><button class="btn btn-sm btn-ghost danger" data-refuser="${e(x.identifiant)}">Refuser</button></td></tr>`).join('')}
      </tbody></table><p class="muted small">Approuver active le compte${attente.some((x) => x.courriel) ? ' et envoie un courriel à l\'enseignant s\'il en a donné un' : ''}. Refuser supprime la demande.</p></div>` : ''}
    <form class="card form-inline" id="fEns"><h2>Ajouter un enseignant</h2>
      <label>Nom<input name="nom" maxlength="60" placeholder="Mme Roy" required></label>
      <label>Identifiant<input name="identifiant" maxlength="20" placeholder="mroy" autocapitalize="off" required></label>
      <label>NIP de départ<input name="pin" inputmode="numeric" maxlength="8" placeholder="4 à 8 chiffres" required></label>
      <button class="btn btn-primary">Ajouter</button>
      <p class="muted small">Transmets l'identifiant et le NIP à l'enseignant : il pourra changer son NIP dans ⚙️ Mon compte. Chaque enseignant ne voit que ses groupes.</p>
    </form>
    <div class="card"><h2>Comptes enseignants</h2>
      ${comptes.length ? `<table class="tbl"><thead><tr><th>Nom</th><th>Identifiant</th><th>Groupes</th><th>Actif</th><th>Nouveau NIP</th><th></th></tr></thead><tbody>
      ${comptes.map((x) => `<tr><td>${e(x.nom)}</td><td><code>${e(x.identifiant)}</code></td><td>${(x.groupes || []).map((g) => e(nomGroupe(g))).join(', ') || '—'}</td>
        <td><label class="switch"><input type="checkbox" data-actif="${e(x.identifiant)}" ${x.actif ? 'checked' : ''}><span>${x.actif ? 'oui' : 'non'}</span></label></td>
        <td><form class="mini-form" data-nip="${e(x.identifiant)}"><input name="pin" inputmode="numeric" maxlength="8" placeholder="NIP"><button class="btn btn-sm btn-ghost">OK</button></form></td>
        <td>${(x.groupes || []).length ? '' : `<button class="btn btn-sm btn-ghost danger" data-suppr="${e(x.identifiant)}">Supprimer</button>`}</td></tr>`).join('')}
      </tbody></table>` : '<p class="muted">Aucun compte enseignant pour l\'instant.</p>'}
    </div>`;
  corps.querySelector('#fEns').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    try { await apiT('saveTeacher', { nouveau: true, ...d, identifiant: d.identifiant.toLowerCase() }); toast('Compte créé.', 'ok'); charger(); } catch (err) { toast(err.message, 'err'); }
  });
  corps.querySelectorAll('[data-actif]').forEach((cb) => { cb.onchange = async () => { try { await apiT('saveTeacher', { identifiant: cb.dataset.actif, actif: cb.checked }); charger(); } catch (err) { toast(err.message, 'err'); } }; });
  corps.querySelectorAll('form[data-nip]').forEach((f) => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    try { await apiT('saveTeacher', { identifiant: f.dataset.nip, pin: f.pin.value.trim() }); toast('Nouveau NIP enregistré.', 'ok'); f.reset(); } catch (err) { toast(err.message, 'err'); }
  }));
  corps.querySelectorAll('[data-suppr]').forEach((b) => deuxClics(b, async () => { await apiT('deleteTeacher', { identifiant: b.dataset.suppr }); toast('Compte supprimé.', 'ok'); charger(); }));
  corps.querySelectorAll('[data-approuver]').forEach((b) => { b.onclick = async () => { b.disabled = true; try { await apiT('saveTeacher', { identifiant: b.dataset.approuver, actif: true }); toast('Compte approuvé : l\'enseignant peut maintenant se connecter.', 'ok', 4000); charger(); } catch (err) { toast(err.message, 'err'); b.disabled = false; } }; });
  corps.querySelectorAll('[data-refuser]').forEach((b) => deuxClics(b, async () => { await apiT('deleteTeacher', { identifiant: b.dataset.refuser }); toast('Demande refusée.', 'ok'); charger(); }, 'Refuser vraiment?'));
}

/* ---------- ⚙️ Mon compte ---------- */
function ongletCompte() {
  const corps = document.getElementById('corps');
  const lignes = filtrer();
  corps.innerHTML = `
    <div class="card"><h2>Exporter les résultats (CSV, compatible Excel)</h2>
      <p class="muted small">L'export suit les filtres de l'onglet 👥 Élèves (actuellement : ${lignes.length} tentative${lignes.length > 1 ? 's' : ''}).</p>
      <div class="actions" style="justify-content:flex-start"><button class="btn btn-primary" id="csvDetail">⬇ CSV détaillé (une ligne par question)</button><button class="btn btn-ghost" id="csvSommaire">⬇ CSV sommaire (une ligne par élève)</button></div>
    </div>
    ${S.LOCAL || enHub() ? (enHub() ? '<p class="mode-local">🔗 Ton NIP se change dans le hub.</p>' : '') : `<form class="card form-inline" id="fMonNip"><h2>Changer mon NIP</h2>
      <label>Nouveau NIP ${T.session.role === 'admin' ? '(10 à 12 chiffres)' : '(4 à 8 chiffres)'}<input name="n1" type="password" inputmode="numeric" maxlength="${T.session.role === 'admin' ? 12 : 8}" required></label>
      <label>Confirme<input name="n2" type="password" inputmode="numeric" maxlength="${T.session.role === 'admin' ? 12 : 8}" required></label>
      <button class="btn btn-primary">Enregistrer</button></form>`}`;
  corps.querySelector('#csvDetail').onclick = () => exporterDetail(lignes);
  corps.querySelector('#csvSommaire').onclick = () => exporterSommaire(agreger(lignes));
  const f = corps.querySelector('#fMonNip');
  if (f) f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (f.n1.value !== f.n2.value) { toast('Les deux NIP ne sont pas identiques.', 'err'); return; }
    try { await apiT('changePin', { nouveau: f.n1.value }); toast('NIP modifié.', 'ok'); f.reset(); } catch (err) { toast(err.message, 'err'); }
  });
}

/* ---------- CSV : point-virgule + BOM pour Excel en français ---------- */
// Une cellule texte qui commence par = + - @ (ou tabulation) serait exécutée comme une FORMULE par Excel :
// on la préfixe d'une apostrophe (recommandation OWASP « CSV injection »). Les nombres restent des nombres.
const cell = (v) => {
  let s = String(v ?? '');
  if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[;"\n\r\t]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function telecharger(nom, rangees) {
  const blob = new Blob(['﻿' + rangees.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: nom });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const jour = () => new Date().toISOString().slice(0, 10);
function exporterDetail(lignes) {
  const res = { 0: 'Échec', 1: 'Réussi (1er essai)', 2: 'Réussi (2e essai)' };
  telecharger(`proportio-detaille-${jour()}.csv`, [
    ['Date', 'Groupe', 'Élève (code)', 'Module', 'Thème', 'Niveau', 'Question', 'Réponse de l\'élève', 'Réponse attendue', 'Résultat', 'Essais', 'Temps (s)', 'Mode', 'Erreur diagnostiquée', 'Pratique assignée'],
    ...lignes.map((a) => [fmtDate(a.date), nomGroupe(a.groupe), a.code, a.module === 'ens' ? 'Questions de l\'enseignant·e' : `M${MODULE_BY_ID[a.module]?.num || ''} ${MODULE_BY_ID[a.module]?.titre || a.module}`, etiquetteTheme(`${a.module}/${a.theme}`), a.niveau,
      String(a.question).replace(/^'/, ''), String(a.reponse).replace(/^'/, ''), String(a.attendu).replace(/^'/, ''), res[a.resultat] ?? a.resultat, a.essais, a.temps, a.mode, a.erreur && ERREURS[a.erreur] ? ERREURS[a.erreur].nom : '',
      a.devoir ? (T.devoirs.find((d) => d.id === a.devoir) || {}).titre || a.devoir : ''])]);
}
function exporterSommaire(rangs) {
  telecharger(`proportio-sommaire-${jour()}.csv`, [
    ['Groupe', 'Élève (code)', 'Exercices', 'Réussite (%)', '1er coup (%)', 'Temps moyen (s)', 'Thèmes en difficulté', 'Dernière activité', ...MODULES.map((m) => `M${m.num} réussite (%)`)],
    ...rangs.map((r) => [nomGroupe(r.groupe), r.code, r.n, pct(r.ok, r.n), pct(r.first, r.n), Math.round(r.temps / r.n), r.faibles.map(etiquetteTheme).join(', '), fmtDate(r.last),
      ...MODULES.map((m) => { const ts = Object.entries(r.themes).filter(([k]) => k.startsWith(m.id + '/')); const n = ts.reduce((s, [, t]) => s + t.n, 0); return n ? pct(ts.reduce((s, [, t]) => s + t.ok, 0), n) : ''; })])]);
}

/* ---------- Démarrage ---------- */
if (T.session && (T.token || S.LOCAL)) charger(); else vueConnexion();
