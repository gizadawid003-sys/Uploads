import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, staticFile, useVideoConfig } from "remotion";
import { camAt, headAt, project } from "./scene";
import { BONK_AT, CAPTIONS, LIT_AT, airAt, sectionAt, slopeAt, smooth, win } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
const AQUA = "#7fd8ff";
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



/* ---------- 12,700 km radius label ---------- */
const RadiusLabel: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  if (t < 6.8 || t >= 9) return null;
  const c = camAt(t);
  const p = project([1, 0.03, 0], c, width, height);
  const o = smooth(win(t, 6.9, 7.3)) * (1 - smooth(win(t, 8.8, 9)));
  return (
    <div style={{ position: "absolute", left: p.x, top: p.y - 120, transform: "translateX(-50%)", opacity: o, textAlign: "center", color: "white", textShadow: SOFT, whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: SERIF, fontSize: 74, lineHeight: 1, color: ACCENT }}>12,700 km</div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: "0.22em", marginTop: 6, opacity: 0.85 }}>CENTRE → EDGE</div>
    </div>
  );
};

/* ---------- "down" label for the gravity diagram ---------- */
const GravityKey: React.FC<{ t: number }> = ({ t }) => {
  if (t < 9.6 || t >= 16) return null;
  const o = smooth(win(t, 9.8, 10.2)) * (1 - smooth(win(t, 15.7, 16)));
  return (
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.16em", color: "#ffd23a", padding: "10px 26px", borderRadius: 40, border: "4px solid #ffd23a", background: "rgba(0,0,0,0.35)", textShadow: SOFT }}>➜ WHICH WAY IS DOWN</div>
    </div>
  );
};

/* ---------- clocks: one sunrise for everyone ---------- */
const Clock: React.FC<{ city: string; t: number; o: number }> = ({ city, t, o }) => {
  const mins = 6 * 60 + Math.max(0, t - LIT_AT) * 2; // a couple of minutes tick by
  const hA = ((mins / 60) % 12) * 30;
  const mA = (mins % 60) * 6;
  const hand = (a: number, len: number, w: number) => {
    const r = (a - 90) * (Math.PI / 180);
    return <line x1={60} y1={60} x2={60 + Math.cos(r) * len} y2={60 + Math.sin(r) * len} stroke="white" strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <div style={{ opacity: o, textAlign: "center", color: "white", textShadow: SOFT, transform: `translateY(${(1 - o) * 20}px)` }}>
      <svg width={120} height={120}>
        <circle cx={60} cy={60} r={54} fill="rgba(0,0,0,0.35)" stroke="white" strokeWidth={5} />
        {Array.from({ length: 12 }).map((_, i) => {
          const r = (i * 30 * Math.PI) / 180;
          return <line key={i} x1={60 + Math.cos(r) * 44} y1={60 + Math.sin(r) * 44} x2={60 + Math.cos(r) * 50} y2={60 + Math.sin(r) * 50} stroke="white" strokeWidth={3} />;
        })}
        {hand(hA, 28, 7)}
        {hand(mA, 42, 4)}
        <circle cx={60} cy={60} r={5} fill={ACCENT} />
      </svg>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: "0.16em", marginTop: 6 }}>{city}</div>
    </div>
  );
};
const Clocks: React.FC<{ t: number }> = ({ t }) => {
  if (t < 25 || t >= 29) return null;
  const out = 1 - smooth(win(t, 28.7, 29));
  const cities = ["LONDON", "TOKYO", "NEW YORK"];
  return (
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      <div style={{ display: "flex", gap: 60 }}>
        {cities.map((c, i) => (
          <Clock key={c} city={c} t={t} o={smooth(win(t, 25.1 + i * 0.25, 25.4 + i * 0.25)) * out} />
        ))}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.18em", color: ACCENT, textShadow: SOFT, opacity: smooth(win(t, 26.0, 26.4)) * out }}>☀ SUNRISE · EVERYWHERE · 6:00</div>
    </div>
  );
};

/* ---------- slope + air readout on the walk ---------- */
const SlopeHud: React.FC<{ t: number }> = ({ t }) => {
  if (t < 29.3 || t >= 40) return null;
  const o = smooth(win(t, 29.4, 29.8)) * (1 - smooth(win(t, 39.7, 40)));
  const slope = Math.round(slopeAt(t));
  const air = airAt(t);
  const hot = slope > 60;
  const blink = air < 20 && Math.floor(t * 4) % 2 === 0;
  return (
    <div style={{ position: "absolute", top: 230, left: 90, right: 90, opacity: o, color: "white", textShadow: SOFT, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
      <div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.22em", opacity: 0.85 }}>FEELS LIKE A SLOPE OF</div>
        <div style={{ fontFamily: SERIF, fontSize: 128, lineHeight: 1, color: hot ? "#ff6a5a" : ACCENT }}>{slope}°</div>
      </div>
      <div style={{ textAlign: "right", width: 300 }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.22em", color: air < 20 ? (blink ? "#ff6a5a" : "white") : AQUA }}>AIR {air}%</div>
        <div style={{ marginTop: 12, height: 20, borderRadius: 10, background: "rgba(255,255,255,0.15)", overflow: "hidden" }}>
          <div style={{ width: `${air}%`, height: "100%", borderRadius: 10, background: air < 20 ? "#ff6a5a" : AQUA, boxShadow: `0 0 16px ${air < 20 ? "#ff6a5a" : AQUA}` }} />
        </div>
      </div>
    </div>
  );
};

/* ---------- flashes, end card ---------- */
const CUTS = [3, 9, 16, 23, 29, 40, 44, 45.8, 47.4, 50, 55];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o * 0.4 }} />;
};
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 57.5;
  if (l < 0) return null;
  const a = interpolate(l, [0.0, 0.4], [0, 1], clamp);
  const b = interpolate(l, [0.2, 0.7], [0, 1], clamp);
  const c = interpolate(l, [1.0, 1.4], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,4,14,0.55) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 200, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>NO AIR · NO TIME ZONES · ONE RAILING</div>
        <div style={{ fontFamily: SERIF, fontSize: 92, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          What would <span style={{ fontStyle: "italic", color: ACCENT }}>you</span> do at the edge?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT BELOW ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>Follow for more What Ifs with Pip</div>
    </AbsoluteFill>
  );
};

/** BONK! pinned above Pip's head. */
const Bonk: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const l = t - BONK_AT;
  if (l < 0 || l > 1.2 || sectionAt(t).id !== "pebble") return null;
  const p = project(headAt(), camAt(t), width, height);
  const pop = interpolate(l, [0, 0.08, 0.16], [1.7, 0.9, 1], clamp);
  const o = interpolate(l, [0, 0.04, 1.0, 1.2], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: p.x, top: p.y - 240, transform: `translateX(-50%) rotate(-8deg) scale(${pop})`, opacity: o, fontFamily: SANS, fontWeight: 800, fontSize: 96, color: ACCENT, textShadow: "0 0 0 #000, 5px 5px 0 #7a3a00, 0 4px 18px rgba(0,0,0,0.6)", letterSpacing: "0.04em" }}>BONK!</div>
  );
};

export const FlatOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,8,14,0.38) 0%, rgba(4,8,14,0) 28%, rgba(4,8,14,0) 64%, rgba(4,8,14,0.34) 100%)" }} />
      <RadiusLabel t={t} />
      <GravityKey t={t} />
      <Clocks t={t} />
      <SlopeHud t={t} />
      <Captions t={t} />
      <Bonk t={t} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
