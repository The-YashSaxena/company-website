// Fills the page from js/config.js. Anything left empty there stays hidden.
(function () {
  const site = window.SITE || {};
  const all = (selector) => document.querySelectorAll(selector);

  if (site.name) {
    all('[data-company]').forEach((el) => { el.textContent = site.name; });
    // Page titles are written with the default name; swap in the configured one.
    document.title = document.title.split('Corner Lane Digital').join(site.name);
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

  // Enquiry form: check each field and explain what to fix, in plain words.
  const form = document.querySelector('form[name="enquiry"]');
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  if (form) {
    const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
    const digitsOf = (v) => v.replace(/[\s\-()]/g, '');
    // Indian mobile: 10 digits starting 6-9, with optional +91, 91 or 0 in front
    const isPhone = (v) => /^(?:\+?91|0)?[6-9]\d{9}$/.test(digitsOf(v));
    const looksLikePhone = (v) => /^[+\d\s\-()]+$/.test(v);

    const checks = {
      name(v) {
        if (!v) return 'Please enter your name.';
        if (v.length < 2) return 'Your name looks too short.';
        if (!/\p{L}/u.test(v)) return 'Please use letters for your name.';
        return '';
      },
      business(v) {
        if (!v) return 'Please enter your business name.';
        if (v.length < 2) return 'The business name looks too short.';
        return '';
      },
      contact(v) {
        if (!v) return 'Please add a phone number or email so I can reply.';
        if (looksLikePhone(v)) return isPhone(v) ? '' : 'Please enter a 10-digit mobile number, like 98765 43210.';
        return EMAIL.test(v) ? '' : 'That email doesn\u2019t look right. Check for a missing @ or dot.';
      },
      message(v) {
        return v.length > 1000 ? 'Please keep your message under 1000 characters.' : '';
      },
    };

    const touched = new Set();
    const formError = form.querySelector('[data-form-error]');

    function check(field) {
      const rule = checks[field.name];
      if (!rule) return true;
      const msg = rule(field.value.trim());
      const out = document.getElementById(field.id + '-err');
      if (out) out.textContent = msg;
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }

    form.querySelectorAll('input:not([type="hidden"]):not([name="company-website"]), textarea').forEach((field) => {
      // Errors appear after the first send attempt, then update as they fix them.
      // (Checking on blur earlier would shift the button just as it's clicked.)
      field.addEventListener('blur', () => { if (touched.has(field.name)) check(field); });
      field.addEventListener('input', () => {
        if (touched.has(field.name)) check(field);
        if (formError && !form.querySelector('[aria-invalid="true"]')) formError.hidden = true;
      });
    });

    // Switch the phone keyboard between numbers and email as they type
    const contact = form.elements.contact;
    contact.addEventListener('input', () => {
      contact.inputMode = /^[+\d]/.test(contact.value) && looksLikePhone(contact.value) ? 'tel' : 'email';
    });

    const message = form.elements.message;
    const count = document.getElementById('f-message-count');
    const updateCount = () => { if (count) count.textContent = message.value.length + ' / 1000'; };
    message.addEventListener('input', updateCount);
    updateCount();

    form.addEventListener('submit', (event) => {
      const fields = ['name', 'business', 'contact', 'message'].map((n) => form.elements[n]);
      fields.forEach((f) => { touched.add(f.name); f.value = f.name === 'message' ? f.value.trim() : f.value.trim().replace(/\s+/g, ' '); });
      const bad = fields.filter((f) => !check(f));
      if (bad.length) {
        event.preventDefault();
        if (formError) {
          formError.textContent = bad.length === 1 ? 'Please fix the highlighted field.' : 'Please fix the ' + bad.length + ' highlighted fields.';
          formError.hidden = false;
        }
        // Bring the first problem into view below the sticky header, label included
        const header = document.querySelector('.top');
        const box = bad[0].closest('.field') || bad[0];
        const top = box.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0) - 16;
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
        bad[0].focus({ preventScroll: true });
        return;
      }
      const button = form.querySelector('button[type="submit"]');
      // The local test server can't receive forms (Netlify handles them once
      // the site is live), so on this computer just show the thank-you page.
      if (isLocal) {
        event.preventDefault();
        location.href = 'thanks.html?preview=1';
        return;
      }
      if (button) { button.disabled = true; button.textContent = 'Sending\u2026'; }
    });
    // If they come back with the browser's back button, make the button usable again
    window.addEventListener('pageshow', () => {
      const button = form.querySelector('button[type="submit"]');
      if (button) { button.disabled = false; button.textContent = 'Send my request'; }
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
