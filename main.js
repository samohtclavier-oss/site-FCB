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

// Réalisations : scènes pilotées par le défilement (même principe qu'un « scrollytelling »)
(function () {
  const pistes = [...document.querySelectorAll('[data-scene]')];
  if (!pistes.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // scènes laissées à plat
  document.documentElement.classList.add('scenes-anim');

  const borne = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const doux = (x) => 1 - Math.pow(1 - x, 3);
  const fmt = new Intl.NumberFormat('fr-FR');
  const infos = pistes.map((p) => ({
    piste: p,
    scene: p.firstElementChild,
    valeur: p.querySelector('[data-scene-valeur]'),
    dernier: '',
  }));

  let attente = false;
  function maj() {
    attente = false;
    const vh = window.innerHeight;
    for (const o of infos) {
      const r = o.piste.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) continue;
      const haut = parseFloat(getComputedStyle(o.scene).top) || 0;
      const course = Math.max(1, r.height - o.scene.offsetHeight);
      const p = borne((haut - r.top) / course);
      const entree = doux(borne((vh * 0.85 - r.top) / (vh * 0.85 - haut)));
      const sortie = borne((p - 0.72) / 0.28);
      const st = o.scene.style;
      st.setProperty('--p', p.toFixed(4));
      st.setProperty('--in', entree.toFixed(4));
      st.setProperty('--out', sortie.toFixed(4));
      if (o.valeur) {
        const cible = parseFloat(o.valeur.dataset.sceneValeur);
        const k = doux(borne(entree * 0.55 + p * 2.2));
        const txt = fmt.format(Math.round(cible * k));
        if (txt !== o.dernier) { o.valeur.textContent = txt; o.dernier = txt; }
      }
    }
  }
  const demander = () => { if (!attente) { attente = true; requestAnimationFrame(maj); } };
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander);
  maj();
})();
