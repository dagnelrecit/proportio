/**
 * Module 2 — Comparer des rapports et des taux
 * Comparer (<, >, =), interpréter une augmentation ou une diminution d'un taux, choisir la meilleure offre.
 */
import { makeQ, etape, choice, randInt, chance, F, Frac, fmt, tn, texArgent, texRapport, fmtArgent, pgcd, egalTex } from './util.js';

const SYMBOLES = ['<', '>', '='];
const choixSymboles = () => SYMBOLES.map((s) => ({ tex: s === '<' ? '<' : s === '>' ? '>' : '=' }));
const symbole = (a, b) => (a.cmp(b) < 0 ? 0 : a.cmp(b) > 0 ? 1 : 2);

/* ------------------------------------------------------------------ */
/* Comparer avec <, > ou =                                             */
/* ------------------------------------------------------------------ */
function genComparer(d) {
  let texA, texB, va, vb, etapes;
  const type = d === 1 ? 'rapports' : d === 2 ? choice(['rapports', 'fractions']) : choice(['taux', 'fractions']);
  if (type === 'taux') {
    // 2,5 m / 1 s  vs  9 km / 3600 s  (conversion nécessaire)
    const v1 = choice([2, 2.5, 3, 4, 5]); const kmh = choice([7.2, 9, 10.8, 14.4, 18]);
    va = F(v1); vb = F(kmh).mul(1000).div(3600);
    texA = `\\frac{${tn(v1)}\\text{ m}}{1\\text{ s}}`; texB = `\\frac{${tn(kmh)}\\text{ km}}{3600\\text{ s}}`;
    etapes = [etape('Les unités sont différentes : on convertit les kilomètres en mètres (1 km = 1000 m).', `\\frac{${tn(kmh)}\\text{ km}}{3600\\text{ s}} = \\frac{${tn(F(kmh).mul(1000))}\\text{ m}}{3600\\text{ s}}`),
      etape('On calcule les deux taux unitaires.', `${tn(va)}\\text{ m/s} \\quad\\text{et}\\quad \\frac{${tn(F(kmh).mul(1000))}}{3600} ${egalTex(vb)}\\text{ m/s}`)];
  } else {
    let a, b, c, e;
    do {
      a = randInt(1, d === 1 ? 6 : 9); b = randInt(a + 1, d === 1 ? 12 : 30);
      if (chance(0.3)) { const k = randInt(2, 4); c = a * k; e = b * k; } // rapports égaux
      else { c = randInt(1, 12); e = randInt(c + 1, 40); }
    } while (a * e === b * c && chance(0.2) || (a === c && b === e));
    va = F(a, b); vb = F(c, e);
    const nt = type === 'fractions' ? '/' : ':';
    texA = texRapport(a, b, nt); texB = texRapport(c, e, nt);
    etapes = [etape('On compare les deux rapports avec le produit croisé (ou en les écrivant sous forme décimale).', `${a} \\times ${e} = ${a * e} \\quad\\text{et}\\quad ${b} \\times ${c} = ${b * c}`),
      etape(a * e === b * c ? 'Les produits sont égaux : les rapports sont équivalents.' : `Le plus grand produit (${Math.max(a * e, b * c)}) indique le plus grand rapport. En décimal :`, `${texA} ${egalTex(va)} \\qquad ${texB} ${egalTex(vb)}`)];
  }
  const rep = symbole(va, vb);
  return makeQ({
    prompt: 'Compare ces rapports ou ces taux à l\'aide du symbole <b>&lt;</b>, <b>&gt;</b> ou <b>=</b>.',
    tex: `${texA} \\quad \\boxed{\\ ?\\ } \\quad ${texB}`,
    answerType: 'choice', choices: choixSymboles(), answer: rep, answerTex: `${texA} ${SYMBOLES[rep]} ${texB}`,
    indice: 'Transforme les deux rapports en nombres décimaux (ou utilise le produit croisé) avant de comparer.',
    steps: [...etapes, etape('Réponse :', `${texA} ${SYMBOLES[rep]} ${texB}`, { final: true })],
  });
}

