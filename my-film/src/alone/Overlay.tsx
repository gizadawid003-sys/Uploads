import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { camAt, headOf, project } from "./scene";
import { BENCH_AT, CAPTIONS, LINES, PHONES_AT, SHOUT_AT, bump, peopleAt, sectionAt, smooth, win } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
const SERIF = "'DM Serif Display', serif";
const SANS = "Inter, sans-serif";
const SOFT = "0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- captions ---------- */
const Caption: React.FC<{ text: string; local: number; len: number; hook: boolean }> = ({ text, local, len, hook }) => {
  const lf = local * 30;
  const lenF = len * 30;
  const inO = hook ? 1 : interpolate(lf, [0, 8], [0, 1], clamp);
  const out = interpolate(lf, [lenF - 6, lenF], [1, 0], clamp);
  const words = text.split(" ");
  let accent = false;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: hook ? 330 : 1450, display: "flex", justifyContent: "center", opacity: Math.min(inO, out) }}>
      <div style={{ position: "absolute", inset: "-90px -40px", background: "radial-gradient(ellipse at center, rgba(4,12,18,0.6) 0%, rgba(4,12,18,0.28) 45%, rgba(4,12,18,0) 70%)" }} />
      <div style={{ position: "relative", textAlign: "center", fontFamily: SERIF, fontSize: hook ? 96 : 68, lineHeight: 1.08, color: "white", textShadow: SOFT, maxWidth: hook ? 940 : 920 }}>
        {words.map((w, i) => {
          if (w.startsWith("*")) accent = true;
          const isAccent = accent;
          if (w.replace(/[.,?…!:]+$/, "").endsWith("*")) accent = false;
          const clean = w.replace(/\*/g, "");
          const d = i * 1.6;
          const wIn = hook && local < 2.2 ? 1 : interpolate(lf, [d, d + 6], [0, 1], clamp);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: "0.24em",
                opacity: wIn,
                transform: `translateY(${(1 - wIn) * 14}px)`,
                filter: `blur(${(1 - wIn) * 6}px)`,
                fontStyle: isAccent ? "italic" : "normal",
                color: isAccent ? ACCENT : "white",
              }}
            >
              {clean}
            </span>
          );
        })}
      </div>
    </div>
  );
};
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPTIONS.find((c) => t >= c.from && t < c.to);
  if (!c) return null;
  return <Caption key={c.from} text={c.text} local={t - c.from} len={c.to - c.from} hook={!!c.hook} />;
};




