/* Life OS — AI Daily Planner & assistant. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, today, addDays, toMin, fromMin, nowMin, fmtDay, fmtDur, catColor, Store, uid } = L;

  const MODES = {
    plan: { label: 'Plan my day', btn: 'Generate my day', ph: 'Plan my day. I need to work on my YouTube channel for 2 hours, spend an hour learning a new skill, exercise, complete my assignments, and I have an appointment at 4pm.', chips: ['Revise further maths 1h, history essay 45 min, gym 1h, edit TikTok 30 min', 'Light day: 2h deep work on content, gym, early night', 'Exam week: 3 revision blocks, past paper, walk, sleep by 10:30'] },
    adjust: { label: 'Adjust my day', btn: 'Rebuild the rest of today', ph: 'I’ve wasted the morning. It’s now 12pm. Reorganise my entire day.', chips: ['I lost the morning, it’s 12pm — rebuild the rest', 'I’m tired, make the evening lighter', 'Something came up 3–5pm, move everything around it'] },
    add: { label: 'Add tasks', btn: 'Add to schedule', ph: 'Add 45 minutes of studying tomorrow.', chips: ['Add 45 minutes of studying tomorrow', 'Gym at 6pm for an hour on Friday', 'Backtest XAUUSD strategy 30 min tonight'] },
    end: { label: 'End my day', btn: 'Review today', ph: 'Anything to add about today? (optional)', chips: [] },
    ask: { label: 'Ask', btn: 'Send', ph: 'Ask anything about your schedule, goals or progress…', chips: ['What should I focus on right now?', 'What are my most important tasks?', 'How productive was I this week?', 'Why am I not reaching my goals?', 'Analyse my YouTube performance', 'What should I improve tomorrow?', 'Reorganise my schedule', 'Give me a realistic plan for the rest of the week'] },
  };

  let el, ctl = null;
  const st = { mode: 'plan', date: null, answers: '', result: null, busy: false, turns: [], inclExisting: true };
  L.plannerMode = null;

  function mount(root) {
    el = root;
    el.innerHTML = `
      <div class="head"><div><h1>AI Daily Planner</h1><p class="sub">Tell it what’s on. It prioritises, estimates, adds meals and breaks, and builds a realistic timetable.</p></div><span class="pill" id="aiChip">Checking AI…</span></div>
      <div class="seg" id="pMode" role="tablist" style="margin-bottom:14px">${Object.entries(MODES).map(([k, m]) => `<button type="button" role="tab" data-mode="${k}">${esc(m.label)}</button>`).join('')}</div>
      <div class="card composer" id="pComposer">
        <div class="row" id="pDateRow"><span class="label">Plan for</span><div class="seg" id="pDate"><button type="button" data-d="0">Today</button><button type="button" data-d="1">Tomorrow</button></div><input type="date" id="pDatePick" style="width:auto;min-height:40px"></div>
        <div id="pChat" class="chat" hidden></div>
        <textarea id="pInput" aria-label="Tell the planner what you need"></textarea>
        <div class="chips" id="pChips"></div>
        <div class="row">
          <label class="row small ink2" id="pInclWrap" style="gap:10px;cursor:pointer"><input type="checkbox" class="chk" id="pIncl" checked> Include unfinished tasks already on that day</label>
          <span class="grow"></span>
          <button class="btn icon" type="button" data-mic id="pMic" hidden aria-label="Dictate"><svg><use href="#i-mic"/></svg></button>
          <button class="btn" type="button" id="pStop" hidden>Stop</button>
          <button class="btn pri" type="button" id="pGo"><svg><use href="#i-spark"/></svg><span>Generate my day</span></button>
        </div>
      </div>
      <div id="pOut" style="margin-top:16px"></div>`;

    el.querySelector('#pMode').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
    el.querySelector('#pDate').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; st.date = addDays(today(), +b.dataset.d); syncDate(); });
    el.querySelector('#pDatePick').addEventListener('change', (e) => { if (e.target.value) { st.date = e.target.value; syncDate(); } });
    el.querySelector('#pChips').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (!c) return; const ta = el.querySelector('#pInput'); ta.value = c.textContent; ta.focus(); if (st.mode === 'ask') go(); });
    el.querySelector('#pGo').addEventListener('click', go);
    el.querySelector('#pStop').addEventListener('click', () => ctl && ctl.abort());
    el.querySelector('#pMic').addEventListener('click', (e) => L.micClick(e.currentTarget, el.querySelector('#pInput')));
    el.querySelector('#pIncl').addEventListener('change', (e) => { st.inclExisting = e.target.checked; });
    el.querySelector('#pInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || (st.mode === 'ask' && !e.shiftKey))) { e.preventDefault(); go(); } });
    el.querySelector('#pInput').addEventListener('input', (e) => L.lsSet('draft:planner', e.target.value));
    el.querySelector('#pOut').addEventListener('click', onOut);
    el.querySelector('#pInput').value = L.lsGet('draft:planner') || '';
    L.onAI(aiChip);
    aiChip();
    setMode('plan');
  }

  function aiChip() {
    const c = el && el.querySelector('#aiChip'); if (!c) return;
    const s = L.AI.status;
    if (L.aiReady()) { c.className = 'pill good'; c.textContent = '● Claude connected'; }
    else if (s === 'checking') { c.className = 'pill'; c.textContent = 'Checking AI…'; }
    else { c.className = 'pill'; c.textContent = L.AI.denied ? 'AI not allowed — offline planner' : 'Offline planner (open in Claude for AI)'; c.title = 'Planning still works with the built-in parser and scheduler.'; }
  }

  function setMode(m) {
    st.mode = m;
    $$('#pMode button', el).forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
    const M = MODES[m];
    el.querySelector('#pInput').placeholder = M.ph;
    el.querySelector('#pGo span').textContent = M.btn;
    el.querySelector('#pChips').innerHTML = M.chips.map((c) => `<button type="button" class="chip">${esc(c)}</button>`).join('');
    el.querySelector('#pDateRow').hidden = m !== 'plan';
    el.querySelector('#pInclWrap').style.visibility = m === 'plan' ? 'visible' : 'hidden';
    el.querySelector('#pChat').hidden = m !== 'ask';
    el.querySelector('#pInput').style.minHeight = m === 'ask' ? '60px' : '';
    if (m === 'ask') renderChat();
    if (!st.result || st.result.mode !== m) el.querySelector('#pOut').innerHTML = m === 'ask' ? '' : intro(m);
    else renderResult();
    if (!st.date) st.date = new Date().getHours() >= 20 ? addDays(today(), 1) : today();
    syncDate();
  }
  function intro(m) {
    if (m === 'end') {
      const d = today(); const w = L.tasksOn(d).filter(L.isWork);
      return `<div class="card"><h3>Close the loop</h3><p class="ink2 small" style="margin-top:6px">Reviews what you finished (${w.filter((t) => t.done).length}/${w.length} tasks, ${fmtDur(L.focusMin(d))} focus), what slipped and why, then sets tomorrow’s Main 3 and moves unfinished work forward.</p></div>`;
    }
    return '';
  }
  function syncDate() {
    const t = today();
    $$('#pDate button', el).forEach((b) => b.classList.toggle('on', addDays(t, +b.dataset.d) === st.date));
    el.querySelector('#pDatePick').value = st.date;
  }

  function busy(on, label = 'Thinking…') {
    st.busy = on;
    el.querySelector('#pGo').disabled = on;
    el.querySelector('#pStop').hidden = !on;
    if (on && st.mode !== 'ask') el.querySelector('#pOut').innerHTML = `<div class="card"><div class="thinking">${esc(label)}</div></div>`;
  }

  async function go() {
    if (st.busy) return;
    const text = el.querySelector('#pInput').value.trim();
    if (st.mode === 'ask') return ask(text);
    if (st.mode === 'plan') return plan(text);
    if (st.mode === 'adjust') return adjust(text);
    if (st.mode === 'add') return addTasks(text);
    if (st.mode === 'end') return endDay(text);
  }

  const cleanTask = (t, date) => ({
    title: String(t.title || '').slice(0, 140).trim(),
    minutes: Math.max(5, Math.min(480, Math.round(+t.minutes || 30))),
    category: L.CATS.some((c) => c.id === t.category) ? t.category : 'Other',
    priority: L.PRIOS.includes(t.priority) ? t.priority : 'medium',
    date: /^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? t.date : date,
    fixedStart: toMin(t.fixedStart) != null ? fromMin(toMin(t.fixedStart)) : null,
    energy: t.energy === 'deep' ? 'deep' : 'light',
    preferred: ['morning', 'afternoon', 'evening'].includes(t.preferred) ? t.preferred : 'any',
    notes: String(t.notes || '').slice(0, 200),
    existingId: t.existingId && Store.get('tasks', String(t.existingId)) ? String(t.existingId) : null,
  });

  /* ---------- A. Generate my day ---------- */
  async function plan(text) {
    const date = st.date;
    const existing = L.tasksOn(date).filter((t) => L.isWork(t) && !t.done && !t.fixed);
    if (!text && !existing.length) { L.toast('Tell the planner what you need to do first'); el.querySelector('#pInput').focus(); return; }
    busy(true, L.aiReady() ? 'Claude is planning your day…' : 'Planning…');
    ctl = new AbortController();
    let ai = null, offline = false, err = null;
    if (L.aiReady()) {
      try { ai = await L.askJSON(L.planPrompt(text || 'Plan my day around what is already scheduled and my goals.', date, st.answers, st.inclExisting ? existing : []), { signal: ctl.signal }); }
      catch (e) { if (e && e.code === 'cancelled') { busy(false); el.querySelector('#pOut').innerHTML = ''; return; } err = L.aiError(e); }
    }
    if (!ai || !Array.isArray(ai.tasks)) { ai = L.parseNL(text, date); offline = true; }
    const tasks = ai.tasks.map((t) => cleanTask(t, date)).filter((t) => t.title);
    const forDay = tasks.filter((t) => t.date === date);
    const otherDays = tasks.filter((t) => t.date !== date);
    const used = new Set(forDay.map((t) => t.existingId).filter(Boolean));
    const items = forDay.concat(st.inclExisting ? existing.filter((t) => !used.has(t.id)).map((t) => ({ title: t.title, minutes: L.taskDur(t), category: t.category, priority: t.priority, energy: ['Education', 'Work', 'Content Creation'].includes(t.category) ? 'deep' : 'light', preferred: 'any', notes: t.notes, goalId: t.goalId, existingId: t.id })) : []);
    const all = L.tasksOn(date);
    const soft = all.filter((t) => !t.done && ['break', 'meal', 'routine'].includes(t.kind));
    const keep = all.filter((t) => t.start && t.end && !soft.includes(t) && (t.done || t.fixed || t.kind === 'event' || (!st.inclExisting && L.isWork(t))));
    const s = L.settings();
    const from = date === today() ? Math.max(nowMin() + 5, toMin(s.wake) ?? 420) : undefined;
    const res = L.buildSchedule({ date, items, from, keep });
    st.result = { mode: 'plan', date, ai, offline, err, res, removeIds: soft.map((t) => t.id), otherDays, deferOverflow: true, applied: false };
    st.answers = '';
    busy(false);
    renderResult();
  }

  /* ---------- B. Adjust my day ---------- */
  async function adjust(text) {
    const hint = L.parseTimeHint(text);
    const from = Math.max(hint ?? nowMin(), 0);
    const fromHM = fromMin(Math.ceil(from / 5) * 5);
    const remaining = L.tasksOn(today()).filter((t) => L.isWork(t) && !t.done && !t.fixed);
    busy(true, L.aiReady() ? 'Rebuilding the rest of your day…' : 'Rebuilding…');
    ctl = new AbortController();
    let decision = null, err = null;
    if (L.aiReady()) {
      try { decision = await L.askJSON(L.adjustPrompt(text || 'Rebuild the rest of my day.', fromHM, remaining), { signal: ctl.signal }); }
      catch (e) { if (e && e.code === 'cancelled') { busy(false); el.querySelector('#pOut').innerHTML = ''; return; } err = L.aiError(e); }
    }
    if (decision && Array.isArray(decision.add)) decision.add = decision.add.map((t) => cleanTask(t, today())).filter((t) => t.title);
    const a = L.computeAdjust(toMin(fromHM), decision);
    const msg = decision && decision.message ? String(decision.message) : remaining.length ? `The morning’s gone; the day isn’t. From ${fromHM}, here’s what still fits — highest-impact work first, with breaks, and nothing crammed past your bedtime.` : 'There’s nothing unfinished left today. Use the time well — or rest properly.';
    st.result = { mode: 'adjust', a, msg, err, offline: !decision, fromHM, applied: false, deferOverflow: true };
    busy(false);
    renderResult();
  }

  /* ---------- C. Add tasks naturally ---------- */
  async function addTasks(text) {
    if (!text) { L.toast('Type what to add, e.g. “45 minutes of studying tomorrow”'); return; }
    busy(true, 'Adding…');
    ctl = new AbortController();
    let out = null, err = null;
    if (L.aiReady()) {
      try { out = await L.askJSON(L.addPrompt(text), { signal: ctl.signal, modelTier: 'quick' }); }
      catch (e) { if (e && e.code === 'cancelled') { busy(false); el.querySelector('#pOut').innerHTML = ''; return; } err = L.aiError(e); }
    }
    let tasks = out && Array.isArray(out.tasks) ? out.tasks : L.parseNL(text).tasks;
    tasks = tasks.map((t) => cleanTask(t, today())).filter((t) => t.title);
    if (!tasks.length) { busy(false); el.querySelector('#pOut').innerHTML = `<div class="card"><p>I couldn’t find a task in that. Try “Gym 6pm for 1 hour on Friday”.</p></div>`; return; }
    const made = [];
    Store.tx('Added tasks', () => tasks.forEach((t) => made.push(L.addTaskSmart({ title: t.title, date: t.date, start: t.fixedStart, minutes: t.minutes, category: t.category, priority: t.priority, notes: t.notes, fixed: !!t.fixedStart, source: 'ai' }))));
    el.querySelector('#pInput').value = ''; L.lsSet('draft:planner', '');
    busy(false);
    st.result = { mode: 'add', made: made.map((m) => m.id), reply: out && out.reply ? String(out.reply) : '', err, offline: !out };
    renderResult();
    L.toast(`Added ${made.length} task${made.length === 1 ? '' : 's'}`, { undo: true });
  }

  /* ---------- D. End my day ---------- */
  async function endDay(extra) {
    const d = today();
    const w = L.tasksOn(d).filter(L.isWork);
    st.result = { mode: 'end', date: d, text: '', streaming: L.aiReady(), err: null, applied: false };
    renderResult();
    if (!L.aiReady()) { st.result.text = localEndDay(d); st.result.streaming = false; renderResult(); return; }
    busy(true, 'Reviewing your day…');
    renderResult();
    ctl = new AbortController();
    try {
      const r = await L.askText(L.endDayPrompt(d) + (extra ? '\nUSER NOTE: """' + extra + '"""' : ''), { signal: ctl.signal, onText: ({ text }) => { st.result.text = text; const box = el.querySelector('#endText'); if (box) box.innerHTML = L.md(text); } });
      st.result.text = r.text;
    } catch (e) { if (e && e.code !== 'cancelled') { st.result.err = L.aiError(e); st.result.text = (e && e.text) || localEndDay(d); } }
    st.result.streaming = false;
    busy(false);
    renderResult();
  }
  function localEndDay(d) {
    const w = L.tasksOn(d).filter(L.isWork);
    const done = w.filter((t) => t.done), miss = w.filter((t) => !t.done);
    const tm = miss.slice().sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority])).slice(0, 3);
    return `## What went well\n${done.length ? done.map((t) => '- ' + t.title).join('\n') : '- Nothing ticked off yet — be honest about why in your journal.'}\n\n## What slipped\n${miss.length ? miss.map((t) => '- ' + t.title + ' (' + t.priority + ')').join('\n') : '- Nothing. Good.'}\n\n## One thing to change tomorrow\n- ${L.focusMin(d) < L.settings().focusTarget / 2 ? 'Start one timed focus session before 10am.' : 'Keep the same rhythm; protect your first deep-work block.'}\n\n## Tomorrow’s Main 3\n${tm.length ? tm.map((t, i) => `${i + 1}. ${t.title}`).join('\n') : '1. \n2. \n3. '}`;
  }

  /* ---------- Ask (assistant chat with tools) ---------- */
  async function ask(text) {
    if (!text) return;
    el.querySelector('#pInput').value = ''; L.lsSet('draft:planner', '');
    st.turns.push({ role: 'user', content: text });
    if (!L.aiReady()) { st.turns.push({ role: 'assistant', content: localAnswer(text), local: true }); renderChat(); return; }
    st.turns.push({ role: 'assistant', content: '', pending: true, notes: [] });
    renderChat();
    const msg = st.turns[st.turns.length - 1];
    busy(true);
    ctl = new AbortController();
    const hist = st.turns.filter((t) => !t.pending && !t.local && t.content).slice(-12).map((t) => ({ role: t.role, content: t.content }));
    const canTools = !!(L.AI.limits && L.AI.limits.tools);
    try {
      const r = await L.AI.sample([{ role: 'user', content: L.chatPrompt() }, ...hist], {
        cache: false, signal: ctl.signal,
        tools: canTools ? L.assistantTools((n) => { msg.notes.push(n); renderChat(); }) : undefined,
        onText: ({ text: t }) => { msg.content = t; renderChat(); },
      });
      msg.content = r.text;
    } catch (e) {
      if (e && e.code === 'cancelled') msg.content = (e.text || '') + (e.text ? '\n\n(stopped)' : '(stopped)');
      else msg.content = (e && e.text ? e.text + '\n\n' : '') + '⚠ ' + L.aiError(e);
    }
    msg.pending = false;
    busy(false);
    renderChat();
  }
  function localAnswer(q) {
    const d = today(); const nm = nowMin();
    const w = L.tasksOn(d).filter(L.isWork);
    const cur = w.find((t) => !t.done && t.start && toMin(t.start) <= nm && toMin(t.end) > nm);
    const next = w.filter((t) => !t.done).sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]))[0];
    const ws = L.weekStart(d);
    return `AI chat needs Claude (open Life OS inside claude.ai). Here’s what your data says:\n\n• Right now: ${cur ? cur.title + ' (until ' + cur.end + ')' : next ? 'nothing scheduled — the most important open task is “' + next.title + '”' : 'nothing open — plan tomorrow or rest.'}\n• Today: ${w.filter((t) => t.done).length}/${w.length} tasks, ${fmtDur(L.focusMin(d))} focus, score ${L.score(d).total}.\n• This week: ${fmtDur(L.focusBetween(ws, d))} focus, average score ${L.avgScore(ws, d) ?? '—'}.`;
  }
  function renderChat() {
    const box = el.querySelector('#pChat'); if (!box || st.mode !== 'ask') return;
    if (!st.turns.length) { box.innerHTML = `<div class="muted small">Your assistant can read your schedule, focus, journal, goals and analytics — and move tasks for you. Every change it makes can be undone.</div>`; return; }
    box.innerHTML = st.turns.map((t) => t.role === 'user' ? `<div class="msg me">${esc(t.content)}</div>` : `${(t.notes || []).map((n) => `<div class="msg tool">↳ ${esc(n)}</div>`).join('')}<div class="msg md">${t.content ? L.md(t.content) : '<div class="thinking">Thinking…</div>'}</div>`).join('');
    box.scrollTop = box.scrollHeight;
  }

  /* ---------- results ---------- */
  function blockRow(b, i, removable) {
    const soft = b.kind && b.kind !== 'task' && b.kind !== 'event';
    return `<div class="blk${soft ? ' soft' : ''}" style="--cc:${soft ? 'var(--neutral)' : catColor(b.category)}"><span class="tm">${esc(b.start)}–${esc(b.end)}</span><span class="sw"></span><span class="ti">${esc(b.title)}<small>${soft ? esc(L.KINDS[b.kind]) : `${esc(b.category)} · ${esc(L.PRIO_LABEL[b.priority] || 'Medium')}${b.fixed ? ' · fixed time' : ''}${b.existingId ? ' · already on your list' : ''}`}${b.notes ? ' · ' + esc(b.notes) : ''}</small></span>${removable ? `<button class="btn ghost sm icon" type="button" data-rm="${i}" aria-label="Remove ${esc(b.title)}"><svg><use href="#i-x"/></svg></button>` : '<span></span>'}</div>`;
  }
  function overflowList(list) {
    if (!list.length) return '';
    return `<div class="note warn"><b>Didn’t fit without overloading the day:</b> ${list.map((o) => esc(o.title)).join(', ')}.<label class="row" style="gap:10px;margin-top:8px;cursor:pointer"><input type="checkbox" class="chk" id="pDefer" checked> Move ${list.length === 1 ? 'it' : 'them'} to tomorrow when I apply</label></div>`;
  }
  function renderResult() {
    const r = st.result; const box = el.querySelector('#pOut');
    if (!r || r.mode !== st.mode) return;
    const banner = r.err ? `<div class="note warn" style="margin-bottom:12px">${esc(r.err)} ${r.offline ? 'Used the built-in planner instead.' : ''}</div>` : r.offline && r.mode !== 'end' ? `<div class="note" style="margin-bottom:12px">Built with the offline planner (no AI here). It reads durations, times and days from your text; open Life OS inside Claude for full AI planning.</div>` : '';
    if (r.mode === 'plan') {
      const blocks = r.res.blocks;
      const work = blocks.filter((b) => b.kind === 'task' || b.kind === 'event');
      const pri = (r.ai.priorities || []).filter(Boolean).slice(0, 3);
      box.innerHTML = `${banner}
        ${r.ai.questions && r.ai.questions.length && !r.applied ? `<div class="qbox" style="margin-bottom:16px"><b>Quick questions — answers make the plan better</b><ul style="margin:0;padding-left:18px">${r.ai.questions.slice(0, 3).map((q) => `<li>${esc(q)}</li>`).join('')}</ul><textarea id="pAns" rows="2" placeholder="Your answers"></textarea><div class="row end"><button class="btn sm" type="button" data-a="answer">Update plan</button></div></div>` : ''}
        <div class="split">
          <div class="card">
            <div class="card-h"><h2>${esc(fmtDay(r.date, { weekday: 'long', day: 'numeric', month: 'short' }))}</h2><span class="tiny muted">${fmtDur(r.res.workMin)} of work · ${fmtDur(Math.max(0, r.res.freeMin - r.res.workMin))} kept free</span></div>
            ${r.ai.summary ? `<p class="small ink2" style="margin-bottom:12px">${esc(r.ai.summary)}</p>` : ''}
            <div class="plan">${blocks.map((b, i) => blockRow(b, i, !r.applied && (b.kind === 'task' || b.kind === 'break'))).join('') || '<div class="empty">Nothing to schedule.</div>'}</div>
            ${r.applied ? '' : overflowList(r.res.overflow)}
            ${r.otherDays.length ? `<p class="tiny muted" style="margin-top:10px">Also going on other days: ${r.otherDays.map((t) => esc(t.title) + ' (' + esc(fmtDay(t.date, { weekday: 'short' })) + ')').join(', ')}.</p>` : ''}
          </div>
          <div class="grid">
            <div class="card"><div class="card-h"><h3>Three priorities</h3>${pri.length && !r.applied ? '' : ''}</div>${pri.length ? `<ol class="prio3">${pri.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>` : '<p class="small muted">No priorities returned.</p>'}<label class="row small ink2" style="gap:10px;margin-top:12px;cursor:pointer"><input type="checkbox" class="chk" id="pSetM3" checked${r.applied ? ' disabled' : ''}> Use as ${r.date === today() ? 'today’s' : 'that day’s'} Main 3</label></div>
            <div class="card grid" style="gap:10px">
              ${r.applied ? `<div class="pill good" style="justify-self:start">✓ Added to your schedule</div><a class="btn" href="#schedule">Open schedule</a>` : `<button class="btn pri" type="button" data-a="apply"><svg><use href="#i-check"/></svg>Apply to my schedule</button><button class="btn" type="button" data-a="regen">Regenerate</button>`}
              <button class="btn" type="button" data-a="reminders"><svg><use href="#i-bell"/></svg>Send to Apple Reminders</button>
              <button class="btn ghost" type="button" data-a="copy"><svg><use href="#i-copy"/></svg>Copy all tasks</button>
              <p class="tiny muted">${work.length} tasks · meals, breaks and a wind-down are added for you. Remove anything with ✕ before applying.</p>
            </div>
          </div>
        </div>`;
    } else if (r.mode === 'adjust') {
      const blocks = r.a.res.blocks;
      box.innerHTML = `${banner}<div class="split"><div class="card"><p style="margin-bottom:14px">${esc(r.msg)}</p><div class="card-h"><h3>Rest of today from ${esc(r.fromHM)}</h3></div><div class="plan">${blocks.map((b, i) => blockRow(b, i, false)).join('') || '<div class="empty">No time left today — everything moves to tomorrow.</div>'}</div>${r.applied ? '' : overflowList(r.a.defer)}</div>
        <div class="card grid" style="gap:10px;align-self:start">${r.applied ? `<div class="pill good" style="justify-self:start">✓ Schedule updated</div><a class="btn" href="#schedule">Open schedule</a>` : `<button class="btn pri" type="button" data-a="applyAdjust"><svg><use href="#i-check"/></svg>Apply new plan</button>`}<button class="btn" type="button" data-a="reminders"><svg><use href="#i-bell"/></svg>Send to Apple Reminders</button><button class="btn ghost" type="button" data-a="copy"><svg><use href="#i-copy"/></svg>Copy all tasks</button><p class="tiny muted">Done tasks and fixed events stay put. One tap undoes the whole change.</p></div></div>`;
    } else if (r.mode === 'add') {
      const made = r.made.map((id) => Store.get('tasks', id)).filter(Boolean);
      box.innerHTML = `${banner}<div class="card"><div class="card-h"><h3>${esc(r.reply || 'Added to your schedule')}</h3><button class="btn sm" type="button" data-a="undoAdd"><svg><use href="#i-undo"/></svg>Undo</button></div><div class="tlist">${made.map((t) => `<div class="trow"><span class="dot" style="background:${catColor(t.category)}"></span><span class="ti">${esc(t.title)}<small>${esc(fmtDay(t.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${t.start ? esc(t.start) + '–' + esc(t.end) : 'anytime (no free slot found)'} · ${fmtDur(L.taskDur(t))} · ${esc(t.category)}</small></span><button class="btn ghost sm icon" type="button" data-edit="${esc(t.id)}" aria-label="Edit"><svg><use href="#i-edit"/></svg></button></div>`).join('')}</div></div>`;
    } else if (r.mode === 'end') {
      const d = r.date; const w = L.tasksOn(d).filter(L.isWork);
      const done = w.filter((t) => t.done), miss = w.filter((t) => !t.done);
      const sc = L.score(d);
      box.innerHTML = `${r.err ? `<div class="note warn" style="margin-bottom:12px">${esc(r.err)}</div>` : ''}<div class="grid g4" style="margin-bottom:16px">
          <div class="card stat"><span class="label">Score</span><span class="v num">${sc.total}</span></div>
          <div class="card stat"><span class="label">Completed</span><span class="v num">${done.length}<small>/ ${w.length}</small></span></div>
          <div class="card stat"><span class="label">Missed</span><span class="v num" style="color:${miss.length ? 'var(--bad)' : 'inherit'}">${miss.length}</span></div>
          <div class="card stat"><span class="label">Focus</span><span class="v num">${fmtDur(L.focusMin(d))}</span></div></div>
        <div class="split"><div class="card"><div class="card-h"><h3>${L.aiReady() && !r.err ? 'Claude’s review' : 'Review'}</h3></div><div class="md" id="endText">${r.text ? L.md(r.text) : '<div class="thinking">Reviewing your day…</div>'}</div></div>
        <div class="card grid" style="gap:10px;align-self:start">
          <button class="btn pri" type="button" data-a="carry"${miss.length && !r.carried ? '' : ' disabled'}>Move ${miss.length} unfinished to tomorrow</button>
          <button class="btn" type="button" data-a="m3tomorrow"${r.text && !r.streaming ? '' : ' disabled'}>Set tomorrow’s Main 3</button>
          <a class="btn" href="#journal">Write tonight’s journal</a>
          <button class="btn ghost" type="button" data-a="planTomorrow"><svg><use href="#i-spark"/></svg>Plan tomorrow now</button>
        </div></div>`;
    }
  }

  function currentBlocksAsTasks() {
    const r = st.result;
    if (r.mode === 'plan') return r.applied ? L.tasksOn(r.date) : r.res.blocks.map((b) => ({ ...b, date: r.date }));
    if (r.mode === 'adjust') return r.applied ? L.tasksOn(today()) : r.a.res.blocks.map((b) => ({ ...b, date: today() }));
    return [];
  }

  function onOut(e) {
    const rm = e.target.closest('[data-rm]');
    const r = st.result;
    if (rm && r && r.mode === 'plan') { r.res.blocks.splice(+rm.dataset.rm, 1); renderResult(); return; }
    const ed = e.target.closest('[data-edit]');
    if (ed) { const t = Store.get('tasks', ed.dataset.edit); if (t) L.openTask(t); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    const deferBox = el.querySelector('#pDefer');
    if (a === 'answer') { st.answers = el.querySelector('#pAns').value.trim(); if (st.answers) plan(el.querySelector('#pInput').value.trim()); }
    else if (a === 'regen') plan(el.querySelector('#pInput').value.trim());
    else if (a === 'apply') {
      const res = L.commitPlan({ date: r.date, blocks: r.res.blocks, removeIds: r.removeIds, defer: deferBox && deferBox.checked ? r.res.overflow : [], label: 'Applied AI plan' });
      if (r.otherDays.length) Store.tx('Added tasks', () => r.otherDays.forEach((t) => L.addTaskSmart({ title: t.title, date: t.date, start: t.fixedStart, minutes: t.minutes, category: t.category, priority: t.priority, notes: t.notes, fixed: !!t.fixedStart, source: 'ai' })));
      if (el.querySelector('#pSetM3')?.checked && (r.ai.priorities || []).length) {
        const day = L.getDay(r.date); const tasks = L.tasksOn(r.date);
        day.main3 = (r.ai.priorities || []).slice(0, 3).map((p) => { const txt = String(p).slice(0, 120); const m = tasks.find((t) => L.isWork(t) && (txt.toLowerCase().includes(t.title.toLowerCase()) || t.title.toLowerCase().includes(txt.toLowerCase()))); return { text: txt, taskId: m ? m.id : '' }; });
        while (day.main3.length < 3) day.main3.push({ text: '' });
        L.saveDay(day);
      }
      r.applied = true; el.querySelector('#pInput').value = ''; L.lsSet('draft:planner', '');
      renderResult();
      L.toast(`Schedule updated: ${res.created} added, ${res.updated} moved${res.deferred ? ', ' + res.deferred + ' to tomorrow' : ''}`, { undo: true });
    } else if (a === 'applyAdjust') {
      const res = L.commitPlan({ date: today(), blocks: r.a.res.blocks, removeIds: r.a.removeIds, defer: deferBox && deferBox.checked ? r.a.defer : [], label: 'Replanned today' });
      r.applied = true; renderResult();
      L.toast(`Day rebuilt${res.deferred ? ' · ' + res.deferred + ' moved to tomorrow' : ''}`, { undo: true });
    } else if (a === 'reminders') L.openReminders(currentBlocksAsTasks());
    else if (a === 'copy') L.copy(L.plainList(currentBlocksAsTasks()), 'Copied all tasks');
    else if (a === 'undoAdd') { const l = Store.undo(); if (l) { L.toast('Undid: ' + l); st.result = null; el.querySelector('#pOut').innerHTML = ''; } }
    else if (a === 'carry') {
      const d = r.date; const miss = L.tasksOn(d).filter((t) => L.isWork(t) && !t.done);
      L.commitPlan({ date: d, blocks: [], defer: miss.map((t) => ({ existingId: t.id })), label: 'Moved unfinished to tomorrow' });
      r.carried = true; renderResult();
      L.toast(`Moved ${miss.length} to tomorrow`, { undo: true });
    } else if (a === 'm3tomorrow') {
      const sec = (r.text.split(/##\s*Tomorrow.?s Main 3/i)[1] || '').split(/\n##/)[0];
      const items = sec.split('\n').map((x) => x.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').replace(/\*\*/g, '').trim()).filter((x) => x.length > 1).slice(0, 3);
      if (!items.length) { L.toast('No priorities found in the review'); return; }
      const tm = addDays(r.date, 1); const day = L.getDay(tm);
      day.main3 = items.map((t) => ({ text: t.slice(0, 120) })); while (day.main3.length < 3) day.main3.push({ text: '' });
      Store.tx('Set tomorrow’s Main 3', () => L.saveDay(day));
      L.toast('Tomorrow’s Main 3 set', { undo: true });
    } else if (a === 'planTomorrow') { st.date = addDays(today(), 1); setMode('plan'); el.querySelector('#pInput').focus(); }
  }

  function update(cols) {
    if (!el) return;
    if (st.mode === 'ask') renderChat();
    else if (st.result && st.result.mode === 'add') renderResult();
  }
  function show() {
    if (L.plannerMode) { const m = L.plannerMode; L.plannerMode = null; setMode(m); }
    if (L.pendingAsk) { const q = L.pendingAsk; L.pendingAsk = null; setMode('ask'); ask(q); }
  }

  L.views.planner = { mount, update, show };
})();
