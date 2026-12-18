// Fills the page from js/config.js. Anything left empty there stays hidden.
(function () {
  const site = window.SITE || {};
  const all = (selector) => document.querySelectorAll(selector);

  if (site.name) {
    all('[data-company]').forEach((el) => { el.textContent = site.name; });
    // Page titles are written with the default name; swap in the configured one.
    document.title = document.title.split('Nukkad Digital').join(site.name);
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
  const whatsapp = document.querySelector('[data-whatsapp]');
  if (phone && whatsapp) {
    whatsapp.querySelector('a').href = 'https://wa.me/' + phone;
    whatsapp.hidden = false;
    anyDirect = true;
  }
  const email = document.querySelector('[data-email]');
  if (site.email && email) {
    const link = email.querySelector('a');
    link.href = 'mailto:' + site.email;
    link.textContent = site.email;
    email.hidden = false;
    anyDirect = true;
  }
  const direct = document.querySelector('[data-direct]');
  if (anyDirect && direct) direct.hidden = false;

  // The local test server can't receive forms (Netlify handles them once
  // the site is live), so on this computer just show the thank-you page.
  const form = document.querySelector('form[name="enquiry"]');
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  if (form && isLocal) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      location.href = 'thanks.html?preview=1';
    });
  }

  // Light/dark toggle. Dark is the default; the choice is remembered.
  const root = document.documentElement;
  const toggle = document.querySelector('[data-theme-toggle]');
  const meta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(theme) {
    root.dataset.theme = theme;
    if (meta) meta.content = theme === 'light' ? '#f6f8f8' : '#0e1a1d';
    if (toggle) toggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  }
  applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }
})();
