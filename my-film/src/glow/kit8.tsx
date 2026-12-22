import type React from "react";
import { random, useCurrentFrame } from "remotion";
import { camAt, p01, type CamKey } from "./kit3";
import { serif } from "./kit4";
import { Glyph } from "./kit7";
import { fontFamily } from "./primitives";
import type { TimelineData } from "./timeline";

/**
 * v8 (22 Dec 2026 diagnostic: v7 moved 8-24x less than the reference and its captions drifted 0.15-0.46 s off the voice).
 * One continuous world with a camera that never stops, things that break / burn / fly, and captions with a fixed layout
 * (no reflow), real word timings (scripts/align_words.py) and a blur hand-over between lines.
 */
type Line8 = { from: number; words: { w: string; t: number }[]; big?: string[]; it?: string[] };
const nw = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export const Cap8: React.FC<{ data: TimelineData; y?: number; size?: number; hook?: number }> = ({ data, y = 455, size: base = 60, hook = 1 }) => {
  const frame = useCurrentFrame();
  const lines = data.lines as unknown as Line8[];
  let li = 0;
  for (let i = 0; i < lines.length; i++) if (frame >= lines[i].from - 3) li = i;
  const row = (l: Line8, idx: number, out: number) => {
    const big = new Set((l.big ?? []).map(nw));
    const it = new Set((l.it ?? []).map(nw));
    const size = idx === 0 ? base * hook : base; // the hook line can be bigger
    return (
      <div
        key={idx}
        style={{
          position: "absolute", left: 60, right: 60, top: y, translate: `0 calc(-50% - ${out * 34}px)`, textAlign: "center", textWrap: "balance",
          opacity: 1 - out, filter: out > 0 ? `blur(${out * 14}px)` : undefined, lineHeight: 1.08, color: "#fff", fontFamily, fontSize: size, // parent size sets the width of the spaces
        }}
      >
        {l.words.map((w, i) => {
          const wf = l.from + w.t * 30 - 1;
          const a = idx === 0 ? 1 : p01(frame, wf, 4); // the first line is readable from frame 0
          const pop = Math.max(0, frame - wf) < 14 && frame >= wf ? Math.exp(-(frame - wf) / 3.5) : 0;
          const isBig = big.has(nw(w.w));
          const isIt = it.has(nw(w.w));
          return (
            <span key={i}>
              <span
                style={{
                  display: "inline-block", marginRight: isBig ? "0.1em" : 0, opacity: a, filter: a < 1 ? `blur(${(1 - a) * 10}px)` : undefined,
                  scale: String(1 + (isBig ? 0.16 : 0.05) * pop), translate: `0 ${(1 - a) * 14}px`,
                  fontFamily: isIt ? serif : fontFamily, fontStyle: isIt ? "italic" : "normal", fontWeight: isBig ? 800 : isIt ? 400 : 700,
                  fontSize: isBig ? size * 1.95 : isIt ? size * 1.75 : size, letterSpacing: isBig ? "-0.02em" : 0,
                  textTransform: isBig ? "uppercase" : "none",
                  textShadow: `0 0 ${isBig ? 34 : 14}px rgba(255,255,255,${(isBig ? 0.35 : 0.18) + 0.4 * pop}), 0 2px 18px #000`,
                }}
              >
                {w.w}
              </span>{" "}
            </span>
          );
        })}
      </div>
    );
  };
  const out = li > 0 ? p01(frame, lines[li].from - 3, 7) : 1;
  return (
    <>
      {out < 1 ? row(lines[li - 1], li - 1, out) : null}
      {row(lines[li], li, 0)}
    </>
  );
};

