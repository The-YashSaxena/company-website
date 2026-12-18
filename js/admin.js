// Private leads page. Every value from a lead is set with textContent,
// so nothing a visitor types into the form can run as code here.
(function () {
  const $ = (s, root = document) => root.querySelector(s);
  const login = $('[data-login]');
  const board = $('[data-board]');
  const list = $('[data-leads]');
  const statusLine = $('[data-board-status]');
  const logoutBtn = $('[data-logout]');
  const template = $('[data-lead-template]');
  let leads = [];
  let filter = 'all';

  // Theme toggle, same as the main site
  const root = document.documentElement;
  const toggle = $('[data-theme-toggle]');
  if (toggle) toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  async function api(path, options = {}) {
    const res = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      ...options,
    });
    let body = {};
    try { body = await res.json(); } catch (e) {}
    return { ok: res.ok, status: res.status, body };
  }

  function show(which) {
    login.hidden = which !== 'login';
    board.hidden = which !== 'board';
    logoutBtn.hidden = which !== 'board';
    if (which === 'login') $('#pw').focus();
  }

  // Turn the "phone or email" field into tap-to-contact links
  function contactLinks(contact) {
    const links = [];
    const digits = contact.replace(/[\s\-()]/g, '');
    if (/^\S+@\S+\.\S+$/.test(contact)) {
      links.push(['Email', 'mailto:' + contact]);
    } else if (/^(?:\+?91|0)?[6-9]\d{9}$/.test(digits)) {
      const ten = digits.slice(-10);
      links.push(['Call', 'tel:+91' + ten]);
      links.push(['WhatsApp', 'https://wa.me/91' + ten]);
    }
    return links;
  }

  const when = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  function render() {
    const counts = { all: leads.length, new: 0, contacted: 0, won: 0, lost: 0 };
    leads.forEach((l) => { if (counts[l.status] !== undefined) counts[l.status]++; });
    Object.entries(counts).forEach(([k, n]) => { const el = $('[data-count="' + k + '"]'); if (el) el.textContent = n; });

    const shown = leads.filter((l) => filter === 'all' || l.status === filter);
    list.replaceChildren();
    statusLine.textContent = !leads.length
      ? 'No enquiries yet. New ones from the website will appear here.'
      : !shown.length ? 'No leads with this status.' : '';

    shown.forEach((lead) => {
      const item = template.content.firstElementChild.cloneNode(true);
      item.dataset.status = lead.status;
      const set = (f, text) => { const el = $('[data-f="' + f + '"]', item); if (el) el.textContent = text || ''; };
      set('business', lead.business || 'No business name');
      set('name', lead.name);
      set('type', lead.type);
      set('contact', lead.contact);
      set('message', lead.message);
      const time = $('[data-f="time"]', item);
      const date = new Date(lead.createdAt);
      if (!isNaN(date)) { time.textContent = when.format(date); time.dateTime = date.toISOString(); }

      const actions = $('[data-actions]', item);
      contactLinks(lead.contact || '').forEach(([label, href]) => {
        const a = document.createElement('a');
        a.textContent = label;
        a.href = href;
        if (href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        actions.append(a);
      });
      if (!actions.children.length) actions.remove();

      const select = $('[data-status-select]', item);
      const note = $('[data-note]', item);
      const saved = $('[data-saved]', item);
      select.value = lead.status;
      note.value = lead.note || '';

      select.addEventListener('change', () => update(lead, { status: select.value }, saved, true));
      $('[data-save-note]', item).addEventListener('click', () => update(lead, { note: note.value }, saved, false));
      list.append(item);
    });
  }

  async function update(lead, changes, saved, rerender) {
    saved.textContent = 'Saving…';
    const res = await api('/api/leads/' + encodeURIComponent(lead.key), { method: 'PATCH', body: JSON.stringify(changes) });
    if (res.status === 401) return show('login');
    if (!res.ok) { saved.textContent = res.body.error || 'Couldn’t save. Try again.'; return; }
    Object.assign(lead, res.body.lead);
    if (rerender) render(); else saved.textContent = 'Saved';
  }

  async function load() {
    statusLine.textContent = 'Loading leads…';
    const res = await api('/api/leads');
    if (res.status === 401) return show('login');
    if (!res.ok) { show('board'); statusLine.textContent = res.body.error || 'Couldn’t load leads. Refresh to try again.'; return; }
    leads = res.body.leads || [];
    show('board');
    render();
  }

  $('[data-filters]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    filter = btn.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    render();
  });

  $('[data-login-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = $('[data-login-error]');
    const button = e.target.querySelector('button');
    error.hidden = true;
    button.disabled = true;
    const res = await api('/api/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }) });
    button.disabled = false;
    if (!res.ok) { error.textContent = res.body.error || 'Couldn’t sign in. Try again.'; error.hidden = false; return; }
    $('#pw').value = '';
    load();
  });

  logoutBtn.addEventListener('click', async () => {
    await api('/api/logout', { method: 'POST' });
    leads = [];
    list.replaceChildren();
    show('login');
  });

  load();
})();
