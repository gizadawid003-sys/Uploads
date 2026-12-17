import type React from "react";
import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "./primitives";
import type { TimelineData, VoiceLine } from "./timeline";
import { clamp, Face, p01, rig, YELLOW, RED, type Mood, type Pose } from "./kit3";

/**
 * v4 toolkit (17 Dec 2026 review: "still looks artificial").
 * Studied against the owner's reference uploads (@cryothum, @cluberich, @sq.mindset, @dlf.visuals):
 * they are RESTRAINED. Thin line figures, full-sentence captions that light up word by word, a chapter
 * pill, a running stake counter, calm camera, one big hit per video. v3's constant punches, shakes,
 * flashes, thick blob figures and yellow karaoke pills read as auto-edited / AI.
 * - Stick4: thin-line figure, posed ON TWOS (12 fps, like hand animation) with subtle line boil.
 * - Captions4: the whole sentence on screen, unspoken words grey, spoken white, stressed words in an
 *   italic serif in yellow; a chapter pill above (THE FEAR / REALITY / THE TRUTH / YOUR MOVE).
 * - Stake: small running counter top-left (like "YOUR BALANCE $0").
 */
export const serif = "Instrument Serif";
loadFont({ family: serif, url: staticFile("fonts/instrument-serif-italic-latin.woff2"), style: "italic", weight: "400" });

/** Hand-animation timing: hold every pose for two frames. */
export const twos = (frame: number) => frame - (frame % 2);

