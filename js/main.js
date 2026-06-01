/* =================================================================
   MMB Ostéopathie animale — interactions
     1. Menu de navigation mobile (burger), accessible
     2. Apparition douce des éléments au défilement
     3. Surlignage du lien de navigation actif (scrollspy)
     4. Année courante dans le pied de page
   Aucune dépendance externe. Chargé en `defer`.
   ================================================================= */
"use strict";

(function () {
  // Seuil de bascule mobile/desktop de la navigation.
  // DOIT rester cohérent avec styles.css : @media (max-width: 960px) → burger.
  // (max-width 960 + 1 = min-width 961 côté JS.)
  const NAV_BREAKPOINT = 961;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----------------------- 1. MENU MOBILE (BURGER) ----------------------- */
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("navigation-principale");

  if (toggle && nav) {
    const mqlDesktop = window.matchMedia(`(min-width: ${NAV_BREAKPOINT}px)`);

    // En desktop, le menu est toujours visible et interactif.
    // En mobile, le menu replié est retiré du parcours clavier ET des lecteurs
    // d'écran via `inert`, afin qu'on ne tabule pas vers des liens invisibles.
    const syncNavAccessibility = () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      nav.inert = !mqlDesktop.matches && !isOpen;
    };

    const closeMenu = () => {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
      syncNavAccessibility();
    };
    const openMenu = () => {
      toggle.setAttribute("aria-expanded", "true");
      nav.classList.add("is-open");
      syncNavAccessibility();
    };

    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      isOpen ? closeMenu() : openMenu();
    });

    // Refermer après un clic sur un lien (navigation par ancre)
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    // Refermer avec la touche Échap
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    // Réinitialiser l'état au changement de palier (mobile ↔ desktop)
    mqlDesktop.addEventListener("change", closeMenu);

    // État initial cohérent (inert posé si l'on démarre en mobile)
    syncNavAccessibility();
  }

  /* -------------------- 2. APPARITION AU DÉFILEMENT -------------------- */
  const revealSelectors = [
    ".section__title",
    ".osteo__grid",
    ".bio__text",
    ".bio__photos .photo-frame",
    ".secteur__intro",
    ".zone-card",
    ".tarif-card",
    ".contact__item",
    ".contact__cta-text",
    ".hero__cta"
  ];

  const revealTargets = document.querySelectorAll(revealSelectors.join(","));

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    // Pas d'animation : on affiche tout immédiatement.
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  } else {
    revealTargets.forEach((el) => el.setAttribute("data-reveal", ""));

    // Décalage progressif PROPRE à chaque grille de cartes : l'index repart de 0
    // pour chaque groupe. Le `% 4` reflète les 4 paliers CSS [data-reveal-delay="1..4"].
    [".tarif-card", ".zone-card"].forEach((selector) => {
      document.querySelectorAll(selector).forEach((el, index) => {
        el.setAttribute("data-reveal-delay", String((index % 4) + 1));
      });
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    revealTargets.forEach((el) => observer.observe(el));
  }

  /* ----------------------- 3. SCROLLSPY (LIEN ACTIF) ----------------------- */
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = new Map();
  document.querySelectorAll('.main-nav a[href^="#"]').forEach((link) => {
    navLinks.set(link.getAttribute("href").slice(1), link);
  });

  if (sections.length && navLinks.size && "IntersectionObserver" in window) {
    let current = "__init__";
    const setActive = (id) => {
      if (id === current) return;          // pas d'écriture inutile
      current = id;
      navLinks.forEach((link, key) => {
        // `location` est la valeur ARIA dédiée à l'emplacement courant dans une navigation.
        if (key === id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };

    // Sections actuellement présentes dans la bande centrale du viewport.
    const inBand = new Set();
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) inBand.add(entry.target.id);
          else inBand.delete(entry.target.id);
        });
        // Lien actif = 1re section (ordre du document) présente dans la bande ET pourvue d'un lien.
        // Dans le hero (#accueil, sans lien) ou tout en bas, aucun lien n'est souligné.
        let activeId = null;
        for (const section of sections) {
          if (inBand.has(section.id) && navLinks.has(section.id)) {
            activeId = section.id;
            break;
          }
        }
        setActive(activeId);
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    sections.forEach((section) => spy.observe(section));
  }

  /* ----------------------- 4. ANNÉE COURANTE ----------------------- */
  const yearSlot = document.querySelector("[data-current-year]");
  if (yearSlot) {
    yearSlot.textContent = String(new Date().getFullYear());
  }
})();
