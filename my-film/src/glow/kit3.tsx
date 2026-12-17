import type React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "./primitives";
import type { TimelineData, VoiceLine } from "./timeline";

/**
 * v3 toolkit (15 Dec 2026 review). Authored natively in 1080x1920 phone coordinates.
 * - Stick: articulated stick figure (joints, poses, blending) with a face, so characters can act.
 * - Camera: keyframed push-ins, snap cuts and zoom punches (something moves every second).
 * - Depth: giant outline background word, rotating HUD rings, dust, film grain, vignette, floor
 *   glow and reflections (studied from 1M+ view minimalist animation shorts).
 * - Captions3: words appear as spoken, active word yellow on a pill, heavy stroke for legibility.
 */
export const YELLOW = "#FFD84D";
export const RED = "#FF4D4D";
export const VW = 1080;
export const VH = 1920;
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const io = Easing.inOut(Easing.cubic);

export const p01 = (frame: number, at: number, dur: number, easing: (t: number) => number = Easing.out(Easing.cubic)) =>
  dur <= 0 ? (frame >= at ? 1 : 0) : interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing });
export const pop = (frame: number, at: number, dur = 7) => p01(frame, at, dur, Easing.out(Easing.back(2.2)));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ------------------------------------------------------------------ */
/* Timing helpers                                                      */
/* ------------------------------------------------------------------ */
type Word = { w: string; t: number };
type Line = VoiceLine & { words: Word[] };
export const wordAt = (data: TimelineData, li: number, prefix?: string, nth = 0) => {
  const l = data.lines[li] as Line;
  if (!prefix) return l.from;
  const p = prefix.toLowerCase();
  const ws = l.words.filter((x) => x.w.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(p));
  if (!ws[nth]) throw new Error(`word "${prefix}" not in line ${li}: ${l.text}`);
  return Math.round(l.from + ws[nth].t * 30);
};
export const lineEnd = (data: TimelineData, li: number) => data.lines[li].from + data.lines[li].durationInFrames;

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */
export type CamKey = { f: number; x: number; y: number; z: number; d?: number };
/** Camera state at `frame`: each key is reached at f after a move of d frames (d=0: snap cut). */
export const camAt = (frame: number, keys: CamKey[]) => {
  let s = { x: keys[0].x, y: keys[0].y, z: keys[0].z };
  for (const k of keys.slice(1)) {
    const d = k.d ?? 12;
    const t = d === 0 ? (frame >= k.f ? 1 : 0) : interpolate(frame, [k.f - d, k.f], [0, 1], { ...clamp, easing: io });
    s = { x: lerp(s.x, k.x, t), y: lerp(s.y, k.y, t), z: lerp(s.z, k.z, t) };
  }
  return s;
};
/** Decaying zoom impulse at each frame in `ats`. */
export const punch = (frame: number, ats: number[], amp = 0.06) =>
  ats.reduce((acc, a) => acc + (frame >= a ? amp * Math.exp(-(frame - a) / 4) : 0), 0);
/** Decaying shake offset. */
export const shake = (frame: number, ats: number[], amp = 22) => {
  let x = 0;
  let y = 0;
  for (const a of ats) {
    const s = frame - a;
    if (s < 0 || s > 18) continue;
    const k = amp * Math.exp(-s / 4);
    x += (random(`sx${a}-${frame}`) - 0.5) * 2 * k;
    y += (random(`sy${a}-${frame}`) - 0.5) * 2 * k;
  }
  return { x, y };
};

/** World layer: children in 1080x1920 world coords, viewed through the camera. */
export const World: React.FC<{ cam: { x: number; y: number; z: number }; off?: { x: number; y: number }; children: React.ReactNode }> = ({
  cam,
  off = { x: 0, y: 0 },
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: VW,
      height: VH,
      transformOrigin: "0 0",
      transform: `translate(${VW / 2 - cam.x * cam.z + off.x}px, ${VH / 2 - cam.y * cam.z + off.y}px) scale(${cam.z})`,
    }}
  >
    {children}
  </div>
);

/** Full-size SVG in world coordinates with the shared glow filters. */
export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox={`0 0 ${VW} ${VH}`} width={VW} height={VH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
    <Defs3 />
    {children}
  </svg>
);

