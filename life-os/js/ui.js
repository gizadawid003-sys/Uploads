/* Life OS — shared UI: modals, toasts, task editor, quick add, reminders sheet, plan actions. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, uid, today, addDays, toMin, fromMin, nowMin, fmtDay, fmtDur, CATS, catColor, PRIOS, PRIO_LABEL, KINDS, Store } = L;

  /* ---------------- toasts ---------------- */
  L.toast = function (msg, o = {}) {
    const box = $('#toasts');
    const t = L.ce('div', 'toast' + (o.bad ? ' bad' : ''));
    t.append(L.ce('span', '', msg));
    const act = o.undo ? { label: 'Undo', fn: () => { const l = Store.undo(); if (l) L.toast('Undid: ' + l); } } : o.action;
    if (act) { const b = L.ce('button', '', act.label); b.type = 'button'; b.onclick = () => { t.remove(); act.fn(); }; t.append(b); }
    box.append(t);
    setTimeout(() => t.remove(), o.ms || (act ? 7000 : 3200));
  };

  /* ---------------- modal ---------------- */
  L.modal = function ({ title, body, wide, onMount, onClose }) {
    const ov = L.ce('div', 'overlay');
    const dlg = L.ce('div', 'dlg' + (wide ? ' wide' : ''));
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', title || 'Dialog');
    dlg.innerHTML = `<div class="dh"><h2>${esc(title || '')}</h2><button class="btn ghost icon sm" type="button" data-close aria-label="Close"><svg><use href="#i-x"/></svg></button></div>${body || ''}`;
    ov.append(dlg);
    $('#modalRoot').append(ov);
    const prevFocus = document.activeElement;
    const close = () => { ov.remove(); document.removeEventListener('keydown', key); onClose && onClose(); prevFocus && prevFocus.focus && prevFocus.focus({ preventScroll: true }); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    ov.addEventListener('pointerdown', (e) => { if (e.target === ov) ov._down = true; });
    ov.addEventListener('click', (e) => { if (e.target === ov && ov._down) close(); ov._down = false; });
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
    onMount && onMount(dlg, close);
    const f = dlg.querySelector('[autofocus]') || dlg.querySelector('input,select,textarea,button:not([data-close])');
    if (f && matchMedia('(pointer:fine)').matches) f.focus();
    return close;
  };
  L.confirmBox = (msg, o = {}) => new Promise((res) => {
    let ok = false;
    L.modal({
      title: o.title || 'Are you sure?',
      body: `<p class="ink2">${esc(msg)}</p>${o.typed ? `<label class="f">Type ${esc(o.typed)} to confirm<input type="text" id="cfType" autocomplete="off"></label>` : ''}<div class="row end"><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn ${o.danger ? 'danger' : 'pri'}" type="button" id="cfOk"${o.typed ? ' disabled' : ''}>${esc(o.okLabel || 'Confirm')}</button></div>`,
      onMount: (d, close) => {
        const okb = d.querySelector('#cfOk');
        if (o.typed) d.querySelector('#cfType').addEventListener('input', (e) => { okb.disabled = e.target.value.trim() !== o.typed; });
        okb.onclick = () => { ok = true; close(); };
      },
      onClose: () => res(ok),
    });
  });

  /* ---------------- copy & download ---------------- */
  L.copy = async function (text, label = 'Copied') {
    try { await navigator.clipboard.writeText(text); L.toast(label); return true; }
    catch (e) {
      L.modal({ title: 'Copy this text', body: `<p class="ink2 small">Your browser blocked automatic copying. Select all and copy:</p><textarea readonly style="min-height:200px">${esc(text)}</textarea>`, onMount: (d) => { const ta = d.querySelector('textarea'); ta.focus(); ta.select(); } });
      return false;
    }
  };
  L.download = async function (filename, data) {
    let dl = null;
    try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) {}
    if (dl) {
      try { await dl.save({ filename, data }); L.toast('Saved ' + filename); return true; }
      catch (e) { if (e && e.code === 'declined') return false; if (e && e.code === 'host_unavailable') { L.toast('This app can’t save files — open Life OS in Safari or on a computer.', { bad: true }); return false; } }
    }
    // fallback outside Claude: a normal browser download
    try {
      const url = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }));
      const a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return true;
    } catch (e) { L.toast('Downloads aren’t available here. Use Copy instead.', { bad: true }); return false; }
  };

  /* ---------------- dictation (voice → text) ---------------- */
  L.dict = { d: null, target: null, btn: null, state: 'idle' };
  L.initDictation = async function () {
    try { L.dict.d = window.claude && window.claude.use ? await window.claude.use('dictation') : null; } catch (e) { L.dict.d = null; }
    const d = L.dict.d;
    $$('[data-mic]').forEach((b) => (b.hidden = !d));
    if (!d) return;
    d.onFinal(({ text }) => { const t = L.dict.target; if (t) { t.value = (t.value ? t.value.replace(/\s*$/, ' ') : '') + text; t.dispatchEvent(new Event('input', { bubbles: true })); } });
    d.onState(({ state }) => { L.dict.state = state; $$('[data-mic]').forEach((b) => b.classList.toggle('pri', state === 'listening')); });
  };
  L.micClick = function (btn, target) {
    const d = L.dict.d; if (!d) return;
    if (L.dict.state === 'listening') { d.stop().catch(() => {}); return; }
    L.dict.target = target;
    d.start().catch((e) => { if (e && e.code === 'not_granted') { $$('[data-mic]').forEach((b) => (b.hidden = true)); L.toast('Microphone not allowed — keep typing.'); } });
  };

  /* ---------------- shared form bits ---------------- */
  L.catOptions = (sel) => CATS.map((c) => `<option${c.id === sel ? ' selected' : ''}>${esc(c.id)}</option>`).join('');
  L.prioOptions = (sel = 'medium') => PRIOS.map((p) => `<option value="${p}"${p === sel ? ' selected' : ''}>${PRIO_LABEL[p]}</option>`).join('');
  L.goalOptions = (sel) => `<option value="">No goal</option>` + Store.all('goals').filter((g) => !g.archived).map((g) => `<option value="${esc(g.id)}"${g.id === sel ? ' selected' : ''}>${esc(g.title)}</option>`).join('');
  L.goalProgress = (g) => { const ms = g.milestones || []; if (g.mode !== 'manual' && ms.length) return (ms.filter((m) => m.done).length / ms.length) * 100; return +g.progress || 0; };

  /* ---------------- task actions ---------------- */
  L.toggleTask = function (id) {
    const t = Store.get('tasks', id); if (!t) return;
    Store.tx(t.done ? 'Unticked task' : 'Completed task', () => Store.put('tasks', { ...t, done: !t.done, doneAt: !t.done ? Date.now() : null }));
    if (!t.done) L.toast('Done: ' + t.title, { undo: true, ms: 3500 });
  };
  /** Create a task; with no start time it is auto-placed in the first free slot of that day. */
  L.addTaskSmart = function (o) {
    const date = o.date || today();
    let start = o.start && toMin(o.start) != null ? o.start : null;
    const minutes = Math.max(5, +o.minutes || 30);
    let end = start ? fromMin(toMin(start) + minutes) : null;
    if (!start && o.autoSlot !== false) {
      const keep = L.tasksOn(date).filter((t) => t.start && t.end);
      const res = L.buildSchedule({ date, items: [{ title: o.title, minutes, priority: o.priority, energy: 'light', category: o.category }], keep, from: date === today() ? Math.max(nowMin() + 5, 0) : undefined, meals: true, routines: false });
      const b = res.blocks.find((x) => x.kind === 'task');
      if (b) { start = b.start; end = b.end; }
    }
    return Store.put('tasks', { id: uid(), title: o.title, date, start, end, minutes, category: o.category || 'Other', priority: o.priority || 'medium', kind: o.kind || 'task', notes: o.notes || '', goalId: o.goalId || '', done: false, source: o.source || 'manual', fixed: !!o.fixed });
  };

  /** Write a generated timetable into the schedule (one undoable step). */
  L.commitPlan = function ({ date, blocks, removeIds = [], defer = [], label = 'Applied plan' }) {
    let created = 0, updated = 0, deferred = 0;
    Store.tx(label, () => {
      removeIds.forEach((id) => Store.remove('tasks', id));
      blocks.forEach((b) => {
        const base = { title: b.title, date, start: b.start, end: b.end, minutes: toMin(b.end) - toMin(b.start), category: b.category || 'Other', priority: b.priority || 'medium', kind: b.kind || 'task', notes: b.notes || '', goalId: b.goalId || '', fixed: !!b.fixed, source: 'ai' };
        const ex = b.existingId && Store.get('tasks', b.existingId);
        if (ex) { Store.put('tasks', { ...ex, ...base, title: ex.title.replace(/ \(part \d\/\d\)$/, '') === b.title.replace(/ \(part \d\/\d\)$/, '') ? b.title : ex.title, notes: ex.notes || base.notes, goalId: ex.goalId || base.goalId, done: false }); updated++; }
        else { Store.put('tasks', { id: uid(), ...base, done: false }); created++; }
      });
      const tm = addDays(date, 1);
      defer.forEach((it) => {
        const ex = it.existingId && Store.get('tasks', it.existingId);
        if (ex) Store.put('tasks', { ...ex, date: tm, start: null, end: null, minutes: L.taskDur(ex), carriedFrom: date });
        else Store.put('tasks', { id: uid(), title: it.title, date: tm, start: null, end: null, minutes: it.minutes, category: it.category || 'Other', priority: it.priority || 'medium', kind: 'task', notes: it.notes || '', done: false, source: 'ai', carriedFrom: date });
        deferred++;
      });
    });
    return { created, updated, deferred };
  };

  /** Compute a rebuild of the rest of today (no writes). */
  L.computeAdjust = function (from, decision) {
    const date = today();
    const all = L.tasksOn(date);
    const soft = all.filter((t) => !t.done && ['break', 'meal', 'routine'].includes(t.kind) && (toMin(t.end) ?? 0) > from);
    let work = all.filter((t) => L.isWork(t) && !t.done && !t.fixed);
    const keep = all.filter((t) => !soft.includes(t) && !work.includes(t));
    let deferred = [];
    const over = {};
    if (decision) {
      const dset = new Set((decision.defer || []).map(String));
      deferred = work.filter((t) => dset.has(t.id));
      work = work.filter((t) => !dset.has(t.id));
      (decision.keep || []).forEach((k) => { if (k && k.id) over[String(k.id)] = k; });
    }
    const items = work.map((t) => ({ title: t.title, minutes: +(over[t.id]?.minutes) || L.taskDur(t), category: t.category, priority: over[t.id]?.priority || t.priority, energy: ['Education', 'Work', 'Content Creation'].includes(t.category) ? 'deep' : 'light', existingId: t.id, notes: t.notes, goalId: t.goalId }));
    (decision?.add || []).forEach((a) => items.push({ ...a, date }));
    const res = L.buildSchedule({ date, items, from, keep, meals: true, routines: true });
    const defer = deferred.map((t) => ({ existingId: t.id, title: t.title, minutes: L.taskDur(t), category: t.category, priority: t.priority })).concat(res.overflow);
    return { date, res, removeIds: soft.map((t) => t.id), defer, kept: keep.length };
  };
  L.applyAdjust = function ({ fromMin: f = nowMin(), deferOverflow = true, decision = null } = {}) {
    const a = L.computeAdjust(f, decision);
    const r = L.commitPlan({ date: a.date, blocks: a.res.blocks, removeIds: a.removeIds, defer: deferOverflow ? a.defer : [], label: 'Replanned today' });
    return { scheduled: a.res.blocks.filter((b) => b.kind === 'task').map((b) => `${b.start} ${b.title}`), movedToTomorrow: a.defer.map((d) => d.title), ...r };
  };

  /* ---------------- task editor ---------------- */
  L.openTask = function (task, defaults = {}) {
    const isNew = !task;
    const t = task ? { ...task } : { title: '', date: defaults.date || today(), start: defaults.start || '', end: defaults.end || '', category: defaults.category || 'Other', priority: 'medium', kind: 'task', notes: '', goalId: defaults.goalId || '', done: false };
    const dur = t.start && t.end ? toMin(t.end) - toMin(t.start) : +t.minutes || 30;
    L.modal({
      title: isNew ? 'New task' : 'Edit task',
      body: `<form class="form" id="tf">
        <label class="f">Task<input type="text" id="tTitle" value="${esc(t.title)}" required autocomplete="off" placeholder="e.g. Further maths past paper" autofocus></label>
        <div class="three">
          <label class="f">Date<input type="date" id="tDate" value="${esc(t.date)}"></label>
          <label class="f">Start<input type="time" id="tStart" value="${esc(t.start || '')}" step="300"></label>
          <label class="f">Minutes<input type="number" id="tMin" value="${dur}" min="5" max="720" step="5" inputmode="numeric"></label>
        </div>
        <div class="three">
          <label class="f">Category<select id="tCat">${L.catOptions(t.category)}</select></label>
          <label class="f">Priority<select id="tPri">${L.prioOptions(t.priority)}</select></label>
          <label class="f">Type<select id="tKind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}"${(t.kind || 'task') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        </div>
        <label class="f">Goal<select id="tGoal">${L.goalOptions(t.goalId)}</select></label>
        <label class="f">Notes<textarea id="tNotes" rows="2" placeholder="First concrete step">${esc(t.notes || '')}</textarea></label>
        <label class="row small" style="gap:12px;cursor:pointer"><input type="checkbox" class="chk" id="tDone"${t.done ? ' checked' : ''}> Completed</label>
        <p class="tiny muted">Leave start empty to auto-place it in your next free slot, or clear it later to keep it as an “anytime” task.</p>
        <div class="row">
          ${isNew ? '' : '<button class="btn danger" type="button" id="tDel"><svg><use href="#i-trash"/></svg>Delete</button><button class="btn ghost" type="button" id="tFocus"><svg><use href="#i-timer"/></svg>Focus on this</button>'}
          <span class="grow"></span>
          <button class="btn ghost" type="button" data-close>Cancel</button>
          <button class="btn pri" type="submit">${isNew ? 'Add task' : 'Save'}</button>
        </div></form>`,
      onMount: (d, close) => {
        const f = d.querySelector('#tf');
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const title = d.querySelector('#tTitle').value.trim();
          if (!title) { d.querySelector('#tTitle').focus(); return; }
          const date = d.querySelector('#tDate').value || today();
          const start = d.querySelector('#tStart').value || '';
          const minutes = Math.max(5, +d.querySelector('#tMin').value || 30);
          const fields = { title, date, category: d.querySelector('#tCat').value, priority: d.querySelector('#tPri').value, kind: d.querySelector('#tKind').value, goalId: d.querySelector('#tGoal').value, notes: d.querySelector('#tNotes').value.trim(), done: d.querySelector('#tDone').checked, minutes };
          if (isNew) {
            Store.tx('Added task', () => L.addTaskSmart({ ...fields, start: start || null, autoSlot: !!defaults.autoSlot || !start }));
            L.toast('Added: ' + title, { undo: true });
          } else {
            const next = { ...task, ...fields, start: start || null, end: start ? fromMin(toMin(start) + minutes) : null, doneAt: fields.done && !task.done ? Date.now() : task.doneAt || null };
            Store.tx('Edited task', () => Store.put('tasks', next));
            L.toast('Saved', { undo: true });
          }
          close();
        });
        const del = d.querySelector('#tDel');
        if (del) del.onclick = () => { Store.tx('Deleted task', () => Store.remove('tasks', task.id)); close(); L.toast('Deleted: ' + task.title, { undo: true }); };
        const foc = d.querySelector('#tFocus');
        if (foc) foc.onclick = () => { close(); L.focusOn && L.focusOn(task); };
      },
    });
  };

  /* ---------------- quick add (types naturally: "gym 6pm 1h tomorrow") ---------------- */
  L.quickAdd = function () {
    L.modal({
      title: 'Quick add',
      body: `<form class="form" id="qf">
        <label class="f">What needs doing?<input type="text" id="qText" autocomplete="off" placeholder="e.g. 45 min English essay tomorrow at 5pm" autofocus></label>
        <div class="note" id="qPrev">Type naturally — time, length and day are picked up automatically.</div>
        <div class="row"><button class="btn ghost" type="button" id="qMore">More options…</button><span class="grow"></span><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="submit">Add</button></div>
      </form>`,
      onMount: (d, close) => {
        const inp = d.querySelector('#qText'), prev = d.querySelector('#qPrev');
        const parse = () => { const p = L.parseNL(inp.value || ''); return p.tasks[0] ? { ...p.tasks[0], title: p.tasks[0].title } : null; };
        inp.addEventListener('input', () => {
          const t = parse();
          prev.innerHTML = t ? `<b>${esc(t.title)}</b> · ${esc(fmtDay(t.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${t.fixedStart ? esc(t.fixedStart) : 'next free slot'} · ${fmtDur(t.minutes)} · <span class="dot" style="background:${catColor(t.category)}"></span> ${esc(t.category)}` : 'Type naturally — time, length and day are picked up automatically.';
        });
        d.querySelector('#qMore').onclick = () => { const t = parse(); close(); L.openTask(null, t ? { date: t.date, start: t.fixedStart || '', category: t.category } : {}); setTimeout(() => { const ti = $('#tTitle'); if (ti && t) { ti.value = t.title; $('#tMin').value = t.minutes; } }, 30); };
        d.querySelector('#qf').addEventListener('submit', (e) => {
          e.preventDefault();
          const raw = inp.value.trim(); if (!raw) return;
          const t = parse() || { title: raw, minutes: 30, category: 'Other', priority: 'medium', date: today() };
          let made;
          Store.tx('Added task', () => { made = L.addTaskSmart({ title: t.title || raw, date: t.date, start: t.fixedStart, minutes: t.minutes, category: t.category, priority: t.priority, kind: /appointment|meeting|doctor|dentist/i.test(raw) ? 'event' : 'task', fixed: !!t.fixedStart }); });
          L.toast(`Added “${made.title}” ${made.start ? 'at ' + made.start : 'as an anytime task'}${made.date !== today() ? ' on ' + fmtDay(made.date, { weekday: 'short', day: 'numeric', month: 'short' }) : ''}`, { undo: true });
          close();
        });
      },
    });
  };

  /* ---------------- Apple Reminders / calendar sheet ---------------- */
  L.openReminders = function (tasks, o = {}) {
    const s = L.settings();
    const nowM = nowMin();
    const list = tasks.filter((t) => t.title).sort((a, b) => (a.date + (a.start || '99')).localeCompare(b.date + (b.start || '99')));
    const pre = (t) => !t.done && (L.isWork(t) || t.kind === 'event') && !(t.date === today() && t.start && toMin(t.start) < nowM - 5);
    L.modal({
      title: 'Send to Apple Reminders', wide: true,
      body: `<p class="ink2 small">Apple doesn’t let websites write to Reminders directly, so this uses a one-time iOS Shortcut that creates real reminders (title, date, due time, notes) on your iPhone. Nothing is sent until you run the shortcut.</p>
        <div class="tlist" id="rmList" style="max-height:34vh;overflow:auto">${list.map((t, i) => `<label class="trow" style="cursor:pointer"><input type="checkbox" class="chk" data-i="${i}"${pre(t) ? ' checked' : ''}><span class="ti">${esc(t.title)}<small>${esc(fmtDay(t.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${t.start ? esc(t.start) + (t.end ? '–' + esc(t.end) : '') : 'no time'} · ${esc(t.kind && t.kind !== 'task' ? KINDS[t.kind] : t.category || '')}</small></span></label>`).join('') || '<div class="empty">No tasks to send.</div>'}</div>
        <div class="grid g2">
          <button class="btn pri" type="button" id="rmCopy"><svg><use href="#i-copy"/></svg>1 · Copy reminders</button>
          <a class="btn" id="rmRun" href="#" target="_blank" rel="noopener"><svg><use href="#i-bell"/></svg>2 · Run “${esc(s.shortcutName)}”</a>
        </div>
        <p class="tiny muted" id="rmCount"></p>
        <div class="row"><button class="btn sm" type="button" id="rmIcs"><svg><use href="#i-cal"/></svg>Download calendar file (.ics) with alerts</button><button class="btn sm ghost" type="button" id="rmPlain"><svg><use href="#i-copy"/></svg>Copy as plain list</button></div>
        <p class="tiny muted">If tapping step 2 does nothing (some views block app links), open the Shortcuts app and run “${esc(s.shortcutName)}” yourself — it reads the copied text from your clipboard.</p>
        <details><summary>One-time setup: build the shortcut (about 3 minutes)</summary>${L.shortcutSteps()}</details>
        <details><summary>Preview what gets sent</summary><pre class="payload" id="rmPay"></pre></details>`,
      onMount: (d) => {
        const chosen = () => $$('#rmList input', d).filter((c) => c.checked).map((c) => list[+c.dataset.i]);
        const refresh = () => { const c = chosen(); const pay = L.remindersPayload(c); d.querySelector('#rmPay').textContent = pay || '(nothing selected)'; d.querySelector('#rmRun').href = L.shortcutURL(s.shortcutName, pay); d.querySelector('#rmCount').textContent = `${c.length} reminder${c.length === 1 ? '' : 's'} selected.`; };
        d.querySelector('#rmList').addEventListener('change', refresh);
        refresh();
        d.querySelector('#rmCopy').onclick = () => { const c = chosen(); if (!c.length) return L.toast('Select at least one task'); L.copy(L.remindersPayload(c), `Copied ${c.length} reminders — now run the shortcut`); };
        d.querySelector('#rmRun').addEventListener('click', () => { const c = chosen(); if (c.length) navigator.clipboard?.writeText(L.remindersPayload(c)).catch(() => {}); });
        d.querySelector('#rmPlain').onclick = () => L.copy(L.plainList(chosen()), 'Copied task list');
        d.querySelector('#rmIcs').onclick = () => { const c = chosen().filter((t) => t.start); if (!c.length) return L.toast('Only tasks with a time can go in a calendar file'); L.download(`life-os-${c[0].date}.ics`, L.toICS(c, s.reminderAlert)); };
      },
    });
  };
  L.shortcutSteps = () => { const s = L.settings(); return `<ol class="steps">
    <li>Open the <b>Shortcuts</b> app → tap <b>+</b> → name it exactly <span class="kbd">${esc(s.shortcutName)}</span> (change the name in Settings if you prefer another).</li>
    <li>Tap the <b>ⓘ / settings</b> of the shortcut → turn on <b>Show in Share Sheet</b> → set it to receive <b>Text</b>, and under <i>If there’s no input</i> choose <b>Get Clipboard</b>.</li>
    <li>Add action <b>Split Text</b>: split <i>Shortcut Input</i> by <b>New Lines</b>.</li>
    <li>Add <b>Repeat with Each</b> item in <i>Split Text</i>.</li>
    <li>Inside the repeat, add <b>Split Text</b>: split <i>Repeat Item</i> by <b>Custom</b> → type <span class="kbd">|</span>.</li>
    <li>Add <b>Get Item from List</b> → <b>First Item</b> of that split → then <b>Set Variable</b> named <span class="kbd">Title</span>.</li>
    <li>Add <b>Get Item from List</b> → <b>Item At Index</b> <span class="kbd">2</span> → then <b>Get Dates from Input</b> → <b>Set Variable</b> <span class="kbd">Due</span>.</li>
    <li>Add <b>Get Item from List</b> → <b>Item At Index</b> <span class="kbd">3</span> → <b>Set Variable</b> <span class="kbd">Notes</span>.</li>
    <li>Add <b>Add New Reminder</b>: text = <i>Title</i>, list = your list, tap the arrow → turn on <b>Alert</b> → <b>On Date</b> = <i>Due</i>; <b>Notes</b> = <i>Notes</i>.</li>
    <li>After <b>End Repeat</b>, optionally add <b>Show Notification</b> “Reminders added”. Tap <b>Done</b>.</li>
    <li>Test it: copy reminders here, then run the shortcut once. iOS asks permission to access Reminders the first time — allow it.</li>
  </ol><p class="tiny muted" style="margin-top:10px">Each line sent looks like <span class="kbd">Title|December 17, 2026 at 4:00 PM|Notes</span>. The shortcut splits lines, then splits each line on “|”.</p>`; };
})();