/* ------------------------------------------------------------------ */
/* Augmentation ou diminution du taux                                  */
/* ------------------------------------------------------------------ */
const EVOLUTIONS = [
  () => { const d = 100, t1 = choice([20, 18, 16]); const t2 = t1 - choice([2, 4]);
    return { texte: `Il y a deux ans, Tom courait ${d} m en ${t1} secondes. Aujourd'hui, il court ${d} m en ${t2} secondes.`, q: 'Le taux de Tom (en mètres par seconde) a-t-il augmenté ou diminué?',
      a: [d, t1], b: [d, t2], uA: 'm', uB: 's', unite: 'm/s' }; },
  () => { const l1 = choice([16, 12, 10]); const k = choice([4, 5]); const l2 = choice([20, 24, 30]);
    return { texte: `Ma vieille voiture consommait ${l1} L d'essence pour parcourir 100 km. Avec ma nouvelle voiture, il me faut ${l2} L pour parcourir ${k * 100} km.`, q: 'Le taux de consommation (en litres par kilomètre) a-t-il augmenté ou diminué?',
      a: [l1, 100], b: [l2, k * 100], uA: 'L', uB: 'km', unite: 'L/km' }; },
  () => { const s1 = choice([15, 16, 18]); const h1 = choice([10, 12]); const s2 = choice([340, 420, 380]); const h2 = choice([20, 25]);
    return { texte: `L'an dernier, Léa gagnait ${s1 * h1} $ pour ${h1} heures de gardiennage. Cette année, elle gagne ${s2} $ pour ${h2} heures.`, q: 'Son taux horaire a-t-il augmenté ou diminué?',
      a: [s1 * h1, h1], b: [s2, h2], uA: '$', uB: 'h', unite: '$/h' }; },
  () => { const p1 = choice([3.6, 4.2, 4.8]); const n1 = 6; const p2 = choice([7.8, 9, 6.6]); const n2 = 12;
    return { texte: `Le mois dernier, un paquet de ${n1} muffins coûtait ${fmtArgent(p1)}. Ce mois-ci, un paquet de ${n2} muffins coûte ${fmtArgent(p2)}.`, q: 'Le prix par muffin a-t-il augmenté ou diminué?',
      a: [p1, n1], b: [p2, n2], uA: '$', uB: 'muffin', unite: '$/muffin', argent: true }; },
];
function genEvolution(d) {
  let s, ta, tb;
  do { s = choice(EVOLUTIONS)(); ta = F(s.a[0]).div(F(s.a[1])); tb = F(s.b[0]).div(F(s.b[1])); } while (ta.eq(tb));
  const hausse = tb.cmp(ta) > 0;
  const f = (t) => (s.argent ? texArgent(t) : tn(t, 3));
  const eg = (t) => (s.argent ? `\\approx ${texArgent(t)}` : egalTex(t));
  const numerique = d === 3;
  const base = {
    prompt: `${s.texte}<br><b>${numerique ? `Quel est le nouveau taux unitaire (en ${s.unite})?` : s.q}</b>`,
    indice: 'Calcule les deux taux unitaires (divise par le 2e terme), puis compare-les.',
    steps: [
      etape('Avant :', `\\frac{${tn(s.a[0])}\\text{ ${s.uA.replace('$', '\\$')}}}{${tn(s.a[1])}\\text{ ${s.uB}}} ${eg(ta)}\\text{ ${s.unite.replace('$', '\\$')}}`),
      etape('Maintenant :', `\\frac{${tn(s.b[0])}\\text{ ${s.uA.replace('$', '\\$')}}}{${tn(s.b[1])}\\text{ ${s.uB}}} ${eg(tb)}\\text{ ${s.unite.replace('$', '\\$')}}`),
      etape(`Le nouveau taux est plus ${hausse ? 'grand' : 'petit'} : le taux a <b>${hausse ? 'augmenté' : 'diminué'}</b>.`, `${f(tb)} ${hausse ? '>' : '<'} ${f(ta)}`, { final: true }),
    ],
  };
  if (numerique) return makeQ({ ...base, answerType: 'number', answer: tb, unit: s.unite, tolerance: s.argent ? 0.0051 : undefined,
    answerTex: `${f(tb)}\\text{ ${s.unite.replace('$', '\\$')}}`, alternatives: [{ code: 'tauxInverse', valeur: F(s.b[1]).div(F(s.b[0])) }] });
  return makeQ({ ...base, answerType: 'choice', essais: 1, choices: [{ html: '📈 Augmentation du taux' }, { html: '📉 Diminution du taux' }],
    answer: hausse ? 0 : 1, answerTex: `\\text{${hausse ? 'Augmentation' : 'Diminution'} du taux}` });
}