/** Camera with permanent drift, decaying hits and motion blur on whips. */
export const Cam8: React.FC<{ keys: CamKey[]; hits?: [number, number][]; children: React.ReactNode }> = ({ keys, hits = [], children }) => {
  const frame = useCurrentFrame();
  const at = (f: number) => {
    const c = camAt(f, keys);
    return { x: c.x + Math.sin(f / 31) * 12, y: c.y + Math.cos(f / 37) * 10, z: c.z * (1 + 0.012 * Math.sin(f / 26)) };
  };
  const c = at(frame);
  const b = at(frame - 1);
  const v = Math.hypot(c.x - b.x, c.y - b.y) * c.z;
  let k = 0;
  let sx = 0;
  let sy = 0;
  for (const [h, amp] of hits) {
    const s = frame - h;
    if (s < 0 || s > 20) continue;
    k += amp * 0.07 * Math.exp(-s / 4);
    sx += (random(`x${h}${frame}`) - 0.5) * 30 * amp * Math.exp(-s / 3.5);
    sy += (random(`y${h}${frame}`) - 0.5) * 30 * amp * Math.exp(-s / 3.5);
  }
  const z = c.z * (1 + k);
  return (
    <div style={{ position: "absolute", inset: 0, filter: v > 40 ? `blur(${Math.min(9, (v - 40) / 14)}px)` : undefined }}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${540 + sx} ${1060 + sy}) rotate(${Math.sin(frame / 47) * 0.7}) scale(${z}) translate(${-c.x} ${-c.y})`}>{children}</g>
      </svg>
    </div>
  );
};

export const segPath = (cx: number, cy: number, r: number, w: number, i: number, n: number) => {
  const g = Math.min(0.03, 0.9 / n);
  const a0 = (i / n) * Math.PI * 2 - Math.PI / 2 + g;
  const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2 - g;
  const p = (a: number, q: number) => `${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`;
  return `M ${p(a0, r)} A ${r} ${r} 0 0 1 ${p(a1, r)} L ${p(a1, r - w)} A ${r - w} ${r - w} 0 0 0 ${p(a0, r - w)} Z`;
};

/** Ring of n segments; segments with index < spent are dark. */
export const Ring8: React.FC<{ x: number; y: number; r: number; w?: number; n: number; spent: number; to?: number; opacity?: number; skip?: number; sweep?: number }> = ({
  x, y, r, w = r * 0.17, n, spent, to = n, opacity = 1, skip = -1, sweep,
}) => {
  let on = "";
  let off = "";
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    if (i >= spent && i < to) on += segPath(x, y, r, w, i, n);
    else off += segPath(x, y, r, w, i, n);
  }
  const a = sweep === undefined ? 0 : sweep;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.75} fill="url(#halo7)" />
      <circle cx={x} cy={y} r={r - w} fill="#0c0c0c" fillOpacity={0.92} />
      <path d={off} fill="#fff" fillOpacity={0.1} stroke="#fff" strokeOpacity={0.22} strokeWidth={1.2} />
      <path d={on} fill="#fff" filter="url(#g7)" />
      <circle cx={x} cy={y} r={r * 1.09} fill="none" stroke="#fff" strokeOpacity={0.18} strokeWidth={1.5} />
      {sweep === undefined ? null : <circle cx={x + Math.cos(a) * r * 1.09} cy={y + Math.sin(a) * r * 1.09} r={Math.max(4, r * 0.035)} fill="#fff" filter="url(#g7)" />}
    </g>
  );
};

/** Expanding shock rings. */
export const Shock: React.FC<{ x: number; y: number; at: number; r?: number; from?: number; count?: number }> = ({ x, y, at, r = 520, from = 0, count = 2 }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const t = (frame - at - i * 5) / 24;
        if (t <= 0 || t >= 1) return null;
        const e = 1 - (1 - t) ** 3;
        return <circle key={i} cx={x} cy={y} r={from + (r - from) * e} fill="none" stroke="#fff" strokeOpacity={(1 - t) * 0.85} strokeWidth={5 * (1 - t) + 1} />;
      })}
    </>
  );
};

/** Sparks / shards thrown from a point with gravity. */
export const Burst: React.FC<{ x: number; y: number; at: number; n?: number; speed?: number; size?: number; life?: number; spreadX?: number }> = ({ x, y, at, n = 40, speed = 22, size = 12, life = 34, spreadX = 0 }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0 || t > life) return null;
  return (
    <g fill="#fff" filter="url(#g7)">
      {Array.from({ length: n }, (_, i) => {
        const a = random(`a${at}${i}`) * Math.PI * 2;
        const s = speed * (0.3 + random(`s${at}${i}`));
        const drag = (1 - Math.exp(-t / 11)) * 11;
        const px = x + (random(`o${at}${i}`) - 0.5) * spreadX + Math.cos(a) * s * drag;
        const py = y + Math.sin(a) * s * drag + 0.5 * t * t * 0.7;
        const q = size * (0.35 + random(`q${at}${i}`)) * (1 - (t / life) ** 2);
        return <rect key={i} x={-q / 2} y={-q / 2} width={q} height={q} rx={1.5} transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${t * (random(`r${at}${i}`) - 0.5) * 40})`} />;
      })}
    </g>
  );
};

