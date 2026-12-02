# Proportio — Rapports, taux et proportions (2e secondaire)

Application Web statique (HTML, CSS, JavaScript), hébergée gratuitement sur **GitHub Pages**. Une **feuille Google** lui sert de base de données, par l'intermédiaire de Google Apps Script.
Elle fonctionne **comme Algèbre²** : écoles, comptes enseignants approuvés par l'administrateur, NIP des élèves, progression sur tous les appareils, XP, niveaux, badges, rétroaction, mode hors ligne et hub. Elle utilise toutefois **sa propre feuille Google**.

> Elle peut être déposée sur le **même compte GitHub** qu'Algèbre² : ses données locales (préfixe `prp:`) et son cache hors ligne (`prp-…`) sont distincts.

---

## 📁 Contenu du dossier

```
index.html            ← application élève
enseignant.html       ← espace enseignant (identifiant + NIP)
css/style.css         ← design (clair/sombre, responsive)
js/config.js          ← ⚠️ LE fichier à modifier (URL du script, seuils de difficulté)
js/app.js             ← logique élève (séries, pratiques assignées, bilan)
js/teacher.js         ← logique enseignant (suivi, soutien ciblé, mes questions)
js/storage.js         ← connexion, progression, contenu de l'enseignant, envoi hors ligne
js/feedback.js        ← ✏️ textes de rétroaction (intentions, indices, erreurs typiques)
js/gen/               ← générateurs des 5 modules, tables, graphiques, figures
js/math/              ← fractions exactes et correction des réponses
lib/katex/            ← affichage mathématique (inclus : fonctionne sur un réseau filtré)
version.json          ← ✏️ numéro de version (à changer à chaque mise à jour du site)
sw.js, manifest.webmanifest, assets/  ← mode hors ligne et application installable
apps-script/Code.gs   ← code à coller dans Google Apps Script
tests/                ← tests automatiques (facultatif, avec Node.js)
```

---

## Installation (environ 15 minutes) : même démarche qu'Algèbre²

### 1. La feuille Google
1. Crée une **nouvelle feuille Google** (ex. « Proportio — résultats »). Ne réutilise pas celle d'Algèbre².
2. **Extensions › Apps Script** : colle **tout** `apps-script/Code.gs`, puis 💾.
3. Recharge la feuille : le menu **Proportio** apparaît.
4. **Proportio › 1. Préparer la feuille**, puis accepte les autorisations. Le menu crée 7 onglets, dont **Questions** et **Pratiques assignées**.
5. **Proportio › 2. Définir ou changer le NIP administrateur** (10 à 12 chiffres).
6. *(Facultatif)* **3. Courriel pour les demandes de comptes**.
7. **Déployer › Nouveau déploiement › Application Web** avec *Exécuter en tant que : Moi* et *Qui a accès : Tout le monde*. Copie ensuite l'URL `/exec`.
   Test : `URL?action=ping` affiche `"app":"proportio"`.

### 2. Le site
1. Dans `js/config.js`, remplace `VOTRE_URL_ICI` par l'URL.
2. Sur GitHub, crée un nouveau dépôt (ex. `proportio`), téléverse **le contenu** du dossier, puis active **Settings › Pages › main / (root)**.
3. Espace enseignant : `…/proportio/enseignant.html` (identifiant **admin** + NIP). Crée les écoles, puis les comptes enseignants (ou approuve les demandes).

> **Mise à jour du site :** téléverse les fichiers modifiés et change le numéro dans `version.json`. Les onglets ouverts proposeront de recharger.
> **Si tu modifies `Code.gs` :** *Déployer › Gérer les déploiements › ✏️ › Nouvelle version*.

---

## 📚 Contenu : 5 modules (PFEQ et PDA, 2e secondaire)

