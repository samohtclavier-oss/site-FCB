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
