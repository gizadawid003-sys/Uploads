/* Life OS — Settings: profile, day shape, recurring commitments, timer, reminders, connections, data. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, esc, uid, Store, today, fmtNum } = L;
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let el;

  function mount(root) {
    el = root;
    el.innerHTML = `
      <div class="head"><div><h1>Settings</h1><p class="sub">Everything here shapes how the planner builds your day.</p></div></div>
      <div class="grid g2" style="align-items:start">
        <div class="grid" style="gap:16px">
          <form class="card grid" id="pProfile" style="gap:12px"><h3>You</h3>
            <label class="f">First name<input type="text" name="name" maxlength="40" autocomplete="given-name"></label>
            <label class="f">About you — the planner reads this<textarea name="about" maxlength="1200" placeholder="e.g. Year 11, GCSEs in May. Trading XAUUSD on MT5 after school. Training for a 140kg bench, 4 sessions a week. Best focus in the morning."></textarea></label>
            <div class="row end"><button class="btn pri" type="submit">Save</button></div>
          </form>
          <form class="card grid" id="pDay" style="gap:12px"><h3>Your day</h3>
            <div class="grid g2"><label class="f">Wake up<input type="time" name="wake" required></label><label class="f">Sleep<input type="time" name="sleep" required></label></div>
            <div><div class="label" style="margin-bottom:6px">Meals</div><div class="grid" id="pMeals" style="gap:8px"></div></div>
            <div class="grid g2"><label class="f">Best focus<select name="peak"><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></label>
            <label class="f">Daily focus target (min)<input type="number" name="focusTarget" min="15" max="720" step="15"></label></div>
            <div class="grid g2"><label class="f">Streak counts at score ≥<input type="number" name="streakMin" min="10" max="100" step="5"></label>
            <label class="f">Pomodoro (work / break min)<span class="row" style="flex-wrap:nowrap"><input type="number" name="pomoWork" min="5" max="120"><input type="number" name="pomoBreak" min="1" max="60"></span></label></div>
            <div class="row end"><button class="btn pri" type="submit">Save</button></div>
          </form>
          <div class="card"><div class="card-h"><h3>Fixed commitments</h3><button class="btn sm" type="button" id="pRecAdd"><svg><use href="#i-plus"/></svg>Add</button></div>
            <p class="small muted" style="margin-bottom:10px">Repeating blocks the planner works around — school, training, work shifts.</p><div class="tlist" id="pRec"></div></div>
          <div class="card grid" style="gap:12px"><h3>Appearance</h3><div class="seg" id="pTheme"><button type="button" data-t="dark">Dark</button><button type="button" data-t="light">Light</button><button type="button" data-t="system">Match device</button></div></div>
        </div>
        <div class="grid" style="gap:16px">
          <div class="card"><div class="card-h"><h3>Connections</h3></div><div class="tlist" id="pConn"></div></div>
          <form class="card grid" id="pRem" style="gap:12px"><h3><svg width="18" height="18"><use href="#i-bell"/></svg>Apple Reminders</h3>
            <p class="small ink2">There is no web API for Apple Reminders, so Life OS hands your tasks to an iOS Shortcut that creates them. Build it once below; after that the “Send to Reminders” button runs it.</p>
            <div class="grid g2"><label class="f">Shortcut name<input type="text" name="shortcutName" maxlength="60" required></label><label class="f">Alert before start (min)<input type="number" name="reminderAlert" min="0" max="120"></label></div>
            <div class="row end"><button class="btn pri" type="submit">Save</button></div>
            <details><summary>How to build the shortcut</summary><div id="pSteps"></div></details>
          </form>
          <div class="card grid" style="gap:12px"><h3>Your data</h3>
            <p class="small ink2" id="pCounts"></p>
            <div class="row"><button class="btn" type="button" id="pExport"><svg><use href="#i-cloud"/></svg>Download backup</button><button class="btn ghost" type="button" id="pCopy"><svg><use href="#i-copy"/></svg>Copy backup</button></div>
            <div class="sep"></div>
            <label class="f">Restore from a backup file<input type="file" id="pFile" accept="application/json,.json"></label>
            <div class="row"><label class="row small ink2" style="gap:8px;cursor:pointer"><input type="checkbox" class="chk" id="pReplace"> Replace everything (otherwise merge)</label></div>
            <div class="sep"></div>
            <div class="row"><button class="btn danger" type="button" id="pWipe"><svg><use href="#i-trash"/></svg>Delete all my data</button></div>
          </div>
        </div>
      </div>`;

    el.querySelector('#pProfile').addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); L.setSettings({ name: f.get('name').trim(), about: f.get('about').trim() }); L.toast('Saved'); });
    el.querySelector('#pDay').addEventListener('submit', (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      const num = (k, lo, hi, d) => { const n = parseInt(f.get(k), 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
      const wake = f.get('wake'), sleep = f.get('sleep');
      if (L.toMin(sleep) <= L.toMin(wake)) { L.toast('Sleep must be after wake-up (same day).', { bad: true }); return; }
      const meals = [...el.querySelectorAll('#pMeals [data-meal]')].map((r) => ({ title: r.querySelector('[name=mt]').value.trim() || 'Meal', time: r.querySelector('[name=mtime]').value, min: Math.max(5, Math.min(120, parseInt(r.querySelector('[name=mmin]').value, 10) || 30)), off: !r.querySelector('[name=mon]').checked })).filter((m) => m.time);
      L.setSettings({ wake, sleep, meals, peak: f.get('peak'), focusTarget: num('focusTarget', 15, 720, 180), streakMin: num('streakMin', 10, 100, 60), pomoWork: num('pomoWork', 5, 120, 25), pomoBreak: num('pomoBreak', 1, 60, 5) });
      L.toast('Saved — new plans use these times');
    });
    el.querySelector('#pRem').addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); L.setSettings({ shortcutName: f.get('shortcutName').trim() || 'Life OS Reminders', reminderAlert: Math.max(0, Math.min(120, parseInt(f.get('reminderAlert'), 10) || 0)) }); el.querySelector('#pSteps').innerHTML = L.shortcutSteps(); L.toast('Saved'); });
    el.querySelector('#pTheme').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; L.setSettings({ theme: b.dataset.t }); render(); });
    el.querySelector('#pRecAdd').addEventListener('click', () => editRec());
    el.querySelector('#pRec').addEventListener('click', (e) => {
      const r = e.target.closest('[data-rec]'); if (!r) return;
      const s = L.settings(); const rec = s.recurring.find((x) => x.id === r.dataset.rec); if (!rec) return;
      if (e.target.closest('[data-tog]')) { L.setSettings({ recurring: s.recurring.map((x) => (x.id === rec.id ? { ...x, on: x.on === false } : x)) }); return; }
      editRec(rec);
    });
    el.querySelector('#pExport').addEventListener('click', () => L.download(`life-os-backup-${today()}.json`, JSON.stringify(Store.exportAll(), null, 1)));
    el.querySelector('#pCopy').addEventListener('click', async () => { if (await L.copy(JSON.stringify(Store.exportAll()))) L.toast('Backup copied — paste it into Notes or a file to keep it'); });
    el.querySelector('#pFile').addEventListener('change', async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const replace = el.querySelector('#pReplace').checked;
      try {
        const obj = JSON.parse(await file.text());
        if (replace && !(await L.confirmBox('Replace all current data with this backup? Anything not in the file is deleted.', { danger: true, okLabel: 'Replace' }))) { e.target.value = ''; return; }
        const n = Store.importAll(obj, replace ? 'replace' : 'merge');
        L.toast(`Restored ${fmtNum(n)} items`, { undo: true });
        if (obj.data.meta) L.applyTheme();
      } catch (err) { L.toast(err.message && err.message.includes('Life OS') ? err.message : 'That file isn’t a readable Life OS backup.', { bad: true }); }
      e.target.value = '';
    });
    el.querySelector('#pWipe').addEventListener('click', async () => {
      const ok = await L.confirmBox('This permanently deletes every task, focus session, journal entry, goal, analytics entry and setting — on this device and in your cloud store. Download a backup first if you might want it.', { danger: true, typed: 'DELETE', okLabel: 'Delete everything', title: 'Delete all data?' });
      if (!ok) return;
      L.timer.s = null; L.lsDel('timer'); L.emitTimer?.();
      Store.wipe(); L.applyTheme(); L.toast('All data deleted');
      location.hash = 'home';
    });
    L.onAI(() => el && !el.hidden && renderConn());
  }

  function editRec(rec) {
    const isNew = !rec;
    rec = rec || { id: uid(), title: '', days: [1, 2, 3, 4, 5], start: '08:30', end: '15:15', category: 'Education', on: true };
    L.modal({
      title: isNew ? 'Add a fixed commitment' : 'Edit commitment',
      body: `<form class="grid" style="gap:12px" id="rf">
        <label class="f">Name<input type="text" name="title" required maxlength="80" value="${esc(rec.title)}" placeholder="School, gym, work shift…"></label>
        <div><div class="label" style="margin-bottom:6px">Days</div><div class="seg" id="rDays">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" data-d="${d}" class="${rec.days.includes(d) ? 'on' : ''}" aria-pressed="${rec.days.includes(d)}">${DAYS[d]}</button>`).join('')}</div></div>
        <div class="grid g3"><label class="f">Start<input type="time" name="start" required value="${esc(rec.start)}"></label><label class="f">End<input type="time" name="end" required value="${esc(rec.end)}"></label><label class="f">Category<select name="category">${L.catOptions(rec.category)}</select></label></div>
        <div class="row">${isNew ? '' : '<button class="btn danger" type="button" id="rDel"><svg><use href="#i-trash"/></svg>Delete</button>'}<span class="grow"></span><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="submit">Save</button></div></form>`,
      onMount(d, close) {
        d.querySelector('#rDays').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); });
        d.querySelector('#rf').addEventListener('submit', (e) => {
          e.preventDefault(); const f = new FormData(e.target);
          const days = [...d.querySelectorAll('#rDays .on')].map((b) => +b.dataset.d);
          if (!days.length) { L.toast('Pick at least one day', { bad: true }); return; }
          if (L.toMin(f.get('end')) <= L.toMin(f.get('start'))) { L.toast('End must be after start', { bad: true }); return; }
          const item = { ...rec, title: f.get('title').trim(), days, start: f.get('start'), end: f.get('end'), category: f.get('category') };
          const list = L.settings().recurring.filter((x) => x.id !== rec.id).concat(item);
          L.setSettings({ recurring: list }); close(); L.toast(isNew ? 'Added — the planner will work around it' : 'Saved');
        });
        d.querySelector('#rDel')?.addEventListener('click', () => { L.setSettings({ recurring: L.settings().recurring.filter((x) => x.id !== rec.id) }); close(); L.toast('Deleted'); });
      },
    });
  }

  function renderConn() {
    const c = L.Cloud.status, a = L.AI.status;
    const inClaude = !!(window.claude && window.claude.use);
    const row = (ok, t, d) => `<div class="trow"><span class="dot" style="background:var(--${ok === true ? 'good' : ok === false ? 'bad' : 'warn'})"></span><span class="ti">${t}<small>${d}</small></span></div>`;
    el.querySelector('#pConn').innerHTML =
      row(c === 'synced' ? true : c === 'local' ? null : c === 'readonly' || c === 'warn' ? false : null, 'Storage', c === 'synced' ? 'Synced to your private cloud store — same data on phone and computer.' : esc(L.Cloud.detail || 'Connecting…') + (c === 'local' ? ' Export backups regularly.' : '')) +
      row(L.aiReady() ? true : a === 'checking' ? null : false, 'Claude AI', L.aiReady() ? 'Planner, reviews and assistant run on your Claude account. No API key needed.' : L.AI.denied ? 'You declined AI access. Reload to be asked again.' : inClaude ? 'Not available in this view — the offline planner is used instead.' : 'Open Life OS inside claude.ai for AI. Everything else works without it.') +
      row(null, 'YouTube & TikTok', 'Via the vidIQ connector. Status and sync live on the Social Analytics page; manual entry is always available and labelled “Manual”.') +
      row(null, 'Apple Reminders', 'Via your iOS Shortcut (below). Life OS can’t confirm the shortcut ran — check Reminders the first time.');
  }

  function render() {
    if (!el) return;
    const s = L.settings();
    const set = (form, k, v) => { const i = el.querySelector(`#${form} [name="${k}"]`); if (i && document.activeElement !== i) i.value = v ?? ''; };
    set('pProfile', 'name', s.name); set('pProfile', 'about', s.about);
    ['wake', 'sleep', 'peak', 'focusTarget', 'streakMin', 'pomoWork', 'pomoBreak'].forEach((k) => set('pDay', k, s[k]));
    set('pRem', 'shortcutName', s.shortcutName); set('pRem', 'reminderAlert', s.reminderAlert);
    const mealsBox = el.querySelector('#pMeals');
    if (!mealsBox.contains(document.activeElement)) mealsBox.innerHTML = s.meals.map((m) => `<div data-meal style="display:grid;grid-template-columns:auto minmax(0,1fr) 120px 66px;gap:8px;align-items:center"><input type="checkbox" class="chk" name="mon" aria-label="Plan ${esc(m.title)}"${m.off ? '' : ' checked'}><input type="text" name="mt" value="${esc(m.title)}" aria-label="Meal name"><input type="time" name="mtime" value="${esc(m.time)}" aria-label="Time"><input type="number" name="mmin" value="${m.min}" min="5" max="120" aria-label="Minutes"></div>`).join('');
    el.querySelector('#pRec').innerHTML = s.recurring.length ? s.recurring.map((r) => `<div class="trow" data-rec="${esc(r.id)}" style="cursor:pointer${r.on === false ? ';opacity:.55' : ''}"><span class="dot" style="background:${L.catColor(r.category)}"></span><span class="ti">${esc(r.title)}<small>${[1, 2, 3, 4, 5, 6, 0].filter((d) => r.days.includes(d)).map((d) => DAYS[d]).join(' ')} · ${esc(r.start)}–${esc(r.end)}</small></span><button class="btn sm ghost" type="button" data-tog>${r.on === false ? 'Paused' : 'On'}</button></div>`).join('') : '<div class="empty">None yet. Add school so the planner never books over it.</div>';
    el.querySelectorAll('#pTheme [data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === (L.lsGet('theme') || s.theme)));
    if (!el.querySelector('#pSteps').innerHTML) el.querySelector('#pSteps').innerHTML = L.shortcutSteps();
    const n = (c) => Store.count(c);
    el.querySelector('#pCounts').textContent = `${n('tasks')} tasks · ${n('sessions')} focus sessions · ${n('journal')} journal entries · ${n('goals')} goals · ${n('snapshots')} analytics entries · ${n('videos')} videos.`;
    renderConn();
    if (!s.setupDone && (s.name || s.recurring.length || s.about)) L.setSettings({ setupDone: true });
  }

  L.views.prefs = { mount, update: render, show: render };
})();