/* ------------------------------------------------------------------ */
/* Meilleure offre / plus économique                                   */
/* ------------------------------------------------------------------ */
function genOffre(d) {
  const variante = d === 3 && chance(0.5) ? 'essence' : 'prix';
  if (variante === 'essence') {
    const c1 = choice([6.7, 6.2, 7.5, 5.9]); let c2; do { c2 = choice([7.1, 6.4, 6.9, 5.6, 7.8]); } while (Math.abs(c1 - c2) < 0.2);
    const km = choice([450, 300, 600, 350]);
    const litres = F(c1).mul(km).div(100);
    const v1 = choice(['Kia Rio', 'Mazda 3', 'Honda Civic']), v2 = choice(['Hyundai Accent', 'Toyota Corolla', 'Nissan Versa']);
    const meilleure = c1 < c2 ? 0 : 1;
    return makeQ({
      prompt: `Quelle voiture est la plus économique (d'essence) : la ${v1}, qui parcourt ${km} km avec ${fmt(litres, 2)} L, ou la ${v2}, qui consomme ${fmt(c2)} L aux 100 km?`,
      answerType: 'choice', essais: 1, choices: [{ html: `La ${v1}` }, { html: `La ${v2}` }], answer: meilleure, answerTex: `\\text{La ${meilleure ? v2 : v1}}`,
      indice: 'Exprime les deux consommations avec la même unité : des litres pour 100 km.',
      steps: [
        etape(`${v1} : on trouve la consommation pour 100 km (on divise par ${km / 100}).`, `\\frac{${tn(litres, 2)}\\text{ L}}{${km}\\text{ km}} = \\frac{${tn(c1)}\\text{ L}}{100\\text{ km}}`),
        etape(`${v2} : ${fmt(c2)} L aux 100 km.`),
        etape(`La voiture qui consomme le moins d'essence pour 100 km est la plus économique : la <b>${meilleure ? v2 : v1}</b>.`, '', { final: true }),
      ],
    });
  }
  const objets = choice([['DVD vierges', 'DVD'], ['crayons', 'crayon'], ['barres tendres', 'barre'], ['bouteilles d\'eau', 'bouteille'], ['piles', 'pile']]);
  let n1, n2, p1, p2, u1, u2;
  do {
    n1 = choice([6, 8, 10, 12, 24, 25]); n2 = choice([18, 30, 36, 40, 48, 60]);
    const base = randInt(40, 120); // cents par unité
    p1 = F(Math.round(base * n1 * (0.9 + Math.random() * 0.25)), 100);
    p2 = F(Math.round(base * n2 * (0.9 + Math.random() * 0.25)), 100);
    u1 = p1.div(n1); u2 = p2.div(n2);
  } while (Math.abs(u1.toNumber() - u2.toNumber()) < 0.02 || n1 === n2);
  const meilleure = u1.cmp(u2) < 0 ? 0 : 1;
  const pu = meilleure ? u2 : u1;
  const steps = [
    etape(`Paquet A : prix pour 1 ${objets[1]}.`, `\\frac{${texArgent(p1)}\\,\\$}{${n1}} \\approx ${texArgent(u1)}\\,\\$`),
    etape(`Paquet B : prix pour 1 ${objets[1]}.`, `\\frac{${texArgent(p2)}\\,\\$}{${n2}} \\approx ${texArgent(u2)}\\,\\$`),
    etape(`Le plus petit prix unitaire est la meilleure offre : le <b>paquet ${meilleure ? 'B' : 'A'}</b>.`, '', { final: true }),
  ];
  const prompt = `Un magasin propose en promotion un paquet de ${n1} ${objets[0]} pour ${fmtArgent(p1)} (paquet A). On peut aussi acheter un paquet de ${n2} ${objets[0]} de même qualité pour ${fmtArgent(p2)} (paquet B).`;
  if (d === 3 || (d === 2 && chance(0.5))) {
    return makeQ({ prompt: `${prompt}<br><b>Quel est le prix d'un ${objets[1]} dans le paquet qui représente la meilleure offre?</b> <span class="muted small">(au cent près)</span>`,
      answerType: 'number', answer: pu, tolerance: 0.0051, unit: '$', answerTex: `${texArgent(pu)}\\,\\$\\text{ (paquet ${meilleure ? 'B' : 'A'})}`,
      alternatives: [{ code: 'mauvaisPaquet', valeur: meilleure ? u1 : u2 }, { code: 'tauxInverse', valeur: F(meilleure ? n2 : n1).div(meilleure ? p2 : p1) }],
      indice: 'Calcule le prix d\'un seul article dans chaque paquet (taux unitaire), puis garde le plus petit.', steps });
  }
  return makeQ({ prompt: `${prompt}<br><b>Quel paquet représente la meilleure offre?</b>`, answerType: 'choice', essais: 1,
    choices: [{ html: `Paquet A (${n1} pour ${fmtArgent(p1)})` }, { html: `Paquet B (${n2} pour ${fmtArgent(p2)})` }], answer: meilleure,
    answerTex: `\\text{Paquet ${meilleure ? 'B' : 'A'}}`, indice: 'Compare les prix unitaires (prix d\'un seul article).', steps });
}

export const THEMES = {
  comparer: { label: 'Comparer (<, >, =)', gen: genComparer },
  evolution: { label: 'Augmentation ou diminution d\'un taux', gen: genEvolution },
  offre: { label: 'Meilleure offre', gen: genOffre },
};