/** White price tag that is as wide as its text. */
export const Money8: React.FC<{ x: number; y: number; text: string; size?: number; a?: number; rot?: number; ghost?: boolean; scale?: number }> = ({ x, y, text, size = 60, a = 1, rot = 0, ghost = false, scale = 1 }) => {
  if (a <= 0.001) return null;
  const w = [...text].reduce((s, c) => s + (c === "," || c === "." ? 0.3 : c === " " ? 0.3 : c === "1" ? 0.5 : 0.69), 0) * size + size * 0.9;
  const h = size * 1.55;
  return (
    <g opacity={a} transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.28} fill={ghost ? "#000" : "#fff"} stroke="#fff" strokeWidth={ghost ? 3 : 0} filter="url(#g7)" />
      <text y={size * 0.355} textAnchor="middle" fill={ghost ? "#fff" : "#000"} fontFamily={fontFamily} fontWeight={800} fontSize={size}>{text}</text>
    </g>
  );
};

/** Falling banknotes (three depth layers). `t` is the note clock, so it can freeze, run backwards or loop. */
export const Notes: React.FC<{ t: number; opacity?: number; n?: number }> = ({ t, opacity = 1, n = 46 }) =>
  opacity <= 0.001 ? null : (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity }}>
      {Array.from({ length: n }, (_, i) => {
        const d = 0.45 + (i % 3) * 0.4;
        const span = 2300;
        const y = ((((random(`ny${i}`) * span + t * 13 * d) % span) + span) % span) - 200;
        const x = random(`nx${i}`) * 1080 + Math.sin(t / 14 + i) * 34 * d;
        const flip = Math.cos(t / 8 + i * 1.7);
        const w = 104 * d;
        const h = 56 * d;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.sin(t / 17 + i * 2) * 38).toFixed(1)}) scale(1 ${(0.25 + 0.75 * Math.abs(flip)).toFixed(3)})`} opacity={0.14 + 0.36 * ((i % 3) / 2)}>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5 * d} fill="#000" stroke="#fff" strokeWidth={3 * d} />
            <text y={h * 0.27} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={h * 0.74}>£</text>
          </g>
        );
      })}
    </svg>
  );

/** Phone with an endlessly scrolling feed. */
export const Phone8: React.FC<{ x: number; y: number; w: number; t: number; a?: number; rot?: number; id: string; scale?: number }> = ({ x, y, w, t, a = 1, rot = 0, id, scale = 1 }) => {
  if (a <= 0.001) return null;
  const h = w * 1.95;
  const row = h * 0.42;
  return (
    <g opacity={a} transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <ellipse rx={w * 1.3} ry={h * 0.8} fill="url(#halo7)" />
      <clipPath id={id}><rect x={-w / 2 + 9} y={-h / 2 + 9} width={w - 18} height={h - 18} rx={w * 0.12} /></clipPath>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.16} fill="#050505" stroke="#fff" strokeWidth={5} filter="url(#g7)" />
      <g clipPath={`url(#${id})`}>
        {[0, 1, 2, 3, 4].map((i) => {
          const yy = -h / 2 + ((((i * row - t * 11) % (row * 4)) + row * 4) % (row * 4)) - row * 0.8;
          return (
            <g key={i} transform={`translate(0 ${yy.toFixed(1)})`} opacity={0.75}>
              <rect x={-w * 0.4} y={0} width={w * 0.8} height={row * 0.62} rx={8} fill="#fff" fillOpacity={0.16 + 0.12 * (i % 2)} />
              <path d={`M ${-w * 0.07} ${row * 0.19} L ${w * 0.1} ${row * 0.31} L ${-w * 0.07} ${row * 0.43} Z`} fill="#fff" />
              <rect x={-w * 0.4} y={row * 0.7} width={w * 0.5} height={7} rx={3} fill="#fff" fillOpacity={0.5} />
            </g>
          );
        })}
      </g>
    </g>
  );
};

/** Person with an age read-out, for the middle of a ring of radius r. */
export const Core8: React.FC<{ x: number; y: number; r: number; age: number; alive?: number }> = ({ x, y, r, age, alive = 1 }) => (
  <g>
    <Glyph x={x} y={y - r * 0.23} r={r * 0.42} opacity={0.35 + 0.65 * alive} />
    <text x={x} y={y + r * 0.47} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={r * 0.4} style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(age)}</text>
    <text x={x + r * 0.018} y={y + r * 0.63} textAnchor="middle" fill="#fff" fillOpacity={0.6} fontFamily={fontFamily} fontWeight={700} fontSize={r * 0.1} letterSpacing="0.3em">AGE</text>
  </g>
);
