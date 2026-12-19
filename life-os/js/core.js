/* Life OS — core: utilities, storage (local mirror + private cloud db), settings, scoring. */
'use strict';
(function () {
  const L = (window.LOS = window.LOS || {});
  L.views = L.views || {};

  /* ---------------- utilities ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const pad = (n) => String(n).padStart(2, '0');
  const dstr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => dstr(new Date());
  const pdate = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const addDays = (s, n) => { const d = pdate(s); d.setDate(d.getDate() + n); return dstr(d); };
  const weekStart = (s) => { const d = pdate(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dstr(d); };
  const daysBetween = (a, b) => Math.round((pdate(b) - pdate(a)) / 86400000);
  const toMin = (t) => { if (!t || typeof t !== 'string' || !t.includes(':')) return null; const [h, m] = t.split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null; };
  const fromMin = (n) => { n = Math.max(0, Math.min(1439, Math.round(n))); return pad(Math.floor(n / 60)) + ':' + pad(n % 60); };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const fmtDur = (min) => { min = Math.round(min || 0); if (min < 60) return min + 'm'; const h = Math.floor(min / 60), m = min % 60; return m ? `${h}h ${m}m` : `${h}h`; };
  const fmtHours = (min) => (min / 60).toFixed(min >= 600 ? 0 : 1) + 'h';
  const fmtDay = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => pdate(s).toLocaleDateString('en-GB', o);
  const fmtNum = (n) => (n == null || n === '' || !Number.isFinite(+n) ? '—' : (+n).toLocaleString('en-GB', { maximumFractionDigits: 1 }));
  const fmtCompact = (n) => { n = +n; if (!Number.isFinite(n)) return '—'; const a = Math.abs(n); if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M'; if (a >= 1e4) return (n / 1e3).toFixed(0) + 'k'; if (a >= 1e3) return (n / 1e3).toFixed(1) + 'k'; return String(Math.round(n * 10) / 10); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + (+f(x) || 0), 0);
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const ce = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const CATS = [
    { id: 'Work', color: 'var(--c1)' },
    { id: 'Education', color: 'var(--c2)' },
    { id: 'Content Creation', color: 'var(--c3)' },
    { id: 'Fitness', color: 'var(--c4)' },
    { id: 'Personal', color: 'var(--c5)' },
    { id: 'Other', color: 'var(--c6)' },
  ];
  const catColor = (c) => (CATS.find((x) => x.id === c) || CATS[5]).color;
  const PRIOS = ['high', 'medium', 'low'];
  const PRIO_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };
  const KINDS = { task: 'Task', event: 'Fixed event', break: 'Break', meal: 'Meal', routine: 'Routine' };
  const isWork = (t) => !t.kind || t.kind === 'task';

  Object.assign(L, { $, $$, esc, uid, pad, dstr, today, pdate, addDays, weekStart, daysBetween, toMin, fromMin, nowMin, fmtDur, fmtHours, fmtDay, fmtNum, fmtCompact, clamp, sum, clone, ce, CATS, catColor, PRIOS, PRIO_LABEL, KINDS, isWork });

  /* ---------------- event bus ---------------- */
  const subs = new Set();
  let emitQueued = false;
  const changed = new Set();
  L.version = 0;
  L.onChange = (fn) => subs.add(fn);
  function emit(col) {
    changed.add(col);
    L.version++;
    if (emitQueued) return;
    emitQueued = true;
    queueMicrotask(() => {
      emitQueued = false;
      const cols = new Set(changed);
      changed.clear();
      subs.forEach((fn) => { try { fn(cols); } catch (e) { console.error(e); } });
    });
  }

  /* ---------------- storage ---------------- */
  const KEY = 'los1:';
  const COLS = ['tasks', 'sessions', 'journal', 'goals', 'videos', 'snapshots', 'days', 'reviews', 'sgoals', 'meta'];
  const lsGet = (k) => { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const lsDel = (k) => { try { localStorage.removeItem(KEY + k); } catch (e) {} };
  L.lsGet = lsGet; L.lsSet = lsSet; L.lsDel = lsDel;

  const S = {};
  COLS.forEach((c) => { S[c] = new Map(Object.entries(lsGet('c:' + c) || {})); });
  let pending = lsGet('pending') || {}; // "col/id" -> 'put' | 'del'
  const dirty = new Set();
  let flushT = null;
  function persist(col) { dirty.add(col); clearTimeout(flushT); flushT = setTimeout(flushLocal, 60); }
  function flushLocal() {
    let ok = true;
    dirty.forEach((c) => { ok = lsSet('c:' + c, Object.fromEntries(S[c])) && ok; });
    dirty.clear();
    lsSet('pending', pending);
    if (!ok && !L._warnedQuota) { L._warnedQuota = true; L.toast?.('This device’s local storage is full. Cloud sync still holds your data; export a backup in Settings.', { bad: true }); }
  }
  addEventListener('pagehide', flushLocal);

  const Cloud = (L.Cloud = { status: 'starting', detail: '', refs: {}, first: {}, chain: Promise.resolve(), inflight: {} });
  function setStatus(s, detail = '') { Cloud.status = s; Cloud.detail = detail; emit('_sync'); }

  function writeRemote(col, id) {
    const ref = Cloud.refs[col];
    if (!ref || !Cloud.first[col]) return;
    const k = col + '/' + id;
    Cloud.inflight[k] = (Cloud.inflight[k] || 0) + 1;
    Cloud.chain = Cloud.chain.then(async () => {
      const data = S[col].get(id);
      const op = pending[k];
      const run = () => (op === 'del' || !data ? ref.doc(id).delete() : ref.doc(id).set(clone(data)));
      try {
        try { await run(); }
        catch (e) {
          if (e && e.code === 'unavailable') { await new Promise((r) => setTimeout(r, 600 + Math.random() * 900)); await run(); }
          else throw e;
        }
        if (--Cloud.inflight[k] <= 0) { delete Cloud.inflight[k]; delete pending[k]; persist(col); }
      } catch (e) {
        Cloud.inflight[k]--;
        console.warn('cloud write failed', k, e);
        if (e && e.code === 'quota_exceeded') L.toast?.('Cloud storage is full — this change is saved on this device only. Delete old data or export a backup.', { bad: true });
        else if (e && (e.code === 'invalid_argument')) { setStatus('readonly', 'Your account can’t write here'); }
        else setStatus('warn', 'Some changes haven’t reached the cloud yet');
      }
    });
  }

  let recording = null;
  const Store = (L.Store = {
    COLS,
    all: (col) => Array.from(S[col].values()),
    get: (col, id) => S[col].get(id) || null,
    count: (col) => S[col].size,
    put(col, item) {
      if (!item.id) item.id = uid();
      const prev = S[col].get(item.id) || null;
      if (recording) recording.push({ col, id: item.id, before: clone(prev) });
      const next = clone({ ...item, updatedAt: Date.now(), createdAt: item.createdAt || (prev && prev.createdAt) || Date.now() });
      S[col].set(item.id, next);
      pending[col + '/' + item.id] = 'put';
      persist(col); writeRemote(col, item.id); emit(col);
      return next;
    },
    remove(col, id) {
      const prev = S[col].get(id);
      if (!prev) return;
      if (recording) recording.push({ col, id, before: clone(prev) });
      S[col].delete(id);
      pending[col + '/' + id] = 'del';
      persist(col); writeRemote(col, id); emit(col);
    },
    /** Run fn, recording every change so it can be undone as one step. */
    tx(label, fn) {
      const rec = [];
      const outer = recording;
      recording = rec;
      let result;
      try { result = fn(); } finally { recording = outer; }
      if (outer) outer.push(...rec);
      if (rec.length) L.undoStack.push({ label, rec });
      if (L.undoStack.length > 20) L.undoStack.shift();
      return result;
    },
    undo() {
      const step = L.undoStack.pop();
      if (!step) return false;
      const seen = new Set();
      for (let i = step.rec.length - 1; i >= 0; i--) {
        const { col, id, before } = step.rec[i];
        const k = col + '/' + id;
        if (seen.has(k) && i > 0) { /* earliest 'before' wins: keep walking */ }
        seen.add(k);
        if (before) { S[col].set(id, before); pending[k] = 'put'; } else { S[col].delete(id); pending[k] = 'del'; }
        persist(col); writeRemote(col, id); emit(col);
      }
      return step.label;
    },
    exportAll() { const o = { app: 'Life OS', version: 1, exportedAt: new Date().toISOString(), data: {} }; COLS.forEach((c) => { o.data[c] = Store.all(c); }); return o; },
    importAll(obj, mode = 'merge') {
      if (!obj || typeof obj !== 'object' || !obj.data) throw new Error('This file is not a Life OS backup.');
      let n = 0;
      Store.tx('Import', () => {
        if (mode === 'replace') COLS.forEach((c) => Store.all(c).forEach((it) => Store.remove(c, it.id)));
        COLS.forEach((c) => (Array.isArray(obj.data[c]) ? obj.data[c] : []).forEach((it) => { if (it && it.id && /^[A-Za-z0-9_\-.~:@+]+$/.test(it.id)) { Store.put(c, it); n++; } }));
      });
      return n;
    },
    wipe() {
      COLS.forEach((c) => Store.all(c).forEach((it) => Store.remove(c, it.id)));
      L.undoStack.length = 0;
      ['timer', 'draft:journal', 'draft:planner', 'theme'].forEach(lsDel);
    },
  });
  L.undoStack = [];

  /** Connect to the private per-person cloud store, when this page runs inside Claude. */
  L.connectCloud = async function () {
    if (!window.claude || typeof window.claude.use !== 'function') { setStatus('local', 'Saved in this browser only'); return; }
    setStatus('connecting');
    const slow = setTimeout(() => { if (Cloud.status === 'connecting') setStatus('slow', 'Cloud not reachable yet — saving on this device'); }, 10000);
    let db = null, user = null, id = null;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) {}
    try { id = db && user ? await user.id() : null; } catch (e) { id = null; }
    if (!db || !id) { clearTimeout(slow); setStatus('local', 'Cloud sync unavailable here — saved in this browser only'); return; }
    let root;
    try { root = db.doc('data/users/' + id + '/profile'); } catch (e) { clearTimeout(slow); setStatus('local', 'Cloud path refused'); return; }
    let firsts = 0;
    COLS.forEach((c) => {
      const ref = root.collection(c);
      Cloud.refs[c] = ref;
      ref.onSnapshot((snap) => {
        if (snap.metadata && snap.metadata.fromCache && !Cloud.first[c]) return;
        const firstTime = !Cloud.first[c];
        const remote = new Map();
        snap.docs.forEach((d) => remote.set(d.id, { ...d.data() }));
        const push = [];
        for (const [k, op] of Object.entries(pending)) {
          const slash = k.indexOf('/');
          if (k.slice(0, slash) !== c) continue;
          const pid = k.slice(slash + 1);
          if (op === 'del') remote.delete(pid);
          else { const loc = S[c].get(pid); if (loc) remote.set(pid, loc); else delete pending[k]; }
          if (firstTime) push.push(pid);
        }
        S[c] = remote;
        Cloud.first[c] = true;
        persist(c);
        push.forEach((pid) => writeRemote(c, pid));
        emit(c);
        if (firstTime && ++firsts === COLS.length) { clearTimeout(slow); setStatus('synced', 'Synced to your private cloud store'); }
      }, (err) => { clearTimeout(slow); console.warn('db listener', c, err); setStatus('warn', err && err.code === 'revoked' ? 'Cloud connection lost — changes stay on this device' : 'Cloud sync interrupted'); });
    });
  };

  /* ---------------- settings ---------------- */
  const DEFAULTS = {
    name: '', about: '', theme: 'dark',
    wake: '07:00', sleep: '22:30',
    meals: [{ title: 'Breakfast', time: '07:30', min: 20 }, { title: 'Lunch', time: '12:30', min: 40 }, { title: 'Dinner', time: '18:30', min: 45 }],
    recurring: [], // {id,title,days:[0-6],start,end,category,on}
    peak: 'morning', focusTarget: 180, dayStart: 6, streakMin: 60,
    pomoWork: 25, pomoBreak: 5,
    shortcutName: 'Life OS Reminders', reminderAlert: 5,
    setupDone: false,
  };
  L.DEFAULTS = DEFAULTS;
  L.settings = () => ({ ...DEFAULTS, ...(S.meta.get('settings') || {}) });
  L.setSettings = (patch) => { const cur = S.meta.get('settings') || { id: 'settings' }; Store.put('meta', { ...cur, ...patch, id: 'settings' }); if (patch.theme) { lsSet('theme', patch.theme); L.applyTheme?.(); } };

  /* ---------------- indexes ---------------- */
  let idxV = -1, IDX = null;
  function idx() {
    if (idxV === L.version && IDX) return IDX;
    const tasksBy = new Map(), sessBy = new Map();
    for (const t of S.tasks.values()) { if (!t.date) continue; (tasksBy.get(t.date) || tasksBy.set(t.date, []).get(t.date)).push(t); }
    for (const s of S.sessions.values()) { (sessBy.get(s.date) || sessBy.set(s.date, []).get(s.date)).push(s); }
    tasksBy.forEach((a) => a.sort((x, y) => (toMin(x.start) ?? 9999) - (toMin(y.start) ?? 9999)));
    IDX = { tasksBy, sessBy };
    idxV = L.version;
    return IDX;
  }
  L.tasksOn = (date) => idx().tasksBy.get(date) || [];
  L.sessionsOn = (date) => idx().sessBy.get(date) || [];
  L.taskDur = (t) => { const a = toMin(t.start), b = toMin(t.end); return a != null && b != null && b > a ? b - a : (+t.minutes || 30); };
  L.focusMin = (date) => sum(L.sessionsOn(date), (s) => s.sec) / 60;
  L.focusBetween = (from, to) => { let m = 0; for (let d = from; d <= to; d = addDays(d, 1)) m += L.focusMin(d); return m; };
  L.isMissed = (t, date = t.date) => {
    if (t.done || !isWork(t) && t.kind !== 'event') return false;
    const td = today();
    if (date < td) return isWork(t);
    if (date > td) return false;
    const e = toMin(t.end);
    return isWork(t) && e != null && e < nowMin();
  };

  /* ---------------- days (Main 3, routines) ---------------- */
  L.getDay = (date) => { const d = S.days.get(date); return d ? clone(d) : { id: date, main3: [{ text: '' }, { text: '' }, { text: '' }], routines: {} }; };
  L.saveDay = (day) => Store.put('days', day);
  L.main3Done = (m) => !!(m && (m.done || (m.taskId && S.tasks.get(m.taskId)?.done)));

  /* ---------------- productivity score ---------------- */
  const PW = { high: 3, medium: 1.5, low: 0.5 };
  L.score = function (date) {
    const s = L.settings();
    const day = S.days.get(date);
    const m3 = ((day && day.main3) || []).filter((m) => m.text && m.text.trim());
    const m3done = m3.filter(L.main3Done).length;
    const p1 = Math.round((30 * Math.min(m3done, 3)) / 3);
    const work = L.tasksOn(date).filter(isWork);
    const w = (t) => (PW[t.priority] || 1.5) * Math.max(15, L.taskDur(t)) / 60;
    const tot = sum(work, w), dn = sum(work.filter((t) => t.done), w);
    const p2 = tot ? Math.round((25 * dn) / tot) : 0;
    const fm = L.focusMin(date);
    const p3 = Math.round(25 * Math.min(fm / Math.max(15, s.focusTarget), 1));
    const goalWork = work.some((t) => t.done && t.goalId) || L.sessionsOn(date).some((x) => x.goalId) || Store.all('goals').some((g) => (g.log || []).some((l) => l.date === date));
    const p4 = goalWork ? 10 : 0;
    const j = S.journal.get(date);
    const filled = j ? Object.values(j.answers || {}).filter((v) => String(v || '').trim().length > 2).length + (String(j.free || '').trim().length > 20 ? 1 : 0) : 0;
    const p5 = filled >= 2 ? 10 : 0;
    const parts = [
      { key: 'main3', label: 'Main 3 priorities', pts: p1, max: 30, detail: m3.length ? `${m3done} of 3 done` : 'Not set — set your Main 3' },
      { key: 'tasks', label: 'Important work done', pts: p2, max: 25, detail: work.length ? `${Math.round((dn / (tot || 1)) * 100)}% of priority-weighted time (${work.filter((t) => t.done).length}/${work.length} tasks)` : 'No tasks planned' },
      { key: 'focus', label: 'Focus time', pts: p3, max: 25, detail: `${fmtDur(fm)} of ${fmtDur(s.focusTarget)} target` },
      { key: 'goals', label: 'Moved a goal forward', pts: p4, max: 10, detail: goalWork ? 'Yes — goal-linked work done' : 'No goal-linked task or session yet' },
      { key: 'journal', label: 'Evening journal', pts: p5, max: 10, detail: p5 ? 'Written' : 'Not written yet' },
    ];
    return { total: sum(parts, (p) => p.pts), parts, hasData: work.length > 0 || fm > 0 || m3.length > 0 || !!j };
  };
  L.streak = function () {
    const thr = L.settings().streakMin;
    let d = today(), n = 0;
    const todayCounts = L.score(d).total >= thr;
    if (todayCounts) n++;
    d = addDays(d, -1);
    while (n < 3650 && L.score(d).total >= thr) { n++; d = addDays(d, -1); }
    return { n, todayCounts };
  };
  L.avgScore = (from, to, onlyActive = true) => {
    const arr = [];
    for (let d = from; d <= to; d = addDays(d, 1)) { const sc = L.score(d); if (!onlyActive || sc.hasData) arr.push(sc.total); }
    return arr.length ? Math.round(sum(arr) / arr.length) : null;
  };
})();
