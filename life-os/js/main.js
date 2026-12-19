/* Life OS — boot: router, theme, sync status, timers, global shortcuts. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$ } = L;
  const ROUTES = ['home', 'planner', 'schedule', 'focus', 'social', 'journal', 'goals', 'review', 'prefs'];
  const TITLES = { home: 'Home', planner: 'AI Daily Planner', schedule: 'My Schedule', focus: 'Focus Tracker', social: 'Social Analytics', journal: 'Journal', goals: 'Goals & Progress', review: 'Weekly Review', prefs: 'Settings' };
  const mounted = new Set();
  let current = null;

  /* ---------------- theme ---------------- */
  L.applyTheme = function () {
    const t = L.lsGet('theme') || L.settings().theme || 'dark';
    const root = document.documentElement;
    root.classList.remove('t-dark', 't-light', 't-system');
    root.classList.add('t-' + t);
    const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    $('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e1116' : '#ffffff');
    const b = $('#themeBtn');
    if (b) { b.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon'); b.querySelector('span').textContent = dark ? 'Light mode' : 'Dark mode'; }
  };
  $('#themeBtn').addEventListener('click', () => {
    const t = L.lsGet('theme') || L.settings().theme;
    const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    L.setSettings({ theme: dark ? 'light' : 'dark' });
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', L.applyTheme);

  /* ---------------- router ---------------- */
  function route() {
    let name = (location.hash || '').replace(/^#\/?/, '').split(/[?/]/)[0];
    if (!ROUTES.includes(name)) name = 'home';
    if (current === 'journal' && name !== 'journal') L.views.journal?.flush?.();
    const prev = current;
    current = name;
    ROUTES.forEach((r) => { const s = $('#v-' + r); if (s) s.hidden = r !== name; });
    const el = $('#v-' + name);
    const v = L.views[name];
    try {
      if (v && !mounted.has(name)) { v.mount(el); mounted.add(name); $$('[data-mic]', el).forEach((b) => (b.hidden = !L.dict.d)); }
      (v.show || v.update)();
    } catch (e) { console.error(e); el.innerHTML = `<div class="card"><h3>Something went wrong on this page</h3><p class="small ink2" style="margin-top:6px">${L.esc(e.message || String(e))}</p><p class="small muted">Your data is safe. Try reloading.</p></div>`; }
    $$('#nav a, .tabbar a').forEach((a) => { const on = a.dataset.v === name; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $('#moreBtn').classList.toggle('on', !['home', 'planner', 'schedule', 'focus'].includes(name));
    document.title = TITLES[name] + ' · Life OS';
    if (prev && prev !== name) { window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
  }
  addEventListener('hashchange', route);

  /* ---------------- live updates ---------------- */
  let pending = false;
  L.onChange((cols) => {
    if (cols.size === 1 && cols.has('_sync')) { renderSync(); if (current === 'prefs') L.views.prefs.update(); return; }
    if (cols.has('meta')) L.applyTheme();
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const v = L.views[current];
      if (v && mounted.has(current)) { try { v.update(); } catch (e) { console.error(e); } }
      renderSync();
    });
  });

  function renderSync() {
    const c = $('#syncChip'); const s = L.Cloud.status;
    const map = { starting: ['', 'Starting…'], connecting: ['', 'Connecting…'], slow: ['warn', 'Saving on this device'], local: ['warn', 'This device only'], synced: ['ok', 'Synced'], warn: ['warn', 'Sync issue'], readonly: ['bad', 'Read-only'] };
    const [cls, txt] = map[s] || ['', s];
    c.className = 'sync ' + cls; c.querySelector('span').textContent = txt; c.title = L.Cloud.detail || txt;
  }

  /* ---------------- mobile "More" menu & quick add ---------------- */
  $('#moreBtn').addEventListener('click', () => {
    const items = [['social', 'i-chart', 'Social Analytics'], ['journal', 'i-book', 'Journal'], ['goals', 'i-target', 'Goals & Progress'], ['review', 'i-review', 'Weekly Review'], ['prefs', 'i-gear', 'Settings']];
    L.modal({
      title: 'More',
      body: `<nav class="tlist more-list">${items.map(([r, i, t]) => `<a class="trow" href="#${r}" data-close style="text-decoration:none;color:inherit"><svg width="20" height="20" style="color:var(--acc)"><use href="#${i}"/></svg><span class="ti">${t}</span><svg width="16" height="16" class="muted"><use href="#i-right"/></svg></a>`).join('')}</nav>
        <button class="btn ghost" type="button" id="mTheme" style="margin-top:4px"><svg><use href="#i-moon"/></svg>Switch light / dark</button>
        <div class="tiny muted" id="mSync"></div>`,
      onMount(d, close) {
        d.querySelectorAll('a[data-close]').forEach((a) => a.addEventListener('click', () => close()));
        d.querySelector('#mTheme').addEventListener('click', () => $('#themeBtn').click());
        d.querySelector('#mSync').textContent = 'Storage: ' + (L.Cloud.detail || L.Cloud.status);
      },
    });
  });
  $('#fab').addEventListener('click', () => L.quickAdd());
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if ($('#modalRoot').children.length) return;
    if (e.key === 'n') { e.preventDefault(); L.quickAdd(); }
    else if (e.key === 'z' || e.key === 'u') { const lbl = L.Store.undo(); if (lbl) L.toast('Undone: ' + lbl); }
  });

  /* ---------------- clocks ---------------- */
  setInterval(() => {
    const T = L.timer;
    if (T && T.s) {
      try { T.tick && T.tick(); } catch (e) { console.error(e); }
      if (current === 'focus') L.views.focus.tick();
    }
    const nt = $('#navTimer');
    if (T && T.s) {
      const ms = T.s.phase === 'break' ? T.breakLeft() : T.s.plannedMin ? Math.max(0, T.s.plannedMin * 60000 - T.elapsed()) : T.elapsed();
      const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
      const txt = (T.s.phase === 'break' ? 'Break ' : '') + (m >= 60 ? Math.floor(m / 60) + ':' + L.pad(m % 60) : m) + ':' + L.pad(s);
      if (nt.textContent !== txt) nt.textContent = txt;
      nt.hidden = false;
    } else if (!nt.hidden) nt.hidden = true;
  }, 500);
  let lastDay = L.today();
  setInterval(() => {
    if (document.hidden) return;
    const d = L.today();
    if (d !== lastDay) { lastDay = d; L.version++; }
    if (current === 'home' || current === 'schedule') { try { L.views[current].update(); } catch (e) {} }
  }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (current === 'home' || current === 'schedule')) { try { L.views[current].update(); } catch (e) {} } else if (document.hidden) L.views.journal?.flush?.(); });

  /* ---------------- boot ---------------- */
  L.applyTheme();
  renderSync();
  route();
  L.connectCloud();
  L.initAI();
  L.initDictation();
})();
