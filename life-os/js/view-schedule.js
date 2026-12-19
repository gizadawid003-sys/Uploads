/* Life OS — My Schedule: day/week time-blocked calendar with drag-to-move and resize. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, today, addDays, toMin, fromMin, nowMin, fmtDay, fmtDur, catColor, Store, CATS } = L;

  let el, view = 'day', cur = null, drag = null, scrolled = false;

  function mount(root) {
    el = root;
    cur = today();
    view = innerWidth < 700 ? 'day' : 'week';
    el.innerHTML = `
      <div class="head"><div><h1>My Schedule</h1><p class="sub" id="sRange"></p></div>
        <div class="row"><button class="btn" type="button" data-a="rem"><svg><use href="#i-bell"/></svg><span>Reminders</span></button><button class="btn pri" type="button" data-a="new"><svg><use href="#i-plus"/></svg>Add task</button></div></div>
      <div class="row" style="margin-bottom:14px;justify-content:space-between">
        <div class="row"><div class="seg" id="sView"><button type="button" data-v="day">Day</button><button type="button" data-v="week">Week</button></div>
          <button class="btn sm icon" type="button" data-a="prev" aria-label="Previous"><svg><use href="#i-left"/></svg></button><button class="btn sm" type="button" data-a="today">Today</button><button class="btn sm icon" type="button" data-a="next" aria-label="Next"><svg><use href="#i-right"/></svg></button></div>
        <div class="legend">${CATS.map((c) => `<span><i class="dot" style="background:${c.color}"></i>${esc(c.id)}</span>`).join('')}<span><i class="dot" style="background:var(--bad)"></i>Missed</span></div>
      </div>
      <div class="cal-wrap" id="cal"></div>
      <p class="tiny muted" style="margin-top:8px">Tap empty space to add at that time. Drag a block (or its ⋮⋮ handle on touch) to move it; drag its bottom edge to resize. Tap the box to tick it off.</p>
      <div class="grid g2" style="margin-top:16px">
        <div class="card"><div class="card-h"><h3>Anytime</h3><button class="btn sm" type="button" data-a="autoslot">Auto-schedule</button></div><div id="sAny"></div></div>
        <div class="card"><div class="card-h"><h3>Missed recently</h3><button class="btn sm" type="button" data-a="rescueAll">Move all to today</button></div><div id="sMiss"></div></div>
      </div>`;
    el.addEventListener('click', onClick);
    el.querySelector('#cal').addEventListener('pointerdown', onDown);
  }

  const range = () => view === 'day' ? [cur] : Array.from({ length: 7 }, (_, i) => addDays(L.weekStart(cur), i));

  function layout(items) {
    // assign overlapping blocks to side-by-side lanes
    const sorted = items.slice().sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(b.end) - toMin(a.end));
    let cluster = [], clusterEnd = -1;
    const flush = () => { const lanes = []; cluster.forEach((it) => { let l = lanes.findIndex((end) => end <= toMin(it.start)); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = toMin(it.end); it._lane = l; }); cluster.forEach((it) => (it._lanes = lanes.length)); cluster = []; };
    sorted.forEach((it) => { if (toMin(it.start) >= clusterEnd) { flush(); clusterEnd = -1; } cluster.push(it); clusterEnd = Math.max(clusterEnd, toMin(it.end)); });
    flush();
    return sorted;
  }

  function render() {
    if (!el || drag) return;
    const s = L.settings();
    const ds = Math.max(0, Math.min(12, +s.dayStart || 6));
    const days = range();
    const td = today();
    const hourPx = 60;
    el.querySelector('#sRange').textContent = view === 'day' ? fmtDay(cur, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `${fmtDay(days[0], { day: 'numeric', month: 'short' })} – ${fmtDay(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}`;
    $$('#sView button', el).forEach((b) => b.classList.toggle('on', b.dataset.v === view));
    const cal = el.querySelector('#cal');
    const prevScroll = cal.querySelector('.cal-body')?.scrollTop;
    cal.style.setProperty('--days', days.length);
    const hours = Array.from({ length: 24 - ds }, (_, i) => ds + i);
    const nm = nowMin();
    const narrow = view === 'week' && cal.clientWidth < 760;
    cal.innerHTML = `<div class="cal-head"><div></div>${days.map((d) => `<div class="${d === td ? 'today' : ''}">${esc(fmtDay(d, { weekday: 'short' }))}<b>${L.pdate(d).getDate()}</b></div>`).join('')}</div>
      <div class="cal-body"><div class="cal-hours">${hours.map((h) => `<div>${h ? L.pad(h) + ':00' : ''}</div>`).join('')}</div>
      ${days.map((d) => {
        const items = L.tasksOn(d).filter((t) => t.start && t.end && toMin(t.end) > toMin(t.start)).concat(L.recurringOn(d));
        const evs = layout(items).map((t) => {
          const a = Math.max(toMin(t.start), ds * 60), b = toMin(t.end);
          if (b <= ds * 60) return '';
          const top = ((a - ds * 60) / 60) * hourPx, h = Math.max(18, ((b - a) / 60) * hourPx - 2);
          const soft = t.kind && !['task', 'event'].includes(t.kind);
          const w = 100 / (t._lanes || 1);
          const cls = ['ev', t.done ? 'done' : '', L.isMissed(t) ? 'missed' : '', soft ? 'soft' : '', t.recurring ? 'rec' : ''].join(' ');
          const small = h < 34;
          return `<div class="${cls}" data-id="${esc(t.id)}" style="--cc:${soft ? 'var(--neutral)' : catColor(t.category)};top:${top}px;height:${h}px;left:calc(${w * (t._lane || 0)}% + 3px);right:auto;width:calc(${w}% - 6px)" title="${esc(t.title)} · ${esc(t.start)}–${esc(t.end)}">
            <div class="et">${!t.recurring && !soft ? `<span class="ck" data-ck role="checkbox" aria-checked="${t.done ? 'true' : 'false'}" aria-label="Done">${t.done ? '<svg style="width:12px;height:12px;color:var(--panel);stroke-width:3"><use href="#i-check"/></svg>' : ''}</span>` : ''}<span>${esc(t.title)}</span></div>
            ${small || narrow && h < 50 ? '' : `<div class="em">${esc(t.start)}–${esc(t.end)}${t.recurring ? ' · recurring' : ''}</div>`}
            ${t.recurring ? '' : `<span class="grip" aria-hidden="true"><svg><use href="#i-grip"/></svg></span><span class="rsz"></span>`}
          </div>`;
        }).join('');
        const nowLine = d === td && nm >= ds * 60 ? `<div class="nowline" style="top:${((nm - ds * 60) / 60) * hourPx}px"></div>` : '';
        return `<div class="cal-col${d === td ? ' today' : ''}" data-date="${d}" style="height:${hours.length * hourPx}px">${evs}${nowLine}</div>`;
      }).join('')}</div>`;
    const body = cal.querySelector('.cal-body');
    if (prevScroll != null && scrolled) body.scrollTop = prevScroll;
    else { const first = Math.min(nm, ...days.flatMap((d) => L.tasksOn(d).filter((t) => t.start).map((t) => toMin(t.start)))); body.scrollTop = Math.max(0, ((Math.min(first, nm) - ds * 60) / 60) * hourPx - 40); scrolled = true; }

    // anytime + missed
    const any = days.flatMap((d) => L.tasksOn(d).filter((t) => !t.start && L.isWork(t)));
    el.querySelector('#sAny').innerHTML = any.length ? `<div class="tlist">${any.map((t) => row(t, view === 'week')).join('')}</div>` : '<div class="empty">No unscheduled tasks in view.</div>';
    const miss = [];
    for (let i = 1; i <= 14; i++) L.tasksOn(addDays(td, -i)).forEach((t) => { if (L.isWork(t) && !t.done) miss.push(t); });
    L.tasksOn(td).forEach((t) => { if (L.isMissed(t)) miss.unshift(t); });
    el.querySelector('#sMiss').innerHTML = miss.length ? `<div class="tlist">${miss.slice(0, 20).map((t) => row(t, true, true)).join('')}</div>` : '<div class="empty">Nothing missed in the last two weeks.</div>';
  }
  function row(t, showDate, rescue) {
    return `<div class="trow${t.done ? ' done' : ''}"><span class="dot" style="background:${catColor(t.category)}"></span><span class="ti" data-open="${esc(t.id)}" style="cursor:pointer">${esc(t.title)}<small>${showDate ? esc(fmtDay(t.date, { weekday: 'short', day: 'numeric', month: 'short' })) + ' · ' : ''}${t.start ? esc(t.start) + ' · ' : ''}${fmtDur(L.taskDur(t))} · ${esc(L.PRIO_LABEL[t.priority] || 'Medium')}</small></span>${rescue ? `<button class="btn sm" type="button" data-rescue="${esc(t.id)}">To today</button>` : ''}<label class="chkwrap"><input type="checkbox" class="chk" data-tick="${esc(t.id)}"${t.done ? ' checked' : ''} aria-label="Done"></label></div>`;
  }

  function rescue(ids) {
    const td = today();
    Store.tx('Moved to today', () => ids.forEach((id) => { const t = Store.get('tasks', id); if (!t) return; Store.remove('tasks', id); L.addTaskSmart({ ...t, date: td, start: null, minutes: L.taskDur(t), autoSlot: true }); }));
    L.toast(`Moved ${ids.length} to today`, { undo: true });
  }

  function onClick(e) {
    if (e.target.closest('[data-ck]')) return; // handled on pointerup
    const tick = e.target.closest('[data-tick]'); if (tick) { L.toggleTask(tick.dataset.tick); return; }
    const op = e.target.closest('[data-open]'); if (op) { const t = Store.get('tasks', op.dataset.open); if (t) L.openTask(t); return; }
    const rs = e.target.closest('[data-rescue]'); if (rs) { rescue([rs.dataset.rescue]); return; }
    const vb = e.target.closest('#sView [data-v]'); if (vb) { view = vb.dataset.v; scrolled = false; render(); return; }
    const a = e.target.closest('[data-a]');
    if (a) {
      const k = a.dataset.a;
      if (k === 'prev') cur = addDays(cur, view === 'day' ? -1 : -7);
      else if (k === 'next') cur = addDays(cur, view === 'day' ? 1 : 7);
      else if (k === 'today') cur = today();
      else if (k === 'new') return L.openTask(null, { date: cur });
      else if (k === 'rem') return L.openReminders(range().flatMap((d) => L.tasksOn(d)).filter((t) => t.date >= today()));
      else if (k === 'autoslot') {
        const any = range().flatMap((d) => L.tasksOn(d).filter((t) => !t.start && L.isWork(t) && !t.done && t.date >= today()));
        if (!any.length) return L.toast('Nothing to schedule');
        let placed = 0;
        Store.tx('Auto-scheduled', () => any.forEach((t) => { Store.remove('tasks', t.id); const n = L.addTaskSmart({ ...t, start: null, minutes: L.taskDur(t), autoSlot: true }); if (n.start) placed++; }));
        L.toast(`Scheduled ${placed} of ${any.length}${placed < any.length ? ' — the rest have no free slot' : ''}`, { undo: true });
        return;
      } else if (k === 'rescueAll') {
        const ids = $$('[data-rescue]', el).map((b) => b.dataset.rescue);
        if (ids.length) rescue(ids);
        return;
      }
      scrolled = false; render();
    }
  }

  /* ---------- drag / resize / tap ---------- */
  function onDown(e) {
    const ev = e.target.closest('.ev');
    const col = e.target.closest('.cal-col');
    if (!ev) {
      if (col && e.target === col && e.button === 0) {
        const up = (e2) => { col.removeEventListener('pointerup', up); if (Math.abs(e2.clientY - e.clientY) > 6) return; const r = col.getBoundingClientRect(); const ds = L.settings().dayStart || 6; const m = Math.floor((((e2.clientY - r.top) / 60) * 60 + ds * 60) / 30) * 30; L.openTask(null, { date: col.dataset.date, start: fromMin(m) }); };
        col.addEventListener('pointerup', up);
      }
      return;
    }
    const id = ev.dataset.id;
    if (ev.classList.contains('rec')) { if (e.button === 0) L.toast('Recurring commitment — edit it in Settings'); return; }
    const t = Store.get('tasks', id); if (!t) return;
    const isCk = !!e.target.closest('[data-ck]');
    const isRsz = !!e.target.closest('.rsz');
    const isGrip = !!e.target.closest('.grip');
    const touch = e.pointerType !== 'mouse';
    if (touch && !isGrip && !isRsz) { // touch: tap only (scrolling stays native)
      const up = (e2) => { ev.removeEventListener('pointerup', up); if (Math.abs(e2.clientY - e.clientY) < 8 && Math.abs(e2.clientX - e.clientX) < 8) { if (isCk) L.toggleTask(id); else L.openTask(t); } };
      ev.addEventListener('pointerup', up, { once: true });
      return;
    }
    e.preventDefault();
    const s0 = toMin(t.start), e0 = toMin(t.end);
    drag = { id, t, ev, x: e.clientX, y: e.clientY, s0, e0, mode: isRsz ? 'resize' : 'move', moved: false, date: t.date, isCk };
    ev.setPointerCapture(e.pointerId);
    const body = el.querySelector('.cal-body');
    const cols = $$('.cal-col', el);
    const move = (m) => {
      const dy = m.clientY - drag.y, dx = m.clientX - drag.x;
      if (!drag.moved && Math.abs(dy) < 5 && Math.abs(dx) < 5) return;
      drag.moved = true; ev.classList.add('dragging');
      const dmin = Math.round(dy / 15) * 15; // 60px per hour → 15px per 15 min
      if (drag.mode === 'resize') {
        const ne = Math.max(s0 + 15, Math.min(1439, e0 + dmin));
        ev.style.height = Math.max(18, ((ne - s0) / 60) * 60 - 2) + 'px';
        drag.ns = s0; drag.ne = ne;
      } else {
        const len = e0 - s0;
        const ns = Math.max(0, Math.min(1439 - len, s0 + dmin));
        drag.ns = ns; drag.ne = ns + len;
        let target = ev.parentElement;
        if (cols.length > 1) { const c = cols.find((c2) => { const r = c2.getBoundingClientRect(); return m.clientX >= r.left && m.clientX < r.right; }); if (c && c !== target) { c.append(ev); target = c; } }
        drag.date = target.dataset.date;
        ev.style.top = ((ns - (L.settings().dayStart || 6) * 60) / 60) * 60 + 'px';
        ev.style.left = '3px'; ev.style.width = 'calc(100% - 6px)';
        const em = ev.querySelector('.em'); if (em) em.textContent = fromMin(ns) + '–' + fromMin(ns + len);
      }
      const br = body.getBoundingClientRect();
      if (m.clientY > br.bottom - 30) body.scrollTop += 12; else if (m.clientY < br.top + 30) body.scrollTop -= 12;
    };
    const end = () => {
      ev.removeEventListener('pointermove', move);
      ev.removeEventListener('pointerup', end);
      ev.removeEventListener('pointercancel', end);
      const d = drag; drag = null;
      if (!d.moved) { if (d.isCk) L.toggleTask(id); else if (!isGrip) L.openTask(t); render(); return; }
      if (d.ns === s0 && d.ne === e0 && d.date === t.date) { render(); return; }
      Store.tx(d.mode === 'resize' ? 'Resized task' : 'Moved task', () => Store.put('tasks', { ...t, date: d.date, start: fromMin(d.ns), end: fromMin(d.ne), minutes: d.ne - d.ns }));
      L.toast(`${t.title} → ${d.date !== t.date ? fmtDay(d.date, { weekday: 'short' }) + ' ' : ''}${fromMin(d.ns)}–${fromMin(d.ne)}`, { undo: true });
    };
    ev.addEventListener('pointermove', move);
    ev.addEventListener('pointerup', end);
    ev.addEventListener('pointercancel', end);
  }

  L.views.schedule = { mount, update: render, show: () => { scrolled = false; render(); }, setDate: (d) => { cur = d; view = 'day'; } };
})();
