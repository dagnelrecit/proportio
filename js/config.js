/* ============================================================
   CONFIGURATION — le seul fichier à modifier après le déploiement
   ============================================================ */

// Colle ici l'URL de ton application Web Google Apps Script
// (elle se termine par /exec). Tant que la valeur reste
// "VOTRE_URL_ICI", l'application fonctionne en « mode local » :
// les élèves pratiquent, mais rien n'est envoyé à la feuille Google.
// ⚠️ Utilise la feuille Google de CETTE application (pas celle d'Algèbre² ni celle des verbes irréguliers).
export const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyqk6zI7oKtW-AFXRKn5t4A6CbkPxNTQoRg443jl-PwdmR6sA7C28VopgA0D2citzw9/exec";

// Hub d'entraînement (connexion unique pour toutes les applications).
// HUB_URL : adresse du hub (ex. "https://VOTRE-COMPTE.github.io/hub-eleves/"); vide = pas de hub.
// HUB_OBLIGATOIRE : true = la connexion se fait seulement par le hub (à activer quand tous les groupes y sont passés).
export const HUB_URL = "https://dagnelrecit.github.io/hub-eleves/";
export const HUB_OBLIGATOIRE = true;

export const CONFIG = {
  QUESTIONS_PAR_SERIE: 10,   // choix proposé par défaut (5, 10, 15 ou 20)
  ESSAIS_PAR_QUESTION: 2,    // essais avant d'afficher la démarche (1 seul pour les questions à 2 choix)
  NIP_LOCAL: '2468',         // NIP de l'espace enseignant en MODE LOCAL seulement
  // Écoles proposées à la connexion en MODE LOCAL seulement (avec la feuille Google, la liste
  // vient de l'onglet « Écoles » géré dans l'espace enseignant). Exemple :
  // ECOLES_LOCALES: [{ id: 'ESL', nom: 'École secondaire du Lac' }],
  ECOLES_LOCALES: [],
  NOM_APP: 'Proportio',
  SOUS_TITRE: 'Rapports, taux et proportions — 2e secondaire',
  SEUIL_DIFFICULTE: 60,      // % de réussite sous lequel un élève ou un groupe est signalé « en difficulté »
  MIN_ESSAIS_DIFFICULTE: 4,  // nombre minimal d'essais dans un thème avant de signaler une difficulté
};
