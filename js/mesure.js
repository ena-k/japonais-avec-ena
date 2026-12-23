/* Japonais avec Ena — mesure d'audience (Google Analytics 4) avec consentement.
 *
 * Chaque page charge ce fichier avec une seule ligne dans <head> :
 *   <script src="js/mesure.js" defer></script>      (pages à la racine)
 *   <script src="../js/mesure.js" defer></script>   (pages dans articles/)
 *
 * Rien n'est chargé chez Google et aucun cookie n'est déposé tant que le
 * visiteur n'a pas cliqué sur « Accepter ». Le choix est gardé 6 mois.
 */
(function () {
  "use strict";

  var ID_GA = "G-22XCW9Y4EG";
  var CLE = "jae-consentement";
  var DUREE_CHOIX = 182 * 24 * 60 * 60 * 1000; // environ 6 mois

  function lireChoix() {
    try {
      var brut = localStorage.getItem(CLE);
      if (!brut) return null;
      var choix = JSON.parse(brut);
      if (!choix || !choix.date || Date.now() - choix.date > DUREE_CHOIX) return null;
      return choix.valeur === "accepte" || choix.valeur === "refuse" ? choix.valeur : null;
    } catch (e) {
      return null;
    }
  }

  function enregistrerChoix(valeur) {
    try {
      localStorage.setItem(CLE, JSON.stringify({ valeur: valeur, date: Date.now() }));
    } catch (e) { /* stockage indisponible : on redemandera à la prochaine visite */ }
  }

  var gaCharge = false;

  function chargerGA() {
    if (gaCharge) return;
    gaCharge = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // Mode de consentement : tout est refusé par défaut,
    // seule la mesure d'audience est autorisée après « Accepter ».
    window.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied"
    });
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", ID_GA, {
      cookie_expires: 13 * 30 * 24 * 60 * 60, // 13 mois au maximum
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID_GA;
    document.head.appendChild(s);
  }

  function effacerCookiesGA() {
    var hote = location.hostname;
    var domaines = ["", hote, "." + hote];
    document.cookie.split(";").forEach(function (c) {
      var nom = c.split("=")[0].trim();
      if (nom.indexOf("_ga") !== 0) return;
      domaines.forEach(function (d) {
        document.cookie = nom + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" +
          (d ? "; domain=" + d : "");
      });
    });
  }

  var bandeau = null;

  function fermerBandeau() {
    if (bandeau) { bandeau.remove(); bandeau = null; }
  }

  function choisir(valeur) {
    var avant = lireChoix();
    enregistrerChoix(valeur);
    fermerBandeau();
    if (valeur === "accepte") {
      chargerGA();
    } else if (gaCharge || avant === "accepte") {
      // Retrait du consentement : on efface les cookies et on recharge
      // la page pour que Google Analytics ne tourne plus.
      if (window.gtag) window.gtag("consent", "update", { analytics_storage: "denied" });
      effacerCookiesGA();
      location.reload();
    }
  }

  function afficherBandeau() {
    if (bandeau) return;
    bandeau = document.createElement("div");
    bandeau.className = "bandeau-cookies";
    bandeau.setAttribute("role", "region");
    bandeau.setAttribute("aria-label", "Cookies");
    bandeau.innerHTML =
      '<p>Puis-je compter les visites avec Google Analytics ? ' +
      'Ça m’aide à savoir quels articles vous sont utiles. ' +
      'Rien n’est enregistré si vous refusez.</p>' +
      '<div class="bandeau-cookies-boutons">' +
      '<button type="button" data-choix="accepte">Accepter</button>' +
      '<button type="button" data-choix="refuse">Refuser</button>' +
      '</div>';
    bandeau.addEventListener("click", function (e) {
      var bouton = e.target.closest("button[data-choix]");
      if (bouton) choisir(bouton.getAttribute("data-choix"));
    });
    document.body.appendChild(bandeau);
  }

  function ajouterLienPiedDePage() {
    var liste = document.querySelector(".site-footer ul");
    if (!liste) return;
    var li = document.createElement("li");
    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "lien-cookies";
    bouton.textContent = "Gérer les cookies";
    bouton.addEventListener("click", afficherBandeau);
    li.appendChild(bouton);
    liste.appendChild(li);
  }

  function demarrer() {
    ajouterLienPiedDePage();
    var choix = lireChoix();
    if (choix === "accepte") chargerGA();
    else if (choix === null) afficherBandeau();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarrer);
  } else {
    demarrer();
  }
})();