export const Defs3: React.FC = () => (
  <defs>
    <filter id="g3" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="5" result="b1" />
      <feGaussianBlur stdDeviation="14" result="b2" in="SourceGraphic" />
      <feMerge>
        <feMergeNode in="b2" />
        <feMergeNode in="b1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="g3s" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="2.5" result="b1" />
      <feMerge>
        <feMergeNode in="b1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <linearGradient id="cone3" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0.0" />
      <stop offset="1" stopColor="#fff" stopOpacity="0.2" />
    </linearGradient>
    <radialGradient id="pool3" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="pool3y" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor={YELLOW} stopOpacity="0.4" />
      <stop offset="1" stopColor={YELLOW} stopOpacity="0" />
    </radialGradient>
    <linearGradient id="floor3" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="reflgrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor="#fff" stopOpacity="1" />
    </linearGradient>
  </defs>
);

/** Floor line with glow, fading at the ends. */
export const Floor: React.FC<{ y: number; x0?: number; x1?: number; opacity?: number }> = ({ y, x0 = -200, x1 = 1280, opacity = 1 }) => (
  <g opacity={opacity}>
    <rect x={x0} y={y - 1.5} width={x1 - x0} height={3} fill="url(#floor3)" filter="url(#g3s)" />
  </g>
);

/** Mirror the children about the floor line, fading with distance (glossy floor). */
export const Reflect: React.FC<{ y: number; id: string; children: React.ReactNode; opacity?: number; depth?: number }> = ({ y, id, children, opacity = 0.28, depth = 320 }) => (
  <g transform={`translate(0 ${2 * y}) scale(1 -1)`} opacity={opacity}>
    <mask id={id} maskUnits="userSpaceOnUse" x={-3000} y={-6000} width={9000} height={12000}>
      <rect x={-3000} y={y - depth} width={9000} height={depth} fill="url(#reflgrad)" />
    </mask>
    <g mask={`url(#${id})`}>{children}</g>
  </g>
);

/** Spotlight cone from above plus a pool on the floor. */
export const Spot: React.FC<{ x: number; floor: number; w?: number; top?: number; on?: number; color?: "white" | "yellow" }> = ({
  x,
  floor,
  w = 170,
  top = -100,
  on = 1,
  color = "white",
}) => (
  <g opacity={on}>
    <path d={`M ${x - 26} ${top} L ${x + 26} ${top} L ${x + w} ${floor} L ${x - w} ${floor} Z`} fill="url(#cone3)" />
    <ellipse cx={x} cy={floor} rx={w * 1.25} ry={w * 0.22} fill={color === "yellow" ? "url(#pool3y)" : "url(#pool3)"} />
  </g>
);

/* ------------------------------------------------------------------ */
/* Backdrop: grain, vignette, HUD rings, giant background words         */
/* ------------------------------------------------------------------ */
export const Backdrop3: React.FC<{ cx?: number; cy?: number }> = ({ cx = 540, cy = 1080 }) => {
  const frame = useCurrentFrame();
  const dust = new Array(40).fill(0).map((_, i) => {
    const x0 = random(`d3x${i}`) * VW;
    const y0 = random(`d3y${i}`) * VH;
    const sp = 0.2 + random(`d3s${i}`) * 0.5;
    const y = (((y0 - frame * sp) % VH) + VH) % VH;
    return { x: x0 + Math.sin(frame / 50 + i) * 14, y, r: 1 + random(`d3r${i}`) * 2.2, o: 0.12 + 0.3 * random(`d3o${i}`) };
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 52%, #161616 0%, #080808 50%, #000 100%)" }}>
      <svg viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        {[260, 380, 520].map((r, i) => (
          <circle
            key={r}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.07 - i * 0.015}
            strokeWidth={2}
            strokeDasharray={i === 1 ? "4 14" : i === 2 ? "60 30" : undefined}
            transform={`rotate(${(frame * (i % 2 ? -0.25 : 0.18)) % 360} ${cx} ${cy})`}
          />
        ))}
        {[0, 90, 180, 270].map((a) => (
          <rect key={a} x={cx - 1} y={cy - 560} width={2} height={34} fill="#fff" opacity={0.08} transform={`rotate(${a + frame * 0.18} ${cx} ${cy})`} />
        ))}
        {dust.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#fff" opacity={d.o} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

/** Film grain + vignette on top of everything. */
export const Finish: React.FC = () => {
  const frame = useCurrentFrame();
  const ox = Math.floor(random(`gx${frame}`) * 512);
  const oy = Math.floor(random(`gy${frame}`) * 512);
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)", pointerEvents: "none" }} />
      <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "screen", pointerEvents: "none", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            inset: -512,
            backgroundImage: `url(${staticFile("grain.png")})`,
            backgroundSize: "512px 512px",
            backgroundPosition: `${ox}px ${oy}px`,
          }}
        />
      </AbsoluteFill>
      <Img src={staticFile("grain.png")} style={{ display: "none" }} />
    </>
  );
};

