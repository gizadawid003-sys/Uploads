/* Life OS — Weekly review: honest numbers, achievements, problem areas, AI report. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, today, addDays, fmtDay, fmtDur, fmtNum, Store, sum, catColor, CATS } = L;
  let el, ws = null;

  function weekData(ws) {
    const we = addDays(ws, 6);
    const end = we < today() ? we : today();
    const days = []; for (let d = ws; d <= we; d = addDays(d, 1)) days.push(d);
    const tasks = days.flatMap((d) => L.tasksOn(d).filter(L.isWork));
    const done = tasks.filter((t) => t.done);
    const missed = tasks.filter((t) => !t.done && t.date <= end && (t.date < today() || L.isMissed(t)));
    const focus = L.focusBetween(ws, end);
    const sessions = days.flatMap((d) => L.sessionsOn(d));
    const scores = days.filter((d) => d <= end).map((d) => ({ d, s: L.score(d) }));
    const active = scores.filter((x) => x.s.hasData);
    const avg = active.length ? Math.round(sum(active, (x) => x.s.total) / active.length) : null;
    const prevAvg = L.avgScore(addDays(ws, -7), addDays(ws, -1));
    const prevFocus = L.focusBetween(addDays(ws, -7), addDays(ws, -1));
    const journal = days.map((d) => Store.get('journal', d)).filter(Boolean);
    const growth = (p, k) => {
      const s = Store.all('snapshots').filter((x) => x.platform === p && x.m && x.m[k] != null).sort((a, b) => a.date.localeCompare(b.date));
      const before = s.filter((x) => x.date < ws).slice(-1)[0] || s.filter((x) => x.date >= ws && x.date <= we)[0];
      const after = s.filter((x) => x.date <= we).slice(-1)[0];
      return before && after && before !== after ? { from: +before.m[k], to: +after.m[k], delta: +after.m[k] - +before.m[k] } : null;
    };
    const goals = Store.all('goals').map((g) => { const l = (g.log || []).filter((x) => x.date >= ws && x.date <= we); if (!l.length) return null; return { title: g.title, from: l[0].from ?? 0, to: l[l.length - 1].value }; }).filter(Boolean);
    const m3 = days.flatMap((d) => (L.getDay(d).main3 || []).filter((m) => m.text).map((m) => ({ ...m, d, ok: L.main3Done(m) })));
    const distract = {}; sessions.forEach((s) => (s.distractions || []).forEach((x) => (distract[x.reason] = (distract[x.reason] || 0) + 1)));
    const missCat = {}; missed.forEach((t) => (missCat[t.category] = (missCat[t.category] || 0) + 1));
    const vids = Store.all('videos').filter((v) => v.date >= ws && v.date <= we);
    return { ws, we, end, days, tasks, done, missed, focus, sessions, scores, avg, prevAvg, prevFocus, journal, yt: growth('youtube', 'subscribers'), ytViews: growth('youtube', 'views'), tt: growth('tiktok', 'followers'), ttViews: growth('tiktok', 'views'), goals, m3, distract, missCat, vids };
  }

  function mount(root) {
    el = root;
    ws = L.weekStart(today());
    el.innerHTML = `
      <div class="head"><div><h1>Weekly Review</h1><p class="sub" id="rRange"></p></div><div class="row"><button class="btn sm icon" type="button" data-a="prev" aria-label="Previous week"><svg><use href="#i-left"/></svg></button><button class="btn sm" type="button" data-a="this">This week</button><button class="btn sm icon" type="button" data-a="next" aria-label="Next week"><svg><use href="#i-right"/></svg></button></div></div>
      <div class="grid g4" id="rStats" style="margin-bottom:16px"></div>
      <div class="grid g2" style="margin-bottom:16px"><div class="card"><div class="card-h"><h3>Daily score</h3></div><div id="rScore"></div></div><div class="card"><div class="card-h"><h3>Focus per day</h3></div><div id="rFocus"></div></div></div>
      <div class="grid g2" style="margin-bottom:16px"><div class="card"><div class="card-h"><h3>Biggest achievements</h3></div><div id="rWins"></div></div><div class="card"><div class="card-h"><h3>Needs improvement</h3></div><div id="rFix"></div></div></div>
      <div class="grid g2" style="margin-bottom:16px"><div class="card"><div class="card-h"><h3>Journal insights</h3></div><div id="rJournal"></div></div><div class="card"><div class="card-h"><h3>Goals progressed</h3></div><div id="rGoals"></div></div></div>
      <div class="card"><div class="card-h"><h2>Your weekly report</h2><button class="btn pri" type="button" data-a="ai"><svg><use href="#i-spark"/></svg><span>Generate report</span></button></div><div id="rAI"></div></div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h3>Past reports</h3></div><div id="rPast"></div></div>`;
    el.addEventListener('click', onClick);
  }

  function onClick(e) {
    const p = e.target.closest('[data-week]'); if (p) { ws = p.dataset.week; render(); el.scrollIntoView({ behavior: 'smooth' }); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    const k = a.dataset.a;
    if (k === 'prev') ws = addDays(ws, -7); else if (k === 'next') ws = addDays(ws, 7); else if (k === 'this') ws = L.weekStart(today());
    else if (k === 'ai') return report(a);
    else if (k === 'setm3') { const items = JSON.parse(a.dataset.items || '[]'); const nws = addDays(ws, 7); const day = L.getDay(nws < today() ? today() : nws); day.main3 = items.slice(0, 3).map((t) => ({ text: t })); while (day.main3.length < 3) day.main3.push({ text: '' }); Store.tx('Set priorities', () => L.saveDay(day)); L.toast(`Set as Main 3 for ${fmtDay(day.id, { weekday: 'long', day: 'numeric', month: 'short' })}`, { undo: true }); return; }
    render();
  }

  async function report(btn) {
    const box = el.querySelector('#rAI');
    const w = weekData(ws);
    if (!w.tasks.length && !w.sessions.length && !w.journal.length) { box.innerHTML = '<div class="empty">No activity recorded this week yet — the report needs real data.</div>'; return; }
    if (!L.aiReady()) { box.innerHTML = `<div class="md">${L.md(localReport(w))}</div><p class="tiny muted">Built from your numbers without AI. Open Life OS inside claude.ai for a written AI report.</p>`; return; }
    btn.disabled = true; box.innerHTML = '<div class="thinking">Claude is writing your weekly report…</div>';
    const data = {
      week: `${w.ws} to ${w.we}`, avgScore: w.avg, prevWeekAvgScore: w.prevAvg, focusMin: Math.round(w.focus), prevWeekFocusMin: Math.round(w.prevFocus),
      tasksDone: w.done.map((t) => `${t.title} [${t.category}, ${t.priority}]`), tasksMissed: w.missed.map((t) => `${t.title} [${t.category}, ${t.priority}] ${t.date}`),
      main3: w.m3.map((m) => `${m.d}: ${m.text} ${m.ok ? '✓' : '✗'}`), dailyScores: w.scores.map((x) => `${x.d}: ${x.s.total} (${x.s.parts.map((p) => p.key + ' ' + p.pts).join(', ')})`),
      distractions: w.distract, missedByCategory: w.missCat, youtube: { subscribers: w.yt, views: w.ytViews }, tiktok: { followers: w.tt, views: w.ttViews }, uploads: w.vids.map((v) => v.platform + ': ' + v.title + ' (' + (v.views ?? '?') + ' views)'),
      journal: w.journal.map((j) => ({ date: j.id, mood: j.mood, energy: j.energy, ...j.answers })), goals: w.goals,
      allGoals: Store.all('goals').filter((g) => L.goalProgress(g) < 100).map((g) => `${g.title} ${Math.round(L.goalProgress(g))}%${g.targetDate ? ' due ' + g.targetDate : ''}`),
    };
    try {
      const r = await L.askText(`Write this person's weekly performance review. Be honest and constructive: name problems plainly, back every claim with the data, no flattery, no lecturing. Specific to them.
ABOUT THEM: ${L.settings().about || 'not given'}
DATA: ${JSON.stringify(data).slice(0, 100000)}
Use exactly these "## " headings: "## What I did well", "## Where I wasted time", "## Habits holding me back", "## Am I progressing toward my goals?", "## What to change next week", "## Top 3 priorities for next week" (numbered list of exactly 3). Under 380 words.`, { onText: ({ text }) => { box.innerHTML = `<div class="md">${L.md(text)}</div>`; } });
      Store.put('reviews', { id: 'week-' + ws, type: 'week', week: ws, date: today(), text: r.text });
    } catch (e) { box.innerHTML = `<div class="note warn">${esc(L.aiError(e))}</div><div class="md">${L.md(localReport(w))}</div>`; }
    btn.disabled = false;
  }

  function localReport(w) {
    const pri = w.missed.filter((t) => t.priority === 'high').map((t) => t.title).concat(Store.all('goals').filter((g) => L.goalProgress(g) < 100).map((g) => 'Move “' + g.title + '” forward')).slice(0, 3);
    const worst = Object.entries(w.missCat).sort((a, b) => b[1] - a[1])[0];
    const dist = Object.entries(w.distract).sort((a, b) => b[1] - a[1])[0];
    return `## What I did well\n${w.done.filter((t) => t.priority === 'high').slice(0, 4).map((t) => '- ' + t.title).join('\n') || '- ' + w.done.length + ' tasks completed'}\n\n## Where I wasted time\n- ${w.missed.length} tasks missed${worst ? ', most in ' + worst[0] : ''}.\n- Focus: ${fmtDur(w.focus)} (${w.prevFocus ? (w.focus >= w.prevFocus ? 'up' : 'down') + ' from ' + fmtDur(w.prevFocus) : 'no previous week'}).\n\n## Habits holding me back\n- ${dist ? 'Most logged distraction: ' + dist[0] + ' (' + dist[1] + '×).' : 'Log distractions in the focus timer to see this.'}\n- Journal written ${w.journal.length}/7 days.\n\n## What to change next week\n- Schedule your hardest task first each day and start a timer on it.\n\n## Top 3 priorities for next week\n${pri.map((p, i) => `${i + 1}. ${p}`).join('\n') || '1. Set three goals first'}`;
  }

  function render() {
    if (!el) return;
    const w = weekData(ws);
    const s = L.settings();
    el.querySelector('#rRange').textContent = `${fmtDay(w.ws, { day: 'numeric', month: 'short' })} – ${fmtDay(w.we, { day: 'numeric', month: 'short', year: 'numeric' })}${w.ws === L.weekStart(today()) ? ' · this week, so far' : ''}`;
    const diff = (a, b, f = (x) => x) => (a == null || b == null || !b ? '' : `<span style="color:${a >= b ? 'var(--good)' : 'var(--bad)'}">${a >= b ? '▲' : '▼'} ${f(Math.abs(a - b))}</span> vs last week`);
    const gtxt = (g, unit) => (g ? `<span style="color:${g.delta >= 0 ? 'var(--good)' : 'var(--bad)'}">${g.delta >= 0 ? '+' : ''}${fmtNum(g.delta)}</span> ${unit} → ${fmtNum(g.to)}` : 'Log numbers at the start and end of the week');
    const tile = (l, v, sub) => `<div class="card stat tight"><span class="label">${l}</span><span class="v num">${v}</span><span class="tiny muted">${sub}</span></div>`;
    const moods = w.journal.map((j) => j.mood).filter(Boolean);
    el.querySelector('#rStats').innerHTML =
      tile('Tasks completed', w.done.length, `of ${w.tasks.length} planned`) +
      tile('Tasks missed', `<span style="color:${w.missed.length ? 'var(--bad)' : 'inherit'}">${w.missed.length}</span>`, w.missed.length ? Object.entries(w.missCat).map(([c, n]) => `${esc(c)} ${n}`).join(' · ') : 'none') +
      tile('Focus hours', (w.focus / 60).toFixed(1) + 'h', diff(w.focus, w.prevFocus, fmtDur) || `${w.sessions.length} sessions`) +
      tile('Avg daily score', w.avg ?? '—', diff(w.avg, w.prevAvg) || 'days with activity') +
      tile('YouTube', w.yt ? (w.yt.delta >= 0 ? '+' : '') + fmtNum(w.yt.delta) : '—', gtxt(w.yt, 'subscribers')) +
      tile('TikTok', w.tt ? (w.tt.delta >= 0 ? '+' : '') + fmtNum(w.tt.delta) : '—', gtxt(w.tt, 'followers')) +
      tile('Journal', `${w.journal.length}/7`, moods.length ? `avg mood ${(sum(moods) / moods.length).toFixed(1)}/5` : 'no entries') +
      tile('Goals progressed', w.goals.length, w.goals.length ? w.goals.map((g) => esc(g.title)).slice(0, 2).join(', ') : 'none moved');

    L.barChart(el.querySelector('#rScore'), w.scores.map((x) => ({ label: fmtDay(x.d, { weekday: 'short' }), tip: fmtDay(x.d, { weekday: 'long', day: 'numeric', month: 'short' }), value: x.s.total, hl: x.d === today() })), { min: 100, aria: 'Daily score this week' });
    L.barChart(el.querySelector('#rFocus'), w.days.map((d) => ({ label: fmtDay(d, { weekday: 'short' }), tip: fmtDay(d, { weekday: 'long', day: 'numeric', month: 'short' }), value: L.focusMin(d), hl: d === today() })), { fmt: fmtDur, min: s.focusTarget, aria: 'Focus per day' });

    const wins = [];
    w.done.filter((t) => t.priority === 'high').slice(0, 5).forEach((t) => wins.push(`Finished <b>${esc(t.title)}</b> <span class="muted">(${esc(fmtDay(t.date, { weekday: 'short' }))})</span>`));
    const m3ok = w.m3.filter((m) => m.ok).length; if (w.m3.length) wins.push(`Main 3: <b>${m3ok}/${w.m3.length}</b> priorities completed`);
    Store.all('goals').forEach((g) => (g.milestones || []).filter((m) => m.done && m.doneAt >= w.ws && m.doneAt <= w.we).forEach((m) => wins.push(`Milestone: <b>${esc(m.title)}</b> <span class="muted">— ${esc(g.title)}</span>`)));
    const bestDay = w.scores.slice().sort((a, b) => b.s.total - a.s.total)[0]; if (bestDay && bestDay.s.total) wins.push(`Best day: <b>${esc(fmtDay(bestDay.d, { weekday: 'long' }))}</b> with a score of ${bestDay.s.total}`);
    if (w.vids.length) wins.push(`Published <b>${w.vids.length}</b> video${w.vids.length === 1 ? '' : 's'}`);
    el.querySelector('#rWins').innerHTML = wins.length ? `<ul class="small" style="margin:0;padding-left:18px;display:grid;gap:6px">${wins.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<div class="empty">No completed high-priority work recorded yet.</div>';

    const fix = [];
    const first = [...Store.all('tasks').map((t) => t.date), ...Store.all('sessions').map((x) => x.date), ...Store.all('journal').map((j) => j.id), ...Store.all('days').filter((d) => (d.main3 || []).some((m) => m.text)).map((d) => d.id)].filter(Boolean).sort()[0];
    const counted = (d) => first && d >= first && d <= w.end;
    const worst = Object.entries(w.missCat).sort((a, b) => b[1] - a[1])[0];
    if (worst) fix.push(`<b>${worst[1]}</b> missed ${esc(worst[0])} task${worst[1] === 1 ? '' : 's'} — plan fewer, or protect the time.`);
    const lowFocus = w.days.filter((d) => counted(d) && d < today() && L.focusMin(d) < s.focusTarget / 2).length; if (lowFocus) fix.push(`<b>${lowFocus}</b> day${lowFocus === 1 ? '' : 's'} under half your focus target (${fmtDur(s.focusTarget / 2)}).`);
    const dist = Object.entries(w.distract).sort((a, b) => b[1] - a[1]); if (dist.length) fix.push(`Top distraction: <b>${esc(dist[0][0])}</b> (${dist[0][1]}×)${dist[1] ? `, then ${esc(dist[1][0])} (${dist[1][1]}×)` : ''}.`);
    const noJ = w.days.filter((d) => counted(d) && d < today() && !Store.get('journal', d)).length; if (noJ) fix.push(`Journal skipped on <b>${noJ}</b> day${noJ === 1 ? '' : 's'}.`);
    const noM3 = w.days.filter((d) => counted(d) && !L.getDay(d).main3.some((m) => m.text)).length; if (noM3) fix.push(`No Main 3 set on <b>${noM3}</b> day${noM3 === 1 ? '' : 's'}.`);
    el.querySelector('#rFix').innerHTML = fix.length ? `<ul class="small" style="margin:0;padding-left:18px;display:grid;gap:6px">${fix.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<div class="empty">Nothing flagged. Keep the bar where it is — or raise it.</div>';

    const jtxt = [];
    if (w.journal.length) {
      const en = w.journal.map((j) => j.energy).filter(Boolean);
      jtxt.push(`<p class="small">Mood <b>${moods.length ? (sum(moods) / moods.length).toFixed(1) : '—'}/5</b> · energy <b>${en.length ? (sum(en) / en.length).toFixed(1) : '—'}/5</b> across ${w.journal.length} entries.</p>`);
      const dis = w.journal.map((j) => j.answers?.distracted).filter(Boolean); if (dis.length) jtxt.push(`<p class="small" style="margin-top:8px"><span class="muted">You wrote about distractions:</span> ${dis.slice(0, 3).map((x) => '“' + esc(x.slice(0, 90)) + '”').join(' · ')}</p>`);
      const lr = w.journal.map((j) => j.answers?.learned).filter(Boolean); if (lr.length) jtxt.push(`<p class="small" style="margin-top:8px"><span class="muted">Lessons:</span> ${lr.slice(0, 3).map((x) => '“' + esc(x.slice(0, 90)) + '”').join(' · ')}</p>`);
    }
    el.querySelector('#rJournal').innerHTML = jtxt.join('') || '<div class="empty">No journal entries this week.</div>';
    el.querySelector('#rGoals').innerHTML = w.goals.length ? `<div class="grid" style="gap:12px">${w.goals.map((g) => `<div><div class="row small" style="justify-content:space-between"><b>${esc(g.title)}</b><span class="num">${g.from}% → ${g.to}%</span></div><div class="bar" style="margin-top:6px"><i style="width:${g.to}%"></i></div></div>`).join('')}</div>` : '<div class="empty">No goal moved this week. That’s the most important number on this page.</div>';

    const saved = Store.get('reviews', 'week-' + ws);
    const box = el.querySelector('#rAI');
    if (!box.querySelector('.thinking')) {
      box.innerHTML = saved ? `<div class="md">${L.md(saved.text)}</div>${m3Button(saved.text)}<p class="tiny muted" style="margin-top:8px">Generated ${esc(fmtDay(saved.date, { day: 'numeric', month: 'short' }))}. Press again to refresh with the latest data.</p>` : '<p class="small muted">Answers: what you did well, where time leaked, which habits hold you back, whether you’re progressing, what to change, and your top 3 for next week.</p>';
    }
    el.querySelector('[data-a="ai"] span').textContent = saved ? 'Regenerate report' : 'Generate report';
    const past = Store.all('reviews').filter((r) => r.type === 'week').sort((a, b) => b.week.localeCompare(a.week));
    el.querySelector('#rPast').innerHTML = past.length ? `<div class="tlist">${past.map((r) => `<div class="trow" data-week="${esc(r.week)}" style="cursor:pointer"><span class="ti">Week of ${esc(fmtDay(r.week, { day: 'numeric', month: 'long', year: 'numeric' }))}<small>${esc(r.text.replace(/#+\s*/g, '').slice(0, 110))}…</small></span><svg><use href="#i-right"/></svg></div>`).join('')}</div>` : '<div class="empty">Reports you generate are kept here.</div>';
  }
  function m3Button(text) {
    const sec = (text.split(/##\s*Top 3 priorities[^\n]*/i)[1] || '').split(/\n##/)[0];
    const items = sec.split('\n').map((x) => x.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').replace(/\*\*/g, '').trim()).filter((x) => x.length > 1).slice(0, 3);
    return items.length ? `<div class="row" style="margin-top:12px"><button class="btn sm" type="button" data-a="setm3" data-items="${esc(JSON.stringify(items.map((t) => t.slice(0, 120))))}">Use as Monday’s Main 3</button></div>` : '';
  }

  L.views.review = { mount, update: render, show: render };
})();