/* ---------- speech bubbles ---------- */
const PIP = "#ff7a1a";
const Bubble: React.FC<{ x: number; y: number; opacity: number; scale: number; children: React.ReactNode; big?: boolean }> = ({ x, y, opacity, scale, children, big }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%) scale(${scale})`, transformOrigin: "50% 100%", opacity }}>
    <div style={{ position: "relative", background: "rgba(255,255,255,0.97)", color: "#14161d", borderRadius: 34, padding: big ? "14px 40px" : "16px 28px", fontFamily: SANS, fontWeight: 800, fontSize: big ? 70 : 40, whiteSpace: "nowrap", boxShadow: "0 8px 30px rgba(0,0,0,0.35)", borderBottom: `6px solid ${PIP}` }}>
      {children}
      <div style={{ position: "absolute", bottom: -24, left: "50%", marginLeft: -16, width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `24px solid ${PIP}` }} />
    </div>
  </div>
);
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const c = camAt(t);
  const out: React.ReactNode[] = [];
  for (const l of LINES) {
    const o = bump(t, l.a, l.b, 0.12, 0.2);
    if (o <= 0.01) continue;
    const head = headOf(t);
    if (!head) continue;
    const p = project(head, c, width, height);
    const pop = spring({ frame: Math.max(0, t - l.a) * 30, fps: 30, config: { damping: 11, stiffness: 220 } });
    const big = l.text === "?!";
    const half = big ? 90 : (l.text.length * 25 + 60) / 2 + 24;
    const x = Math.min(width - half, Math.max(half, p.x));
    out.push(
      <Bubble key={l.a} x={x} y={Math.max(200, p.y - 40)} opacity={o} scale={0.8 + 0.2 * pop} big={big}>
        {l.text}
      </Bubble>,
    );
  }
  return <>{out}</>;
};

/* ---------- the echo that never answers ---------- */
const Echoes: React.FC<{ t: number }> = ({ t }) => {
  if (t < SHOUT_AT + 0.7 || t > BENCH_AT) return null;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const a = SHOUT_AT + 0.8 + i * 0.6;
        const l = t - a;
        if (l < 0) return null;
        const o = interpolate(l, [0, 0.15, 1.2], [0, 0.85 - i * 0.22, 0], clamp);
        return (
          <div key={i} style={{ position: "absolute", left: i % 2 ? 180 : 600, top: 470 + i * 140 - l * 40, fontFamily: SERIF, fontStyle: "italic", fontSize: 64 - i * 12, color: "white", opacity: o, textShadow: SOFT, filter: `blur(${l * 3}px)` }}>
            anyone…
          </div>
        );
      })}
    </>
  );
};

/* ---------- z z z ---------- */
const Snore: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  if (t < 42.7 || t >= PHONES_AT) return null;
  const head = headOf(t);
  if (!head) return null;
  const p = project(head, camAt(t), width, height);
  return (
    <>
      {[0, 1, 2].map((i) => {
        const l = (t - 42.7 + i * 0.5) % 1.5;
        const o = interpolate(l, [0, 0.2, 1.2, 1.5], [0, 1, 1, 0], clamp);
        return (
          <div key={i} style={{ position: "absolute", left: p.x + 40 + l * 70, top: p.y - 20 - l * 120, fontFamily: SANS, fontWeight: 800, fontSize: 40 + l * 24, color: "white", opacity: o, textShadow: SOFT }}>
            z
          </div>
        );
      })}
    </>
  );
};

/* ---------- people counter ---------- */
const PeopleCounter: React.FC<{ t: number }> = ({ t }) => {
  if (t < 3 || t >= 9) return null;
  const n = peopleAt(t);
  const o = smooth(win(t, 3.1, 3.4)) * (1 - smooth(win(t, 8.8, 9)));
  const one = n === 1;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.22em", opacity: 0.85 }}>PEOPLE ON EARTH</div>
        <div style={{ fontFamily: SERIF, fontSize: one ? 170 : 104, lineHeight: 1.05, color: one ? ACCENT : "white", fontVariantNumeric: "tabular-nums" }}>{n.toLocaleString("en-GB")}</div>
        {one && <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 36, letterSpacing: "0.2em", color: ACCENT, opacity: smooth(win(t, 8.05, 8.3)) }}>(YOU)</div>}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- time-of-day pill ---------- */
const Pill: React.FC<{ text: string; top: number; color: string; o: number }> = ({ text, top, color, o }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.12em", color, padding: "10px 26px", borderRadius: 40, border: `4px solid ${color}`, background: "rgba(0,0,0,0.4)", textShadow: SOFT, fontVariantNumeric: "tabular-nums" }}>{text}</div>
  </div>
);
const CLOCK: { from: number; to: number; text: string; accent?: boolean }[] = [
  { from: 9, to: 16, text: "DAY 1 · 09:20" },
  { from: 16, to: 23, text: "DAY 1 · 20:55" },
  { from: 30, to: 38, text: "DAY 1 · 23:40" },
  { from: BENCH_AT + 0.4, to: 47, text: "DAY 2 · 03:07", accent: true },
];
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const c = CLOCK.find((c) => t >= c.from && t < c.to);
  if (!c) return null;
  return <Pill text={`🕒 ${c.text}`} top={230} color={c.accent ? ACCENT : "white"} o={smooth(win(t, c.from + 0.1, c.from + 0.4)) * (1 - smooth(win(t, c.to - 0.25, c.to)))} />;
};

/* ---------- flashes, end card ---------- */
const CUTS = [3, 9, 12.5, 16, 23, 24, 30, 35.3, 38, 41, 45.7, 47, 56];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  const big = t >= PHONES_AT ? Math.max(0, 1 - (t - PHONES_AT) / 0.35) : 0;
  const v = Math.max(o * 0.35, big * 0.7);
  if (v <= 0) return null;
  return <AbsoluteFill style={{ background: big > o ? "#cfe0ff" : "white", opacity: v }} />;
};
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 56.1;
  if (l < 0) return null;
  const a = interpolate(l, [0.0, 0.4], [0, 1], clamp);
  const b = interpolate(l, [0.2, 0.7], [0, 1], clamp);
  const c = interpolate(l, [1.2, 1.6], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,4,14,0.7) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 200, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>8.2 BILLION GONE · 1 MESSAGE</div>
        <div style={{ fontFamily: SERIF, fontSize: 110, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          Who <span style={{ fontStyle: "italic", color: ACCENT }}>sent</span> it?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT YOUR THEORY ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>Follow for more What Ifs with Pip</div>
    </AbsoluteFill>
  );
};

export const AloneOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  const sec = sectionAt(t).id;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,8,14,0.34) 0%, rgba(4,8,14,0) 26%, rgba(4,8,14,0) 64%, rgba(4,8,14,0.34) 100%)" }} />
      <PeopleCounter t={t} />
      {sec !== "phone" && sec !== "reply" && <Clock t={t} />}
      <Bubbles t={t} />
      <Echoes t={t} />
      <Snore t={t} />
      <Captions t={t} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