| Module | Thèmes (difficulté 1 à 3) |
|---|---|
| 1. Rapports et taux | Rapport ou taux? · réduire un rapport en **conservant le mode d'écriture** (a : b ou a/b, décimaux) · taux unitaire (km/h, $/article au cent près, habitants/km²…) · rapport réduit en situation (classe, mémoire, dé, examens, recette, tableau du temps de Maude) |
| 2. Comparer | <, > ou = (rapports, fractions, taux à convertir, ex. 2,5 m/s vs 9 km/3600 s) · augmentation ou diminution d'un taux (Tom, la voiture, le gardiennage) · meilleure offre (paquets, consommation d'essence en L/100 km) |
| 3. Proportions et produit croisé | **Révision** : fractions équivalentes · extrêmes et moyens (décochées par défaut) · terme manquant (entiers, décimaux, fractions) · proportions algébriques (`x/(x − 2) = 4/3`, `(1 − x)/(x − 11) = 8/2`) · problèmes (pommes, douche, sucre, jus, vitesse, échelle, salaire, recette) |
| 4. Situations proportionnelles ou inverses | type de situation à partir d'un **contexte**, d'une **table de valeurs** ou d'un **graphique** · **justifier** (rapport constant, produit constant) · coefficient de proportionnalité ou produit constant · règle `y = kx` ou `y = c/x` · valeur manquante (table ou contexte inverse : ouvriers, vitesse, loterie, boisson) |
| 5. Figures semblables | rapport de similitude · mesure manquante par proportion (et périmètre) · figures semblables ou non (piège : ajouter la même longueur) |

Chaque question a une **démarche complète** (produit des extrêmes = produit des moyens, validation). La correction est tolérante : virgule ou point, fraction, unité facultative (`8,33 $`), `x = 4`, arrondi au centième, et argent au cent près. Un rapport équivalent mais **non réduit** est signalé comme tel.

---

## 💡 Rétroaction (Hattie et Timperley), version conservatrice
- **Où vais-je?** Pendant la série, l'intention d'apprentissage du thème est affichée.
- **Où en suis-je?** Après une erreur, l'élève reçoit **une phrase**. C'est un diagnostic seulement si sa réponse correspond **exactement** à une erreur typique calculée pour **cette** question : raisonnement additif, rapport inversé, partie-tout, taux unitaire à l'envers, mauvaise diagonale dans le produit croisé, « ça diminue, donc c'est inverse », situation inverse traitée comme directe, rapport de similitude inversé… Sinon, il reçoit un indice de stratégie. Au 1er essai, un lien facultatif montre la 1re étape.
- **Quelle est la suite?** Le bilan propose une seule prochaine étape et le bouton **Pratiquer ce point (5 questions)**.
- Les questions à **2 choix** (oui/non, augmentation/diminution) n'ont qu'**un essai**, pour éviter de réussir au hasard.
- Tous les textes sont dans `js/feedback.js`. Les erreurs reconnues remontent à l'enseignant (onglets 🔥 et 🎯).

## 🏅 Récompenses
XP (10 au 1er essai, 5 au 2e, +2 si difficile, bonus de fin de série), niveaux, série de jours 🔥 et **19 badges**, dont 🔎 Détective, 🛒 Consommateur averti, ✖️ Produit croisé, 📌 Mission accomplie (pratique assignée terminée) et la maîtrise de chaque module. Aucun classement entre élèves n'est affiché.

---

## 🎯 Soutien ciblé (cibler les groupes et les élèves en difficulté)
Onglet **🎯 Soutien ciblé** de l'espace enseignant :
- **Groupes** : thèmes où le groupe réussit moins de 60 % (au moins 8 essais). Un clic sur un thème prépare une pratique pour **tout le groupe**.
- **Élèves à soutenir** : élèves sous 60 % dans au moins un thème (4 essais ou plus), avec leur erreur la plus fréquente. Coche des élèves, puis clique sur **Pratique ciblée pour les élèves cochés**. Les thèmes faibles sont précochés.
- **Pratique assignée** : titre, élèves (ou tout le groupe), thèmes, nombre de questions, difficulté (*Facile* pour reprendre la base), message et échéance. L'élève la voit **en haut de son accueil** (📌), avec un compteur.
- **Suivi** : qui l'a terminée, qui ne l'a pas encore faite et le score moyen. Tu peux aussi désactiver ou supprimer une pratique.
- Depuis la **fiche d'un élève** (onglet 👥), le bouton **🎯 Assigner une pratique ciblée** prépare une pratique avec ses thèmes faibles.
- Seuils modifiables dans `js/config.js` : `SEUIL_DIFFICULTE` (60 %) et `MIN_ESSAIS_DIFFICULTE` (4).

