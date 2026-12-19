/* Life OS — scheduling engine, offline language parser, Apple Reminders + calendar exports.
   The AI decides WHAT matters and how long it takes; this engine guarantees a realistic,
   non-overlapping timetable with meals, breaks and slack. */
'use strict';
(function () {
  const L = window.LOS;
  const { toMin, fromMin, pdate, addDays, today, nowMin, uid, clamp } = L;

  /* Recurring weekly commitments (school, training, work shifts) that apply to a date. */
  L.recurringOn = function (date) {
    const wd = pdate(date).getDay();
    return (L.settings().recurring || [])
      .filter((r) => r.on !== false && Array.isArray(r.days) && r.days.includes(wd) && toMin(r.start) != null && toMin(r.end) != null)
      .map((r) => ({ id: 'rec-' + r.id + '-' + date, title: r.title, start: r.start, end: r.end, date, kind: 'event', category: r.category || 'Other', recurring: true, done: false }));
  };

  const PRI = { high: 0, medium: 1, low: 2 };
  const roundUp = (m, step = 5) => Math.ceil(m / step) * step;

  /**
   * Build a timetable.
   * opts: { date, items:[{title,minutes,category,priority,fixedStart,energy,preferred,notes,goalId,existingId}],
   *         from (minutes), keep:[tasks that stay where they are], meals:true, routines:true }
   * returns { blocks:[{title,start,end,category,priority,kind,notes,goalId,existingId,fixed}], overflow:[items], freeMin, workMin }
   */
  L.buildSchedule = function (opts) {
    const s = L.settings();
    const date = opts.date || today();
    const wake = toMin(s.wake) ?? 420;
    let sleep = toMin(s.sleep) ?? 1350;
    if (sleep <= wake) sleep = Math.min(1439, wake + 16 * 60);
    const from = clamp(roundUp(opts.from ?? wake), 0, 1439);
    const dayEnd = sleep - 30; // leave a wind-down slot
    const busy = []; // {start,end}
    const blocks = [];
    const addBusy = (a, b) => { busy.push({ start: a, end: b }); busy.sort((x, y) => x.start - y.start); };
    const overlaps = (a, b) => busy.some((x) => a < x.end && b > x.start);

    // 1. things that don't move
    (opts.keep || []).forEach((t) => { const a = toMin(t.start), b = toMin(t.end); if (a != null && b != null && b > a) addBusy(a, b); });
    // 15 min either side of a fixed commitment for travel / getting ready
    L.recurringOn(date).forEach((r) => addBusy(Math.max(0, toMin(r.start) - 15), Math.min(1439, toMin(r.end) + 15)));

    const items = (opts.items || []).map((it) => ({ ...it, minutes: clamp(Math.round(+it.minutes || 30), 5, 600) }));
    const fixed = items.filter((it) => toMin(it.fixedStart) != null);
    const flex = items.filter((it) => toMin(it.fixedStart) == null);
    fixed.forEach((it) => {
      const a = toMin(it.fixedStart), b = Math.min(1439, a + it.minutes);
      if (b <= from && date === today() && opts.from != null) { flex.push({ ...it, fixedStart: null }); return; }
      addBusy(a, b);
      blocks.push({ ...it, start: fromMin(a), end: fromMin(b), kind: it.kind === 'event' || /appointment|meeting|lesson|class|dentist|doctor|interview|exam/i.test(it.title) ? 'event' : 'task', fixed: true });
    });

    // 2. routines and meals
    const keepTitles = new Set((opts.keep || []).map((t) => (t.title || '').toLowerCase()));
    if (opts.routines !== false && from <= wake + 10 && !overlaps(wake, wake + 30)) {
      addBusy(wake, wake + 30);
      blocks.push({ title: 'Wake up & morning routine', start: fromMin(wake), end: fromMin(wake + 30), kind: 'routine', category: 'Personal', priority: 'low', notes: 'Water, get dressed, review today’s Main 3' });
    }
    if (opts.meals !== false) {
      (s.meals || []).filter((m) => !m.off).forEach((m) => {
        const a = toMin(m.time); const len = clamp(+m.min || 30, 10, 120);
        if (a == null || keepTitles.has(m.title.toLowerCase())) return;
        let st = a;
        if (st < from) { if (from - st > 60) return; st = from; }
        // slide the meal up to 45 min later if it collides with something fixed
        let tries = 0;
        while (overlaps(st, st + len) && tries < 9) { st += 5; tries++; }
        if (overlaps(st, st + len) || st + len > sleep) return;
        addBusy(st, st + len);
        blocks.push({ title: m.title, start: fromMin(st), end: fromMin(st + len), kind: 'meal', category: 'Personal', priority: 'low' });
      });
    }
    if (opts.routines !== false && dayEnd > from && !overlaps(dayEnd, sleep)) {
      addBusy(dayEnd, sleep);
      blocks.push({ title: 'Wind down + journal', start: fromMin(dayEnd), end: fromMin(sleep), kind: 'routine', category: 'Personal', priority: 'low', notes: 'Journal, plan tomorrow, screens away' });
    }

    // 3. capacity: never plan more than ~80% of the free time
    const freeIn = (a, b) => { let free = 0, cur = a; busy.filter((x) => x.end > a && x.start < b).forEach((x) => { if (x.start > cur) free += x.start - cur; cur = Math.max(cur, x.end); }); if (b > cur) free += b - cur; return free; };
    const freeMin = freeIn(from, dayEnd);
    const capacity = Math.floor(freeMin * 0.8);

    const peakWin = { morning: [wake, 720], afternoon: [720, 1020], evening: [1020, dayEnd] };
    flex.sort((a, b) => (PRI[a.priority] ?? 1) - (PRI[b.priority] ?? 1) || (a.energy === 'deep' ? -1 : 0) - (b.energy === 'deep' ? -1 : 0) || b.minutes - a.minutes);

    const findSlot = (len, ws, we) => {
      ws = Math.max(ws, from); we = Math.min(we, dayEnd);
      let cur = roundUp(ws);
      for (const x of busy) {
        if (x.end <= cur) continue;
        if (x.start - cur >= len && cur + len <= we) return cur;
        cur = roundUp(Math.max(cur, x.end));
        if (cur >= we) break;
      }
      return cur + len <= we ? cur : null;
    };

    let used = 0;
    const overflow = [];
    for (const it of flex) {
      if (used + it.minutes > capacity) { overflow.push(it); continue; }
      const chunks = it.minutes > 120 ? (() => { const n = Math.ceil(it.minutes / 90); const each = roundUp(it.minutes / n); return Array.from({ length: n }, (_, i) => ({ ...it, minutes: each, title: `${it.title} (part ${i + 1}/${n})` })); })() : [it];
      const wins = [];
      if (it.preferred && peakWin[it.preferred]) wins.push(peakWin[it.preferred]);
      if (it.energy === 'deep' && peakWin[s.peak]) wins.push(peakWin[s.peak]);
      wins.push([from, dayEnd]);
      const placed = [];
      const saved = busy.slice();
      for (const ch of chunks) {
        let st = null;
        for (const w of wins) { st = findSlot(ch.minutes, w[0], w[1]); if (st != null) break; }
        if (st == null) break;
        const en = st + ch.minutes;
        addBusy(st, en);
        placed.push({ ...ch, start: fromMin(st), end: fromMin(en), kind: 'task' });
        // recovery after demanding blocks; small buffer otherwise
        const br = ch.minutes >= 90 ? 15 : ch.minutes >= 50 ? 10 : 0;
        if (br && !overlaps(en, en + br) && en + br <= dayEnd) { addBusy(en, en + br); placed.push({ title: 'Break', start: fromMin(en), end: fromMin(en + br), kind: 'break', category: 'Personal', priority: 'low', notes: 'Stand up, water, no phone scrolling' }); }
        else if (!overlaps(en, en + 5) && en + 5 <= dayEnd) addBusy(en, en + 5);
      }
      if (placed.filter((p) => p.kind === 'task').length < chunks.length) {
        // couldn't fit the whole thing: undo partial placement
        busy.splice(0, busy.length, ...saved);
        overflow.push(it);
        continue;
      }
      used += it.minutes;
      blocks.push(...placed);
    }
    blocks.sort((a, b) => toMin(a.start) - toMin(b.start));
    return { blocks, overflow, freeMin, workMin: used, from: fromMin(from) };
  };

  /* ---------------- offline natural-language parser (used when AI is unavailable) ---------------- */
  const CAT_RULES = [
    ['Content Creation', /youtube|tiktok|video|vlog|edit(ing)?\b|film|record|thumbnail|script|upload|content|reel|short/i],
    ['Education', /study|revis|homework|assignment|essay|learn|course|school|gcse|exam|maths?|english|science|history|psycholog|physics|chemistry|biology|reading|read\b|lesson|flashcard|past paper/i],
    ['Fitness', /gym|exercise|workout|train(ing)?\b|run\b|running|bench|lift|squat|deadlift|cardio|walk|stretch|football|swim/i],
    ['Work', /work\b|client|email|trade|trading|xauusd|gold|chart|market|backtest|business|sell|sales|plan(s)? for|meeting|invoice|job/i],
    ['Personal', /appointment|doctor|dentist|family|friend|clean|shop|laundry|haircut|call\b|cook|errand|room/i],
  ];
  const DEF_MIN = { 'Content Creation': 90, Education: 60, Fitness: 60, Work: 60, Personal: 45, Other: 45 };
  const WD = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

  function parseDuration(s) {
    let m;
    if ((m = s.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b(?:\s*(?:and\s*)?(\d+)\s*(?:minutes?|mins?|m)\b)?/i))) return Math.round(+m[1] * 60 + (+m[2] || 0));
    if (/hour and a half|1\.5 ?h/i.test(s)) return 90;
    if (/half an hour|half hour/i.test(s)) return 30;
    if (/an hour|one hour|1 hour/i.test(s)) return 60;
    if (/two hours/i.test(s)) return 120;
    if ((m = s.match(/(\d+)\s*(?:minutes?|mins?|m)\b/i))) return +m[1];
    return null;
  }
  function parseTime(s) {
    const m = s.match(/(?:\bat\b|@|\bfrom\b|\bby\b)\s*(\d{1,2})(?::|\.)?(\d{2})?\s*(am|pm)?/i) || s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i) || s.match(/\b(\d{1,2}):(\d{2})\b()/);
    if (!m) return null;
    let h = +m[1]; const mi = +m[2] || 0; const ap = (m[3] || '').toLowerCase();
    if (h > 23 || mi > 59) return null;
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    if (!ap && h >= 1 && h <= 7) h += 12; // "at 4" means 4pm in a day plan
    return L.pad(h) + ':' + L.pad(mi);
  }
  function parseDate(s, base) {
    if (/\btomorrow\b/i.test(s)) return addDays(base, 1);
    if (/\btoday\b|\btonight\b/i.test(s)) return base;
    const m = s.match(/\b(?:on\s+|next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
    if (m) { const target = WD.indexOf(m[1].toLowerCase()); let d = base; for (let i = 1; i <= 7; i++) { d = addDays(base, i); if (pdate(d).getDay() === target) break; } return d; }
    return null;
  }
  function cleanTitle(seg) {
    let t = seg
      .replace(/\b(i\s+(need|have|want|got)\s+to|i\s+need|i\s+have|i'?ll|please|plan my day[.:]?|add|schedule|also|then|and\s+then|i've got|i've|my\b)\b/gi, ' ')
      .replace(/\b(spend|for|about|around|roughly|at least)\b\s*/gi, ' ')
      .replace(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b(\s*(and\s*)?\d+\s*(minutes?|mins?|m)\b)?/gi, ' ')
      .replace(/\b(an|one|two|half an|half)\s+hours?\b|\bhour and a half\b/gi, ' ')
      .replace(/(\bat\b|@|\bby\b)\s*\d{1,2}([:.]\d{2})?\s*(am|pm)?/gi, ' ')
      .replace(/\b\d{1,2}(:\d{2})?\s*(am|pm)\b/gi, ' ')
      .replace(/\b(tomorrow|today|tonight|on (mon|tues|wednes|thurs|fri|satur|sun)day|(mon|tues|wednes|thurs|fri|satur|sun)day)\b/gi, ' ')
      .replace(/\b(high|top|low|medium|urgent)[\s-]*(priority|prio)\b|\b(priority|prio)\s*(high|low|medium)\b|\b(low|not)\s+(important|urgent)\b|\burgent(ly)?\b|\bimportant\b|\bp[123]\b/gi, ' ')
      .replace(/\bof\b\s*/i, ' ')
      .replace(/^\s*(on|to|work on|working on|do|doing)\b/i, ' ')
      .replace(/\s+/g, ' ').trim().replace(/^[,.\-–\s]+|[,.\-–\s]+$/g, '');
    t = t.replace(/^(and|but|so)\s+/i, '').replace(/^(work on|working on|do|doing|on|to)\s+/i, '').replace(/^(a|an|the)\s+/i, '');
    return t ? t[0].toUpperCase() + t.slice(1) : '';
  }
  L.parseNL = function (text, baseDate = today()) {
    const parts = String(text).replace(/\b(also|then)\b/gi, ',').split(/[,;\n]+|\.\s+|\band\b(?=\s+(?:i\s|an?\s|\d|spend|do|go|work|study|exercise|complete|finish|have|revise|edit|film|record|train|gym|read|learn))/i).map((x) => x.trim()).filter(Boolean);
    const tasks = [];
    let docDate = parseDate(text, baseDate);
    for (const seg of parts) {
      if (/^(plan my day|i (have|need)\s*:?)$/i.test(seg)) continue;
      const title = cleanTitle(seg);
      if (!title || title.length < 2) continue;
      const cat = (CAT_RULES.find(([, re]) => re.test(seg)) || ['Other'])[0];
      const fixedStart = parseTime(seg);
      const dur = parseDuration(seg) || (fixedStart && /appointment|meeting|doctor|dentist/i.test(seg) ? 60 : DEF_MIN[cat]);
      const lowP = /\b(low[\s-]*prio(rity)?|prio(rity)?\s*low|not (important|urgent)|p3|if (i have|there'?s) time)\b/i.test(seg);
      const highP = !lowP && /\b(high|top)[\s-]*prio(rity)?\b|\bprio(rity)?\s*high\b|\bp1\b|urgent|important|assignment|homework|\bdue\b|deadline|exam|\btest\b|\bmust\b|coursework/i.test(seg);
      const medP = /\bmedium[\s-]*prio(rity)?\b|\bp2\b/i.test(seg);
      tasks.push({
        title, minutes: dur, category: cat,
        priority: highP ? 'high' : lowP ? 'low' : medP ? 'medium' : cat === 'Personal' && !fixedStart ? 'low' : 'medium',
        fixedStart, date: parseDate(seg, baseDate) || docDate || baseDate,
        energy: ['Education', 'Content Creation', 'Work'].includes(cat) ? 'deep' : 'light',
        preferred: /morning/i.test(seg) ? 'morning' : /afternoon/i.test(seg) ? 'afternoon' : /evening|tonight/i.test(seg) ? 'evening' : 'any',
        notes: '',
      });
    }
    const pri = tasks.filter((t) => t.priority === 'high').concat(tasks.filter((t) => t.priority !== 'high')).slice(0, 3).map((t) => t.title);
    return { tasks, priorities: pri, questions: [], summary: '', offline: true };
  };
  L.parseTimeHint = (text) => { const m = String(text).match(/(?:it'?s|now)\s*(?:now\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i); if (!m) return null; let h = +m[1]; const ap = (m[3] || '').toLowerCase(); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; if (!ap && h < 8) h += 12; return h * 60 + (+m[2] || 0); };

  /* ---------------- Apple Reminders (via iOS Shortcut) ---------------- */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  L.shortcutDate = (date, start) => {
    const d = pdate(date);
    let s = `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    const m = toMin(start);
    if (m != null) { const h = Math.floor(m / 60), mi = m % 60; s += ` at ${((h + 11) % 12) + 1}:${L.pad(mi)} ${h < 12 ? 'AM' : 'PM'}`; }
    return s;
  };
  const flat = (s) => String(s || '').replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  /** One line per task: Title|Due date|Notes — the Shortcut splits on new lines, then on "|". */
  L.remindersPayload = (tasks) => tasks.map((t) => [flat(t.title) || 'Task', L.shortcutDate(t.date, t.start), flat(t.notes) || `${t.category || 'Task'} · ${L.PRIO_LABEL[t.priority] || 'Medium'} priority${t.end ? ' · until ' + t.end : ''}`].join('|')).join('\n');
  L.shortcutURL = (name, payload) => 'shortcuts://run-shortcut?name=' + encodeURIComponent(name) + '&input=text&text=' + encodeURIComponent(payload);
  L.plainList = (tasks) => tasks.map((t) => `${t.start ? t.start + (t.end ? '–' + t.end : '') + '  ' : ''}${t.title}${t.category ? ' [' + t.category + ']' : ''}`).join('\n');

  /* ---------------- .ics calendar file (Calendar alerts as a backup) ---------------- */
  const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const fold = (line) => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); } out.push(s); return out.join('\r\n'); };
  const icsDT = (date, hm) => date.replace(/-/g, '') + 'T' + hm.replace(':', '') + '00';
  L.toICS = (tasks, alertMin = 5) => {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Life OS//Daily plan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    tasks.filter((t) => t.start).forEach((t) => {
      const end = t.end || fromMin(toMin(t.start) + 30);
      lines.push('BEGIN:VEVENT', 'UID:' + (t.id || uid()) + '@life-os', 'DTSTAMP:' + stamp, 'DTSTART:' + icsDT(t.date, t.start), 'DTEND:' + icsDT(t.date, end), 'SUMMARY:' + icsEsc(t.title), 'DESCRIPTION:' + icsEsc(t.notes || (t.category || '') + ' · ' + (L.PRIO_LABEL[t.priority] || '') + ' priority'), 'CATEGORIES:' + icsEsc(t.category || 'Other'));
      if (alertMin >= 0) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(t.title), 'TRIGGER:-PT' + Math.max(0, alertMin) + 'M', 'END:VALARM');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  };
})();
