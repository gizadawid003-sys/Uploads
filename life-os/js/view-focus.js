/* Life OS — Focus Tracker: Pomodoro, custom and open-ended deep work, distractions, analytics. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, today, addDays, dstr, toMin, fromMin, fmtDur, fmtDay, catColor, Store, uid, sum, CATS } = L;

  /* ---------------- timer engine (survives reloads via localStorage) ---------------- */
  const T = (L.timer = { s: L.lsGet('timer') });
  const save = () => (T.s ? L.lsSet('timer', T.s) : L.lsDel('timer'));
  const now = () => Date.now();
  T.elapsed = () => (T.s ? T.s.accum + (T.s.segStart ? now() - T.s.segStart : 0) : 0);
  T.breakLeft = () => (T.s && T.s.phase === 'break' ? Math.max(0, T.s.breakStart + T.s.breakMin * 60000 - now()) : 0);

  let audio = null;
  function chime() {
    try {
      if (!audio) return;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.9);
      o.start(); o.stop(audio.currentTime + 1);
    } catch (e) {}
  }
  function unlockAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume && audio.resume(); } catch (e) {} }

  T.start = function (o) {
    unlockAudio();
    const s = L.settings();
    T.s = { mode: o.mode, phase: 'work', label: o.label || 'Focus session', category: o.category || 'Other', taskId: o.taskId || '', goalId: o.goalId || '', plannedMin: o.mode === 'deep' ? 0 : o.mode === 'pomodoro' ? +s.pomoWork || 25 : Math.max(1, +o.minutes || 50), startedAt: now(), segStart: now(), accum: 0, pauses: 0, distractions: [], cycle: (o.cycle || 0) + 1 };
    save(); L.emitTimer();
  };
  T.pause = () => { if (!T.s || !T.s.segStart) return; T.s.accum += now() - T.s.segStart; T.s.segStart = null; T.s.pauses++; save(); L.emitTimer(); };
  T.resume = () => { if (!T.s || T.s.segStart || T.s.phase !== 'work') return; unlockAudio(); T.s.segStart = now(); save(); L.emitTimer(); };
  T.distract = (reason) => { if (!T.s) return; T.s.distractions.push({ at: Math.round(T.elapsed() / 60000), reason: reason || 'Other', t: now() }); save(); L.emitTimer(); };
  function record(capMs, completed) {
    const s = T.s; if (!s) return null;
    const ms = Math.min(T.elapsed(), capMs || Infinity);
    if (ms < 60000) return null;
    const st = new Date(s.startedAt);
    const sess = { id: uid(), date: dstr(st), start: L.pad(st.getHours()) + ':' + L.pad(st.getMinutes()), sec: Math.round(ms / 1000), mode: s.mode, label: s.label, category: s.category, taskId: s.taskId, goalId: s.goalId, plannedMin: s.plannedMin, pauses: s.pauses, distractions: s.distractions, completed: !!completed, source: 'timer' };
    Store.put('sessions', sess);
    return sess;
  }
  T.end = function () {
    if (!T.s) return;
    if (T.s.phase === 'break' || T.s.phase === 'ready') { T.s = null; save(); L.emitTimer(); return; }
    const mins = T.elapsed() / 60000;
    const finish = (capMs) => { const r = record(capMs, T.s.plannedMin && mins >= T.s.plannedMin); T.s = null; save(); L.emitTimer(); L.toast(r ? `Saved ${fmtDur(r.sec / 60)} of focus` : 'Under a minute — not saved'); };
    if (T.s.mode === 'deep' && mins > 180) {
      L.modal({ title: 'Long session', body: `<p class="ink2">This timer ran for ${fmtDur(mins)}. If you left it running, set how long you actually focused.</p><label class="f">Minutes focused<input type="number" id="lsMin" value="${Math.round(mins)}" min="1" max="${Math.round(mins)}"></label><div class="row end"><button class="btn pri" type="button" id="lsOk">Save</button></div>`, onMount: (d, close) => { d.querySelector('#lsOk').onclick = () => { finish((+d.querySelector('#lsMin').value || 1) * 60000); close(); }; } });
      return;
    }
    finish();
  };
  T.tick = function () {
    const s = T.s; if (!s) return;
    if (s.phase === 'work' && s.plannedMin && T.elapsed() >= s.plannedMin * 60000) {
      const r = record(s.plannedMin * 60000, true);
      chime();
      if (s.mode === 'pomodoro') {
        const set = L.settings();
        const long = s.cycle % 4 === 0;
        T.s = { ...s, phase: 'break', breakStart: now(), breakMin: long ? 15 : +set.pomoBreak || 5, segStart: null, accum: 0, distractions: [], pauses: 0 };
        L.toast(`Pomodoro done${r ? ' — ' + fmtDur(r.sec / 60) + ' saved' : ''}. ${long ? '15' : set.pomoBreak || 5}-minute break.`);
      } else { T.s = null; L.toast(`Session complete — ${r ? fmtDur(r.sec / 60) : ''} saved`); }
      save(); L.emitTimer();
    } else if (s.phase === 'break' && T.breakLeft() <= 0) {
      chime(); T.s = { ...s, phase: 'ready' }; save(); L.emitTimer();
    }
  };
  const tsubs = new Set();
  L.onTimer = (fn) => tsubs.add(fn);
  L.emitTimer = () => tsubs.forEach((fn) => { try { fn(); } catch (e) {} });
  L.focusOn = (task) => { L._focusPreset = task; location.hash = 'focus'; };

  /* ---------------- view ---------------- */
  let el, mode = 'pomodoro', range = 'daily';
  const REASONS = ['Phone', 'Social media', 'People', 'Wandering thoughts', 'Hunger/tired', 'Other'];

  function mount(root) {
    el = root;
    el.innerHTML = `
      <div class="head"><div><h1>Focus Tracker</h1><p class="sub">Only timed focus counts. See whether your concentration is actually improving.</p></div><button class="btn" type="button" data-a="manual"><svg><use href="#i-plus"/></svg>Log a past session</button></div>
      <div class="split">
        <div class="card">
          <div class="timer" id="fTimer"></div>
          <div id="fSetup" class="form"></div>
          <div class="row" id="fCtl" style="justify-content:center;margin-top:14px"></div>
          <div id="fDis" style="margin-top:14px"></div>
        </div>
        <div class="grid">
          <div class="grid g2" id="fStats"></div>
          <div class="card"><div class="card-h"><h3>Focus by category</h3><span class="tiny muted">last 30 days</span></div><div id="fCat"></div></div>
        </div>
      </div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h2>Focus hours</h2><div class="seg" id="fRange"><button type="button" data-r="daily">Daily</button><button type="button" data-r="weekly">Weekly</button><button type="button" data-r="monthly">Monthly</button></div></div><div id="fBars"></div><p class="tiny muted" id="fTrend" style="margin-top:8px"></p></div>
      <div class="grid g2" style="margin-top:16px">
        <div class="card"><div class="card-h"><h3>Average session length</h3><span class="tiny muted">by week</span></div><div id="fAvg"></div></div>
        <div class="card"><div class="card-h"><h3>Most productive days</h3><span class="tiny muted">avg focus, last 8 weeks</span></div><div id="fWd"></div></div>
      </div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h3>Recent sessions</h3></div><div id="fHist"></div></div>`;
    el.addEventListener('click', onClick);
    L.onTimer(() => { if (el && !el.hidden) { renderTimer(); renderSetup(); } });
  }

  function onClick(e) {
    const a = e.target.closest('[data-a]');
    const m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; renderSetup(); renderTimer(); return; }
    const r = e.target.closest('[data-r]'); if (r) { range = r.dataset.r; charts(); return; }
    const dr = e.target.closest('[data-reason]'); if (dr) { T.distract(dr.dataset.reason); L.toast('Logged. Back to it.'); el.querySelector('#fDis').innerHTML = ''; renderTimer(); return; }
    const del = e.target.closest('[data-del]'); if (del) { Store.tx('Deleted session', () => Store.remove('sessions', del.dataset.del)); L.toast('Session deleted', { undo: true }); return; }
    if (!a) return;
    const k = a.dataset.a;
    if (k === 'start') {
      const sel = el.querySelector('#fTask').value;
      const t = sel ? Store.get('tasks', sel) : null;
      const label = el.querySelector('#fLabel').value.trim() || (t ? t.title : 'Focus session');
      T.start({ mode, label, category: el.querySelector('#fCat2').value, taskId: t ? t.id : '', goalId: el.querySelector('#fGoal').value || (t && t.goalId) || '', minutes: +(el.querySelector('#fMin')?.value || 50) });
    } else if (k === 'pause') T.pause();
    else if (k === 'resume') T.resume();
    else if (k === 'end') T.end();
    else if (k === 'next') { const s = T.s; T.start({ mode: 'pomodoro', label: s.label, category: s.category, taskId: s.taskId, goalId: s.goalId, cycle: s.cycle }); }
    else if (k === 'skip') { T.s = { ...T.s, phase: 'ready' }; L.lsSet('timer', T.s); L.emitTimer(); }
    else if (k === 'distract') { el.querySelector('#fDis').innerHTML = `<div class="note"><b>What pulled you away?</b><div class="chips" style="margin-top:8px">${REASONS.map((x) => `<button type="button" class="chip" data-reason="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`; }
    else if (k === 'doneTask') { const s = T.s; const t = s && Store.get('tasks', s.taskId); T.end(); if (t && !t.done) L.toggleTask(t.id); }
    else if (k === 'manual') manualLog();
  }

  function renderTimer() {
    const box = el.querySelector('#fTimer'); if (!box) return;
    const s = T.s;
    let pct = 0, clock = '00:00', ph = 'Ready';
    if (s && s.phase === 'work') {
      const ms = T.elapsed();
      if (s.plannedMin) { const left = Math.max(0, s.plannedMin * 60000 - ms); pct = (ms / (s.plannedMin * 60000)) * 100; clock = fmtClock(left); }
      else { pct = ((ms / 60000) % 60) / 60 * 100; clock = fmtClock(ms); }
      ph = (s.segStart ? (s.mode === 'pomodoro' ? `Pomodoro #${s.cycle}` : s.mode === 'deep' ? 'Deep work' : 'Focusing') : 'Paused') + ' · ' + s.label;
    } else if (s && s.phase === 'break') { const left = T.breakLeft(); pct = 100 - (left / (s.breakMin * 60000)) * 100; clock = fmtClock(left); ph = 'Break — stand up, water, no phone'; }
    else if (s && s.phase === 'ready') { clock = '00:00'; ph = 'Break over'; pct = 100; }
    else { const set = L.settings(); clock = mode === 'pomodoro' ? fmtClock((+set.pomoWork || 25) * 60000) : mode === 'deep' ? '00:00' : fmtClock((+(el.querySelector('#fMin')?.value) || 50) * 60000); }
    box.className = 'timer' + (s && s.segStart ? ' run' : '');
    box.innerHTML = L.ring(pct, Math.min(300, Math.round(innerWidth * 0.72)), 12, `<div class="clock">${clock}</div><div class="ph">${esc(ph)}</div>${s && s.distractions && s.distractions.length ? `<div class="tiny muted" style="margin-top:4px">${s.distractions.length} distraction${s.distractions.length === 1 ? '' : 's'}</div>` : ''}`, s && s.phase === 'break' ? 'var(--good)' : 'var(--acc)');
    const ctl = el.querySelector('#fCtl');
    if (!s) ctl.innerHTML = `<button class="btn pri" type="button" data-a="start" style="min-width:180px"><svg><use href="#i-play"/></svg>Start focus</button>`;
    else if (s.phase === 'work') ctl.innerHTML = `${s.segStart ? '<button class="btn" type="button" data-a="pause"><svg><use href="#i-pause"/></svg>Pause</button>' : '<button class="btn pri" type="button" data-a="resume"><svg><use href="#i-play"/></svg>Resume</button>'}<button class="btn" type="button" data-a="distract"><svg><use href="#i-bolt"/></svg>Got distracted</button><button class="btn" type="button" data-a="end"><svg><use href="#i-stop"/></svg>End &amp; save</button>${s.taskId ? '<button class="btn ghost" type="button" data-a="doneTask"><svg><use href="#i-check"/></svg>Task done</button>' : ''}`;
    else if (s.phase === 'break') ctl.innerHTML = `<button class="btn" type="button" data-a="skip">Skip break</button><button class="btn ghost" type="button" data-a="end">Stop</button>`;
    else ctl.innerHTML = `<button class="btn pri" type="button" data-a="next"><svg><use href="#i-play"/></svg>Start next pomodoro</button><button class="btn ghost" type="button" data-a="end">Finish</button>`;
  }
  const fmtClock = (ms) => { const t = Math.round(ms / 1000); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ':' + L.pad(m) : L.pad(m)) + ':' + L.pad(s); };

  function renderSetup() {
    const box = el.querySelector('#fSetup');
    if (T.s) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    if (box.contains(document.activeElement)) return;
    const tasks = L.tasksOn(today()).filter((t) => L.isWork(t) && !t.done);
    const pre = L._focusPreset; L._focusPreset = null;
    box.innerHTML = `<div class="seg" style="justify-self:center"><button type="button" data-m="pomodoro" class="${mode === 'pomodoro' ? 'on' : ''}">Pomodoro ${L.settings().pomoWork}/${L.settings().pomoBreak}</button><button type="button" data-m="custom" class="${mode === 'custom' ? 'on' : ''}">Custom</button><button type="button" data-m="deep" class="${mode === 'deep' ? 'on' : ''}">Deep work ∞</button></div>
      ${mode === 'custom' ? '<label class="f">Length (minutes)<input type="number" id="fMin" value="50" min="1" max="480" step="5" inputmode="numeric"></label>' : ''}
      <label class="f">Working on<select id="fTask"><option value="">— Pick a task from today —</option>${tasks.map((t) => `<option value="${esc(t.id)}"${pre && pre.id === t.id ? ' selected' : ''}>${esc((t.start ? t.start + ' · ' : '') + t.title)}</option>`).join('')}</select></label>
      <div class="two"><label class="f">Or describe it<input type="text" id="fLabel" placeholder="e.g. History essay intro" value="${pre && !tasks.some((t) => t.id === pre.id) ? esc(pre.title) : ''}"></label><label class="f">Category<select id="fCat2">${L.catOptions(pre ? pre.category : 'Education')}</select></label></div>
      <label class="f">Goal it moves forward<select id="fGoal">${L.goalOptions(pre ? pre.goalId : '')}</select></label>`;
    box.querySelector('#fTask').addEventListener('change', (e) => { const t = Store.get('tasks', e.target.value); if (t) { box.querySelector('#fCat2').value = t.category; if (t.goalId) box.querySelector('#fGoal').value = t.goalId; } });
    const fm = box.querySelector('#fMin'); if (fm) fm.addEventListener('input', renderTimer);
  }

  function manualLog() {
    L.modal({ title: 'Log a past session', body: `<form class="form" id="mf"><p class="small ink2">For focus you did without the timer. It’s marked as manually logged.</p><div class="three"><label class="f">Date<input type="date" id="mD" value="${today()}"></label><label class="f">Start<input type="time" id="mS" value="${fromMin(Math.max(0, L.nowMin() - 60))}"></label><label class="f">Minutes<input type="number" id="mM" value="45" min="1" max="600"></label></div><label class="f">What did you work on?<input type="text" id="mL" required></label><div class="two"><label class="f">Category<select id="mC">${L.catOptions('Education')}</select></label><label class="f">Goal<select id="mG">${L.goalOptions('')}</select></label></div><div class="row end"><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="submit">Save</button></div></form>`,
      onMount: (d, close) => d.querySelector('#mf').addEventListener('submit', (e) => { e.preventDefault(); const lbl = d.querySelector('#mL').value.trim(); if (!lbl) return; Store.tx('Logged session', () => Store.put('sessions', { id: uid(), date: d.querySelector('#mD').value || today(), start: d.querySelector('#mS').value, sec: Math.max(1, +d.querySelector('#mM').value || 1) * 60, mode: 'manual', label: lbl, category: d.querySelector('#mC').value, goalId: d.querySelector('#mG').value, distractions: [], pauses: 0, completed: true, source: 'manual' })); close(); L.toast('Session logged', { undo: true }); }) });
  }

  function stats() {
    const d = today();
    const ws = L.weekStart(d), ms = d.slice(0, 8) + '01';
    const recent = Store.all('sessions').filter((s) => s.date >= addDays(d, -29));
    const avg = recent.length ? sum(recent, (s) => s.sec) / recent.length / 60 : 0;
    const prevAvgArr = Store.all('sessions').filter((s) => s.date >= addDays(d, -59) && s.date < addDays(d, -29));
    const prevAvg = prevAvgArr.length ? sum(prevAvgArr, (s) => s.sec) / prevAvgArr.length / 60 : 0;
    const dis = sum(recent, (s) => (s.distractions || []).length);
    const hrs = sum(recent, (s) => s.sec) / 3600;
    const lastWeek = L.focusBetween(addDays(ws, -7), addDays(d, -7));
    const thisWeek = L.focusBetween(ws, d);
    const tile = (label, v, sub) => `<div class="card stat tight"><span class="label">${label}</span><span class="v num">${v}</span><span class="tiny muted">${sub}</span></div>`;
    el.querySelector('#fStats').innerHTML =
      tile('Today', fmtDur(L.focusMin(d)), `${L.sessionsOn(d).length} sessions · target ${fmtDur(L.settings().focusTarget)}`) +
      tile('This week', fmtDur(thisWeek), lastWeek ? `${thisWeek >= lastWeek ? '▲' : '▼'} vs ${fmtDur(lastWeek)} same point last week` : 'No data last week') +
      tile('This month', fmtDur(L.focusBetween(ms, d)), fmtDay(d, { month: 'long' })) +
      tile('Avg session', fmtDur(avg), prevAvg ? `${avg >= prevAvg ? '▲' : '▼'} from ${fmtDur(prevAvg)} the 30 days before` : 'last 30 days') +
      tile('Distractions', hrs ? (dis / hrs).toFixed(1) + '/h' : '—', `${dis} logged in 30 days`) +
      tile('Completion', recent.filter((s) => s.plannedMin).length ? Math.round((recent.filter((s) => s.plannedMin && s.completed).length / recent.filter((s) => s.plannedMin).length) * 100) + '%' : '—', 'timed sessions finished');
    const byCat = {}; recent.forEach((s) => (byCat[s.category || 'Other'] = (byCat[s.category || 'Other'] || 0) + s.sec / 60));
    L.hBars(el.querySelector('#fCat'), CATS.map((c) => ({ label: c.id, value: Math.round(byCat[c.id] || 0), color: c.color })).filter((x) => x.value).sort((a, b) => b.value - a.value), { fmt: fmtDur, empty: 'Start a session to see where your focus goes.' });
  }

  function charts() {
    $$('#fRange button', el).forEach((b) => b.classList.toggle('on', b.dataset.r === range));
    const d = today();
    let data = [];
    if (range === 'daily') for (let i = 13; i >= 0; i--) { const x = addDays(d, -i); data.push({ label: fmtDay(x, { weekday: 'narrow' }), tip: fmtDay(x, { weekday: 'short', day: 'numeric', month: 'short' }), value: L.focusMin(x), hl: i === 0 }); }
    else if (range === 'weekly') for (let i = 11; i >= 0; i--) { const ws = addDays(L.weekStart(d), -7 * i); const we = addDays(ws, 6); data.push({ label: fmtDay(ws, { day: 'numeric', month: 'short' }), tip: 'Week of ' + fmtDay(ws, { day: 'numeric', month: 'short' }), value: L.focusBetween(ws, we < d ? we : d), hl: i === 0 }); }
    else for (let i = 11; i >= 0; i--) { const dt = L.pdate(d); dt.setDate(1); dt.setMonth(dt.getMonth() - i); const m0 = dstr(dt); const dt2 = new Date(dt.getFullYear(), dt.getMonth() + 1, 0); const m1 = dstr(dt2); data.push({ label: dt.toLocaleDateString('en-GB', { month: 'short' }), tip: dt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), value: L.focusBetween(m0, m1 < d ? m1 : d), hl: i === 0 }); }
    L.barChart(el.querySelector('#fBars'), data, { fmt: (v) => (v >= 60 ? (v / 60).toFixed(1) + 'h' : Math.round(v) + 'm'), aria: 'Focus time ' + range });
    const half = Math.floor(data.length / 2);
    const a = sum(data.slice(0, half), (x) => x.value), b = sum(data.slice(half), (x) => x.value);
    el.querySelector('#fTrend').textContent = a || b ? (b > a ? `Trending up: ${fmtDur(b)} in the recent half vs ${fmtDur(a)} before.` : b < a ? `Trending down: ${fmtDur(b)} in the recent half vs ${fmtDur(a)} before. Book a focus block before anything else tomorrow.` : 'Flat.') : 'No focus sessions yet — start one above.';

    const wk = []; for (let i = 7; i >= 0; i--) { const ws = addDays(L.weekStart(d), -7 * i); const we = addDays(ws, 6); const ss = Store.all('sessions').filter((s) => s.date >= ws && s.date <= we); wk.push({ label: fmtDay(ws, { day: 'numeric', month: 'short' }), tip: 'Week of ' + fmtDay(ws, { day: 'numeric', month: 'short' }), value: ss.length ? sum(ss, (s) => s.sec) / ss.length / 60 : 0 }); }
    if (wk.some((w) => w.value)) L.lineChart(el.querySelector('#fAvg'), wk, { fmt: (v) => Math.round(v) + 'm', fmtFull: (v) => fmtDur(v), aria: 'Average session length by week' });
    else el.querySelector('#fAvg').innerHTML = '<div class="empty">Appears after your first sessions.</div>';

    const wdTot = Array(7).fill(0), wdN = Array(7).fill(0);
    for (let i = 0; i < 56; i++) { const x = addDays(d, -i); const w = (L.pdate(x).getDay() + 6) % 7; wdTot[w] += L.focusMin(x); wdN[w]++; }
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const wdData = names.map((n, i) => ({ label: n, value: wdN[i] ? wdTot[i] / wdN[i] : 0 }));
    const best = Math.max(...wdData.map((x) => x.value));
    wdData.forEach((x) => (x.hl = best > 0 && x.value === best));
    L.barChart(el.querySelector('#fWd'), wdData, { fmt: (v) => fmtDur(v), dimOthers: best > 0, aria: 'Average focus by weekday' });

    const hist = Store.all('sessions').sort((x, y) => (y.date + y.start).localeCompare(x.date + x.start)).slice(0, 20);
    el.querySelector('#fHist').innerHTML = hist.length ? `<div class="scroll"><table class="stack"><thead><tr><th>When</th><th>Working on</th><th>Mode</th><th class="n">Length</th><th class="n">Distractions</th><th></th></tr></thead><tbody>${hist.map((s) => `<tr><td>${esc(fmtDay(s.date, { weekday: 'short', day: 'numeric', month: 'short' }))} ${esc(s.start || '')}</td><td><span class="dot" style="background:${catColor(s.category)}"></span> ${esc(s.label)}</td><td>${esc(s.mode === 'manual' ? 'Logged manually' : s.mode === 'deep' ? 'Deep work' : s.mode === 'pomodoro' ? 'Pomodoro' : 'Custom')}${s.completed ? '' : s.plannedMin ? ' · ended early' : ''}</td><td class="n">${fmtDur(s.sec / 60)}</td><td class="n">${(s.distractions || []).length}</td><td class="n"><button class="btn ghost sm icon" type="button" data-del="${esc(s.id)}" aria-label="Delete session"><svg><use href="#i-trash"/></svg></button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No sessions yet.</div>';
  }

  function update() { if (!el) return; renderTimer(); renderSetup(); stats(); charts(); }
  L.views.focus = { mount, update, show: update, tick: () => { if (el && !el.hidden && T.s) renderTimer(); } };
})();
