// ============================================================
// RÉGLAGES DU SITE : à modifier ici uniquement (voir GUIDE.md)
// ============================================================
const REGLAGES = {
  // Identifiant Google Analytics 4 (commence par « G- »). Tant qu'il vaut
  // G-XXXXXXXXXX, aucun suivi n'est chargé et le bandeau cookies ne s'affiche pas.
  googleAnalytics: 'G-XXXXXXXXXX',
  // Durée pendant laquelle le choix du visiteur est gardé (recommandation CNIL : 6 mois).
  dureeChoixJours: 182,
  // Coordonnées affichées si l'envoi du formulaire échoue.
  telephone: '03 21 54 10 11',
  email: 'contact@fcbconstructions.fr',
};

// Mesure d'audience : Google Analytics chargé seulement après « Accepter ».
(function () {
  const id = REGLAGES.googleAnalytics;
  if (!/^G-[A-Z0-9]+$/.test(id) || id === 'G-XXXXXXXXXX') return;

  const CLE = 'fcb-cookies';
  const liens = document.querySelectorAll('[data-cookies]');
  liens.forEach((b) => { b.hidden = false; });

  function lireChoix() {
    try {
      const c = JSON.parse(localStorage.getItem(CLE));
      if (c && Date.now() - c.date < REGLAGES.dureeChoixJours * 864e5) return c.choix;
    } catch (e) { /* stockage indisponible : on redemande */ }
    return null;
  }
  function garderChoix(choix) {
    try { localStorage.setItem(CLE, JSON.stringify({ choix, date: Date.now() })); } catch (e) {}
  }
  function chargerGA() {
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', id);
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(s);
  }
  function effacerCookiesGA() {
    const domaines = ['', location.hostname, '.' + location.hostname.replace(/^www\./, '')];
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n.startsWith('_ga'))
      .forEach((n) => domaines.forEach((d) => {
        document.cookie = `${n}=; Max-Age=0; path=/${d ? '; domain=' + d : ''}`;
      }));
  }

  let bandeau = null;
  function afficherBandeau() {
    if (bandeau) { bandeau.hidden = false; bandeau.querySelector('button').focus(); return; }
    bandeau = document.createElement('section');
    bandeau.className = 'cookies';
    bandeau.setAttribute('aria-label', 'Cookies');
    bandeau.innerHTML = `
      <div class="wrap cookies-row">
        <p>Nous aimerions mesurer l'audience du site avec Google Analytics. Ces cookies ne sont déposés qu'avec votre accord.
        <a href="politique-confidentialite.html">En savoir plus</a></p>
        <div class="cookies-actions">
          <button class="btn btn-ghost" type="button" data-choix="non">Refuser</button>
          <button class="btn btn-ghost" type="button" data-choix="oui">Accepter</button>
        </div>
      </div>`;
    bandeau.addEventListener('click', (e) => {
      const b = e.target.closest('[data-choix]');
      if (!b) return;
      garderChoix(b.dataset.choix);
      if (b.dataset.choix === 'oui') chargerGA(); else effacerCookiesGA();
      bandeau.hidden = true;
    });
    document.body.append(bandeau);
  }

  liens.forEach((b) => b.addEventListener('click', afficherBandeau));
  const choix = lireChoix();
  if (choix === 'oui') chargerGA();
  else if (choix === null) afficherBandeau();
})();

// Formulaire de devis : envoi par Formspree sans quitter la page.
(function () {
  const form = document.querySelector('form.quote');
  if (!form) return;
  const statut = form.querySelector('.form-statut');
  const bouton = form.querySelector('button[type="submit"]');
  const secours = `Vous pouvez aussi nous appeler au ${REGLAGES.telephone} ou écrire à ${REGLAGES.email}.`;
  function dire(texte, type) { statut.textContent = texte; statut.dataset.type = type; }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.action.includes('VOTRE_ID_FORMSPREE')) {
      dire(`Le formulaire n'est pas encore relié à notre messagerie. ${secours}`, 'erreur');
      return;
    }
    bouton.disabled = true;
    dire('Envoi en cours…', 'attente');
    try {
      const rep = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!rep.ok) throw new Error(rep.status);
      form.reset();
      dire('Merci, votre demande est bien envoyée. Nous vous répondons sous 3 jours à une semaine.', 'ok');
      if (window.gtag) gtag('event', 'generate_lead', { form: 'devis' });
    } catch (err) {
      dire(`L'envoi n'a pas abouti. ${secours}`, 'erreur');
    } finally {
      bouton.disabled = false;
    }
  });
})();

