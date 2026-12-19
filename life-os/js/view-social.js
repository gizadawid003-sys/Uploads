/* Life OS — YouTube & TikTok analytics. Real numbers only: entered by you (Manual) or pulled
   through your vidIQ connector (vidIQ). Nothing is estimated or invented. */
'use strict';
(function () {
  const L = window.LOS;
  const { $, $$, esc, today, addDays, fmtDay, fmtNum, fmtCompact, fmtDur, Store, uid, sum, daysBetween } = L;

  const PLAT = {
    youtube: { name: 'YouTube', fields: [
      ['subscribers', 'Subscribers'], ['views', 'Total views'], ['watchHours', 'Watch time (hours)'], ['avgViewDur', 'Avg view duration (sec)'],
      ['impressions', 'Impressions'], ['ctr', 'Click-through rate (%)'], ['videos', 'Videos uploaded'] ], main: 'subscribers' },
    tiktok: { name: 'TikTok', fields: [
      ['followers', 'Followers'], ['views', 'Total video views'], ['likes', 'Likes'], ['comments', 'Comments'], ['shares', 'Shares'], ['profileViews', 'Profile views'], ['videos', 'Videos posted'] ], main: 'followers' },
  };
  const GOAL_METRICS = { subscribers: 'Subscribers', followers: 'Followers', views: 'Total views', monthViews: 'Views this month', weekUploads: 'Uploads this week' };

  let el, tab = 'youtube', metric = { youtube: 'subscribers', tiktok: 'followers' }, gran = 'daily', vfilter = 'all', vsort = 'date';
  let mcp = null, mcpState = 'checking';

  const snaps = (p) => Store.all('snapshots').filter((s) => s.platform === p).sort((a, b) => a.date.localeCompare(b.date) || (a.updatedAt || 0) - (b.updatedAt || 0));
  const latest = (p, k) => { const a = snaps(p).filter((s) => s.m && s.m[k] != null && s.m[k] !== ''); return a[a.length - 1] || null; };
  const valueAt = (p, k, date) => { const a = snaps(p).filter((s) => s.date <= date && s.m && s.m[k] != null && s.m[k] !== ''); return a.length ? a[a.length - 1] : null; };
  const eng = (v) => (+v.views ? ((+v.likes || 0) + (+v.comments || 0) + (+v.shares || 0)) / +v.views : null);
  const pct = (x) => (x == null ? '—' : (x * 100).toFixed(1) + '%');

  L.socialSummary = function () {
    const out = {};
    for (const p of Object.keys(PLAT)) {
      const m = {};
      PLAT[p].fields.forEach(([k]) => { const l = latest(p, k); if (l) { const w = valueAt(p, k, addDays(today(), -7)), mo = valueAt(p, k, addDays(today(), -30)); m[k] = { value: +l.m[k], date: l.date, source: l.source, change7d: w && w !== l ? +l.m[k] - +w.m[k] : null, change30d: mo && mo !== l ? +l.m[k] - +mo.m[k] : null }; } });
      out[p] = { metrics: m, videos: Store.all('videos').filter((v) => v.platform === p).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25).map((v) => ({ title: v.title, date: v.date, views: +v.views || 0, likes: +v.likes || 0, comments: +v.comments || 0, shares: +v.shares || 0, engagement: eng(v), notes: v.notes || '' })) };
    }
    out.targets = Store.all('sgoals').map((g) => ({ platform: g.platform, metric: GOAL_METRICS[g.metric], target: g.target, current: goalCurrent(g), deadline: g.deadline }));
    return out;
  };

  function goalCurrent(g) {
    const d = today();
    if (g.metric === 'weekUploads') { const ws = L.weekStart(d); return Store.all('videos').filter((v) => v.platform === g.platform && v.date >= ws && v.date <= d).length; }
    if (g.metric === 'monthViews') { const ms = d.slice(0, 8) + '01'; const a = latest(g.platform, 'views'), b = valueAt(g.platform, 'views', addDays(ms, -1)); return a ? +a.m.views - (b ? +b.m.views : +a.m.views) : 0; }
    const l = latest(g.platform, g.metric); return l ? +l.m[g.metric] : 0;
  }

  function mount(root) {
    el = root;
    el.innerHTML = `
      <div class="head"><div><h1>Social Media Analytics</h1><p class="sub">YouTube and TikTok in one place. Every number is labelled <span class="pill src-manual">Manual</span> or <span class="pill src-vidiq">vidIQ</span> — nothing here is estimated.</p></div></div>
      <div class="seg" id="soTabs" style="margin-bottom:16px"><button type="button" data-t="youtube">YouTube</button><button type="button" data-t="tiktok">TikTok</button><button type="button" data-t="content">Content tracker</button><button type="button" data-t="analysis">Growth analysis</button><button type="button" data-t="targets">Targets</button></div>
      <div id="soBody"></div>`;
    el.addEventListener('click', onClick);
    el.addEventListener('change', (e) => {
      if (e.target.id === 'soMetric') { metric[tab] = e.target.value; render(); }
      if (e.target.id === 'soFilter') { vfilter = e.target.value; render(); }
    });
    initMcp();
  }

  async function initMcp() {
    try { mcp = window.claude && window.claude.use ? await window.claude.use('mcp') : null; } catch (e) { mcp = null; }
    if (!mcp) { mcpState = 'none'; render(); return; }
    try { const l = await mcp.listTools('vidIQ'); const s = l.servers && l.servers[0]; mcpState = !s ? 'missing' : s.authStatus === 'needs_reauth' ? 'reauth' : 'ok'; }
    catch (e) { mcpState = e && e.code === 'held_export' ? 'none' : 'ok'; }
    render();
  }
  function mcpErr(e) {
    const c = e && e.code;
    if (c === 'server_not_connected') return 'vidIQ isn’t connected — add it in claude.ai Settings → Connectors.';
    if (c === 'needs_reauth') return 'vidIQ needs reconnecting — claude.ai Settings → Connectors.';
    if (c === 'not_in_manifest' || c === 'approval_required') return 'You haven’t allowed this page to use vidIQ. Press the button again and choose Allow.';
    if (c === 'blocked_by_policy') return 'That vidIQ tool isn’t available here.';
    if (c === 'tool_error') return 'vidIQ reported an error: ' + String(e.message || '').slice(0, 160);
    return 'vidIQ couldn’t be reached. Try again in a moment.';
  }
  const pickNum = (obj, re) => { let found = null; const walk = (o, depth) => { if (found != null || !o || typeof o !== 'object' || depth > 4) return; for (const [k, v] of Object.entries(o)) { if (found != null) return; if (re.test(k) && (typeof v === 'number' || (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v)))) { found = +v; return; } if (v && typeof v === 'object') walk(v, depth + 1); } }; walk(obj, 0); return found; };

  async function syncYouTube(btn) {
    btn.disabled = true; btn.textContent = 'Syncing…';
    try {
      const r = await mcp.callTool('vidIQ', 'vidiq_user_channels', {});
      const p = r.payload || {};
      const ch = (p.channels || [])[0];
      if (!ch) { L.modal({ title: 'No YouTube channel in vidIQ', body: `<p class="ink2">vidIQ is connected${p.authenticatedAs ? ' as ' + esc(p.authenticatedAs) : ''}, but no YouTube channel is authorised there yet. Connect your channel at app.vidiq.com (or ask Claude “connect my YouTube channel to vidIQ”), then press Sync again.</p><p class="small muted">Until then, add your numbers manually below — they’re labelled Manual.</p>` }); return; }
      const m = {};
      if (ch.subscriberCount != null) m.subscribers = +ch.subscriberCount;
      if (ch.viewCount != null) m.views = +ch.viewCount;
      if (ch.videoCount != null) m.videos = +ch.videoCount;
      const id = 'youtube-' + today();
      const prev = Store.get('snapshots', id);
      Store.put('snapshots', { id, platform: 'youtube', date: today(), source: 'vidIQ', channel: ch.title || ch.handle || '', channelId: ch.id || ch.channelId || '', m: { ...(prev ? prev.m : {}), ...m } });
      L.toast(`Synced ${ch.title || 'channel'} from vidIQ`);
    } catch (e) { L.toast(mcpErr(e), { bad: true, ms: 6000 }); }
    finally { btn.disabled = false; btn.textContent = 'Sync from vidIQ'; }
  }
  async function syncYouTubeDeep(btn) {
    const ok = await L.confirmBox('This pulls the last 28 days of watch time and average view duration from YouTube Analytics through vidIQ. It costs 5 vidIQ credits each time.', { title: 'Use 5 vidIQ credits?', okLabel: 'Pull analytics' });
    if (!ok) return;
    const chId = (snaps('youtube').reverse().find((s) => s.channelId) || {}).channelId;
    if (!chId) { L.toast('Press “Sync from vidIQ” first so the channel is known'); return; }
    btn.disabled = true;
    try {
      const r = await mcp.callTool('vidIQ', 'vidiq_channel_analytics', { channelId: chId, metrics: ['views', 'estimatedMinutesWatched', 'averageViewDuration', 'subscribersGained'], startDate: addDays(today(), -28), endDate: today() });
      const p = r.payload || {};
      let mins = pickNum(p, /estimatedMinutesWatched/i), avd = pickNum(p, /averageViewDuration/i);
      if (mins == null && Array.isArray(p.rows) && Array.isArray(p.columnHeaders)) { const hi = p.columnHeaders.findIndex((h) => /estimatedMinutesWatched/i.test(h.name || h)); const ai = p.columnHeaders.findIndex((h) => /averageViewDuration/i.test(h.name || h)); if (hi >= 0) mins = sum(p.rows, (row) => row[hi]); if (ai >= 0) avd = sum(p.rows, (row) => row[ai]) / p.rows.length; }
      if (mins == null && avd == null) { L.modal({ title: 'Unexpected vidIQ answer', body: `<p class="ink2 small">The analytics came back in a shape this page doesn’t recognise yet, so nothing was saved. Raw answer:</p><pre class="payload">${esc(JSON.stringify(p, null, 1).slice(0, 4000))}</pre>` }); return; }
      const id = 'youtube-' + today(); const prev = Store.get('snapshots', id) || { id, platform: 'youtube', date: today(), source: 'vidIQ', m: {} };
      Store.put('snapshots', { ...prev, source: 'vidIQ', m: { ...prev.m, ...(mins != null ? { watchHours: Math.round(mins / 6) / 10 } : {}), ...(avd != null ? { avgViewDur: Math.round(avd) } : {}) }, note: 'Watch time = last 28 days' });
      L.toast('Pulled 28-day analytics from vidIQ');
    } catch (e) { L.toast(mcpErr(e), { bad: true, ms: 6000 }); }
    finally { btn.disabled = false; }
  }
  async function syncTikTok(btn) {
    const ok = await L.confirmBox('Pull your TikTok followers, likes and video count through vidIQ. This costs 5 vidIQ credits each time.', { title: 'Use 5 vidIQ credits?', okLabel: 'Sync TikTok' });
    if (!ok) return;
    btn.disabled = true;
    try {
      const r = await mcp.callTool('vidIQ', 'vidiq_tiktok_my_account_analytics', {});
      const p = r.payload || {};
      const m = {};
      const f = pickNum(p, /^follower(s|_count|Count)?$/i); if (f != null) m.followers = f;
      const lk = pickNum(p, /^(likes|likes_count|likesCount|total_?likes|totalLikes|heart(s|Count)?)$/i); if (lk != null) m.likes = lk;
      const vc = pickNum(p, /^(video(s|_count|Count)?)$/i); if (vc != null) m.videos = vc;
      if (!Object.keys(m).length) { L.modal({ title: 'No TikTok numbers found', body: `<p class="ink2 small">vidIQ answered, but without follower numbers (often: no TikTok account connected in vidIQ). Connect TikTok in vidIQ, then try again. Raw answer:</p><pre class="payload">${esc(JSON.stringify(p, null, 1).slice(0, 3000))}</pre>` }); return; }
      const id = 'tiktok-' + today(); const prev = Store.get('snapshots', id);
      Store.put('snapshots', { id, platform: 'tiktok', date: today(), source: 'vidIQ', m: { ...(prev ? prev.m : {}), ...m } });
      L.toast('Synced TikTok from vidIQ');
    } catch (e) { L.toast(mcpErr(e), { bad: true, ms: 6000 }); }
    finally { btn.disabled = false; }
  }

  function snapshotForm(p) {
    const P = PLAT[p];
    L.modal({ title: `Add ${P.name} numbers`, body: `<form class="form" id="snf"><p class="small ink2">Copy today’s totals from ${p === 'youtube' ? 'YouTube Studio (Analytics → Overview / Advanced mode)' : 'TikTok (Profile → ☰ → TikTok Studio → Analytics)'}. Leave anything blank you don’t have. Saved as <span class="pill src-manual">Manual</span>.</p><label class="f">Date<input type="date" id="snD" value="${today()}" max="${today()}"></label><div class="two">${P.fields.map(([k, lab]) => { const l = latest(p, k); return `<label class="f">${esc(lab)}<input type="number" step="any" min="0" inputmode="decimal" data-k="${k}" placeholder="${l ? 'last: ' + esc(fmtNum(l.m[k])) : ''}"></label>`; }).join('')}</div><div class="row end"><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="submit">Save</button></div></form>`,
      onMount: (d, close) => d.querySelector('#snf').addEventListener('submit', (e) => {
        e.preventDefault();
        const m = {}; $$('[data-k]', d).forEach((i) => { if (i.value !== '') m[i.dataset.k] = +i.value; });
        if (!Object.keys(m).length) { L.toast('Enter at least one number'); return; }
        const date = d.querySelector('#snD').value || today();
        const id = p + '-' + date + '-m'; const prev = Store.get('snapshots', id);
        Store.tx('Saved numbers', () => Store.put('snapshots', { id, platform: p, date, source: 'manual', m: { ...(prev ? prev.m : {}), ...m } }));
        close(); L.toast('Saved', { undo: true });
      }) });
  }

  function videoForm(v) {
    const isNew = !v; v = v || { platform: tab === 'tiktok' ? 'tiktok' : 'youtube', date: today() };
    L.modal({ title: isNew ? 'Add video' : 'Edit video', body: `<form class="form" id="vf"><label class="f">Title<input type="text" id="vT" value="${esc(v.title || '')}" required></label><div class="two"><label class="f">Platform<select id="vP"><option value="youtube"${v.platform === 'youtube' ? ' selected' : ''}>YouTube</option><option value="tiktok"${v.platform === 'tiktok' ? ' selected' : ''}>TikTok</option></select></label><label class="f">Upload date<input type="date" id="vD" value="${esc(v.date)}"></label></div><div class="two">${[['views', 'Views'], ['likes', 'Likes'], ['comments', 'Comments'], ['shares', 'Shares']].map(([k, lab]) => `<label class="f">${lab}<input type="number" min="0" step="1" inputmode="numeric" id="v_${k}" value="${v[k] ?? ''}"></label>`).join('')}</div><label class="f">Link<input type="url" id="vU" value="${esc(v.url || '')}" placeholder="https://"></label><label class="f">Notes (hook, topic, format)<textarea id="vN" rows="2">${esc(v.notes || '')}</textarea></label><div class="row">${isNew ? '' : '<button class="btn danger" type="button" id="vDel"><svg><use href="#i-trash"/></svg>Delete</button>'}<span class="grow"></span><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="submit">Save</button></div></form>`,
      onMount: (d, close) => {
        d.querySelector('#vf').addEventListener('submit', (e) => {
          e.preventDefault();
          const t = d.querySelector('#vT').value.trim(); if (!t) return;
          const url = d.querySelector('#vU').value.trim();
          const n = { ...v, id: v.id || uid(), title: t, platform: d.querySelector('#vP').value, date: d.querySelector('#vD').value || today(), url: /^https:\/\//i.test(url) ? url : '', notes: d.querySelector('#vN').value.trim(), source: 'manual', statsAt: today() };
          ['views', 'likes', 'comments', 'shares'].forEach((k) => { const x = d.querySelector('#v_' + k).value; n[k] = x === '' ? null : +x; });
          Store.tx(isNew ? 'Added video' : 'Edited video', () => Store.put('videos', n)); close(); L.toast(isNew ? 'Video added' : 'Saved', { undo: true });
        });
        const del = d.querySelector('#vDel'); if (del) del.onclick = () => { Store.tx('Deleted video', () => Store.remove('videos', v.id)); close(); L.toast('Video deleted', { undo: true }); };
      } });
  }

  function onClick(e) {
    const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; render(); return; }
    const g = e.target.closest('[data-g]'); if (g) { gran = g.dataset.g; render(); return; }
    const vs = e.target.closest('[data-sort]'); if (vs) { vsort = vs.dataset.sort; render(); return; }
    const ve = e.target.closest('[data-vedit]'); if (ve) { videoForm(Store.get('videos', ve.dataset.vedit)); return; }
    const sd = e.target.closest('[data-sdel]'); if (sd) { Store.tx('Deleted entry', () => Store.remove('snapshots', sd.dataset.sdel)); L.toast('Entry deleted', { undo: true }); return; }
    const gd = e.target.closest('[data-gdel]'); if (gd) { Store.tx('Deleted target', () => Store.remove('sgoals', gd.dataset.gdel)); L.toast('Target deleted', { undo: true }); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    const k = a.dataset.a;
    if (k === 'snap') snapshotForm(tab);
    else if (k === 'syncYT') syncYouTube(a);
    else if (k === 'syncYTdeep') syncYouTubeDeep(a);
    else if (k === 'syncTT') syncTikTok(a);
    else if (k === 'addVideo') videoForm(null);
    else if (k === 'addGoal') goalForm();
    else if (k === 'ai') aiAnalysis(a);
  }

  function goalForm() {
    L.modal({ title: 'New target', body: `<form class="form" id="gf"><div class="two"><label class="f">Platform<select id="gP"><option value="youtube">YouTube</option><option value="tiktok">TikTok</option></select></label><label class="f">Metric<select id="gM">${Object.entries(GOAL_METRICS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div><div class="two"><label class="f">Target<input type="number" id="gT" min="1" required placeholder="e.g. 1000"></label><label class="f">Deadline (optional)<input type="date" id="gD"></label></div><p class="tiny muted">Examples: 1,000 subscribers · 10,000 followers · 4 uploads per week · 50,000 views this month.</p><div class="row end"><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn pri" type="submit">Add target</button></div></form>`,
      onMount: (d, close) => d.querySelector('#gf').addEventListener('submit', (e) => { e.preventDefault(); const tgt = +d.querySelector('#gT').value; if (!tgt) return; Store.tx('Added target', () => Store.put('sgoals', { id: uid(), platform: d.querySelector('#gP').value, metric: d.querySelector('#gM').value, target: tgt, deadline: d.querySelector('#gD').value || '' })); close(); L.toast('Target added', { undo: true }); }) });
  }

  async function aiAnalysis(btn) {
    const box = el.querySelector('#soAI');
    const vids = Store.all('videos');
    if (!vids.length && !Store.count('snapshots')) { box.innerHTML = '<div class="empty">Add some numbers or videos first — the analysis only uses your real data.</div>'; return; }
    if (!L.aiReady()) { box.innerHTML = '<div class="note">AI analysis needs Claude — open Life OS inside claude.ai. The local insights above still use all your data.</div>'; return; }
    btn.disabled = true; box.innerHTML = '<div class="thinking">Claude is analysing your channels…</div>';
    const data = JSON.stringify(L.socialSummary()).slice(0, 60000);
    try {
      const r = await L.askText(`You are a frank YouTube/TikTok growth analyst for a small, growing creator. Analyse ONLY the data below (manually entered or synced; do not invent numbers). If data is thin, say what to start tracking.
DATA: ${data}
CREATOR CONTEXT: ${L.settings().about || 'not given'}
Write plain text with "## " headings: "## Best performers", "## What’s working", "## Underperforming", "## Growth changes", "## Opportunities", "## Next 3 videos to make" (specific titles/angles that follow what worked). Use numbers from the data. Under 300 words.`, { onText: ({ text }) => { box.innerHTML = `<div class="md">${L.md(text)}</div>`; } });
      Store.put('reviews', { id: 'social-' + today(), type: 'social', date: today(), text: r.text });
      box.innerHTML = `<div class="md">${L.md(r.text)}</div><p class="tiny muted" style="margin-top:8px">Saved ${esc(fmtDay(today(), { day: 'numeric', month: 'short' }))}.</p>`;
    } catch (e) { box.innerHTML = `<div class="note warn">${esc(L.aiError(e))}</div>`; }
    finally { btn.disabled = false; }
  }

  function platformTab(p) {
    const P = PLAT[p];
    const list = snaps(p);
    const conn = mcpState === 'ok' || mcpState === 'checking'
      ? `<div class="row">${p === 'youtube' ? `<button class="btn" type="button" data-a="syncYT"><svg><use href="#i-link"/></svg>Sync from vidIQ</button><button class="btn ghost sm" type="button" data-a="syncYTdeep">Watch time & AVD (5 credits)</button>` : `<button class="btn" type="button" data-a="syncTT"><svg><use href="#i-link"/></svg>Sync from vidIQ (5 credits)</button>`}</div>`
      : `<span class="tiny muted">${mcpState === 'reauth' ? 'vidIQ needs reconnecting in claude.ai Settings → Connectors.' : mcpState === 'missing' ? 'Connect the vidIQ connector in claude.ai to sync automatically.' : 'Automatic sync works when Life OS is open inside claude.ai with vidIQ connected.'}</span>`;
    const tiles = P.fields.map(([k, lab]) => {
      const l = latest(p, k);
      if (!l) return `<div class="card stat tight"><span class="label">${esc(lab)}</span><span class="v muted">—</span><span class="tiny muted">No data yet</span></div>`;
      const w = valueAt(p, k, addDays(today(), -7)); const mo = valueAt(p, k, addDays(today(), -30));
      const d7 = w && w !== l ? +l.m[k] - +w.m[k] : null; const d30 = mo && mo !== l ? +l.m[k] - +mo.m[k] : null;
      const fmtV = k === 'ctr' ? (+l.m[k]).toFixed(1) + '%' : k === 'avgViewDur' ? Math.floor(l.m[k] / 60) + ':' + L.pad(Math.round(l.m[k] % 60)) : fmtCompact(l.m[k]);
      const dl = (x, n) => (x == null ? '' : `<span style="color:${x > 0 ? 'var(--good)' : x < 0 ? 'var(--bad)' : 'var(--mute)'}">${x > 0 ? '+' : ''}${fmtCompact(x)}</span> ${n}`);
      return `<div class="card stat tight"><span class="label">${esc(lab)}</span><span class="v num">${esc(fmtV)}</span><span class="tiny muted">${[dl(d7, '7d'), dl(d30, '30d')].filter(Boolean).join(' · ') || 'first entry'}</span><span><span class="pill src-${l.source === 'vidIQ' ? 'vidiq' : 'manual'}">${l.source === 'vidIQ' ? 'vidIQ' : 'Manual'} · ${esc(fmtDay(l.date, { day: 'numeric', month: 'short' }))}</span></span></div>`;
    }).join('');
    return `<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between"><div><h2>${P.name}</h2><p class="tiny muted" style="margin-top:4px">${list.length} entries${list.length ? ' · since ' + esc(fmtDay(list[0].date, { day: 'numeric', month: 'short', year: 'numeric' })) : ''}</p></div><div class="row">${conn}<button class="btn pri" type="button" data-a="snap"><svg><use href="#i-plus"/></svg>Add today’s numbers</button></div></div></div>
      <div class="grid g4" style="margin-bottom:16px">${tiles}</div>
      <div class="card" style="margin-bottom:16px"><div class="card-h"><h3>Growth</h3><div class="row"><select id="soMetric" style="width:auto;min-height:38px">${P.fields.map(([k, lab]) => `<option value="${k}"${metric[p] === k ? ' selected' : ''}>${esc(lab)}</option>`).join('')}</select><div class="seg"><button type="button" data-g="daily" class="${gran === 'daily' ? 'on' : ''}">Daily</button><button type="button" data-g="weekly" class="${gran === 'weekly' ? 'on' : ''}">Weekly</button><button type="button" data-g="monthly" class="${gran === 'monthly' ? 'on' : ''}">Monthly</button></div></div></div><div id="soChart"></div><p class="tiny muted" id="soChartNote" style="margin-top:6px"></p></div>
      <div class="card"><div class="card-h"><h3>History</h3></div>${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Source</th>${P.fields.map(([, lab]) => `<th class="n">${esc(lab.replace(/ \(.*\)/, ''))}</th>`).join('')}<th></th></tr></thead><tbody>${list.slice().reverse().slice(0, 60).map((s) => `<tr><td>${esc(fmtDay(s.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</td><td><span class="pill src-${s.source === 'vidIQ' ? 'vidiq' : 'manual'}">${s.source === 'vidIQ' ? 'vidIQ' : 'Manual'}</span></td>${P.fields.map(([k]) => `<td class="n">${s.m[k] != null ? esc(fmtNum(s.m[k])) : ''}</td>`).join('')}<td class="n"><button class="btn ghost sm icon" type="button" data-sdel="${esc(s.id)}" aria-label="Delete entry"><svg><use href="#i-trash"/></svg></button></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty"><b>No ${P.name} data yet</b>Add today’s totals (2 minutes) — do it weekly at least, so growth charts mean something.</div>`}</div>`;
  }

  function drawGrowth(p) {
    const k = metric[p];
    const pts = snaps(p).filter((s) => s.m && s.m[k] != null && s.m[k] !== '');
    const box = el.querySelector('#soChart'); if (!box) return;
    const bucket = (d) => (gran === 'daily' ? d : gran === 'weekly' ? L.weekStart(d) : d.slice(0, 7));
    const map = new Map(); pts.forEach((s) => map.set(bucket(s.date), s));
    const series = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([b, s]) => ({ label: gran === 'monthly' ? L.pdate(b + '-01').toLocaleDateString('en-GB', { month: 'short' }) : fmtDay(b, { day: 'numeric', month: 'short' }), tip: (gran === 'weekly' ? 'Week of ' : '') + fmtDay(s.date, { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + (s.source === 'vidIQ' ? 'vidIQ' : 'Manual'), value: +s.m[k] }));
    const lab = PLAT[p].fields.find((f) => f[0] === k)[1];
    if (series.length < 2) { box.innerHTML = `<div class="empty">${series.length ? 'One entry so far — add another on a different day to see growth.' : 'No ' + esc(lab.toLowerCase()) + ' recorded yet.'}</div>`; el.querySelector('#soChartNote').textContent = ''; return; }
    L.lineChart(box, series, { zero: false, aria: lab + ' over time', fmt: k === 'ctr' ? (v) => v.toFixed(1) + '%' : fmtCompact });
    const first = series[0].value, last = series[series.length - 1].value;
    el.querySelector('#soChartNote').textContent = `${lab}: ${fmtNum(first)} → ${fmtNum(last)} (${last - first >= 0 ? '+' : ''}${fmtNum(last - first)}) across ${series.length} ${gran === 'daily' ? 'entries' : gran === 'weekly' ? 'weeks' : 'months'}.`;
  }

  function contentTab() {
    let vids = Store.all('videos').filter((v) => vfilter === 'all' || v.platform === vfilter);
    const sorters = { date: (a, b) => b.date.localeCompare(a.date), views: (a, b) => (+b.views || 0) - (+a.views || 0), eng: (a, b) => (eng(b) ?? -1) - (eng(a) ?? -1) };
    vids.sort(sorters[vsort]);
    return `<div class="card"><div class="card-h"><h2>Content tracker</h2><div class="row"><select id="soFilter" style="width:auto;min-height:38px"><option value="all">All platforms</option><option value="youtube"${vfilter === 'youtube' ? ' selected' : ''}>YouTube</option><option value="tiktok"${vfilter === 'tiktok' ? ' selected' : ''}>TikTok</option></select><button class="btn pri" type="button" data-a="addVideo"><svg><use href="#i-plus"/></svg>Add video</button></div></div>
      ${vids.length ? `<div class="scroll"><table class="stack"><thead><tr><th><button type="button" data-sort="date">Uploaded${vsort === 'date' ? ' ↓' : ''}</button></th><th>Title</th><th>Platform</th><th class="n"><button type="button" data-sort="views">Views${vsort === 'views' ? ' ↓' : ''}</button></th><th class="n">Likes</th><th class="n">Comments</th><th class="n">Shares</th><th class="n"><button type="button" data-sort="eng">Engagement${vsort === 'eng' ? ' ↓' : ''}</button></th><th></th></tr></thead><tbody>${vids.map((v) => `<tr><td>${esc(fmtDay(v.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</td><td>${v.url && /^https:\/\//i.test(v.url) ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a>` : esc(v.title)}${v.notes ? `<div class="tiny muted">${esc(v.notes)}</div>` : ''}</td><td>${v.platform === 'youtube' ? 'YouTube' : 'TikTok'}</td><td class="n">${esc(fmtNum(v.views))}</td><td class="n">${esc(fmtNum(v.likes))}</td><td class="n">${esc(fmtNum(v.comments))}</td><td class="n">${esc(fmtNum(v.shares))}</td><td class="n">${pct(eng(v))}</td><td class="n"><button class="btn ghost sm icon" type="button" data-vedit="${esc(v.id)}" aria-label="Edit video"><svg><use href="#i-edit"/></svg></button></td></tr>`).join('')}</tbody></table></div><p class="tiny muted" style="margin-top:8px">Engagement = (likes + comments + shares) ÷ views. Update a video’s numbers by editing it; all values are manually entered.</p>` : '<div class="empty"><b>No videos tracked yet</b>Log every upload — title, date, link — then update views after 48 hours and 7 days.</div>'}</div>`;
  }

  function analysisTab() {
    const d = today();
    const parts = [];
    for (const p of Object.keys(PLAT)) {
      const vids = Store.all('videos').filter((v) => v.platform === p && v.date >= addDays(d, -120) && v.views != null);
      const name = PLAT[p].name;
      if (!vids.length) { parts.push(`<div class="card"><h3>${name}</h3><p class="small muted" style="margin-top:6px">No videos with view counts in the last 120 days.</p></div>`); continue; }
      const views = vids.map((v) => +v.views).sort((a, b) => a - b);
      const median = views[Math.floor(views.length / 2)];
      const top = vids.slice().sort((a, b) => b.views - a.views).slice(0, 3);
      const topEng = vids.filter((v) => +v.views >= 50).sort((a, b) => eng(b) - eng(a)).slice(0, 3);
      const under = vids.filter((v) => +v.views < median * 0.5).slice(0, 5);
      const last28 = Store.all('videos').filter((v) => v.platform === p && v.date >= addDays(d, -27)).length;
      const main = PLAT[p].main;
      const l = latest(p, main), w1 = valueAt(p, main, addDays(d, -7)), w2 = valueAt(p, main, addDays(d, -14));
      const g1 = l && w1 && l !== w1 ? +l.m[main] - +w1.m[main] : null, g2 = w1 && w2 && w1 !== w2 ? +w1.m[main] - +w2.m[main] : null;
      parts.push(`<div class="card"><div class="card-h"><h3>${name}</h3><span class="tiny muted">${vids.length} videos · median ${fmtCompact(median)} views</span></div>
        <div class="grid" style="gap:14px">
          <div><div class="label">Best by views</div>${top.map((v) => `<div class="small">${esc(v.title)} — <b>${fmtCompact(v.views)}</b></div>`).join('')}</div>
          ${topEng.length ? `<div><div class="label">Best by engagement</div>${topEng.map((v) => `<div class="small">${esc(v.title)} — <b>${pct(eng(v))}</b></div>`).join('')}</div>` : ''}
          ${under.length ? `<div><div class="label">Under half the median</div>${under.map((v) => `<div class="small">${esc(v.title)} — ${fmtCompact(v.views)}</div>`).join('')}</div>` : ''}
          <div><div class="label">Upload pace</div><div class="small">${last28} in the last 4 weeks (${(last28 / 4).toFixed(1)}/week)</div></div>
          <div><div class="label">${main === 'subscribers' ? 'Subscriber' : 'Follower'} growth</div><div class="small">${g1 != null ? `Last 7 days ${g1 >= 0 ? '+' : ''}${fmtNum(g1)}` : 'Need two entries a week apart'}${g1 != null && g2 != null ? ` · week before ${g2 >= 0 ? '+' : ''}${fmtNum(g2)} → ${g1 > g2 ? 'accelerating' : g1 < g2 ? 'slowing' : 'flat'}` : ''}</div></div>
        </div></div>`);
    }
    const last = Store.all('reviews').filter((r) => r.type === 'social').sort((a, b) => b.date.localeCompare(a.date))[0];
    return `<div class="grid g2" style="margin-bottom:16px">${parts.join('')}</div><div class="card"><div class="card-h"><h2>AI growth analysis</h2><button class="btn pri" type="button" data-a="ai"><svg><use href="#i-spark"/></svg>Analyse my channels</button></div><div id="soAI">${last ? `<div class="md">${L.md(last.text)}</div><p class="tiny muted" style="margin-top:8px">From ${esc(fmtDay(last.date, { day: 'numeric', month: 'short' }))}. Run again for a fresh read.</p>` : '<p class="small muted">Reads every number and video you’ve logged, then tells you what’s working, what isn’t, and what to make next.</p>'}</div></div>`;
  }

  function targetsTab() {
    const gs = Store.all('sgoals');
    return `<div class="card"><div class="card-h"><h2>Targets</h2><button class="btn pri" type="button" data-a="addGoal"><svg><use href="#i-plus"/></svg>New target</button></div>${gs.length ? `<div class="grid" style="gap:18px">${gs.map((g) => { const c = goalCurrent(g); const p = Math.min(100, (c / g.target) * 100); const left = g.deadline ? daysBetween(today(), g.deadline) : null; return `<div><div class="row" style="justify-content:space-between"><b>${esc(PLAT[g.platform].name)} · ${fmtNum(g.target)} ${esc(GOAL_METRICS[g.metric].toLowerCase())}</b><span class="row small"><span class="num">${fmtNum(c)} / ${fmtNum(g.target)}</span><button class="btn ghost sm icon" type="button" data-gdel="${esc(g.id)}" aria-label="Delete target"><svg><use href="#i-trash"/></svg></button></span></div><div class="bar lg" style="margin:8px 0"><i style="width:${p}%"></i></div><span class="tiny muted">${Math.round(p)}%${left != null ? ` · ${left >= 0 ? left + ' days left' : 'deadline passed'}` : ''}${left > 0 && p < 100 && !['weekUploads', 'monthViews'].includes(g.metric) ? ` · needs ${fmtNum(Math.ceil((g.target - c) / Math.max(1, left)))}/day` : ''}</span></div>`; }).join('')}</div>` : '<div class="empty"><b>No targets yet</b>e.g. 1,000 subscribers by summer, 4 TikToks a week, 10,000 followers.</div>'}</div>`;
  }

  function render() {
    if (!el) return;
    $$('#soTabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    const body = el.querySelector('#soBody');
    if (body.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
    body.innerHTML = tab === 'youtube' || tab === 'tiktok' ? platformTab(tab) : tab === 'content' ? contentTab() : tab === 'analysis' ? analysisTab() : targetsTab();
    if (tab === 'youtube' || tab === 'tiktok') drawGrowth(tab);
  }

  L.views.social = { mount, update: render, show: render };
})();
