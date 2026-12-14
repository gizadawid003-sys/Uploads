import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily, GLOW_TEXT, GROUND, prog } from "./primitives";
import type { TimelineData, VoiceLine } from "./timeline";

/**
 * v2 toolkit (after the Dec 2026 review): word-synced captions, a character with a face and
 * posture, inner-voice speech bubbles, strike-through badges, battery, the twist inversion.
 */
export const YELLOW = "#FFD84D";
export const RED = "#FF4D4D";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Word = { w: string; t: number };
type Line = VoiceLine & { words: Word[] };

/** Absolute frame of a word: the first word of line `li` that starts with `prefix` (case-insensitive). */
export const wordAt = (data: TimelineData, li: number, prefix?: string) => {
  const l = data.lines[li] as Line;
  if (!prefix) return l.from;
  const p = prefix.toLowerCase();
  const w = l.words.find((x) => x.w.toLowerCase().startsWith(p));
  if (!w) throw new Error(`word "${prefix}" not in line ${li}: ${l.text}`);
  return Math.round(l.from + w.t * 30);
};
export const lineEnd = (data: TimelineData, li: number) => data.lines[li].from + data.lines[li].durationInFrames;

/* ------------------------------------------------------------------ */
/* Word-synced captions (header layer, 1080x1920 coords)               */
/* ------------------------------------------------------------------ */
type Chunk = { words: { w: string; f: number }[]; from: number; to: number };

