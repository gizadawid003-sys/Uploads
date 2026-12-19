/* Life OS — Goals & progress: horizons, milestones, linked tasks, AI breakdown. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, today, addDays, fmtDay, daysBetween, catColor, Store, uid } = L;
  const HORIZONS = [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['yearly', 'Yearly'], ['long', 'Long-term']];
  const hLabel = (h) => (HORIZONS.find((x) => x[0] === h) || [0, 'Goal'])[1];
  let el, filter = 'all';

  function logProgress(g, before) {
    const after = Math.round(L.goalProgress(g));
    if (after === Math.round(before)) return g;
    const log = (g.log || []).filter((l) => l.date !== today());
    log.push({ date: today(), value: after, from: Math.round(before) });
    return { ...g, log: log.slice(-200) };
  }
  function putGoal(g, label) { const prev = Store.get('goals', g.id); const before = prev ? L.goalProgress(prev) : 0; Store.tx(label, () => Store.put('goals', logProgress(g, before))); }

  function mount(root) {
    el = root;
    el.innerHTML = `
      <div class="head"><div><h1>Goals &amp; Progress</h1><p class="sub">Big goals broken into milestones and scheduled tasks. Progress moves when real work gets done.</p></div><button class="btn pri" type="button" data-a="new"><svg><use href="#i-plus"/></svg>New goal</button></div>
      <div class="grid g4" id="gSum" style="margin-bottom:16px"></div>
      <div class="seg" id="gTabs" style="margin-bottom:16px"><button type="button" data-f="all">All</button>${HORIZONS.map(([k, v]) => `<button type="button" data-f="${k}">${v}</button>`).join('')}</div>
      <div class="grid g2" id="gList"></div>
      <details style="margin-top:16px" id="gDoneWrap" hidden><summary>Completed goals</summary><div class="grid g2" id="gDone"></div></details>`;
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-msadd]')) { e.preventDefault(); addMs(e.target); } });
  }

  function addMs(inp) { const g = Store.get('goals', inp.dataset.msadd); const t = inp.value.trim(); if (!g || !t) return; putGoal({ ...g, milestones: [...(g.milestones || []), { id: uid(), title: t.slice(0, 140), done: false }] }, 'Added milestone'); render(true); const n = el.querySelector(`[data-msadd="${CSS.escape(g.id)}"]`); if (n) n.focus(); }

  function onChange(e) {
    const ms = e.target.closest('[data-ms]');
    if (ms) { const [gid, mid] = ms.dataset.ms.split('|'); const g = Store.get('goals', gid); if (!g) return; putGoal({ ...g, milestones: g.milestones.map((m) => (m.id === mid ? { ...m, done: e.target.checked, doneAt: e.target.checked ? today() : null } : m)) }, 'Milestone'); if (e.target.checked) L.toast('Milestone done', { undo: true }); return; }
    const pr = e.target.closest('[data-prog]');
    if (pr) { const g = Store.get('goals', pr.dataset.prog); if (g) putGoal({ ...g, mode: 'manual', progress: +e.target.value }, 'Progress'); }
  }

  function onClick(e) {
    const f = e.target.closest('[data-f]'); if (f) { filter = f.dataset.f; render(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    const k = a.dataset.a, id = a.dataset.id;
    const g = id && Store.get('goals', id);
    if (k === 'new') editGoal(null);
    else if (k === 'edit' && g) editGoal(g);
    else if (k === 'task' && g) L.openTask(null, { goalId: g.id, category: g.category, autoSlot: true });
    else if (k === 'ai' && g) breakdown(g, a);
    else if (k === 'msadd') addMs(el.querySelector(`[data-msadd="${CSS.escape(id)}"]`));
    else if (k === 'msdel' && g) putGoal({ ...g, milestones: g.milestones.filter((m) => m.id !== a.dataset.mid) }, 'Removed milestone');
    else if (k === 'opentask') { const t = Store.get('tasks', a.dataset.tid); if (t) L.openTask(t); }
  }

  function editGoal(g) {
    const isNew = !g; g = g || { horizon: 'monthly', category: 'Other', milestones: [], mode: 'auto', progress: 0 };
    L.modal({ title: isNew ? 'New goal' : 'Edit goal', body: `<form class="form" id="gf">
      <label class="f">Goal<input type="text" id="gT" value="${esc(g.title || '')}" required placeholder="e.g. Grade 8+ in GCSE Further Maths"></label>
      <label class="f">Why it matters / what done looks like<textarea id="gDsc" rows="2">${esc(g.description || '')}</textarea></label>
      <div class="three"><label class="f">Timeframe<select id="gH">${HORIZONS.map(([k, v]) => `<option value="${k}"${g.horizon === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label class="f">Category<select id="gC">${L.catOptions(g.category)}</select></label><label class="f">Target date<input type="date" id="gD" value="${esc(g.targetDate || '')}"></label></div>
      <label class="row small ink2" style="gap:10px;cursor:pointer"><input type="checkbox" class="chk" id="gMan"${g.mode === 'manual' ? ' checked' : ''}> Set progress by hand instead of from milestones</label>
      <div class="row">${isNew ? '' : '<button class="btn danger" type="button" id="gDel"><svg><use href="#i-trash"/></svg>Delete</button>'}<span class="grow"></span><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="submit">${isNew ? 'Create goal' : 'Save'}</button></div></form>`,
      onMount: (d, close) => {
        d.querySelector('#gf').addEventListener('submit', (e) => { e.preventDefault(); const t = d.querySelector('#gT').value.trim(); if (!t) return; const n = { ...g, id: g.id || uid(), title: t, description: d.querySelector('#gDsc').value.trim(), horizon: d.querySelector('#gH').value, category: d.querySelector('#gC').value, targetDate: d.querySelector('#gD').value, mode: d.querySelector('#gMan').checked ? 'manual' : 'auto' }; putGoal(n, isNew ? 'Created goal' : 'Edited goal'); close(); L.toast(isNew ? 'Goal created — break it down next' : 'Saved', { undo: true }); });
        const del = d.querySelector('#gDel'); if (del) del.onclick = async () => { close(); if (await L.confirmBox(`Delete “${g.title}”? Linked tasks stay on your schedule.`, { danger: true, okLabel: 'Delete goal' })) { Store.tx('Deleted goal', () => Store.remove('goals', g.id)); L.toast('Goal deleted', { undo: true }); } };
      } });
  }

  async function breakdown(g, btn) {
    if (!L.aiReady()) { L.toast('AI breakdown needs Claude — add milestones by hand for now'); return; }
    btn.disabled = true; const label = btn.innerHTML; btn.innerHTML = '<span class="thinking">Breaking down…</span>';
    try {
      const r = await L.askJSON(`Break this goal into a realistic plan for this specific person.
${L.contextBlock()}
GOAL: ${g.title}
DETAIL: ${g.description || '-'}
TIMEFRAME: ${hLabel(g.horizon)}${g.targetDate ? ', target date ' + g.targetDate : ''}
EXISTING MILESTONES: ${(g.milestones || []).map((m) => m.title + (m.done ? ' (done)' : '')).join('; ') || 'none'}
Reply with only JSON: {"milestones": [{"title": string (measurable outcome)}] (3-6, in order, skip ones that already exist), "tasks": [{"title": string (concrete, action-first), "minutes": number, "date": "YYYY-MM-DD" (within the next 7 days), "priority": "high"|"medium"|"low"}] (3-5 first actions for this week), "advice": string (one sentence on the biggest risk)}`, { modelTier: 'default' });
      const ms = (Array.isArray(r.milestones) ? r.milestones : []).map((m) => String(m.title || m).slice(0, 140)).filter(Boolean);
      const ts = (Array.isArray(r.tasks) ? r.tasks : []).filter((t) => t && t.title).map((t) => ({ title: String(t.title).slice(0, 140), minutes: Math.max(10, Math.min(240, +t.minutes || 45)), date: /^\d{4}-\d{2}-\d{2}$/.test(t.date) && t.date >= today() ? t.date : today(), priority: L.PRIOS.includes(t.priority) ? t.priority : 'medium' }));
      L.modal({ title: 'Plan for: ' + g.title, wide: true, body: `${r.advice ? `<div class="note">${esc(r.advice)}</div>` : ''}<div><div class="label" style="margin-bottom:6px">Milestones</div><div class="tlist" id="bdMs">${ms.map((m, i) => `<label class="trow" style="cursor:pointer"><input type="checkbox" class="chk" data-i="${i}" checked><span class="ti">${esc(m)}</span></label>`).join('') || '<p class="small muted">No new milestones.</p>'}</div></div><div><div class="label" style="margin-bottom:6px">First tasks (scheduled into free slots)</div><div class="tlist" id="bdTs">${ts.map((t, i) => `<label class="trow" style="cursor:pointer"><input type="checkbox" class="chk" data-i="${i}" checked><span class="ti">${esc(t.title)}<small>${esc(fmtDay(t.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${t.minutes} min · ${esc(L.PRIO_LABEL[t.priority])}</small></span></label>`).join('')}</div></div><div class="row end"><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="button" id="bdOk">Add selected</button></div>`,
        onMount: (d, close) => d.querySelector('#bdOk').onclick = () => {
          const pickM = $$('#bdMs input', d).filter((c) => c.checked).map((c) => ms[+c.dataset.i]);
          const pickT = $$('#bdTs input', d).filter((c) => c.checked).map((c) => ts[+c.dataset.i]);
          Store.tx('Goal breakdown', () => {
            const cur = Store.get('goals', g.id);
            Store.put('goals', { ...cur, milestones: [...(cur.milestones || []), ...pickM.map((t) => ({ id: uid(), title: t, done: false }))] });
            pickT.forEach((t) => L.addTaskSmart({ ...t, category: g.category, goalId: g.id, source: 'ai' }));
          });
          close(); L.toast(`Added ${pickM.length} milestones and ${pickT.length} tasks`, { undo: true });
        } });
    } catch (e) { L.toast(L.aiError(e), { bad: true }); }
    btn.disabled = false; btn.innerHTML = label;
  }

  function card(g) {
    const p = Math.round(L.goalProgress(g));
    const ms = g.milestones || [];
    const tasks = Store.all('tasks').filter((t) => t.goalId === g.id);
    const up = tasks.filter((t) => !t.done && t.date >= today()).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 3);
    const left = g.targetDate ? daysBetween(today(), g.targetDate) : null;
    const wkAgo = (g.log || []).filter((l) => l.date < addDays(today(), -6)).slice(-1)[0];
    const delta = wkAgo ? p - wkAgo.value : (g.log || []).length ? p - ((g.log[0] && g.log[0].from) || 0) : null;
    return `<div class="card goal">
      <div class="gt"><div><h3>${esc(g.title)}</h3><div class="row" style="gap:6px;margin-top:8px"><span class="pill">${esc(hLabel(g.horizon))}</span><span class="pill"><span class="dot" style="background:${catColor(g.category)}"></span>${esc(g.category)}</span>${left != null ? `<span class="pill${left < 0 ? ' bad' : left <= 14 ? ' acc' : ''}">${left < 0 ? Math.abs(left) + ' days overdue' : left === 0 ? 'Due today' : left + ' days left'}</span>` : ''}</div></div>${L.ring(p, 72, 7, `<b class="num">${p}%</b>`)}</div>
      ${g.description ? `<p class="small ink2">${esc(g.description)}</p>` : ''}
      ${delta ? `<p class="tiny" style="color:${delta > 0 ? 'var(--good)' : 'var(--bad)'}">${delta > 0 ? '+' : ''}${delta}% in the last week</p>` : ''}
      ${g.mode === 'manual' || !ms.length ? `<label class="f">Progress ${g.mode === 'manual' ? '' : '<span class="muted">(or add milestones)</span>'}<input type="range" min="0" max="100" step="5" value="${+g.progress || 0}" data-prog="${esc(g.id)}"></label>` : ''}
      <div class="ms">${ms.map((m) => `<label class="${m.done ? 'done' : ''}"><input type="checkbox" class="chk" data-ms="${esc(g.id)}|${esc(m.id)}"${m.done ? ' checked' : ''}><span class="grow">${esc(m.title)}</span><button class="btn ghost sm icon" type="button" data-a="msdel" data-id="${esc(g.id)}" data-mid="${esc(m.id)}" aria-label="Remove milestone"><svg><use href="#i-x"/></svg></button></label>`).join('')}
        <div class="row" style="flex-wrap:nowrap;margin-top:4px"><input type="text" data-msadd="${esc(g.id)}" placeholder="Add a milestone" style="min-height:38px"><button class="btn sm" type="button" data-a="msadd" data-id="${esc(g.id)}">Add</button></div></div>
      <div><div class="label" style="margin-bottom:6px">Linked tasks · ${tasks.filter((t) => t.done).length}/${tasks.length} done</div>${up.map((t) => `<div class="small" style="cursor:pointer;padding:3px 0" data-a="opentask" data-tid="${esc(t.id)}">→ ${esc(t.title)} <span class="muted">${esc(fmtDay(t.date, { weekday: 'short', day: 'numeric' }))}${t.start ? ' ' + esc(t.start) : ''}</span></div>`).join('') || '<div class="tiny muted">Nothing scheduled — a goal without tasks is a wish.</div>'}</div>
      <div class="row"><button class="btn sm pri" type="button" data-a="ai" data-id="${esc(g.id)}"><svg><use href="#i-spark"/></svg>Break down with AI</button><button class="btn sm" type="button" data-a="task" data-id="${esc(g.id)}"><svg><use href="#i-plus"/></svg>Task</button><span class="grow"></span><button class="btn sm ghost icon" type="button" data-a="edit" data-id="${esc(g.id)}" aria-label="Edit goal"><svg><use href="#i-edit"/></svg></button></div>
    </div>`;
  }

  function render(force) {
    if (!el) return;
    if (force !== true && el.querySelector('#gList').contains(document.activeElement) && document.activeElement.matches('input[type=text]')) return;
    $$('#gTabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.f === filter));
    const all = Store.all('goals').filter((g) => !g.archived).sort((a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'));
    const active = all.filter((g) => L.goalProgress(g) < 100), done = all.filter((g) => L.goalProgress(g) >= 100);
    const ws = L.weekStart(today());
    const msWeek = all.reduce((n, g) => n + (g.milestones || []).filter((m) => m.done && m.doneAt >= ws).length, 0);
    const soon = active.filter((g) => g.targetDate && daysBetween(today(), g.targetDate) <= 14).length;
    const avg = active.length ? Math.round(active.reduce((s, g) => s + L.goalProgress(g), 0) / active.length) : 0;
    const tile = (l, v, s) => `<div class="card stat tight"><span class="label">${l}</span><span class="v num">${v}</span><span class="tiny muted">${s}</span></div>`;
    el.querySelector('#gSum').innerHTML = tile('Active goals', active.length, done.length + ' completed') + tile('Average progress', avg + '%', 'across active goals') + tile('Milestones this week', msWeek, 'since Monday') + tile('Due in 14 days', soon, soon ? 'focus here first' : 'nothing urgent');
    const list = active.filter((g) => filter === 'all' || g.horizon === filter);
    el.querySelector('#gList').innerHTML = list.length ? list.map(card).join('') : `<div class="empty" style="grid-column:1/-1"><b>${all.length ? 'No goals in this timeframe' : 'No goals yet'}</b>Start with one per area that matters: school, training, content, trading. Then let the AI break it down.<div style="margin-top:12px"><button class="btn pri sm" type="button" data-a="new">New goal</button></div></div>`;
    el.querySelector('#gDoneWrap').hidden = !done.length;
    el.querySelector('#gDone').innerHTML = done.map(card).join('');
  }

  L.views.goals = { mount, update: render, show: render };
})();
