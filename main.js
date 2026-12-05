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
  document.querySelectorAll('.g-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const thumb = btn.querySelector('img');
      img.src = btn.dataset.full;
      img.alt = thumb.alt;
      box.showModal();
    });
  });
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
})();

// Réalisations : bande de photos qui défile seule, suit le défilement de la page
// et se fait glisser à la souris ou au doigt.
(function () {
  const rail = document.querySelector('[data-rail]');
  if (!rail) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // défilement manuel classique
  const piste = rail.querySelector('.rail-piste');
  const originaux = [...piste.children];

  // Copie des cartes pour boucler sans couture (copie masquée aux lecteurs d'écran et au clavier)
  originaux.forEach((li) => {
    const c = li.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.inert = true;
    piste.appendChild(c);
  });
  document.documentElement.classList.add('rail-anim');

  const VITESSE = 45;          // px par seconde, en continu
  let x = 0;                   // décalage de la bande
  let largeur = 1;             // largeur d'un jeu de cartes
  let vitesse = VITESSE;       // vitesse actuelle (lissée)
  let elan = 0;                // élan après un lancer ou un coup de molette
  let survol = false, saisie = null, glisse = false;
  let dernierScroll = scrollY, dernierT = performance.now();
  let visible = true, raf = null;

  function mesurer() {
    const premier = piste.children[0], copie = piste.children[originaux.length];
    largeur = copie.offsetLeft - premier.offsetLeft || 1;
  }

  function boucle(t) {
    const dt = Math.min(0.05, (t - dernierT) / 1000);
    dernierT = t;
    if (!saisie) {
      const cible = survol ? 0 : VITESSE;
      vitesse += (cible - vitesse) * Math.min(1, dt * 4);
      x -= (vitesse + elan) * dt;
      elan *= Math.pow(0.04, dt); // l'élan retombe en douceur
    }
    x = ((x % largeur) - largeur) % largeur; // reste entre -largeur et 0
    piste.style.transform = `translate3d(${x}px,0,0)`;

    // Léger effet de profondeur : la photo glisse dans son cadre selon sa position à l'écran
    const centre = innerWidth / 2;
    for (const img of piste.querySelectorAll('.rail-photo img')) {
      const r = img.parentElement.getBoundingClientRect();
      if (r.right < 0 || r.left > innerWidth) continue;
      const d = (r.left + r.width / 2 - centre) / innerWidth; // -0.5 … 0.5
      img.style.setProperty('--decal', `${(-d * 40).toFixed(1)}px`);
    }
    raf = visible ? requestAnimationFrame(boucle) : null;
  }

  // Le défilement de la page donne un coup d'accélérateur à la bande
  addEventListener('scroll', () => {
    const d = scrollY - dernierScroll;
    dernierScroll = scrollY;
    elan = Math.max(-1200, Math.min(1200, elan + d * 6));
  }, { passive: true });

  rail.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') survol = true; });
  rail.addEventListener('pointerleave', () => { survol = false; });

  // Glisser à la souris / au doigt, avec lancer
  rail.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    saisie = { x0: e.clientX, xDepart: x, dernierX: e.clientX, dernierT: performance.now(), v: 0, id: e.pointerId };
    glisse = false;
    rail.classList.add('saisi');
  });
  addEventListener('pointermove', (e) => {
    if (!saisie || e.pointerId !== saisie.id) return;
    const dx = e.clientX - saisie.x0;
    if (!glisse && Math.abs(dx) > 6) { glisse = true; rail.setPointerCapture(e.pointerId); }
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
  // Un glisser ne doit pas ouvrir la réalisation
  rail.addEventListener('click', (e) => { if (glisse) { e.preventDefault(); e.stopPropagation(); glisse = false; } }, true);

  // Molette / pavé tactile horizontal
  rail.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    x -= e.deltaX;
  }, { passive: false });

  // Clavier : la carte qui reçoit le focus vient se placer à l'écran
  rail.addEventListener('focusin', (e) => {
    const li = e.target.closest('.rail-carte');
    if (!li) return;
    survol = true; vitesse = 0; elan = 0;
    x = -(li.offsetLeft - piste.children[0].offsetLeft);
  });
  rail.addEventListener('focusout', () => { survol = false; });

  new ResizeObserver(mesurer).observe(piste);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { dernierT = performance.now(); raf = requestAnimationFrame(boucle); }
  }).observe(rail);
  mesurer();
  raf = requestAnimationFrame(boucle);
})();