const chunksOf = (data: TimelineData): Chunk[] => {
  const out: Chunk[] = [];
  data.lines.forEach((raw, li) => {
    const l = raw as Line;
    let cur: { w: string; f: number }[] = [];
    const flush = () => {
      if (cur.length) out.push({ words: cur, from: cur[0].f, to: 0 });
      cur = [];
    };
    l.words.forEach((w) => {
      const f = Math.round(l.from + w.t * 30) - 2; // lead the voice slightly
      cur.push({ w: w.w.replace(/[",]/g, "").toUpperCase(), f });
      const chars = cur.map((c) => c.w).join(" ").length;
      if (/[.?!,]$/.test(w.w) || cur.length >= 3 || chars >= 13) flush();
    });
    flush();
    // each chunk lasts until the next one in its line; the last holds until the line ends (+ a beat)
    const mine = out.filter((c) => c.to === 0);
    mine.forEach((c, i) => {
      c.to = i < mine.length - 1 ? mine[i + 1].from : lineEnd(data, li) + 6;
    });
    void li;
  });
  // never overlap the next line's first chunk
  for (let i = 0; i < out.length - 1; i++) out[i].to = Math.min(out[i].to, out[i + 1].from);
  return out;
};

export const WordCaptions: React.FC<{ data: TimelineData; y?: number; size?: number; hide?: (f: number) => boolean }> = ({
  data,
  y = 600,
  size = 118,
  hide,
}) => {
  const frame = useCurrentFrame();
  if (hide?.(frame)) return null;
  const chunks = chunksOf(data);
  const c = chunks.find((k) => frame >= Math.min(k.from, k === chunks[0] ? 0 : k.from) && frame < k.to);
  if (!c) return null;
  const since = frame - c.from;
  const enter = interpolate(since, [0, 5], [1.25, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: y,
        translate: "0 -50%",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: size * 0.34,
        rowGap: 0,
        scale: String(enter),
      }}
    >
      {c.words.map((w, i) => {
        const active = frame >= w.f && (i === c.words.length - 1 || frame < c.words[i + 1].f);
        const shown = frame >= w.f - 1 || c === chunks[0];
        const pop = active ? interpolate(frame - w.f, [0, 4], [1.12, 1], clamp) : 1;
        return (
          <span
            key={i}
            style={{
              fontFamily,
              fontWeight: 800,
              fontSize: size,
              lineHeight: 1.05,
              color: active ? YELLOW : "#fff",
              opacity: shown ? 1 : 0.25,
              scale: String(pop),
              display: "inline-block",
              textShadow: active
                ? "0 0 10px rgba(255,216,77,0.8), 0 0 30px rgba(255,216,77,0.4), 0 6px 0 rgba(0,0,0,0.6)"
                : `${GLOW_TEXT}, 0 6px 0 rgba(0,0,0,0.6)`,
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

/** Frames where a caption chunk starts (for subtle ticks). */
export const chunkStarts = (data: TimelineData) => chunksOf(data).map((c) => c.from);

/* ------------------------------------------------------------------ */
/* The character: pawn with a face and a posture                       */
/* ------------------------------------------------------------------ */
export type Mood = "neutral" | "tired" | "yawn" | "shock" | "determined" | "happy" | "smug";

export const Guy: React.FC<{
  x: number;
  y?: number;
  size?: number;
  slump?: number; // 0 upright .. 1 head hanging
  mood?: Mood;
  look?: number; // -1 left .. 1 right (eye offset)
  phone?: number; // 0..1 holding a glowing phone up to the face
  opacity?: number;
}> = ({ x, y = GROUND, size = 1, slump = 0, mood = "neutral", look = 0, phone = 0, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const bw = 64 * size;
  const bh = 92 * size * (1 - 0.06 * slump);
  const hr = 25 * size;
  const top = y - bh;
  const hx = x + 10 * size * slump;
  const hy = top - hr - 8 * size + 16 * size * slump;
  const body = `M ${x - bw / 2} ${y} L ${x - bw / 2} ${top + bw / 2} A ${bw / 2} ${bw / 2} 0 0 1 ${x + bw / 2} ${top + bw / 2} L ${x + bw / 2} ${y} Z`;
  const blink = frame % 70 < 3 && mood !== "shock";
  const ex = 9 * size;
  const eyeY = hy - 2 * size + (slump > 0.5 ? 3 * size : 0);
  const lx = look * 4 * size;
  const k = "#050505";
  const eyes = (() => {
    if (blink || mood === "tired" || mood === "yawn")
      return [-1, 1].map((s) => (
        <rect key={s} x={hx + s * ex - 5 * size + lx} y={eyeY - 1.5 * size} width={10 * size} height={3.2 * size} rx={1.6 * size} fill={k} />
      ));
    if (mood === "shock")
      return [-1, 1].map((s) => <circle key={s} cx={hx + s * ex + lx} cy={eyeY} r={5.2 * size} fill={k} />);
    if (mood === "happy")
      return [-1, 1].map((s) => (
        <path key={s} d={`M ${hx + s * ex - 5 * size} ${eyeY + 2 * size} Q ${hx + s * ex} ${eyeY - 5 * size} ${hx + s * ex + 5 * size} ${eyeY + 2 * size}`} stroke={k} strokeWidth={3 * size} fill="none" strokeLinecap="round" />
      ));
    return [-1, 1].map((s) => <circle key={s} cx={hx + s * ex + lx} cy={eyeY} r={3.6 * size} fill={k} />);
  })();
  const brows =
    mood === "determined" || mood === "smug"
      ? [-1, 1].map((s) => (
          <rect
            key={s}
            x={hx + s * ex - 6 * size}
            y={eyeY - 9 * size}
            width={12 * size}
            height={3 * size}
            rx={1.5 * size}
            fill={k}
            transform={`rotate(${s * (mood === "smug" ? -8 : 18)} ${hx + s * ex} ${eyeY - 7.5 * size})`}
          />
        ))
      : null;
  const my = hy + 11 * size;
  const mouth =
    mood === "shock" || mood === "yawn" ? (
      <ellipse cx={hx} cy={my + 1 * size} rx={(mood === "yawn" ? 5 : 4) * size} ry={(mood === "yawn" ? 6.5 : 5) * size} fill={k} />
    ) : mood === "happy" || mood === "smug" ? (
      <path d={`M ${hx - 7 * size} ${my - 1 * size} Q ${hx} ${my + 6 * size} ${hx + 7 * size} ${my - 1 * size}`} stroke={k} strokeWidth={3 * size} fill="none" strokeLinecap="round" />
    ) : mood === "tired" ? (
      <path d={`M ${hx - 6 * size} ${my + 3 * size} Q ${hx} ${my - 2 * size} ${hx + 6 * size} ${my + 3 * size}`} stroke={k} strokeWidth={3 * size} fill="none" strokeLinecap="round" />
    ) : (
      <rect x={hx - 6 * size} y={my} width={12 * size} height={3 * size} rx={1.5 * size} fill={k} />
    );
  const px = x + 30 * size;
  const py = hy + 34 * size;
  return (
    <g opacity={opacity}>
      <g filter="url(#glow)">
        <path d={body} fill="#fff" />
        <circle cx={hx} cy={hy} r={hr} fill="#fff" />
        {phone > 0.01 ? (
          <line x1={x + bw * 0.3} y1={top + bw * 0.55} x2={px} y2={py + 10 * size} stroke="#fff" strokeWidth={13 * size} strokeLinecap="round" />
        ) : null}
      </g>
      {eyes}
      {brows}
      {mouth}
      {phone > 0.01 ? (
        <g opacity={phone}>
          <rect x={px - 11 * size} y={py - 20 * size} width={22 * size} height={36 * size} rx={4 * size} fill="#111" stroke="#fff" strokeWidth={2.5 * size} />
          <rect x={px - 8 * size} y={py - 16 * size} width={16 * size} height={28 * size} rx={2 * size} fill="#fff" opacity={0.75 + 0.25 * Math.sin(frame / 3)} filter="url(#softglow)" />
        </g>
      ) : null}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Inner-voice speech bubble (stage coords)                             */
/* ------------------------------------------------------------------ */
export const Bubble: React.FC<{ text: string; x: number; y: number; at: number; until?: number; tail?: "left" | "right"; size?: number }> = ({
  text,
  x,
  y,
  at,
  until = 1e9,
  tail = "left",
  size = 26,
}) => {
  const frame = useCurrentFrame();
  const a = prog(frame, at, 6, Easing.out(Easing.back(2))) * (1 - prog(frame, until, 4));
  if (a <= 0.001) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -100%",
        scale: String(0.5 + 0.5 * a),
        opacity: Math.min(1, a * 1.5),
        transformOrigin: tail === "left" ? "20% 100%" : "80% 100%",
      }}
    >
      <div
        style={{
          fontFamily,
          fontWeight: 700,
          fontSize: size,
          color: "#fff",
          background: "rgba(0,0,0,0.85)",
          border: "3px solid #fff",
          borderRadius: size * 0.9,
          padding: `${size * 0.35}px ${size * 0.7}px`,
          whiteSpace: "nowrap",
          boxShadow: "0 0 14px rgba(255,255,255,0.35)",
        }}
      >
        {text}
      </div>
      <div
        style={{
          position: "absolute",
          [tail === "left" ? "left" : "right"]: size * 0.9,
          bottom: -size * 0.42,
          width: size * 0.7,
          height: size * 0.7,
          background: "rgba(0,0,0,0.85)",
          borderRight: "3px solid #fff",
          borderBottom: "3px solid #fff",
          rotate: tail === "left" ? "45deg" : "45deg",
        }}
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Badge with optional strike-through                                   */
/* ------------------------------------------------------------------ */
export const Badge: React.FC<{
  text: string;
  x: number;
  y: number;
  at: number;
  until?: number;
  solid?: boolean;
  strikeAt?: number;
  size?: number;
  color?: string;
}> = ({ text, x, y, at, until = 1e9, solid, strikeAt, size = 24, color }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, at, 6, Easing.out(Easing.back(2.2))) * (1 - prog(frame, until, 4));
  if (a <= 0.001) return null;
  const strike = strikeAt === undefined ? 0 : prog(frame, strikeAt, 5);
  const c = color ?? "#fff";
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        scale: String(interpolate(a, [0, 1], [0.4, 1])),
        opacity: Math.min(1, a * 1.4),
        fontFamily,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: "0.12em",
        padding: `${size * 0.42}px ${size * 1.0}px`,
        borderRadius: 999,
        whiteSpace: "nowrap",
        color: solid ? "#000" : c,
        background: solid ? c : "rgba(0,0,0,0.7)",
        border: `3px solid ${c}`,
        boxShadow: `0 0 16px ${c === "#fff" ? "rgba(255,255,255,0.45)" : c}`,
      }}
    >
      {text}
      {strike > 0 ? (
        <div
          style={{
            position: "absolute",
            left: "-6%",
            top: "50%",
            height: size * 0.22,
            width: `${strike * 112}%`,
            background: RED,
            borderRadius: 4,
            rotate: "-8deg",
            boxShadow: `0 0 12px ${RED}`,
          }}
        />
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Battery (stage coords)                                               */
/* ------------------------------------------------------------------ */
export const Battery: React.FC<{ x: number; y: number; level: number; appear?: number; w?: number }> = ({ x, y, level, appear = 1, w = 150 }) => {
  const frame = useCurrentFrame();
  const h = w * 0.48;
  const low = level < 0.2;
  const c = low ? RED : "#fff";
  const blink = low ? (Math.floor(frame / 8) % 2 === 0 ? 1 : 0.45) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", opacity: appear, scale: String(0.6 + 0.4 * appear) }}>
      <div style={{ position: "relative", width: w, height: h, border: `5px solid ${c}`, borderRadius: 14, boxShadow: `0 0 18px ${low ? RED : "rgba(255,255,255,0.5)"}` }}>
        <div
          style={{
            position: "absolute",
            left: 6,
            top: 6,
            bottom: 6,
            width: `calc(${Math.max(0.04, Math.min(1, level)) * 100}% - 12px)`,
            background: c,
            borderRadius: 6,
            opacity: blink,
          }}
        />
        <div style={{ position: "absolute", right: -16, top: "30%", width: 9, height: "40%", background: c, borderRadius: 3 }} />
      </div>
      <div
        style={{
          fontFamily,
          fontWeight: 800,
          fontSize: w * 0.26,
          color: c,
          textAlign: "center",
          marginTop: 6,
          textShadow: low ? `0 0 12px ${RED}` : GLOW_TEXT,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {Math.round(level * 100)}%
      </div>
    </div>
  );
};

/** Whole-scene colour inversion for `dur` frames from `at` (the twist). */
export const Invert: React.FC<{ at: number; dur?: number; children: React.ReactNode }> = ({ at, dur = 7, children }) => {
  const frame = useCurrentFrame();
  const on = frame >= at && frame < at + dur;
  return <div style={{ position: "absolute", inset: 0, filter: on ? "invert(1)" : undefined }}>{children}</div>;
};