// Chiffres clés : ils défilent jusqu'à leur valeur quand ils apparaissent à l'écran.
(function () {
  const chiffres = document.querySelectorAll('[data-compte]');
  if (!chiffres.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const format = (n) => n.toLocaleString('fr-FR').replace(/ /g, ' ');
  const obs = new IntersectionObserver((entrees) => {
    entrees.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      obs.unobserve(target);
      const fin = Number(target.dataset.compte);
      const annee = fin >= 1000 && fin <= 3000; // une année part de quelques décennies plus tôt
      const debut = annee ? fin - 45 : 0;
      const t0 = performance.now(), duree = 1400;
      (function pas(t) {
        const p = Math.min(1, (t - t0) / duree);
        const v = Math.round(debut + (fin - debut) * (1 - Math.pow(1 - p, 3)));
        target.textContent = annee ? String(v) : format(v);
        if (p < 1) requestAnimationFrame(pas);
      })(t0);
    });
  }, { threshold: 0.6 });
  chiffres.forEach((el) => obs.observe(el));
})();

// Menu : en ligne quand il tient dans l'en-tête, en popover sinon.
(function () {
  const nav = document.querySelector('.site-nav');
  const menu = document.getElementById('site-menu');
  const row = document.querySelector('.header-row');
  if (!nav || !menu || !row) return;

  let lastWidth = 0;

  function layout() {
    const width = row.clientWidth;
    const wasOpen = menu.matches(':popover-open');
    if (nav.classList.contains('is-wide') || width > lastWidth) {
      nav.classList.add('is-wide');
      menu.removeAttribute('popover');
      const fits = row.scrollWidth <= row.clientWidth;
      if (!fits) {
        nav.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen) menu.showPopover();
      }
    }
    lastWidth = width;
  }

  // Ferme le menu mobile après un clic sur un lien
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover();
  });

  new ResizeObserver(layout).observe(row);
  document.fonts?.ready.then(layout);
})();

// Galerie : agrandir une photo
(function () {
  const box = document.querySelector('.lightbox');
  if (!box) return;
  const img = box.querySelector('img');
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.g-item');
    if (!btn) return;
    const thumb = btn.querySelector('img');
    img.src = btn.dataset.full;
    img.alt = thumb.alt;
    box.showModal();
  });
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
})();

