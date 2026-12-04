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
