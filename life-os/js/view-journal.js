/* Life OS — Daily journal with mood, energy, history, search and AI pattern analysis. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, today, addDays, fmtDay, fmtDur, Store } = L;

  const QS = [
    ['accomplished', 'What did I accomplish today?'],
    ['wins', 'What were my biggest wins?'],
    ['offplan', 'What didn’t go according to plan?'],
    ['distracted', 'What distracted me?'],
    ['learned', 'What did I learn today?'],
    ['grateful', 'What am I grateful for?'],
    ['better', 'What could I have done better?'],
    ['tomorrow', 'What are my priorities for tomorrow?'],
  ];
  const MOODS = [[1, 'Rough', 'var(--bad)'], [2, 'Low', 'var(--c2)'], [3, 'Okay', 'var(--neutral)'], [4, 'Good', 'var(--c3)'], [5, 'Great', 'var(--good)']];
  L.MOODS = MOODS;

  let el, date = null, q = '', moodF = '', dirty = false, saveT = null;

  function mount(root) {
    el = root;
    date = today();
    el.innerHTML = `
      <div class="head"><div><h1>Journal</h1><p class="sub">Five honest minutes each evening. Patterns show up after a week or two.</p></div><div class="row"><input type="date" id="jDate" style="width:auto"><span class="tiny muted" id="jSaved"></span></div></div>
      <div class="split">
        <div class="card form" id="jForm">
          <div><div class="label" style="margin-bottom:8px">Mood</div><div class="moods" id="jMood">${MOODS.map(([v, l, c]) => `<button type="button" data-mood="${v}"><span class="dot" style="background:${c}"></span>${l}</button>`).join('')}</div></div>
          <label class="f">Energy level <span class="muted" id="jEnergyV"></span><input type="range" id="jEnergy" min="1" max="5" step="1" value="3" aria-label="Energy 1 to 5"></label>
          ${QS.map(([k, t]) => `<label class="f">${esc(t)}<textarea id="jq-${k}" data-q="${k}" rows="2"></textarea></label>`).join('')}
          <label class="f">Free writing / daily reflection<textarea id="jFree" rows="5" placeholder="Anything else on your mind…"></textarea></label>
          <div class="row"><span class="tiny muted" id="jMeta"></span><span class="grow"></span><button class="btn danger" type="button" id="jDel" hidden><svg><use href="#i-trash"/></svg>Delete</button><button class="btn pri" type="button" id="jSave"><svg><use href="#i-check"/></svg>Save entry</button></div>
        </div>
        <div class="grid">
          <div class="card"><div class="card-h"><h3>Patterns</h3><button class="btn sm" type="button" id="jAI"><svg><use href="#i-spark"/></svg>Analyse</button></div><div id="jStats"></div><div id="jAIOut" style="margin-top:12px"></div></div>
          <div class="card"><div class="card-h"><h3>Previous entries</h3></div><div class="row" style="margin-bottom:10px;flex-wrap:nowrap"><input type="search" id="jSearch" placeholder="Search entries" aria-label="Search entries"><select id="jMoodF" style="width:auto" aria-label="Filter by mood"><option value="">All moods</option>${MOODS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div><div class="grid" id="jList" style="gap:8px;max-height:70vh;overflow:auto"></div></div>
        </div>
      </div>`;
    el.querySelector('#jDate').addEventListener('change', (e) => { if (e.target.value) { flush(); date = e.target.value; load(); } });
    el.querySelector('#jMood').addEventListener('click', (e) => { const b = e.target.closest('[data-mood]'); if (!b) return; $$('#jMood button', el).forEach((x) => x.classList.toggle('on', x === b)); touch(); });
    el.querySelector('#jEnergy').addEventListener('input', (e) => { el.querySelector('#jEnergyV').textContent = `${e.target.value}/5`; touch(); });
    el.querySelector('#jForm').addEventListener('input', (e) => { if (e.target.matches('textarea')) touch(); });
    el.querySelector('#jSave').addEventListener('click', () => { save(true); });
    el.querySelector('#jDel').addEventListener('click', async () => { if (await L.confirmBox('Delete this journal entry?', { danger: true, okLabel: 'Delete' })) { Store.tx('Deleted entry', () => Store.remove('journal', date)); L.lsDel('draft:journal'); load(); L.toast('Entry deleted', { undo: true }); } });
    el.querySelector('#jSearch').addEventListener('input', (e) => { q = e.target.value.toLowerCase(); list(); });
    el.querySelector('#jMoodF').addEventListener('change', (e) => { moodF = e.target.value; list(); });
    el.querySelector('#jList').addEventListener('click', (e) => { const it = e.target.closest('[data-j]'); if (!it) return; flush(); date = it.dataset.j; load(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    el.querySelector('#jAI').addEventListener('click', analyse);
    load();
  }

  function gather() {
    const answers = {}; QS.forEach(([k]) => (answers[k] = el.querySelector('#jq-' + k).value.trim()));
    const mb = el.querySelector('#jMood .on');
    return { id: date, date, mood: mb ? +mb.dataset.mood : null, energy: +el.querySelector('#jEnergy').value, answers, free: el.querySelector('#jFree').value.trim() };
  }
  const isEmpty = (j) => !j.mood && !j.free && !Object.values(j.answers).some(Boolean);
  function touch() { dirty = true; L.lsSet('draft:journal', gather()); el.querySelector('#jSaved').textContent = 'Unsaved changes'; clearTimeout(saveT); saveT = setTimeout(() => save(false), 2500); }
  function save(explicit) {
    clearTimeout(saveT);
    const j = gather();
    if (isEmpty(j)) { if (explicit) L.toast('Write something first'); return; }
    const prev = Store.get('journal', date);
    Store.put('journal', { ...(prev || {}), ...j, writtenAt: (prev && prev.writtenAt) || new Date().toISOString() });
    dirty = false; L.lsDel('draft:journal');
    el.querySelector('#jSaved').textContent = 'Saved ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    el.querySelector('#jDel').hidden = false;
    if (explicit) L.toast('Journal saved');
  }
  function flush() { if (dirty) save(false); }

  function load() {
    el.querySelector('#jDate').value = date;
    const draft = L.lsGet('draft:journal');
    const saved = Store.get('journal', date);
    const sig = (x) => JSON.stringify([x.mood || null, x.energy || 3, x.answers || {}, x.free || '']);
    const useDraft = !!(draft && draft.id === date && !isEmpty(draft) && (!saved || sig(draft) !== sig(saved)));
    const j = useDraft ? draft : saved;
    $$('#jMood button', el).forEach((b) => b.classList.toggle('on', j && +b.dataset.mood === j.mood));
    el.querySelector('#jEnergy').value = (j && j.energy) || 3;
    el.querySelector('#jEnergyV').textContent = `${(j && j.energy) || 3}/5`;
    QS.forEach(([k]) => (el.querySelector('#jq-' + k).value = (j && j.answers && j.answers[k]) || ''));
    el.querySelector('#jFree').value = (j && j.free) || '';
    dirty = useDraft;
    el.querySelector('#jDel').hidden = !saved;
    el.querySelector('#jSaved').textContent = dirty ? 'Restored unsaved draft' : saved ? 'Saved' : '';
    el.querySelector('#jMeta').textContent = `${fmtDay(date)}${saved && saved.writtenAt ? ' · written ' + new Date(saved.writtenAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}`;
    const tm = el.querySelector('#jq-tomorrow');
    if (!tm.value && date === today()) { const m3 = L.getDay(addDays(date, 1)).main3.filter((m) => m.text).map((m) => m.text); if (m3.length) tm.placeholder = 'Tomorrow’s Main 3: ' + m3.join(' · '); }
    list(); statsBox();
  }

  function list() {
    const items = Store.all('journal').sort((a, b) => b.id.localeCompare(a.id)).filter((j) => (!moodF || String(j.mood) === moodF) && (!q || JSON.stringify([j.answers, j.free]).toLowerCase().includes(q)));
    el.querySelector('#jList').innerHTML = items.length ? items.slice(0, 120).map((j) => { const m = MOODS.find((x) => x[0] === j.mood); const snippet = j.answers?.accomplished || j.answers?.wins || j.free || Object.values(j.answers || {}).find(Boolean) || ''; return `<div class="entry" data-j="${esc(j.id)}" role="button" tabindex="0"${j.id === date ? ' style="border-color:var(--acc)"' : ''}><div class="eh"><span>${esc(fmtDay(j.id, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</span><span class="row tiny" style="gap:6px">${m ? `<span class="dot" style="background:${m[2]}"></span>${m[1]}` : ''}${j.energy ? ` · energy ${j.energy}/5` : ''}</span></div><p>${esc(snippet)}</p></div>`; }).join('') : `<div class="empty">${q || moodF ? 'No entries match.' : 'No entries yet — tonight’s the first.'}</div>`;
  }

  function statsBox() {
    const d = today();
    const last = Store.all('journal').filter((j) => j.id >= addDays(d, -29));
    const n = last.length;
    const avg = (k) => { const v = last.map((j) => j[k]).filter((x) => x); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '—'; };
    // which mood goes with which productivity
    const hi = last.filter((j) => j.mood >= 4).map((j) => L.score(j.id).total), lo = last.filter((j) => j.mood && j.mood <= 2).map((j) => L.score(j.id).total);
    const mean = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
    const words = {}; last.forEach((j) => String(j.answers?.distracted || '').toLowerCase().split(/[^a-z']+/).filter((w) => w.length > 3 && !['that', 'this', 'with', 'from', 'about', 'when', 'then', 'just', 'kept', 'some', 'really', 'been', 'into', 'have', 'myself', 'much', 'too'].includes(w)).forEach((w) => (words[w] = (words[w] || 0) + 1)));
    const top = Object.entries(words).sort((a, b) => b[1] - a[1]).slice(0, 5);
    el.querySelector('#jStats').innerHTML = `<div class="grid g2" style="gap:10px"><div><div class="label">Entries (30 days)</div><div class="big num" style="font-size:26px">${n}<span class="small muted">/30</span></div></div><div><div class="label">Avg mood · energy</div><div class="big num" style="font-size:26px">${avg('mood')} · ${avg('energy')}</div></div></div>
      ${mean(hi) != null && mean(lo) != null ? `<p class="small" style="margin-top:10px">Good-mood days averaged a score of <b>${mean(hi)}</b>; low-mood days <b>${mean(lo)}</b>.</p>` : ''}
      ${top.length ? `<p class="small" style="margin-top:8px">Most-mentioned distractions: ${top.map(([w, c]) => `<b>${esc(w)}</b> (${c})`).join(', ')}</p>` : ''}`;
  }

  async function analyse() {
    const out = el.querySelector('#jAIOut');
    const entries = Store.all('journal').filter((j) => j.id >= addDays(today(), -45)).sort((a, b) => a.id.localeCompare(b.id));
    if (entries.length < 3) { out.innerHTML = '<div class="note">Write at least 3 entries first — patterns need data.</div>'; return; }
    if (!L.aiReady()) { out.innerHTML = '<div class="note">Pattern analysis needs Claude — open Life OS inside claude.ai. The numbers above still update from your entries.</div>'; return; }
    const btn = el.querySelector('#jAI'); btn.disabled = true;
    out.innerHTML = '<div class="thinking">Reading your entries…</div>';
    const data = entries.map((j) => ({ date: j.id, mood: j.mood, energy: j.energy, score: L.score(j.id).total, focusMin: Math.round(L.focusMin(j.id)), ...j.answers, free: (j.free || '').slice(0, 500) }));
    try {
      const r = await L.askText(`You are reviewing someone's private journal to help them improve. Identify real patterns in habits, productivity and behaviour, linking journal content to their scores and focus time. Constructive, specific, never judgemental or preachy. Quote short phrases from the entries as evidence.
ABOUT THEM: ${L.settings().about || 'not given'}
ENTRIES (oldest first): ${JSON.stringify(data).slice(0, 90000)}
Write plain text with "## " headings: "## Patterns", "## What fuels your best days", "## What keeps getting in the way", "## Try this next week" (2-3 concrete experiments). Under 280 words.`, { onText: ({ text }) => { out.innerHTML = `<div class="md">${L.md(text)}</div>`; } });
      Store.put('reviews', { id: 'journal-' + today(), type: 'journal', date: today(), text: r.text });
    } catch (e) { out.innerHTML = `<div class="note warn">${esc(L.aiError(e))}</div>`; }
    btn.disabled = false;
  }

  function update(cols) { if (!el) return; if (cols && cols.has('journal') && !dirty && !el.querySelector('#jForm').contains(document.activeElement)) { const s = Store.get('journal', date); if (s) load(); else { list(); statsBox(); } } else { list(); statsBox(); } }
  function show() { if (!el.querySelector('#jForm').contains(document.activeElement) && !dirty && date !== today() && !Store.get('journal', date)) { date = today(); load(); } const last = Store.all('reviews').filter((r) => r.type === 'journal').sort((a, b) => b.date.localeCompare(a.date))[0]; const o = el.querySelector('#jAIOut'); if (last && !o.innerHTML) o.innerHTML = `<div class="md">${L.md(last.text)}</div><p class="tiny muted">From ${esc(fmtDay(last.date, { day: 'numeric', month: 'short' }))}</p>`; }
  L.views.journal = { mount, update, show, flush };
})();