## 📝 Ajouter son propre contenu (sans toucher au code)
Onglet **📝 Mes questions** :
- **Types** : choix multiple (2 à 6 choix), réponse numérique (unité et écart accepté facultatifs) ou rapport (a : b).
- **Placement** : dans une **série** nommée (ex. « Révision examen »), qui apparaît chez l'élève dans la carte **✎ Questions de mon enseignant·e**, ou **mêlée à un thème existant** (environ 1 question sur 3 de ce thème).
- **Table de valeurs** facultative : `Temps (h) : 0,5 ; 2 ; ? | Distance (km) : 35 ; 70 ; 210`.
- **Mathématiques** : entoure-les de `\(` et `\)`, ex. `\( \frac{3}{4} = \frac{x}{20} \)`.
- **Indice** (affiché après une erreur) et **démarche** (une étape par ligne).
- **Groupes visés** : seulement tes groupes; l'administrateur peut choisir « Tous les groupes ».
- **Aperçu élève** en direct, taux de réussite de chaque question, boutons Modifier, Dupliquer, Activer ou désactiver.
- Le texte de l'enseignant est toujours affiché **échappé** : aucun HTML ni script n'est possible.

---

## 🔒 Sécurité et Loi 25 (reprises d'Algèbre²)
- Aucun nom d'élève : école, groupe et initiales seulement. Le NIP de l'élève est haché, et le jeton de chaque appareil dure 180 jours.
- Les NIP sont hachés avec sel. Après 5 essais ratés, l'identifiant est bloqué 5 minutes (sous verrou). Une alerte courriel est envoyée pour le compte admin. Le NIP administrateur compte de 10 à 12 chiffres.
- Le tri se fait **côté serveur** : un enseignant ne reçoit que ses groupes. Il ne peut viser que ses groupes avec ses questions et ses pratiques, et un élève ne reçoit que le contenu de son groupe (avec son jeton).
- Validation serveur de tout le contenu (longueurs, formats, thèmes connus). Les cellules commençant par `= + - @` sont neutralisées (feuille et CSV).
- `@OnlyCurrentDoc`, actions sensibles refusées par lien (GET), politique de sécurité du contenu (CSP) dans les pages. Les courriels de demande de compte ne contiennent aucun lien.
- Limites : 400 questions et 200 pratiques par enseignant. Supprimer un groupe retire aussi ses pratiques assignées.

## 🔗 Hub (connexion unique)
Même mécanique qu'Algèbre². L'identifiant d'application est `HUB_APP_ID = 'proportions'` (dans `Code.gs`). Utilise les menus **🔗 Coller le secret du hub** et **🔗 Exporter les comptes pour le hub**, puis règle `HUB_URL` et `HUB_OBLIGATOIRE` dans `js/config.js`. Avec le hub, les questions et les pratiques visent les groupes inscrits dans le jeton de l'enseignant.

## 📴 Mode local (sans feuille Google)
Tant que l'URL n'est pas configurée, tout reste sur l'appareil. L'espace enseignant utilise le NIP `2468` (`NIP_LOCAL`). En mode local, les questions et les pratiques créées sur l'appareil y sont aussi visibles par les élèves : c'est pratique pour essayer.

## ✅ Tests (facultatif, avec Node.js)
```bash
node tests/generators.test.mjs   # 19 800 questions générées et vérifiées (réponse, correction, démarche)
node tests/feedback.test.mjs     # fiabilité des diagnostics d'erreurs
node tests/appsscript.test.cjs   # script Google simulé : comptes, contenu de l'enseignant, pratiques, hub
```

## ❓ Dépannage
Voir le README d'Algèbre² : mêmes messages et mêmes solutions (URL `/exec`, nouvelle version du déploiement, NIP oublié, groupe inexistant…).
Si les onglets **Questions** ou **Pratiques assignées** manquent : **Proportio › 1. Préparer la feuille**.
