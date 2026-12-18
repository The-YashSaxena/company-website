// Fills the page from js/config.js. Anything left empty there stays hidden.
(function () {
  const site = window.SITE || {};
  const all = (selector) => document.querySelectorAll(selector);

  if (site.name) {
    all('[data-company]').forEach((el) => { el.textContent = site.name; });
    // Page titles are written with the working name; swap in the real one.
    document.title = document.title.split('Yash Web Studio').join(site.name);
  }
  if (site.area) all('[data-area]').forEach((el) => { el.textContent = site.area; });
  all('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Service status: "available" or "soon"
  const labels = { available: 'Available now', soon: 'Coming soon' };
  Object.entries(site.services || {}).forEach(([key, status]) => {
    const card = document.querySelector('[data-service="' + key + '"]');
    if (!card || !labels[status]) return;
    card.classList.toggle('is-soon', status === 'soon');
    card.querySelector('[data-status]').textContent = labels[status];
  });

  // Direct contact links appear only once they're set in config.js
  let anyDirect = false;
  const phone = String(site.whatsapp || '').replace(/\D/g, '');
  if (phone) {
    const item = document.querySelector('[data-whatsapp]');
    item.querySelector('a').href = 'https://wa.me/' + phone;
    item.hidden = false;
    anyDirect = true;
  }
  if (site.email) {
    const item = document.querySelector('[data-email]');
    const link = item.querySelector('a');
    link.href = 'mailto:' + site.email;
    link.textContent = site.email;
    item.hidden = false;
    anyDirect = true;
  }
  if (anyDirect) document.querySelector('[data-direct]').hidden = false;
})();