// Bandes de photos (accueil et pages réalisations) : défilent seules en boucle,
// avancent à la molette quand la souris est dessus, ralentissent au survol,
// et se font glisser à la souris ou au doigt.
document.querySelectorAll('[data-rail]').forEach((rail) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // défilement manuel classique
  const piste = rail.querySelector('.rail-piste');
  const originaux = [...piste.children];
  if (!originaux.length) return;
  rail.classList.add('rail-anim');

  // Copies des cartes pour boucler sans couture : assez pour couvrir l'écran.
  // Masquées aux lecteurs d'écran et sautées au clavier, mais cliquables.
  const copies = [];
  function ajouterJeu() {
    originaux.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a, button').forEach((el) => el.setAttribute('tabindex', '-1'));
      piste.appendChild(c);
      copies.push(c);
    });
  }

  const VITESSE = 45;          // px par seconde, en continu
  let x = 0, largeur = 1, vitesse = VITESSE, elan = 0, pousse = 0;
  let survol = false, saisie = null, glisse = false;
  let dernierT = performance.now();
  let visible = true, raf = null;

  function mesurer() {
    if (!copies.length) ajouterJeu();
    largeur = copies[0].offsetLeft - originaux[0].offsetLeft || 1;
    while (piste.scrollWidth < largeur + innerWidth + 50) ajouterJeu();
  }

  function boucle(t) {
    const dt = Math.min(0.05, (t - dernierT) / 1000);
    dernierT = t;
    if (!saisie) {
      const cible = survol ? 0 : VITESSE;
      vitesse += (cible - vitesse) * Math.min(1, dt * 4);
      x -= (vitesse + elan) * dt;
      elan *= Math.pow(0.04, dt); // l'élan retombe en douceur
      const pas = pousse * Math.min(1, dt * 10); // la molette est appliquée en douceur
      x -= pas; pousse -= pas;
    }
    x = ((x % largeur) - largeur) % largeur; // reste entre -largeur et 0
    piste.style.transform = `translate3d(${x}px,0,0)`;

    // Profondeur : chaque photo glisse un peu dans son cadre selon sa position à l'écran
    const centre = innerWidth / 2;
    for (const img of piste.querySelectorAll('.rail-carte img')) {
      const r = img.parentElement.getBoundingClientRect();
      if (r.right < 0 || r.left > innerWidth) continue;
      const d = (r.left + r.width / 2 - centre) / innerWidth; // -0.5 … 0.5
      img.style.setProperty('--decal', `${(-d * 40).toFixed(1)}px`);
    }
    raf = visible ? requestAnimationFrame(boucle) : null;
  }

  rail.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') survol = true; });
  rail.addEventListener('pointerleave', () => { survol = false; });

  // Glisser à la souris / au doigt, avec lancer
  rail.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    saisie = { x0: e.clientX, xDepart: x, dernierX: e.clientX, dernierT: performance.now(), v: 0, id: e.pointerId };
    glisse = false;
  });
  addEventListener('pointermove', (e) => {
    if (!saisie || e.pointerId !== saisie.id) return;
    const dx = e.clientX - saisie.x0;
    if (!glisse && Math.abs(dx) > 6) { glisse = true; rail.classList.add('saisi'); rail.setPointerCapture(e.pointerId); }
    if (!glisse) return;
    const now = performance.now();
    saisie.v = (e.clientX - saisie.dernierX) / Math.max(1, now - saisie.dernierT) * 1000;
    saisie.dernierX = e.clientX; saisie.dernierT = now;
    x = saisie.xDepart + dx;
  });
  const lacher = (e) => {
    if (!saisie || (e && e.pointerId !== saisie.id)) return;
    if (glisse) { elan = -saisie.v * 0.9; vitesse = 0; }
    saisie = null;
    rail.classList.remove('saisi');
  };
  addEventListener('pointerup', lacher);
  addEventListener('pointercancel', lacher);
  // Un glisser ne doit pas ouvrir le lien ni agrandir la photo
  rail.addEventListener('click', (e) => { if (glisse) { e.preventDefault(); e.stopPropagation(); glisse = false; } }, true);

  // Molette : dans la zone de la bande (sur l'accueil, toute la case « Réalisations récentes »),
  // elle fait défiler les photos et non la page.
  const zone = rail.closest('[data-rail-zone]') || rail;
  zone.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return; // laisser le zoom du navigateur
    const unite = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerWidth : 1;
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unite;
    if (!d) return;
    e.preventDefault();
    pousse += d;
  }, { passive: false });

  // Clavier : la carte qui reçoit le focus vient se placer à l'écran
  rail.addEventListener('focusin', (e) => {
    const li = e.target.closest('.rail-carte');
    // Seulement au clavier : un clic à la souris ne doit pas déplacer la bande sous le curseur
    if (!li || !e.target.matches(':focus-visible')) return;
    survol = true; vitesse = 0; elan = 0;
    x = -(li.offsetLeft - originaux[0].offsetLeft);
  });
  rail.addEventListener('focusout', () => { survol = false; });

  new ResizeObserver(mesurer).observe(rail);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { dernierT = performance.now(); raf = requestAnimationFrame(boucle); }
  }).observe(rail);
  mesurer();
  raf = requestAnimationFrame(boucle);
});
