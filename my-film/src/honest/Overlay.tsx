import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { camAt, headOf, project } from "./scene";
import { CAPTIONS, GAVEL_AT, LINES, NOTSURE_AT, bump, liesAt, sectionAt, smooth, win } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
const RED = "#ff4d3a";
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
const TINT = { pip: "#ff7a1a", lime: "#5aa92e", lemon: "#d9a800", plum: "#8e4fbf" } as const;
const Bubble: React.FC<{ x: number; y: number; opacity: number; scale: number; tailLeft: boolean; children: React.ReactNode; color: string }> = ({ x, y, opacity, scale, tailLeft, children, color }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%) scale(${scale})`, transformOrigin: "50% 100%", opacity }}>
    <div style={{ position: "relative", background: "rgba(255,255,255,0.97)", color: "#14161d", borderRadius: 34, padding: "16px 28px", fontFamily: SANS, fontWeight: 800, fontSize: 40, whiteSpace: "nowrap", boxShadow: "0 8px 30px rgba(0,0,0,0.35)", borderBottom: `6px solid ${color}` }}>
      {children}
      <div style={{ position: "absolute", bottom: -24, left: tailLeft ? "28%" : "62%", width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `24px solid ${color}` }} />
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
    const head = headOf(t, l.who);
    if (!head) continue;
    const p = project(head, c, width, height);
    const pop = spring({ frame: Math.max(0, t - l.a) * 30, fps: 30, config: { damping: 11, stiffness: 220 } });
    const strike = l.strike ? smooth(win(t, l.a + 0.4, l.a + 0.55)) : 0;
    const half = (l.text.length * 25 + 60) / 2 + 24;
    const x = Math.min(width - half, Math.max(half, p.x + (l.who === "pip" ? -30 : 30)));
    out.push(
      <Bubble key={l.a} x={x} y={Math.max(200, p.y - 40)} opacity={o} scale={0.8 + 0.2 * pop} tailLeft={l.who !== "pip"} color={TINT[l.who]}>
        <span style={{ position: "relative" }}>
          {l.text}
          {strike > 0 && <span style={{ position: "absolute", left: -10, width: `calc(${strike * 100}% + 20px)`, top: "48%", height: 7, background: RED, transform: "rotate(-6deg)", borderRadius: 4 }} />}
        </span>
      </Bubble>,
    );
  }
  return <>{out}</>;
};

/* ---------- worldwide lie counter + the lies vanishing ---------- */
const LIE_WORDS = ["I'm fine!", "On my way!", "Love it!", "5 more minutes", "I read the terms", "No, you look great", "Sorry, missed your call", "It's not you, it's me", "I'm 5'10\"", "Best day ever", "Totally agree", "Just one more episode"];
const LieCounter: React.FC<{ t: number }> = ({ t }) => {
  if (t < 3 || t >= 9) return null;
  const n = liesAt(t);
  const o = smooth(win(t, 3.1, 3.4)) * (1 - smooth(win(t, 8.8, 9)));
  const zero = n === 0;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.22em", opacity: 0.85 }}>LIES TOLD TODAY · WORLDWIDE</div>
        <div style={{ fontFamily: SERIF, fontSize: zero ? 150 : 104, lineHeight: 1.05, color: zero ? ACCENT : "white", fontVariantNumeric: "tabular-nums" }}>{n.toLocaleString("en-GB")}</div>
      </div>
      {LIE_WORDS.map((w, i) => {
        const a = (i / LIE_WORDS.length) * Math.PI * 2 + 0.3;
        const x = 540 + Math.cos(a) * (300 + (i % 3) * 40);
        const y = 900 + Math.sin(a) * (330 + (i % 2) * 50);
        const inK = smooth(win(t, 3.3 + i * 0.12, 3.6 + i * 0.12));
        const gone = smooth(win(t, 5.3 + i * 0.22, 5.55 + i * 0.22));
        const s = inK * (1 - gone);
        if (s < 0.01) return null;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * s})`, opacity: s, background: "rgba(255,255,255,0.95)", color: "#14161d", fontFamily: SANS, fontWeight: 800, fontSize: 34, padding: "10px 20px", borderRadius: 26, whiteSpace: "nowrap", boxShadow: "0 6px 20px rgba(0,0,0,0.4)" }}>
            {w}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- pills: trial length, speech length ---------- */
const Pill: React.FC<{ text: string; top: number; color: string; o: number }> = ({ text, top, color, o }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.12em", color, padding: "10px 26px", borderRadius: 40, border: `4px solid ${color}`, background: "rgba(0,0,0,0.4)", textShadow: SOFT, fontVariantNumeric: "tabular-nums" }}>{text}</div>
  </div>
);
const Pills: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  if (sec === "court") {
    const secs = Math.min(t, GAVEL_AT) - 23.3;
    return <Pill text={`⏱ TRIAL LENGTH 0:0${Math.max(0, Math.floor(secs))}`} top={230} color={t >= GAVEL_AT ? ACCENT : "white"} o={smooth(win(t, 23.3, 23.6))} />;
  }
  if (sec === "stage" && t > NOTSURE_AT + 0.3) return <Pill text="🎤 SPEECH LENGTH: 4 SECONDS" top={230} color={ACCENT} o={smooth(win(t, NOTSURE_AT + 0.3, NOTSURE_AT + 0.6))} />;
  return null;
};

/* ---------- stamp, flashes, end card ---------- */
const Stamp: React.FC<{ t: number; at: number; len: number; text: string; top: number; rot: number; color?: string }> = ({ t, at, len, text, top, rot, color = ACCENT }) => {
  const l = t - at;
  if (l < 0 || l > len) return null;
  const pop = interpolate(l, [0, 0.08, 0.16], [1.6, 0.92, 1], clamp);
  const o = interpolate(l, [0, 0.05, len - 0.2, len], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `rotate(${rot}deg) scale(${pop})`, fontFamily: SANS, fontWeight: 800, fontSize: 80, letterSpacing: "0.08em", color, padding: "10px 30px", border: `7px solid ${color}`, borderRadius: 14, textShadow: SOFT, background: "rgba(2,10,14,0.4)" }}>{text}</div>
    </div>
  );
};
const CUTS = [3, 9, 12.5, 16, 23, 25, 26.4 - 0.6, 30, 32.4, 34.2, 36, 38, 44, 47, 54.2, 56];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o * 0.35 }} />;
};
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 56.1;
  if (l < 0) return null;
  const a = interpolate(l, [0.0, 0.4], [0, 1], clamp);
  const b = interpolate(l, [0.2, 0.7], [0, 1], clamp);
  const c = interpolate(l, [1.2, 1.6], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,4,14,0.6) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 200, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>NO LIES · NO SPIN · NO HOROSCOPES</div>
        <div style={{ fontFamily: SERIF, fontSize: 88, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          What's the first question <span style={{ fontStyle: "italic", color: ACCENT }}>you'd</span> ask?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT BELOW ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>Follow for more What Ifs with Pip</div>
    </AbsoluteFill>
  );
};

export const HonestOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,8,14,0.34) 0%, rgba(4,8,14,0) 26%, rgba(4,8,14,0) 64%, rgba(4,8,14,0.34) 100%)" }} />
      <LieCounter t={t} />
      <Pills t={t} />
      <Bubbles t={t} />
      <Captions t={t} />
      <Stamp t={t} at={GAVEL_AT} len={1.6} text="CASE CLOSED" top={330} rot={-6} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
