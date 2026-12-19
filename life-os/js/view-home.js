/* Life OS — Home: the daily command centre. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, esc, today, addDays, toMin, nowMin, fmtDay, fmtDur, catColor, Store } = L;
  L.views = L.views || {};

  const QUOTES = [
    ['It is not that we have a short time to live, but that we waste a lot of it.', 'Seneca, On the Shortness of Life'],
    ['No man is free who is not master of himself.', 'Epictetus'],
    ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus, Discourses'],
    ['The impediment to action advances action. What stands in the way becomes the way.', 'Marcus Aurelius, Meditations'],
    ['Waste no more time arguing what a good man should be. Be one.', 'Marcus Aurelius, Meditations'],
    ['You do not rise to the level of your goals. You fall to the level of your systems.', 'James Clear, Atomic Habits'],
    ['Every action you take is a vote for the type of person you wish to become.', 'James Clear, Atomic Habits'],
    ['Clarity about what matters provides clarity about what does not.', 'Cal Newport'],
    ['If you don’t produce, you won’t thrive — no matter how skilled or talented you are.', 'Cal Newport, Deep Work'],
    ['We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Will Durant, on Aristotle'],
    ['Knowing is not enough; we must apply. Willing is not enough; we must do.', 'Johann Wolfgang von Goethe'],
    ['How we spend our days is, of course, how we spend our lives.', 'Annie Dillard, The Writing Life'],
    ['The stock market is a device for transferring money from the impatient to the patient.', 'Warren Buffett'],
    ['Risk comes from not knowing what you’re doing.', 'Warren Buffett'],
    ['Plans are worthless, but planning is everything.', 'Dwight D. Eisenhower'],
    ['Amateurs sit and wait for inspiration, the rest of us just get up and go to work.', 'Stephen King, On Writing'],
    ['Hard work beats talent when talent doesn’t work hard.', 'Tim Notke'],
    ['He who has a why to live can bear almost any how.', 'Friedrich Nietzsche'],
    ['Begin at once to live, and count each separate day as a separate life.', 'Seneca, Letters'],
    ['Well done is better than well said.', 'Benjamin Franklin'],
    ['Lost time is never found again.', 'Benjamin Franklin'],
    ['If you want to improve, be content to be thought foolish and stupid.', 'Epictetus, Enchiridion'],
    ['Difficulties strengthen the mind, as labour does the body.', 'Seneca'],
    ['Concentrate all your thoughts upon the work at hand. The sun’s rays do not burn until brought to a focus.', 'Alexander Graham Bell'],
    ['You have power over your mind — not outside events. Realise this, and you will find strength.', 'Marcus Aurelius (paraphrase)'],
  ];
  const quoteOf = (date) => { const d = L.pdate(date); const n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000) + d.getFullYear() * 7; return QUOTES[n % QUOTES.length]; };

  const ROUTINES = [
    { key: 'morning', title: 'Morning', time: '5 min', steps: [
      { k: 'open', t: 'Open the dashboard', auto: () => true },
      { k: 'goals', t: 'Review your goals', href: '#goals' },
      { k: 'tell', t: 'Tell the AI what you need to do', href: '#planner' },
      { k: 'gen', t: 'Generate your schedule', href: '#planner', auto: (d) => L.tasksOn(d).some((t) => t.source === 'ai') },
      { k: 'rem', t: 'Send tasks to Reminders', act: 'reminders' },
    ] },
    { key: 'day', title: 'During the day', time: 'ongoing', steps: [
      { k: 'follow', t: 'Follow the schedule', href: '#schedule' },
      { k: 'focus', t: 'Use the focus timer', href: '#focus', auto: (d) => L.sessionsOn(d).length > 0 },
      { k: 'tick', t: 'Tick off tasks as you go', auto: (d) => L.tasksOn(d).some((t) => t.done && L.isWork(t)) },
      { k: 'adjust', t: 'Adjust the plan if the day slips', act: 'adjust' },
    ] },
    { key: 'evening', title: 'Evening', time: '5–10 min', steps: [
      { k: 'journal', t: 'Complete your journal', href: '#journal', auto: (d) => !!Store.get('journal', d) },
      { k: 'score', t: 'Review your productivity score', act: 'score' },
      { k: 'progress', t: 'Check goal progress', href: '#goals' },
      { k: 'tomorrow', t: 'Generate tomorrow’s priorities', act: 'endday', auto: (d) => L.getDay(addDays(d, 1)).main3.some((m) => m.text) },
    ] },
  ];

  let el, curDate = null;

  function greeting() {
    const h = new Date().getHours();
    const n = L.settings().name;
    return (h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + (n ? ', ' + n : '');
  }
  function insight(d) {
    const y = addDays(d, -1);
    const yw = L.tasksOn(y).filter(L.isWork);
    const yf = L.focusMin(y);
    const tw = L.tasksOn(d).filter(L.isWork);
    if (!yw.length && !yf && !tw.length) return 'Nothing planned yet. Five minutes of planning now saves an hour of drifting later.';
    const parts = [];
    if (yw.length || yf) parts.push(`Yesterday: ${yw.filter((t) => t.done).length}/${yw.length} tasks, ${fmtDur(yf)} focused, score ${L.score(y).total}.`);
    const next = tw.find((t) => !t.done && t.start && toMin(t.end) > nowMin());
    if (next) parts.push(`Next up at ${next.start}: ${next.title}.`);
    else if (tw.length && tw.every((t) => t.done)) parts.push('Every planned task is done. Protect the evening.');
    if (yf && L.focusMin(d) < yf) parts.push(`Beat ${fmtDur(yf)} of focus today.`);
    return parts.join(' ');
  }

  function mount(root) {
    el = root;
    el.innerHTML = `
      <div class="hero">
        <div>
          <div class="date" id="hDate"></div>
          <h1 id="hGreet"></h1>
          <p class="quote" id="hQuote"></p>
          <p class="insight" id="hInsight"></p>
        </div>
        <button class="btn ghost" type="button" data-act="score" id="hRing" style="padding:0;min-height:0;border-radius:50%" aria-label="Productivity score — open breakdown"></button>
      </div>
      <div id="hSetup"></div>
      <div class="grid g4" id="hStats" style="margin-bottom:16px"></div>
      <div class="split">
        <div class="grid">
          <div class="card">
            <div class="card-h"><h2>My Main 3</h2><span class="tiny muted" id="m3Hint">The three things that make today a win</span></div>
            <div class="m3" id="m3"></div>
          </div>
          <div class="card">
            <div class="card-h"><h2>Today’s line</h2><div class="row"><a class="btn sm ghost" href="#schedule">Open schedule</a><button class="btn sm" type="button" data-act="add"><svg><use href="#i-plus"/></svg>Add</button></div></div>
            <div id="hLine"></div>
          </div>
        </div>
        <div class="grid">
          <div class="card">
            <div class="card-h"><h2>Quick actions</h2></div>
            <div class="grid g2" style="gap:8px">
              <a class="btn pri" href="#planner" data-act="plan"><svg><use href="#i-spark"/></svg>Plan my day</a>
              <button class="btn" type="button" data-act="add"><svg><use href="#i-plus"/></svg>Quick add</button>
              <a class="btn" href="#focus"><svg><use href="#i-timer"/></svg>Start focus</a>
              <button class="btn" type="button" data-act="reminders"><svg><use href="#i-bell"/></svg>Reminders</button>
            </div>
            <form class="row" id="hAsk" style="margin-top:12px;flex-wrap:nowrap"><input type="text" id="hAskIn" placeholder="Ask: what should I focus on right now?" autocomplete="off"><button class="btn icon" type="submit" aria-label="Ask the assistant"><svg><use href="#i-send"/></svg></button></form>
          </div>
          <div class="card"><div class="card-h"><h2>Daily routines</h2><span class="tiny muted">Make the system a habit</span></div><div class="grid" id="hRoutines" style="gap:18px"></div></div>
        </div>
      </div>`;

    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (a.getAttribute('href') === '#') e.preventDefault();
      if (act === 'score') { e.preventDefault(); L.scoreModal(today()); }
      else if (act === 'add') L.quickAdd();
      else if (act === 'plan') { L.plannerMode = 'plan'; }
      else if (act === 'reminders') L.openReminders(L.tasksOn(today()).concat(L.tasksOn(addDays(today(), 1)).filter((t) => t.start)));
      else if (act === 'adjust') { e.preventDefault(); L.plannerMode = 'adjust'; location.hash = 'planner'; }
      else if (act === 'endday') { e.preventDefault(); L.plannerMode = 'end'; location.hash = 'planner'; }
      else if (act === 'tick') { L.toggleTask(a.dataset.id); }
      else if (act === 'open') { const t = Store.get('tasks', a.dataset.id); if (t) L.openTask(t); }
      else if (act === 'setup') { location.hash = 'prefs'; }
      else if (act === 'dismissSetup') { L.setSettings({ setupDone: true }); }
    });
    el.addEventListener('change', (e) => {
      const r = e.target.closest('[data-rt]');
      if (r) { const d = today(); const day = L.getDay(d); day.routines = { ...(day.routines || {}), [r.dataset.rt]: e.target.checked }; L.saveDay(day); return; }
      const m = e.target.closest('[data-m3]');
      if (m) {
        const i = +m.dataset.m3; const d = today(); const day = L.getDay(d);
        while (day.main3.length < 3) day.main3.push({ text: '' });
        if (e.target.type === 'checkbox') {
          day.main3[i].done = e.target.checked;
          const tid = day.main3[i].taskId; const t = tid && Store.get('tasks', tid);
          Store.tx('Main 3', () => { L.saveDay(day); if (t && t.done !== e.target.checked) Store.put('tasks', { ...t, done: e.target.checked, doneAt: e.target.checked ? Date.now() : null }); });
        } else {
          const txt = e.target.value.trim();
          const match = L.tasksOn(d).find((t) => L.isWork(t) && t.title.toLowerCase() === txt.toLowerCase());
          day.main3[i] = { ...day.main3[i], text: txt, taskId: match ? match.id : day.main3[i].taskId && txt ? day.main3[i].taskId : '' };
          L.saveDay(day);
        }
      }
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-m3] input[type=text]')) { e.preventDefault(); e.target.blur(); } });
    el.querySelector('#hAsk').addEventListener('submit', (e) => { e.preventDefault(); const q = el.querySelector('#hAskIn').value.trim(); if (!q) return; el.querySelector('#hAskIn').value = ''; L.plannerMode = 'ask'; L.pendingAsk = q; location.hash = 'planner'; });
  }

  function renderMain3(d, force) {
    const box = el.querySelector('#m3');
    if (!force && box.contains(document.activeElement)) { // keep typing undisturbed; just sync ticks
      L.getDay(d).main3.forEach((m, i) => { const c = box.querySelector(`[data-m3="${i}"] input[type=checkbox]`); if (c) c.checked = L.main3Done(m); });
      return;
    }
    const day = L.getDay(d);
    while (day.main3.length < 3) day.main3.push({ text: '' });
    box.innerHTML = day.main3.slice(0, 3).map((m, i) => {
      const done = L.main3Done(m);
      const linked = m.taskId && Store.get('tasks', m.taskId);
      return `<div class="it${done ? ' done' : ''}" data-m3="${i}"><span class="n">${i + 1}</span><input type="text" value="${esc(m.text || '')}" placeholder="${['Most important thing today', 'Second priority', 'Third priority'][i]}" aria-label="Priority ${i + 1}" maxlength="120">${linked ? `<span class="pill" title="Linked to a scheduled task">${esc(linked.start || 'anytime')}</span>` : ''}<label class="chkwrap" style="margin:0"><input type="checkbox" class="chk"${done ? ' checked' : ''} aria-label="Priority ${i + 1} done"${m.text ? '' : ' disabled'}></label></div>`;
    }).join('');
  }

  function renderLine(d) {
    const box = el.querySelector('#hLine');
    const items = L.tasksOn(d).concat(L.recurringOn(d)).filter((t) => t.start).sort((a, b) => toMin(a.start) - toMin(b.start));
    const anytime = L.tasksOn(d).filter((t) => !t.start);
    if (!items.length && !anytime.length) { box.innerHTML = `<div class="empty"><b>No plan for today yet</b>Tell the AI planner what you need to do and it builds a realistic timetable.<div style="margin-top:12px"><a class="btn pri sm" href="#planner" data-act="plan"><svg><use href="#i-spark"/></svg>Plan my day</a></div></div>`; return; }
    const nm = nowMin();
    const cur = items.find((t) => toMin(t.start) <= nm && toMin(t.end) > nm);
    box.innerHTML = `<div class="metro">${items.map((t) => {
      const soft = t.kind && t.kind !== 'task' && t.kind !== 'event';
      const cls = ['stn', t.done ? 'done' : '', L.isMissed(t) ? 'missed' : '', t === cur ? 'now' : '', soft ? 'soft' : ''].join(' ');
      const col = soft ? 'var(--neutral)' : catColor(t.category);
      const tick = !t.recurring && !soft ? `<label class="chkwrap"><input type="checkbox" class="chk" data-act="tick" data-id="${esc(t.id)}"${t.done ? ' checked' : ''} aria-label="Done: ${esc(t.title)}"></label>` : '<span></span>';
      return `<div class="${cls}" style="--cc:${col}"><span class="t">${esc(t.start)}</span><span class="ln"><b></b></span><span class="tt"${t.recurring ? '' : ` data-act="open" data-id="${esc(t.id)}" style="cursor:pointer"`}>${esc(t.title)}<small>${esc(t.start)}–${esc(t.end)} · ${esc(t.recurring ? 'Recurring' : soft ? L.KINDS[t.kind] : t.category)}${t.priority === 'high' && !soft ? ' · High priority' : ''}</small></span>${tick}</div>`;
    }).join('')}</div>${anytime.length ? `<div class="sep"></div><div class="label" style="margin-bottom:8px">Anytime today</div><div class="tlist">${anytime.map((t) => `<div class="trow${t.done ? ' done' : ''}"><span class="dot" style="background:${catColor(t.category)}"></span><span class="ti" data-act="open" data-id="${esc(t.id)}" style="cursor:pointer">${esc(t.title)}<small>${fmtDur(L.taskDur(t))} · ${esc(t.category)}</small></span><label class="chkwrap"><input type="checkbox" class="chk" data-act="tick" data-id="${esc(t.id)}"${t.done ? ' checked' : ''} aria-label="Done"></label></div>`).join('')}</div>` : ''}`;
  }

  function update() {
    if (!el) return;
    const d = today();
    const s = L.settings();
    const newDay = curDate !== d;
    curDate = d;
    el.querySelector('#hDate').textContent = fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    el.querySelector('#hGreet').textContent = greeting();
    const q = quoteOf(d);
    el.querySelector('#hQuote').innerHTML = `“${esc(q[0])}”<cite>— ${esc(q[1])}</cite>`;
    el.querySelector('#hInsight').textContent = insight(d);
    const sc = L.score(d);
    el.querySelector('#hRing').innerHTML = L.ring(sc.total, 132, 11, `<div class="big num">${sc.total}</div><div class="tiny muted" style="margin-top:4px">score today</div>`);

    el.querySelector('#hSetup').innerHTML = s.setupDone ? '' : `<div class="card setup" style="margin-bottom:16px"><div class="row"><div class="grow"><h3>Set up Life OS in 2 minutes</h3><p class="small ink2" style="margin-top:4px">Add your name, wake/sleep times and school hours so the AI plans around your real day.</p></div><button class="btn pri sm" type="button" data-act="setup">Set up</button><button class="btn ghost sm" type="button" data-act="dismissSetup">Hide</button></div></div>`;

    const work = L.tasksOn(d).filter(L.isWork);
    const done = work.filter((t) => t.done).length;
    const fm = L.focusMin(d);
    const st = L.streak();
    const m3 = L.getDay(d).main3.filter((m) => m.text);
    const m3d = m3.filter(L.main3Done).length;
    const goalPct = Math.round(((m3d / 3) + Math.min(fm / s.focusTarget, 1) + (work.length ? done / work.length : 0)) / 3 * 100);
    el.querySelector('#hStats').innerHTML = `
      <div class="card stat"><span class="label">Tasks</span><span class="v num">${done}<small>/ ${work.length} done</small></span><div class="bar"><i style="width:${work.length ? (done / work.length) * 100 : 0}%"></i></div><span class="tiny muted">${work.length - done} remaining${work.filter((t) => L.isMissed(t)).length ? ` · <span style="color:var(--bad)">${work.filter((t) => L.isMissed(t)).length} missed</span>` : ''}</span></div>
      <div class="card stat"><span class="label">Focus today</span><span class="v num">${fmtDur(fm)}<small>/ ${fmtDur(s.focusTarget)}</small></span><div class="bar"><i style="width:${Math.min(100, (fm / s.focusTarget) * 100)}%"></i></div><span class="tiny muted">${L.sessionsOn(d).length} session${L.sessionsOn(d).length === 1 ? '' : 's'}</span></div>
      <div class="card stat"><span class="label">Streak</span><span class="v num">${st.n}<small>day${st.n === 1 ? '' : 's'}</small></span><div class="bar"><i style="width:${Math.min(100, (st.n / 30) * 100)}%"></i></div><span class="tiny muted">Days scoring ${s.streakMin}+${st.todayCounts ? ' · today counts' : ' · today not yet'}</span></div>
      <div class="card stat"><span class="label">Daily goal progress</span><span class="v num">${goalPct}%</span><div class="bar"><i style="width:${goalPct}%"></i></div><span class="tiny muted">Main 3 ${m3d}/3 · focus ${Math.round(Math.min(fm / s.focusTarget, 1) * 100)}% · tasks ${work.length ? Math.round((done / work.length) * 100) : 0}%</span></div>`;

    renderMain3(d, newDay);
    renderLine(d);

    const day = L.getDay(d);
    el.querySelector('#hRoutines').innerHTML = ROUTINES.map((r) => {
      const steps = r.steps.map((st2) => { const auto = st2.auto ? st2.auto(d) : false; const on = auto || !!(day.routines || {})[r.key + '.' + st2.k]; return { ...st2, on, auto }; });
      const n = steps.filter((x) => x.on).length;
      return `<div class="routine"><h4><span>${esc(r.title)} <span class="muted tiny">· ${esc(r.time)}</span></span><span class="tiny ${n === steps.length ? 'pill good' : 'muted'}">${n}/${steps.length}</span></h4><ul>${steps.map((x) => `<li class="${x.on ? 'done' : ''}"><label class="chkwrap"><input type="checkbox" class="chk" data-rt="${r.key}.${x.k}"${x.on ? ' checked' : ''}${x.auto ? ' disabled title="Ticked automatically from your data"' : ''} aria-label="${esc(x.t)}"></label><span>${esc(x.t)}</span>${x.href ? `<a href="${x.href}">Go</a>` : x.act ? `<a href="#" data-act="${x.act}">Go</a>` : ''}</li>`).join('')}</ul></div>`;
    }).join('');
  }

  /* score breakdown, used from several places */
  L.scoreModal = function (date) {
    const sc = L.score(date);
    const ws = L.weekStart(date);
    const wk = L.avgScore(ws, date);
    const mo = L.avgScore(date.slice(0, 8) + '01', date);
    L.modal({
      title: 'Productivity score · ' + fmtDay(date, { weekday: 'short', day: 'numeric', month: 'short' }),
      body: `<div class="row" style="gap:20px">${L.ring(sc.total, 110, 10, `<div class="big num">${sc.total}</div>`)}<div class="grid" style="gap:4px"><span class="small ink2">Week average <b class="num">${wk ?? '—'}</b></span><span class="small ink2">Month average <b class="num">${mo ?? '—'}</b></span><span class="tiny muted">Averages count days with any activity.</span></div></div>
      <div class="grid" style="gap:12px">${sc.parts.map((p) => `<div><div class="row" style="justify-content:space-between"><b class="small">${esc(p.label)}</b><span class="num small"><b>${p.pts}</b> / ${p.max}</span></div><div class="bar" style="margin:6px 0"><i style="width:${(p.pts / p.max) * 100}%"></i></div><span class="tiny muted">${esc(p.detail)}</span></div>`).join('')}</div>
      <details><summary>How the score works</summary><ul class="small ink2" style="margin:0;padding-left:18px;display:grid;gap:6px">
        <li><b>Main 3 (30)</b> — 10 points per priority completed. Always out of 3, so setting fewer doesn’t inflate it.</li>
        <li><b>Important work (25)</b> — share of planned task time completed, weighted by priority (high ×3, medium ×1.5, low ×0.5). Ten tiny low-priority tasks barely move it; one finished high-priority block does.</li>
        <li><b>Focus (25)</b> — timed focus sessions against your daily target. Only the timer counts, not planned time.</li>
        <li><b>Goal progress (10)</b> — at least one completed task or focus session linked to a goal, or a goal updated today.</li>
        <li><b>Journal (10)</b> — an evening entry with at least two real answers.</li></ul></details>`,
    });
  };

  L.views.home = { mount, update };
})();