/* ------------------------------------------------------------------ */
/* Thin-line stick figure                                               */
/* ------------------------------------------------------------------ */
export const Stick4: React.FC<{
  x: number;
  y: number;
  s?: number;
  pose: Pose;
  mood?: Mood;
  look?: number;
  bulk?: number;
  belly?: number;
  color?: string;
  opacity?: number;
  seed?: number;
  boil?: number;
  shadow?: boolean;
}> = ({ x, y, s = 1, pose, mood = "neutral", look = 0, bulk = 0, belly = 0, color = "#fff", opacity = 1, seed = 0, boil = 1, shadow = true }) => {
  const frame = useCurrentFrame();
  const r0 = rig(x, y, s, pose, bulk);
  // line boil: every joint wobbles a pixel or so, re-drawn every 3 frames (hand-drawn feel)
  const b = Math.floor(frame / 3);
  const j = (p: { x: number; y: number }, k: string) => ({
    x: p.x + (random(`${seed}${k}x${b}`) - 0.5) * 2.2 * s * boil,
    y: p.y + (random(`${seed}${k}y${b}`) - 0.5) * 2.2 * s * boil,
  });
  const r = {
    ...r0,
    head: j(r0.head, "h"),
    neck: j(r0.neck, "n"),
    hip: j(r0.hip, "p"),
    le: j(r0.le, "le"),
    lh: j(r0.lh, "lh"),
    re: j(r0.re, "re"),
    rhand: j(r0.rhand, "rh"),
    lk: j(r0.lk, "lk"),
    lf: r0.lf,
    rk: j(r0.rk, "rk"),
    rf: r0.rf,
  };
  const w = (4.4 + 2.2 * bulk) * s;
  const P = (...pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" ");
  // torso: a single line, or a V-taper outline when strong, or a curve when soft
  const tdx = r.neck.x - r.hip.x;
  const tdy = r.neck.y - r.hip.y;
  const len = Math.hypot(tdx, tdy) || 1;
  const nx = -tdy / len;
  const ny = tdx / len;
  const sw = 26 * s * bulk;
  const torso =
    bulk > 0.05
      ? `M ${r.neck.x + nx * sw} ${r.neck.y + ny * sw} L ${r.hip.x + nx * sw * 0.35} ${r.hip.y + ny * sw * 0.35} L ${r.hip.x - nx * sw * 0.35} ${r.hip.y - ny * sw * 0.35} L ${r.neck.x - nx * sw} ${r.neck.y - ny * sw} Z`
      : belly > 0.05
        ? `M ${r.neck.x} ${r.neck.y} Q ${(r.neck.x + r.hip.x) / 2 + nx * 34 * s * belly} ${(r.neck.y + r.hip.y) / 2 + ny * 34 * s * belly} ${r.hip.x} ${r.hip.y}`
        : P(r.neck, r.hip);
  const shoulders = bulk > 0.05 ? P({ x: r.neck.x - nx * sw, y: r.neck.y - ny * sw }, { x: r.neck.x + nx * sw, y: r.neck.y + ny * sw }) : "";
  const hr = r0.hr * 0.92;
  return (
    <g opacity={opacity}>
      {shadow ? <ellipse cx={x} cy={y + 4} rx={46 * s} ry={7 * s} fill="#fff" opacity={0.1} /> : null}
      <g filter="url(#g3s)" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={P(r.lf, r.lk, r.hip, r.rk, r.rf)} />
        <path d={torso} fill={bulk > 0.05 ? "rgba(0,0,0,0.6)" : "none"} />
        {shoulders ? <path d={shoulders} /> : null}
        <path d={P({ x: r.ls.x, y: r.ls.y }, r.le, r.lh)} />
        <path d={P({ x: r.rs.x, y: r.rs.y }, r.re, r.rhand)} />
        <circle cx={r.head.x} cy={r.head.y} r={hr} fill="#050505" />
      </g>
      <Face x={r.head.x} y={r.head.y + 1 * s} r={hr * 0.82} mood={mood} look={look} blinkSeed={seed} ink={color} at={twos(frame)} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Sentence captions + chapter pill                                     */
/* ------------------------------------------------------------------ */
type Line4 = VoiceLine & { words: { w: string; t: number }[]; tag?: string; em?: string[] };
const nw = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

/** y = top of the sentence block; the chapter pill sits just above it. */
export const Captions4: React.FC<{ data: TimelineData; y?: number; size?: number; tags?: boolean }> = ({ data, y = 480, size: size0 = 72, tags = true }) => {
  const frame = useCurrentFrame();
  const lines = data.lines as Line4[];
  let li = 0;
  for (let i = 0; i < lines.length; i++) if (frame >= lines[i].from - 3) li = i;
  const l = lines[li];
  const em = new Set((l.em ?? []).map(nw));
  const chars = l.words.reduce((a, w) => a + w.w.length + 1, 0);
  const size = chars > 44 ? size0 * 0.82 : chars > 30 ? size0 * 0.92 : size0;
  const lineIn = p01(frame, l.from - 3, 5);
  // chapter pill: pops when the tag changes
  const tag = l.tag;
  let tagFrom = 0;
  for (let i = li; i >= 0; i--) {
    if (lines[i].tag !== tag) break;
    tagFrom = lines[i].from - 3;
  }
  const tagIn = p01(frame, tagFrom, 8, Easing.out(Easing.back(2)));
  return (
    <>
      {tags && tag ? (
        <div
          style={{
            position: "absolute",
            left: 540,
            top: y - 52,
            translate: "-50% -50%",
            scale: String(0.7 + 0.3 * tagIn),
            opacity: tagIn,
            fontFamily,
            fontWeight: 800,
            fontSize: 24,
            letterSpacing: "0.18em",
            color: "#000",
            background: "#fff",
            borderRadius: 999,
            padding: "8px 22px 8px 26px",
            boxShadow: "0 0 18px rgba(255,255,255,0.35)",
            whiteSpace: "nowrap",
          }}
        >
          {tag}
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: 70,
          right: 70,
          top: y,
          translate: `0 ${(1 - lineIn) * 14}px`,
          opacity: 0.3 + 0.7 * lineIn,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          columnGap: size * 0.26,
          rowGap: size * 0.05,
          textAlign: "center",
        }}
      >
        {l.words.map((w, i) => {
          const wf = l.from + w.t * 30 - 2;
          const lit = p01(frame, wf, 3);
          const isEm = em.has(nw(w.w));
          const c = isEm ? YELLOW : "#fff";
          const grey = "#4d4d4d";
          return (
            <span
              key={i}
              style={{
                fontFamily: isEm ? serif : fontFamily,
                fontStyle: isEm ? "italic" : "normal",
                fontWeight: isEm ? 400 : 800,
                fontSize: isEm ? size * 1.32 : size,
                lineHeight: 1.08,
                letterSpacing: isEm ? "0" : "-0.005em",
                textTransform: isEm ? "none" : "uppercase",
                color: lit > 0.5 ? c : grey,
                textShadow: lit > 0.5 ? (isEm ? `0 0 26px rgba(255,216,77,${0.55 * lit})` : `0 0 18px rgba(255,255,255,${0.3 * lit})`) : "none",
                translate: `0 ${(1 - lit) * 4}px`,
              }}
            >
              {isEm ? w.w.replace(/[.,?!]/g, "").toLowerCase() + (w.w.match(/[.,?!]+$/)?.[0] ?? "") : w.w}
            </span>
          );
        })}
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Running stake counter (top-left)                                     */
/* ------------------------------------------------------------------ */
export type StakeKey = { f: number; label: string; value: number; color?: string; prefix?: string; suffix?: string };
export const Stake: React.FC<{ keys: StakeKey[]; x?: number; y?: number }> = ({ keys, x = 70, y = 318 }) => {
  const frame = useCurrentFrame();
  let i = 0;
  for (let k = 0; k < keys.length; k++) if (frame >= keys[k].f) i = k;
  const cur = keys[i];
  const prev = i > 0 && keys[i - 1].label === cur.label ? keys[i - 1].value : cur.value;
  const t = p01(frame, cur.f, 14, Easing.out(Easing.cubic));
  const v = Math.round(interpolate(t, [0, 1], [prev, cur.value]));
  const labelIn = i > 0 && keys[i - 1].label !== cur.label ? p01(frame, cur.f, 8) : 1;
  const bump = Math.exp(-Math.max(0, frame - cur.f) / 5) * (frame >= cur.f && i > 0 ? 1 : 0);
  const c = cur.color ?? "#fff";
  return (
    <div style={{ position: "absolute", left: x, top: y, fontFamily }}>
      <div style={{ fontWeight: 700, fontSize: 24, letterSpacing: "0.18em", color: "rgba(255,255,255,0.6)", opacity: labelIn }}>{cur.label}</div>
      <div
        style={{
          fontWeight: 800,
          fontSize: 66,
          lineHeight: 1.05,
          color: c,
          textShadow: `0 0 ${18 + 20 * bump}px ${c === "#fff" ? "rgba(255,255,255,0.35)" : c}`,
          fontVariantNumeric: "tabular-nums",
          scale: String(1 + 0.12 * bump),
          transformOrigin: "0 50%",
        }}
      >
        {cur.prefix ?? ""}
        {v}
        {cur.suffix ?? ""}
      </div>
    </div>
  );
};

/** Dashed floor line with a soft pool of light, like the reference accounts. */
export const DashFloor: React.FC<{ y: number; x0?: number; x1?: number }> = ({ y, x0 = -300, x1 = 1380 }) => (
  <g>
    <line x1={x0} y1={y} x2={x1} y2={y} stroke="#fff" strokeOpacity={0.35} strokeWidth={2.5} strokeDasharray="10 12" />
  </g>
);

/** Red "anxiety" edge glow for imagined scenes. */
export const Anxiety: React.FC<{ on: number }> = ({ on }) => {
  const frame = useCurrentFrame();
  if (on <= 0.001) return null;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: on * (0.6 + 0.25 * Math.sin(frame / 4.5)),
        background: "radial-gradient(ellipse at 50% 58%, rgba(255,40,40,0) 42%, rgba(255,40,40,0.4) 100%)",
      }}
    />
  );
};

export { clamp, RED, YELLOW };

/** Thin-outline speech / thought bubble (black fill, coloured line + text): quieter than v3's solid pills. */
export const Bubble4: React.FC<{ text: string; x: number; y: number; at: number; until?: number; size?: number; color?: string; think?: boolean; tail?: "left" | "right" | "mid" }> = ({
  text,
  x,
  y,
  at,
  until = 1e9,
  size = 34,
  color = "#fff",
  think = false,
  tail = "mid",
}) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 6, Easing.out(Easing.back(1.6))) * (1 - p01(frame, until, 5));
  if (a <= 0.001) return null;
  const tx = tail === "left" ? "20%" : tail === "right" ? "80%" : "50%";
  const bw = 3;
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -100%", scale: String(0.7 + 0.3 * a), opacity: Math.min(1, a * 1.4), transformOrigin: `${tx} 130%` }}>
      <div
        style={{
          fontFamily,
          fontWeight: 600,
          fontSize: size,
          color,
          background: "rgba(0,0,0,0.85)",
          border: `${bw}px solid ${color}`,
          borderRadius: think ? size * 1.2 : size * 0.55,
          padding: `${size * 0.26}px ${size * 0.6}px`,
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
      {think ? (
        <>
          <div style={{ position: "absolute", left: tx, bottom: -size * 0.55, width: size * 0.36, height: size * 0.36, borderRadius: 99, border: `${bw}px solid ${color}`, background: "#000", translate: "-50% 0" }} />
          <div style={{ position: "absolute", left: tx, bottom: -size * 0.95, width: size * 0.2, height: size * 0.2, borderRadius: 99, border: `${bw}px solid ${color}`, background: "#000", translate: "-10% 0" }} />
        </>
      ) : (
        <svg width={size} height={size * 0.6} style={{ position: "absolute", left: tx, bottom: -size * 0.6 + bw, translate: "-50% 0", overflow: "visible" }}>
          <path d={`M 0 0 L ${size * 0.5} ${size * 0.55} L ${size} 0`} fill="#000" stroke={color} strokeWidth={bw} strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
};

/** Small uppercase label with a hairline underline (world coords). */
export const Label4: React.FC<{ text: string; x: number; y: number; at: number; until?: number; size?: number; color?: string }> = ({ text, x, y, at, until = 1e9, size = 26, color = "#fff" }) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 6) * (1 - p01(frame, until, 5));
  if (a <= 0.001) return null;
  const u = p01(frame, at + 2, 8);
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: `-50% ${(1 - a) * 10 - 50}%`, opacity: a, fontFamily, fontWeight: 700, fontSize: size, letterSpacing: "0.16em", color, whiteSpace: "nowrap", textAlign: "center" }}>
      {text}
      <div style={{ height: 2, marginTop: 6, background: color, opacity: 0.7, width: `${u * 100}%`, marginLeft: `${(1 - u) * 50}%` }} />
    </div>
  );
};

/** Original music bed (scripts/make_bed_v4.py: pads + pulse, already ducked under the voice). */
export const Bed4: React.FC<{ src: string; volume?: number }> = ({ src, volume = 1 }) => <Audio src={staticFile(src)} volume={volume} />;