/** Giant outlined word behind the action; keyed by frame, flares when it changes. */
export const BgWord: React.FC<{ keys: [number, string][]; y?: number; size?: number }> = ({ keys, y = 1080, size = 330 }) => {
  const frame = useCurrentFrame();
  let cur: [number, string] | null = null;
  for (const k of keys) if (frame >= k[0]) cur = k;
  if (!cur || !cur[1]) return null;
  const since = frame - cur[0];
  const flare = Math.exp(-since / 6);
  const sc = 1.12 - 0.12 * p01(frame, cur[0], 10) + 0.0006 * since;
  return (
    <div
      style={{
        position: "absolute",
        left: -200,
        right: -200,
        top: y,
        translate: "0 -50%",
        textAlign: "center",
        fontFamily,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 0.92,
        letterSpacing: "-0.02em",
        color: `rgba(255,255,255,${0.035 + 0.05 * flare})`,
        WebkitTextStroke: `3px rgba(255,255,255,${0.1 + 0.4 * flare})`,
        scale: String(sc),
        whiteSpace: "pre",
      }}
    >
      {cur[1]}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Captions: words appear as spoken, active word on a yellow pill       */
/* ------------------------------------------------------------------ */
type Chunk = { words: { w: string; f: number }[]; from: number; to: number };
export const chunksOf = (data: TimelineData, maxWords = 3): Chunk[] => {
  const out: Chunk[] = [];
  data.lines.forEach((raw, li) => {
    const l = raw as Line;
    const start = out.length;
    let cur: { w: string; f: number }[] = [];
    const flush = () => {
      if (cur.length) out.push({ words: cur, from: cur[0].f, to: 0 });
      cur = [];
    };
    l.words.forEach((w) => {
      const f = Math.round(l.from + w.t * 30) - 2;
      cur.push({ w: w.w.replace(/[",]/g, "").toUpperCase(), f });
      const chars = cur.map((c) => c.w).join(" ").length;
      if (/[.?!,]$/.test(w.w) || cur.length >= maxWords || chars >= 12) flush();
    });
    flush();
    const mine = out.slice(start);
    mine.forEach((c, i) => {
      c.to = i < mine.length - 1 ? mine[i + 1].from : lineEnd(data, li) + 5;
    });
  });
  for (let i = 0; i < out.length - 1; i++) out[i].to = Math.min(out[i].to, out[i + 1].from);
  out[0].from = 0;
  return out;
};

export const Captions3: React.FC<{ data: TimelineData; y?: number | ((f: number) => number); size?: number; hide?: (f: number) => boolean; red?: string[] }> = ({
  data,
  y = 470,
  size = 112,
  hide,
  red = [],
}) => {
  const frame = useCurrentFrame();
  if (hide?.(frame)) return null;
  const chunks = chunksOf(data);
  const c = chunks.find((k) => frame >= k.from && frame < k.to);
  if (!c) return null;
  const first = c === chunks[0];
  const yy = typeof y === "function" ? y(frame) : y;
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top: yy,
        translate: "0 -50%",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        columnGap: size * 0.28,
        rowGap: size * 0.08,
      }}
    >
      {c.words.map((w, i) => {
        const shown = first || frame >= w.f;
        const active = shown && frame >= w.f && (i === c.words.length - 1 || frame < c.words[i + 1].f);
        const k = first && frame < w.f ? 1 : pop(frame, w.f, 6);
        const isRed = red.includes(w.w.replace(/[.?!]/g, ""));
        return (
          <span
            key={i}
            style={{
              position: "relative",
              display: "inline-block",
              fontFamily,
              fontWeight: 800,
              fontSize: size,
              lineHeight: 1.08,
              letterSpacing: "-0.01em",
              color: active ? "#000" : isRed ? RED : "#fff",
              opacity: shown ? 1 : 0,
              scale: String(0.6 + 0.4 * k),
              padding: `0 ${size * 0.12}px`,
              paintOrder: "stroke fill",
              WebkitTextStroke: active ? undefined : `${size * 0.1}px #000`,
              textShadow: active ? "none" : isRed ? `0 0 26px rgba(255,77,77,0.7)` : "0 0 22px rgba(255,255,255,0.35)",
              zIndex: 1,
            }}
          >
            {active ? (
              <span
                style={{
                  position: "absolute",
                  inset: `${size * 0.04}px 0 ${size * 0.02}px 0`,
                  background: isRed ? RED : YELLOW,
                  borderRadius: size * 0.2,
                  zIndex: -1,
                  boxShadow: `0 0 30px ${isRed ? "rgba(255,77,77,0.6)" : "rgba(255,216,77,0.55)"}`,
                  scale: `${0.85 + 0.15 * p01(frame, w.f, 4)} 1`,
                }}
              />
            ) : null}
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
export const chunkStarts = (data: TimelineData) => chunksOf(data).map((c) => c.from);

/* ------------------------------------------------------------------ */
/* Stick figure rig                                                     */
/* ------------------------------------------------------------------ */
export type Pose = {
  hx: number; // hip offset x
  hy: number; // hip drop (crouch/sit) in px at size 1
  t: number; // torso lean (deg, + = right)
  n: number; // head tilt (deg)
  ls: number; le: number; rs: number; re: number; // arms: shoulder angle (0=down, +=towards screen right), elbow bend
  lh: number; lk: number; rh: number; rk: number; // legs: hip angle, knee bend
};
export const POSE: Record<string, Pose> = {
  stand: { hx: 0, hy: 0, t: 0, n: 0, ls: -14, le: 4, rs: 14, re: -4, lh: -8, lk: 0, rh: 8, rk: 0 },
  slump: { hx: 0, hy: 4, t: 6, n: 16, ls: -6, le: 4, rs: 8, re: -4, lh: -8, lk: 4, rh: 8, rk: -4 },
  phone: { hx: 0, hy: 2, t: 3, n: 14, ls: -10, le: 4, rs: 28, re: 150, lh: -8, lk: 0, rh: 8, rk: 0 },
  sitPhone: { hx: 0, hy: 100, t: 4, n: 24, ls: 24, le: 110, rs: 22, re: 150, lh: -142, lk: 132, rh: 142, rk: -132 },
  sit: { hx: 0, hy: 100, t: 0, n: 8, ls: -30, le: -40, rs: 30, re: 40, lh: -142, lk: 132, rh: 142, rk: -132 },
  rack: { hx: 0, hy: 0, t: 0, n: 0, ls: -62, le: -112, rs: 62, re: 112, lh: -12, lk: 0, rh: 12, rk: 0 },
  press: { hx: 0, hy: 0, t: 0, n: -4, ls: -162, le: 0, rs: 162, re: 0, lh: -12, lk: 0, rh: 12, rk: 0 },
  squat: { hx: 0, hy: 46, t: 0, n: 0, ls: -62, le: -112, rs: 62, re: 112, lh: -60, lk: 100, rh: 60, rk: -100 },
  flex: { hx: 0, hy: 0, t: 0, n: -6, ls: -96, le: -104, rs: 96, re: 104, lh: -12, lk: 0, rh: 12, rk: 0 },
  cheer: { hx: 0, hy: 0, t: 0, n: -8, ls: -148, le: -10, rs: 148, re: 10, lh: -12, lk: 0, rh: 12, rk: 0 },
  scared: { hx: 0, hy: 12, t: -2, n: 10, ls: 28, le: 118, rs: -28, re: -118, lh: -6, lk: 18, rh: 6, rk: -18 },
  point: { hx: 0, hy: 0, t: -4, n: -4, ls: -10, le: 4, rs: 92, re: 6, lh: -9, lk: 0, rh: 9, rk: 0 },
  laugh: { hx: 0, hy: 4, t: -6, n: -18, ls: 30, le: 100, rs: -30, re: -100, lh: -9, lk: 0, rh: 9, rk: 0 },
  curlDown: { hx: 0, hy: 0, t: 0, n: 0, ls: -14, le: 4, rs: 10, re: 0, lh: -9, lk: 0, rh: 9, rk: 0 },
  curlUp: { hx: 0, hy: 0, t: -2, n: 0, ls: -14, le: 4, rs: 10, re: 150, lh: -9, lk: 0, rh: 9, rk: 0 },
  nod: { hx: 0, hy: 0, t: 0, n: 14, ls: -14, le: 4, rs: 14, re: -4, lh: -10, lk: 0, rh: 10, rk: 0 },
  thumb: { hx: 0, hy: 0, t: 0, n: 4, ls: -14, le: 4, rs: 40, re: 110, lh: -10, lk: 0, rh: 10, rk: 0 },
};
export const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const o = {} as Pose;
  (Object.keys(a) as (keyof Pose)[]).forEach((k) => {
    o[k] = lerp(a[k], b[k], t);
  });
  return o;
};
/** Pose over time from keys [frame, pose, blendFrames?]. */
export const poseAt = (frame: number, keys: [number, Pose, number?][]) => {
  let p = keys[0][1];
  for (const [f, q, d = 6] of keys.slice(1)) p = mixPose(p, q, p01(frame, f, d, io));
  return p;
};
/** Walk cycle on top of a base pose. */
export const walk = (base: Pose, phase: number, amt = 1): Pose => {
  const s = Math.sin(phase);
  return {
    ...base,
    hy: base.hy + amt * 4 * Math.abs(Math.cos(phase)),
    lh: base.lh + amt * 22 * s,
    lk: base.lk + amt * Math.max(0, -s) * 30,
    rh: base.rh - amt * 22 * s,
    rk: base.rk - amt * Math.max(0, s) * 30,
    ls: base.ls - amt * 18 * s,
    rs: base.rs - amt * 18 * s,
  };
};

const L = { head: 30, neck: 7, torso: 92, ua: 50, fa: 48, th: 58, sh: 56 };
const dir = (deg: number) => {
  const r = (deg * Math.PI) / 180;
  return { x: Math.sin(r), y: Math.cos(r) };
};
export type Rig = ReturnType<typeof rig>;
/** Joint positions for a pose; (x, y) is the floor point under the hips. */
export const rig = (x: number, y: number, s: number, p: Pose, bulk = 0) => {
  const hip = { x: x + p.hx * s, y: y - (L.th + L.sh) * s + p.hy * s };
  const td = dir(180 - p.t);
  const tl = L.torso * s * (1 + 0.06 * bulk);
  const neck = { x: hip.x + td.x * tl, y: hip.y + td.y * tl };
  const hd = dir(180 - p.t - p.n);
  const hr = L.head * s;
  const head = { x: neck.x + hd.x * (L.neck * s + hr), y: neck.y + hd.y * (L.neck * s + hr) };
  const sh = { x: neck.x, y: neck.y + 6 * s };
  const sw = 14 * s * bulk; // broader shoulders when strong
  const limb = (o: { x: number; y: number }, a: number, b: number, l1: number, l2: number) => {
    const d1 = dir(a);
    const j = { x: o.x + d1.x * l1, y: o.y + d1.y * l1 };
    const d2 = dir(a + b);
    return { j, e: { x: j.x + d2.x * l2, y: j.y + d2.y * l2 } };
  };
  const lsO = { x: sh.x - sw, y: sh.y };
  const rsO = { x: sh.x + sw, y: sh.y };
  const la = limb(lsO, p.ls + p.t * 0.5, p.le, L.ua * s, L.fa * s);
  const ra = limb(rsO, p.rs + p.t * 0.5, p.re, L.ua * s, L.fa * s);
  const ll = limb(hip, p.lh, p.lk, L.th * s, L.sh * s);
  const rl = limb(hip, p.rh, p.rk, L.th * s, L.sh * s);
  return { hip, neck, head, hr, ls: lsO, rs: rsO, le: la.j, lh: la.e, re: ra.j, rhand: ra.e, lk: ll.j, lf: ll.e, rk: rl.j, rf: rl.e };
};

export type Mood = "neutral" | "tired" | "sad" | "shock" | "scared" | "determined" | "happy" | "smug" | "laugh" | "focus" | "stare";

export const Face: React.FC<{ x: number; y: number; r: number; mood: Mood; look?: number; blinkSeed?: number; ink?: string; at?: number }> = ({
  x,
  y,
  r,
  mood,
  look = 0,
  blinkSeed = 0,
  ink = "#050505",
  at,
}) => {
  const now = useCurrentFrame();
  const frame = at ?? now;
  const k = ink;
  const s = r / 30;
  const blink = (frame + blinkSeed) % 76 < 3 && !["shock", "scared", "laugh", "happy", "focus"].includes(mood);
  const ex = 10 * s;
  const ey = y - 2 * s;
  const lx = look * 6 * s;
  const eyes = (() => {
    if (blink || mood === "tired" || mood === "focus")
      return [-1, 1].map((d) => <rect key={d} x={x + d * ex - 6 * s + lx} y={ey - 1.6 * s} width={12 * s} height={3.4 * s} rx={1.7 * s} fill={k} />);
    if (mood === "shock" || mood === "scared" || mood === "stare")
      return [-1, 1].map((d) => (
        <g key={d}>
          <circle cx={x + d * ex + lx} cy={ey} r={6.4 * s} fill={k} />
          <circle cx={x + d * ex + lx + 1.6 * s} cy={ey - 1.8 * s} r={1.8 * s} fill={ink === "#050505" ? "#fff" : "#000"} />
        </g>
      ));
    if (mood === "happy" || mood === "laugh")
      return [-1, 1].map((d) => (
        <path key={d} d={`M ${x + d * ex - 6 * s} ${ey + 2 * s} Q ${x + d * ex} ${ey - 6 * s} ${x + d * ex + 6 * s} ${ey + 2 * s}`} stroke={k} strokeWidth={3.4 * s} fill="none" strokeLinecap="round" />
      ));
    return [-1, 1].map((d) => <circle key={d} cx={x + d * ex + lx} cy={ey} r={4.2 * s} fill={k} />);
  })();
  const browA = mood === "determined" || mood === "focus" || mood === "stare" ? 20 : mood === "smug" ? -10 : mood === "sad" || mood === "scared" || mood === "tired" ? -16 : 0;
  const brows =
    browA !== 0
      ? [-1, 1].map((d) => (
          <rect key={d} x={x + d * ex - 7 * s} y={ey - 11 * s} width={14 * s} height={3.4 * s} rx={1.7 * s} fill={k} transform={`rotate(${-d * browA} ${x + d * ex} ${ey - 9 * s})`} />
        ))
      : null;
  const my = y + 12 * s;
  const mouth =
    mood === "shock" ? (
      <ellipse cx={x} cy={my + 1 * s} rx={5 * s} ry={6.5 * s} fill={k} />
    ) : mood === "laugh" ? (
      <path d={`M ${x - 9 * s} ${my - 3 * s} L ${x + 9 * s} ${my - 3 * s} Q ${x} ${my + 10 * s} ${x - 9 * s} ${my - 3 * s} Z`} fill={k} />
    ) : mood === "happy" || mood === "smug" ? (
      <path d={`M ${x - 8 * s} ${my - 1 * s} Q ${x} ${my + 7 * s} ${x + 8 * s} ${my - 1 * s}`} stroke={k} strokeWidth={3.4 * s} fill="none" strokeLinecap="round" />
    ) : mood === "sad" || mood === "tired" || mood === "scared" ? (
      <path d={`M ${x - 7 * s} ${my + 3 * s} Q ${x} ${my - 3 * s} ${x + 7 * s} ${my + 3 * s}`} stroke={k} strokeWidth={3.4 * s} fill="none" strokeLinecap="round" />
    ) : (
      <rect x={x - 7 * s} y={my} width={14 * s} height={3.4 * s} rx={1.7 * s} fill={k} />
    );
  return (
    <g>
      {eyes}
      {brows}
      {mouth}
      {mood === "scared" ? <path d={`M ${x + r * 0.8} ${y - r * 0.6} q ${4 * s} ${8 * s} 0 ${12 * s} q ${-4 * s} ${-4 * s} 0 ${-12 * s}`} fill="#9fd3ff" /> : null}
    </g>
  );
};

export const Stick: React.FC<{
  x: number;
  y: number;
  s?: number;
  pose: Pose;
  mood?: Mood;
  look?: number;
  bulk?: number; // 0..1 muscular build
  belly?: number; // 0..1 soft build
  color?: string;
  opacity?: number;
  seed?: number;
  glow?: boolean;
}> = ({ x, y, s = 1, pose, mood = "neutral", look = 0, bulk = 0, belly = 0, color = "#fff", opacity = 1, seed = 0, glow = true }) => {
  const r = rig(x, y, s, pose, bulk);
  const w = (13 + 6 * bulk) * s;
  const tw = (16 + 14 * bulk + 10 * belly) * s;
  const path = (a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }) => `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y}`;
  // torso as a tapered shape: wide shoulders (bulk) / round belly
  const tdx = r.neck.x - r.hip.x;
  const tdy = r.neck.y - r.hip.y;
  const len = Math.hypot(tdx, tdy) || 1;
  const nx = -tdy / len;
  const ny = tdx / len;
  const topW = (9 + 26 * bulk + 3 * belly) * s;
  const botW = (9 + 6 * bulk + 4 * belly) * s;
  const midW = (9 + 14 * bulk + 22 * belly) * s;
  const mid = { x: (r.neck.x + r.hip.x) / 2 + tdx * 0.12, y: (r.neck.y + r.hip.y) / 2 + tdy * 0.12 };
  const torso = `M ${r.neck.x + nx * topW} ${r.neck.y + ny * topW}
    Q ${mid.x + nx * midW * 1.25} ${mid.y + ny * midW * 1.25} ${r.hip.x + nx * botW} ${r.hip.y + ny * botW}
    L ${r.hip.x - nx * botW} ${r.hip.y - ny * botW}
    Q ${mid.x - nx * midW * 1.25} ${mid.y - ny * midW * 1.25} ${r.neck.x - nx * topW} ${r.neck.y - ny * topW} Z`;
  void tw;
  return (
    <g opacity={opacity}>
      <g filter={glow ? "url(#g3)" : undefined} stroke={color} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={path(r.lf, r.lk, r.hip)} strokeWidth={w * (1 + 0.3 * bulk)} />
        <path d={path(r.rf, r.rk, r.hip)} strokeWidth={w * (1 + 0.3 * bulk)} />
        <path d={torso} fill={color} strokeWidth={6 * s} />
        <path d={path(r.ls, r.le, r.lh)} strokeWidth={w * (1 + 0.25 * bulk)} />
        <path d={path(r.rs, r.re, r.rhand)} strokeWidth={w * (1 + 0.25 * bulk)} />
        <circle cx={r.head.x} cy={r.head.y} r={r.hr} fill={color} stroke="none" />
      </g>
      <Face x={r.head.x} y={r.head.y} r={r.hr} mood={mood} look={look} blinkSeed={seed} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Props                                                                */
/* ------------------------------------------------------------------ */
/** Barbell centred at (x, y); `plates` per side (0 = empty bar). */
export const Barbell: React.FC<{ x: number; y: number; s?: number; plates?: number; half?: number; color?: string; bend?: number }> = ({
  x,
  y,
  s = 1,
  plates = 1,
  half = 150,
  color = "#fff",
  bend = 0,
}) => {
  const hw = half * s;
  const items: React.ReactNode[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < plates; i++) {
      const big = i < Math.ceil(plates / 2) || plates <= 2;
      const ph = (big ? 92 : 64) * s;
      const px = x + side * (hw - 34 * s - i * 17 * s);
      items.push(<rect key={`${side}-${i}`} x={px - 7 * s} y={y + bend * s * 10 - ph / 2} width={14 * s} height={ph} rx={4 * s} fill={color} />);
    }
    items.push(<rect key={`c${side}`} x={x + side * (hw - 20 * s) - 4 * s} y={y + bend * s * 10 - 12 * s} width={8 * s} height={24 * s} rx={3 * s} fill={color} />);
  }
  return (
    <g filter="url(#g3)">
      <path d={`M ${x - hw} ${y + bend * 10 * s} Q ${x} ${y - bend * 4 * s} ${x + hw} ${y + bend * 10 * s}`} stroke={color} strokeWidth={7 * s} fill="none" strokeLinecap="round" />
      {items}
    </g>
  );
};

export const Dumbbell: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g filter="url(#g3s)" transform={`rotate(${rot} ${x} ${y})`}>
    <rect x={x - 22 * s} y={y - 3 * s} width={44 * s} height={6 * s} rx={3 * s} fill="#fff" />
    <rect x={x - 30 * s} y={y - 14 * s} width={12 * s} height={28 * s} rx={4 * s} fill="#fff" />
    <rect x={x + 18 * s} y={y - 14 * s} width={12 * s} height={28 * s} rx={4 * s} fill="#fff" />
  </g>
);

/** Phone in a hand, screen glowing, light spilling onto the face. */
export const Phone: React.FC<{ x: number; y: number; s?: number; face?: { x: number; y: number }; color?: string }> = ({ x, y, s = 1, face, color = "#9fd3ff" }) => {
  const frame = useCurrentFrame();
  const fl = 0.75 + 0.25 * Math.sin(frame / 2.7) * Math.sin(frame / 5.3);
  return (
    <g>
      {face ? <ellipse cx={face.x} cy={face.y} rx={46 * s} ry={40 * s} fill={color} opacity={0.18 * fl} filter="url(#g3)" /> : null}
      <rect x={x - 13 * s} y={y - 24 * s} width={26 * s} height={44 * s} rx={5 * s} fill="#0b0b0b" stroke="#fff" strokeWidth={3 * s} />
      <rect x={x - 9.5 * s} y={y - 20 * s} width={19 * s} height={36 * s} rx={2.5 * s} fill={color} opacity={fl} filter="url(#g3s)" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* HTML overlays in world coords                                        */
/* ------------------------------------------------------------------ */
export const Bubble3: React.FC<{ text: string; x: number; y: number; at: number; until?: number; size?: number; tail?: "left" | "right" | "mid"; think?: boolean; color?: string }> = ({
  text,
  x,
  y,
  at,
  until = 1e9,
  size = 34,
  tail = "mid",
  think = false,
  color = "#fff",
}) => {
  const frame = useCurrentFrame();
  const a = pop(frame, at, 7) * (1 - p01(frame, until, 5));
  if (a <= 0.001) return null;
  const tx = tail === "left" ? "18%" : tail === "right" ? "82%" : "50%";
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -100%", scale: String(0.4 + 0.6 * a), opacity: Math.min(1, a * 1.6), transformOrigin: `${tx} 120%` }}>
      <div
        style={{
          fontFamily,
          fontWeight: 700,
          fontSize: size,
          color: "#000",
          background: color,
          borderRadius: think ? size * 1.2 : size * 0.7,
          padding: `${size * 0.3}px ${size * 0.62}px`,
          whiteSpace: "nowrap",
          boxShadow: `0 0 26px ${color === "#fff" ? "rgba(255,255,255,0.45)" : color}`,
        }}
      >
        {text}
      </div>
      {think ? (
        <>
          <div style={{ position: "absolute", left: tx, bottom: -size * 0.55, width: size * 0.42, height: size * 0.42, borderRadius: 99, background: color, translate: "-50% 0" }} />
          <div style={{ position: "absolute", left: tx, bottom: -size * 1.0, width: size * 0.24, height: size * 0.24, borderRadius: 99, background: color, translate: "-20% 0" }} />
        </>
      ) : (
        <div
          style={{
            position: "absolute",
            left: tx,
            bottom: -size * 0.34,
            width: size * 0.62,
            height: size * 0.62,
            background: color,
            translate: "-50% 0",
            rotate: "45deg",
            borderRadius: size * 0.08,
          }}
        />
      )}
    </div>
  );
};

/** Pill label in world coords. */
export const Tag: React.FC<{ text: string; x: number; y: number; at: number; until?: number; size?: number; color?: string; solid?: boolean; strikeAt?: number }> = ({
  text,
  x,
  y,
  at,
  until = 1e9,
  size = 30,
  color = "#fff",
  solid = false,
  strikeAt,
}) => {
  const frame = useCurrentFrame();
  const a = pop(frame, at, 7) * (1 - p01(frame, until, 5));
  if (a <= 0.001) return null;
  const st = strikeAt === undefined ? 0 : p01(frame, strikeAt, 5);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        scale: String(0.4 + 0.6 * a),
        opacity: Math.min(1, a * 1.5),
        fontFamily,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: "0.1em",
        padding: `${size * 0.36}px ${size * 0.85}px`,
        borderRadius: 999,
        whiteSpace: "nowrap",
        color: solid ? "#000" : color,
        background: solid ? color : "rgba(0,0,0,0.75)",
        border: `${Math.max(3, size * 0.1)}px solid ${color}`,
        boxShadow: `0 0 22px ${color === "#fff" ? "rgba(255,255,255,0.4)" : color}`,
      }}
    >
      {text}
      {st > 0 ? (
        <div style={{ position: "absolute", left: "-5%", top: "46%", height: size * 0.2, width: `${st * 110}%`, background: RED, borderRadius: 4, rotate: "-7deg", boxShadow: `0 0 12px ${RED}` }} />
      ) : null}
    </div>
  );
};

/** Full-frame white/black flash. */
export const Flash3: React.FC<{ at: number; peak?: number; color?: string }> = ({ at, peak = 0.7, color = "#fff" }) => {
  const frame = useCurrentFrame();
  const s = frame - at;
  if (s < 0 || s > 14) return null;
  return <AbsoluteFill style={{ background: color, opacity: peak * Math.exp(-s / 2.6), pointerEvents: "none" }} />;
};

/** Whole-frame colour inversion (the twist). */
export const Invert3: React.FC<{ at: number[]; dur?: number; children: React.ReactNode }> = ({ at, dur = 5, children }) => {
  const frame = useCurrentFrame();
  const on = at.some((a) => frame >= a && frame < a + dur);
  return <AbsoluteFill style={{ filter: on ? "invert(1)" : undefined }}>{children}</AbsoluteFill>;
};
