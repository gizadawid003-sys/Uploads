/* Life OS — small chart kit. Single-series bars/lines in the accent colour; categories as
   labelled horizontal bars. Every mark has a hover/tap tooltip. */
'use strict';
(function () {
  const L = window.LOS;
  const { esc } = L;

  let tip = null;
  function showTip(e, html) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); }
    tip.innerHTML = html;
    tip.hidden = false;
    const x = e.clientX, y = e.clientY;
    const r = tip.getBoundingClientRect();
    tip.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, x - r.width / 2)) + 'px';
    tip.style.top = Math.max(8, y - r.height - 14) + 'px';
  }
  function hideTip() { if (tip) tip.hidden = true; }
  addEventListener('scroll', hideTip, true);
  L.hideTip = hideTip;

  /** Vertical bars. data: [{label, value, tip?, hl?}] */
  L.barChart = function (el, data, o = {}) {
    const fmt = o.fmt || ((v) => L.fmtNum(v));
    const max = Math.max(o.min || 0, ...data.map((d) => +d.value || 0));
    const showVals = data.length <= 8;
    const labelEvery = data.length > 16 ? Math.ceil(data.length / 8) : 1;
    el.innerHTML = `<div class="bars" role="img" aria-label="${esc(o.aria || 'Bar chart')}">${data.map((d, i) => {
      const v = +d.value || 0; const h = max ? (v / max) * 100 : 0;
      return `<div class="b${d.hl ? ' hl' : o.dimOthers ? ' dim' : ''}" data-i="${i}">${showVals && v ? `<em style="bottom:calc(${h}% + 26px)">${esc(fmt(v))}</em>` : ''}<i class="${v ? '' : 'zero'}" style="height:${v ? Math.max(2, h * 0.82) : 1.5}%"></i><span>${i % labelEvery === 0 ? esc(d.label) : '&nbsp;'}</span></div>`;
    }).join('')}</div>`;
    const bars = el.firstElementChild;
    const handler = (e) => { const b = e.target.closest('.b'); if (!b) return hideTip(); const d = data[+b.dataset.i]; showTip(e, `<b>${esc(d.tip || d.label)}</b>${esc(fmt(+d.value || 0))}`); };
    bars.addEventListener('pointermove', handler);
    bars.addEventListener('pointerdown', handler);
    bars.addEventListener('pointerleave', hideTip);
  };

  /** Horizontal labelled bars. data: [{label, value, color?}] */
  L.hBars = function (el, data, o = {}) {
    const fmt = o.fmt || ((v) => L.fmtNum(v));
    const max = Math.max(1, ...data.map((d) => +d.value || 0));
    if (!data.length || !data.some((d) => d.value)) { el.innerHTML = `<div class="empty">${esc(o.empty || 'No data yet')}</div>`; return; }
    el.innerHTML = `<div class="hbars">${data.map((d) => `<div class="hb"><span class="row" style="gap:8px;flex-wrap:nowrap"><span class="dot" style="background:${d.color || 'var(--acc)'}"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.label)}</span></span><div class="bar"><i style="width:${((+d.value || 0) / max) * 100}%;background:${d.color || 'var(--acc)'}"></i></div><span class="v">${esc(fmt(+d.value || 0))}</span></div>`).join('')}</div>`;
  };

  /** Line chart drawn at the container's width. points: [{label, value, tip?}] */
  const observers = new WeakMap();
  L.lineChart = function (el, points, o = {}) {
    el.classList.add('line-chart');
    el._pts = points; el._o = o;
    const draw = () => {
      const pts = el._pts, opt = el._o;
      const W = el.clientWidth || 600, H = el.clientHeight || 200;
      if (!pts.length) { el.innerHTML = `<div class="empty">${esc(opt.empty || 'No data yet')}</div>`; return; }
      const pl = 48, pr = 14, pt = 14, pb = 26;
      const vals = pts.map((p) => +p.value);
      let lo = Math.min(...vals), hi = Math.max(...vals);
      if (opt.zero !== false) lo = Math.min(0, lo);
      if (hi === lo) hi = lo + 1;
      const x = (i) => pl + (pts.length === 1 ? (W - pl - pr) / 2 : (i / (pts.length - 1)) * (W - pl - pr));
      const y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
      const ticks = [lo, lo + (hi - lo) / 2, hi];
      const fmt = opt.fmt || L.fmtCompact;
      const path = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(+p.value).toFixed(1)).join(' ');
      const area = path + ` L${x(pts.length - 1).toFixed(1)} ${y(lo)} L${x(0).toFixed(1)} ${y(lo)} Z`;
      const every = Math.max(1, Math.ceil(pts.length / Math.max(2, Math.floor(W / 80))));
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || 'Line chart')}">
        ${ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" stroke-width="1"/><text x="${pl - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${esc(fmt(t))}</text>`).join('')}
        <path d="${area}" fill="color-mix(in srgb, var(--acc) 12%, transparent)" stroke="none"/>
        <path d="${path}" fill="none" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${pts.length <= 40 ? pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(+p.value)}" r="${pts.length <= 12 ? 4 : 2.5}" fill="var(--panel)" stroke="var(--acc)" stroke-width="2"/>`).join('') : ''}
        ${pts.map((p, i) => (i % every === 0 || i === pts.length - 1) && (i === pts.length - 1 || pts.length - 1 - i >= every / 2) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--mute)">${esc(p.label)}</text>` : '').join('')}
        <line class="xh" x1="0" x2="0" y1="${pt}" y2="${H - pb}" stroke="var(--line2)" stroke-width="1" visibility="hidden"/>
      </svg>`;
      const svg = el.firstElementChild;
      const xh = svg.querySelector('.xh');
      const move = (e) => {
        const r = svg.getBoundingClientRect();
        const mx = ((e.clientX - r.left) / r.width) * W;
        let best = 0, bd = 1e9;
        pts.forEach((p, i) => { const d = Math.abs(x(i) - mx); if (d < bd) { bd = d; best = i; } });
        xh.setAttribute('x1', x(best)); xh.setAttribute('x2', x(best)); xh.setAttribute('visibility', 'visible');
        const p = pts[best];
        showTip(e, `<b>${esc(p.tip || p.label)}</b>${esc((opt.fmtFull || L.fmtNum)(+p.value))}`);
      };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerdown', move);
      svg.addEventListener('pointerleave', () => { xh.setAttribute('visibility', 'hidden'); hideTip(); });
    };
    if (!observers.has(el)) { const ro = new ResizeObserver(() => draw()); ro.observe(el); observers.set(el, ro); }
    draw();
  };

  /** Ring progress (0–100) as an HTML string. */
  L.ring = function (pct, size = 120, stroke = 10, inner = '', color = 'var(--acc)') {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/></svg><div class="rv">${inner}</div></div>`;
  };
})();
