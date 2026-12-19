/* Life OS — AI layer. Uses Claude through the artifact's `sample` capability (the viewer's own
   Claude account, no API key). Every feature has an offline fallback so nothing dead-ends. */
'use strict';
(function () {
  const L = window.LOS;
  const { today, addDays, fmtDay, fmtDur, toMin, nowMin, fromMin, sum, Store } = L;

  const AI = (L.AI = { sample: null, limits: null, status: 'checking', denied: false });

  L.initAI = async function () {
    if (!window.claude || typeof window.claude.use !== 'function') { AI.status = 'off'; L.emitAI(); return; }
    try {
      const s = await window.claude.use('sample');
      if (!s) { AI.status = 'off'; L.emitAI(); return; }
      AI.sample = s;
      AI.limits = await s.limits().catch(() => null);
      AI.status = 'ready';
    } catch (e) { AI.status = 'off'; }
    L.emitAI();
  };
  const aiSubs = new Set();
  L.onAI = (fn) => aiSubs.add(fn);
  L.emitAI = () => aiSubs.forEach((fn) => { try { fn(AI.status); } catch (e) {} });
  L.aiReady = () => AI.status === 'ready' && !AI.denied;

  const ERR = {
    not_granted: 'You declined Claude access for this page. Reload the page to be asked again.',
    sampling_disabled: 'Claude isn’t available for this account right now.',
    rate_limited: 'You’ve hit a Claude usage limit. Try again in a little while.',
    session_expired: 'Your Claude session expired — sign in again, then retry.',
    refused: 'Claude declined that request. Rephrase it and try again.',
    empty_completion: 'Claude returned nothing. Try asking for less at once.',
    invalid_json: 'Claude’s answer came back in the wrong shape. Press the button again.',
    prompt_too_large: 'Too much data for one request — try a shorter range.',
    tools_unavailable: 'This app version can’t let Claude act on your data; answers only.',
    upstream_error: 'Claude couldn’t be reached. Check your connection and try again.',
    offline: 'AI isn’t available here — using the built-in planner instead.',
  };
  L.aiError = (e) => {
    const code = (e && e.code) || 'upstream_error';
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(code)) { AI.denied = true; L.emitAI(); }
    return ERR[code] || ERR.upstream_error;
  };

  async function needAI() { if (!L.aiReady()) { const err = { code: 'offline' }; throw err; } return AI.sample; }

  L.askJSON = async (prompt, opts = {}) => { const s = await needAI(); return s.json(prompt, { cache: false, ...opts }); };
  L.askText = async (prompt, opts = {}) => { const s = await needAI(); const r = await s(prompt, { cache: false, ...opts }); return r; };

  /* ---------------- context the AI always sees ---------------- */
  const line = (t) => `- ${t.start ? t.start + '–' + (t.end || '?') : 'anytime'} ${t.title} [${t.category || 'Other'}, ${t.priority || 'medium'}${t.kind && t.kind !== 'task' ? ', ' + t.kind : ''}]${t.done ? ' ✓done' : L.isMissed(t) ? ' ✗missed' : ''} (id:${t.id})`;
  L.dayLines = (date) => {
    const arr = L.tasksOn(date).map(line).concat(L.recurringOn(date).map((r) => `- ${r.start}–${r.end} ${r.title} [recurring commitment]`));
    return arr.length ? arr.join('\n') : '(nothing scheduled)';
  };
  L.contextBlock = function (opts = {}) {
    const s = L.settings();
    const d = today();
    const now = new Date();
    const goals = Store.all('goals').filter((g) => !g.archived).slice(0, 12).map((g) => `- ${g.title} (${g.horizon || 'goal'}, ${g.category || 'Other'}, ${Math.round(L.goalProgress(g))}%${g.targetDate ? ', due ' + g.targetDate : ''})`).join('\n') || '(none yet)';
    const rec = (s.recurring || []).filter((r) => r.on !== false).map((r) => `- ${r.title}: ${r.days.map((x) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x]).join('/')} ${r.start}–${r.end}`).join('\n') || '(none)';
    const ws = L.weekStart(d);
    const last7 = []; for (let i = 7; i >= 1; i--) { const x = addDays(d, -i); const sc = L.score(x); last7.push(`${x}: score ${sc.total}, focus ${fmtDur(L.focusMin(x))}, tasks ${L.tasksOn(x).filter((t) => t.done && L.isWork(t)).length}/${L.tasksOn(x).filter(L.isWork).length}`); }
    const m3 = L.getDay(d).main3.filter((m) => m.text).map((m, i) => `${i + 1}. ${m.text}${L.main3Done(m) ? ' ✓' : ''}`).join('\n') || '(not set)';
    return `NOW: ${fmtDay(d)} (${d}), ${fromMin(nowMin())} local time.
ABOUT THE USER: name ${s.name || 'unknown'}. ${s.about || '(no profile written yet)'}
DAY SETTINGS: wakes ${s.wake}, sleeps ${s.sleep}; meals ${(s.meals || []).map((m) => m.title + ' ' + m.time).join(', ')}; best focus in the ${s.peak}; daily focus target ${fmtDur(s.focusTarget)}.
RECURRING COMMITMENTS:\n${rec}
GOALS:\n${goals}
TODAY'S MAIN 3:\n${m3}
TODAY'S SCHEDULE:\n${L.dayLines(d)}
${opts.withTomorrow ? 'TOMORROW:\n' + L.dayLines(addDays(d, 1)) + '\n' : ''}LAST 7 DAYS:\n${last7.join('\n')}
THIS WEEK SO FAR (from ${ws}): focus ${fmtDur(L.focusBetween(ws, d))}, average score ${L.avgScore(ws, d) ?? 'n/a'}.`;
  };

  const TASK_SHAPE = `{"title": string (short, action-first), "minutes": number, "category": "Work"|"Education"|"Content Creation"|"Fitness"|"Personal"|"Other", "priority": "high"|"medium"|"low", "date": "YYYY-MM-DD", "fixedStart": "HH:MM" or null (only when the user gave a time or it is an appointment), "energy": "deep"|"light", "preferred": "morning"|"afternoon"|"evening"|"any", "notes": string (one concrete first step, under 90 chars), "existingId": string or null (id of an existing task this replaces)}`;

  L.planPrompt = (text, date, answers, existing) => `You are the planning brain of a personal productivity system. Be realistic and specific to this person; never pad the day.
${L.contextBlock({ withTomorrow: date !== today() })}

PLAN FOR: ${fmtDay(date)} (${date})
${existing.length ? 'UNFINISHED TASKS ALREADY ON THAT DAY (keep the ones that still matter, using existingId):\n' + existing.map(line).join('\n') : ''}
USER REQUEST: """${text}"""
${answers ? 'USER ANSWERS TO YOUR QUESTIONS: """' + answers + '"""' : ''}

Your job: understand everything in the request, estimate realistic durations (round to 5 min; include setup time), set priority from importance and deadlines, mark deep-focus work as energy "deep". Do NOT add meals, breaks, morning routine or wind-down — the scheduler adds those. Do NOT invent tasks the user didn't ask for, except splitting a vague item into a concrete one. Keep the day under about 8 hours of task time; if the request is more than fits, keep the most important and say what to drop in "summary". Ask at most 2 questions, only for information that changes the plan (e.g. an appointment with no time, an exam date); still return your best draft.
Reply with only JSON: {"summary": string (2 sentences max, direct, no hype), "priorities": [3 short strings, the 3 things that make the day a win], "questions": [strings], "tasks": [${TASK_SHAPE}]}`;

  L.addPrompt = (text) => `Turn this request into tasks for a personal schedule.
${L.contextBlock({ withTomorrow: true })}
REQUEST: """${text}"""
Reply with only JSON: {"tasks": [${TASK_SHAPE}], "reply": string (one short confirmation sentence)}`;

  L.adjustPrompt = (text, fromHM, remaining) => `The user's day went off track. Rebuild the rest of it so it still feels winnable. Never guilt-trip; be practical.
${L.contextBlock({ withTomorrow: true })}
CURRENT TIME FOR REPLANNING: ${fromHM}
UNFINISHED TASKS (ids matter):\n${remaining.map(line).join('\n') || '(none)'}
USER SAYS: """${text}"""
Decide what still fits in the time left (leave slack; protect sleep). Reply with only JSON: {"message": string (2-3 sentences: acknowledge plainly, then the new focus), "keep": [{"id": string, "minutes": number, "priority": "high"|"medium"|"low"}], "defer": [ids to move to tomorrow], "add": [${TASK_SHAPE}] (only if the user asked for something new)}`;

  L.endDayPrompt = (date) => {
    const tasks = L.tasksOn(date).filter(L.isWork);
    const sc = L.score(date);
    const sess = L.sessionsOn(date);
    const j = Store.get('journal', date);
    return `End-of-day review for ${fmtDay(date)}. Be honest, specific and brief. No cheerleading, no judgement.
${L.contextBlock({ withTomorrow: true })}
SCORE: ${sc.total}/100 — ${sc.parts.map((p) => `${p.label} ${p.pts}/${p.max} (${p.detail})`).join('; ')}
COMPLETED: ${tasks.filter((t) => t.done).map((t) => t.title).join('; ') || 'nothing'}
NOT DONE: ${tasks.filter((t) => !t.done).map((t) => t.title + ' (' + t.priority + ')').join('; ') || 'nothing'}
FOCUS SESSIONS: ${sess.length} totalling ${fmtDur(sum(sess, (x) => x.sec) / 60)}, distractions logged: ${sum(sess, (x) => (x.distractions || []).length)}
${j ? 'JOURNAL: ' + JSON.stringify({ mood: j.mood, energy: j.energy, ...j.answers }).slice(0, 2500) : 'JOURNAL: not written yet'}
Write plain text with these short sections, using "## " headings: "## What went well", "## What slipped and why" (best guess from the data), "## One thing to change tomorrow", "## Tomorrow's Main 3" (a numbered list of exactly 3, drawn from unfinished high-value work and goals). Under 220 words total.`;
  };

  /* ---------------- assistant tools (Claude can read and act on the dashboard) ---------------- */
  L.assistantTools = function (log) {
    const note = (t) => log && log(t);
    return [
      { name: 'get_tasks', description: 'List tasks between two dates (inclusive). Returns id, date, start, end, title, category, priority, done, missed.', inputSchema: { type: 'object', properties: { from: { type: 'string', description: 'YYYY-MM-DD' }, to: { type: 'string', description: 'YYYY-MM-DD' } }, required: ['from', 'to'] },
        execute: (i) => { const from = String(i.from || today()), to = String(i.to || from); const out = []; for (let d = from; d <= to && out.length < 200; d = addDays(d, 1)) L.tasksOn(d).forEach((t) => out.push({ id: t.id, date: t.date, start: t.start, end: t.end, title: t.title, category: t.category, priority: t.priority, kind: t.kind || 'task', done: !!t.done, missed: L.isMissed(t) })); note('Read tasks ' + from + ' → ' + to); return out; } },
      { name: 'get_stats', description: 'Daily score, focus minutes and task completion for each day in a range, plus journal mood/energy.', inputSchema: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'] },
        execute: (i) => { const from = String(i.from), to = String(i.to); const out = []; for (let d = from; d <= to && out.length < 62; d = addDays(d, 1)) { const w = L.tasksOn(d).filter(L.isWork); const j = Store.get('journal', d); out.push({ date: d, score: L.score(d).total, focusMin: Math.round(L.focusMin(d)), done: w.filter((t) => t.done).length, planned: w.length, mood: j?.mood ?? null, energy: j?.energy ?? null }); } note('Read stats ' + from + ' → ' + to); return out; } },
      { name: 'get_journal', description: 'Journal entries (answers, mood, energy) for the last N days, newest first.', inputSchema: { type: 'object', properties: { days: { type: 'number' } }, required: ['days'] },
        execute: (i) => { const n = Math.min(60, Math.max(1, +i.days || 7)); const from = addDays(today(), -n); note('Read journal (' + n + ' days)'); return Store.all('journal').filter((j) => j.id >= from).sort((a, b) => (a.id < b.id ? 1 : -1)).map((j) => ({ date: j.id, mood: j.mood, energy: j.energy, ...j.answers, free: (j.free || '').slice(0, 600) })); } },
      { name: 'get_social', description: 'Latest YouTube/TikTok numbers, growth, and recent videos with views.', execute: () => { note('Read social analytics'); return L.socialSummary ? L.socialSummary() : {}; } },
      { name: 'add_task', description: 'Add one task to the schedule. Leave start empty to auto-place it in the first free slot.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, date: { type: 'string' }, start: { type: 'string', description: 'HH:MM or empty' }, minutes: { type: 'number' }, category: { type: 'string' }, priority: { type: 'string' }, notes: { type: 'string' } }, required: ['title', 'date', 'minutes'] },
        execute: (i) => { const t = L.addTaskSmart({ title: String(i.title), date: String(i.date || today()), start: i.start ? String(i.start) : null, minutes: +i.minutes || 30, category: String(i.category || 'Other'), priority: String(i.priority || 'medium'), notes: String(i.notes || ''), source: 'ai' }); note('Added “' + t.title + '” ' + t.date + (t.start ? ' ' + t.start : '')); return { ok: true, id: t.id, start: t.start, end: t.end }; } },
      { name: 'update_task', description: 'Change a task: mark done, move it (date/start), change length or priority.', inputSchema: { type: 'object', properties: { id: { type: 'string' }, done: { type: 'boolean' }, date: { type: 'string' }, start: { type: 'string' }, minutes: { type: 'number' }, priority: { type: 'string' } }, required: ['id'] },
        execute: (i) => { const t = Store.get('tasks', String(i.id)); if (!t) throw new Error('No task with that id'); const n = { ...t }; if (typeof i.done === 'boolean') n.done = i.done; if (i.date) n.date = String(i.date); if (i.priority) n.priority = String(i.priority); const len = +i.minutes || L.taskDur(t); if (i.start) { n.start = String(i.start); n.end = fromMin(toMin(n.start) + len); } else if (i.minutes && n.start) n.end = fromMin(toMin(n.start) + len); Store.put('tasks', n); note('Updated “' + n.title + '”'); return { ok: true }; } },
      { name: 'replan_rest_of_today', description: 'Rebuild the rest of today from now: keeps done tasks and fixed events, re-slots unfinished tasks by priority, moves what no longer fits to tomorrow. Returns the new plan.', execute: () => { const r = L.applyAdjust({ fromMin: nowMin(), deferOverflow: true }); note('Replanned the rest of today'); return r; } },
    ];
  };

  L.chatPrompt = () => `You are the personal assistant inside the user's Life OS dashboard. You can read their data and change their schedule with the tools provided. Be direct, practical and honest: give a recommendation, not a menu; no filler, no hype; short paragraphs or tight bullets. When they ask to change the plan, do it with the tools, then say exactly what changed. If data is missing, say so plainly instead of guessing.
${L.contextBlock({ withTomorrow: true })}`;

  /* tiny, safe markdown → DOM (escape first, then format) */
  L.md = function (text) {
    const esc = L.esc(text || '');
    const lines = esc.split(/\r?\n/);
    let html = '', list = null;
    const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*(\S.+?)\*(?=\s|$)/g, '$1<i>$2</i>');
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    for (const raw of lines) {
      const l = raw.trimEnd();
      let m;
      if ((m = l.match(/^#{1,4}\s+(.*)/))) { close(); html += `<h4>${inline(m[1])}</h4>`; }
      else if ((m = l.match(/^\s*[-•*]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; }
      else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; }
      else if (!l.trim()) { close(); }
      else { close(); html += `<p>${inline(l)}</p>`; }
    }
    close();
    return html;
  };
})();
