import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, staticFile, useVideoConfig } from "remotion";
import { camAt, project } from "./scene";
import { CAPTIONS, CHAOS_AT, LAND_AT, fieldAt, heatAt, sectionAt, smooth, tempAt, win } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
const AQUA = "#7fd8ff";
const GREEN = "#7dffb0";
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


/* ---------- core temperature readout, pinned to the core ---------- */
const CoreHud: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const sec = sectionAt(t).id;
  if (!(sec === "core" || (sec === "cool" && t < 16))) return null;
  const c = camAt(t);
  const p = project([0, 0, 0], c, width, height);
  const o = sec === "core" ? smooth(win(t, 3.6, 4.1)) : 1;
  const heat = heatAt(t);
  const col = heat > 0.5 ? ACCENT : "#b9c3cc";
  const lx = 160;
  const ly = sec === "cool" ? 450 : 330;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <svg width={width} height={height} style={{ position: "absolute" }}>
        <line x1={p.x} y1={p.y} x2={lx + 120} y2={ly + 110} stroke="white" strokeWidth={4} opacity={0.85} />
        <circle cx={p.x} cy={p.y} r={10} fill="none" stroke="white" strokeWidth={4} />
      </svg>
      <div style={{ position: "absolute", left: lx, top: ly, color: "white", textShadow: SOFT }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.2em", opacity: 0.85 }}>INNER CORE</div>
        <div style={{ fontFamily: SERIF, fontSize: 96, lineHeight: 1, color: col }}>
          {tempAt(t).toLocaleString("en-GB")}
          <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 44, marginLeft: 10 }}>°C</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- field strength bar + fast-forward badge ---------- */
const FieldHud: React.FC<{ t: number }> = ({ t }) => {
  if (t < 8.4 || t >= 19) return null;
  const f = fieldAt(t);
  const o = smooth(win(t, 8.4, 8.8)) * (1 - smooth(win(t, 18.7, 19)));
  const low = f < 0.35;
  const blink = low && Math.floor(t * 4) % 2 === 0;
  return (
    <div style={{ position: "absolute", top: 230, left: 120, right: 120, opacity: o, color: "white", textShadow: SOFT, textAlign: "center" }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.22em", color: low ? (blink ? "#ff6a5a" : "white") : AQUA }}>MAGNETIC FIELD {Math.round(f * 100)}%</div>
      <div style={{ marginTop: 14, height: 22, borderRadius: 11, background: "rgba(255,255,255,0.15)", overflow: "hidden" }}>
        <div style={{ width: `${f * 100}%`, height: "100%", borderRadius: 11, background: low ? "#ff6a5a" : AQUA, boxShadow: `0 0 18px ${low ? "#ff6a5a" : AQUA}` }} />
      </div>
      {t >= 13 && (
        <div style={{ marginTop: 22, display: "inline-block", fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.14em", padding: "8px 20px", borderRadius: 10, background: "rgba(255,255,255,0.14)", opacity: smooth(win(t, 13, 13.3)) }}>
          ⏩ BILLIONS OF YEARS
        </div>
      )}
    </div>
  );
};

/* ---------- compass "no signal" tag, grid status, planet labels, bird HUD ---------- */
const Pill: React.FC<{ text: string; top: number; color: string; o: number; blink?: boolean; t: number }> = ({ text, top, color, o, blink, t }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o * (blink && Math.floor(t * 3) % 2 === 1 ? 0.35 : 1) }}>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.14em", color, padding: "10px 26px", borderRadius: 40, border: `4px solid ${color}`, background: "rgba(0,0,0,0.35)", textShadow: SOFT }}>{text}</div>
  </div>
);
const SideHuds: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const sec = sectionAt(t).id;
  if (sec === "compass") return <Pill t={t} text="NORTH: ???" top={260} color="#ff6a5a" o={smooth(win(t, 20.6, 20.9))} blink />;
  if (sec === "grid") return <Pill t={t} text="⚡ GRID OFFLINE" top={260} color="#ff6a5a" o={smooth(win(t, 33.6, 33.9))} blink />;
  if (sec === "birds" && t > CHAOS_AT) return <Pill t={t} text="🧭 SIGNAL LOST" top={260} color="#ff6a5a" o={smooth(win(t, CHAOS_AT + 0.2, CHAOS_AT + 0.5))} blink />;
  if (sec === "mars") {
    const c = camAt(t);
    const m = project([0, -1.05, 0], c, width, height);
    const e = project([1.7, 3.4 + 1.6, -12], c, width, height);
    const o = smooth(win(t, 37.4, 37.9));
    return (
      <AbsoluteFill style={{ opacity: o, color: "white", textShadow: SOFT, fontFamily: SANS, fontWeight: 800, letterSpacing: "0.2em" }}>
        <div style={{ position: "absolute", left: m.x, top: m.y + 20, transform: "translateX(-50%)", fontSize: 34, color: "#ffb08a" }}>MARS</div>
        <div style={{ position: "absolute", left: e.x, top: e.y, transform: "translate(-50%, -50%)", fontSize: 26, color: AQUA }}>EARTH</div>
      </AbsoluteFill>
    );
  }
  if (sec === "aurora" && t > 25)
    return <Pill t={t} text="🌴 LATITUDE 10° N" top={250} color={GREEN} o={smooth(win(t, 25.2, 25.6)) * (1 - smooth(win(t, 30.6, 31)))} />;
  return null;
};

/* ---------- stamps, flashes, end card ---------- */
const Stamp: React.FC<{ t: number; at: number; len: number; text: string; top: number; rot: number; color?: string }> = ({ t, at, len, text, top, rot, color = ACCENT }) => {
  const l = t - at;
  if (l < 0 || l > len) return null;
  const pop = interpolate(l, [0, 0.08, 0.16], [1.6, 0.92, 1], clamp);
  const o = interpolate(l, [0, 0.05, len - 0.2, len], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `rotate(${rot}deg) scale(${pop})`, fontFamily: SANS, fontWeight: 800, fontSize: 72, letterSpacing: "0.08em", color, padding: "10px 30px", border: `6px solid ${color}`, borderRadius: 14, textShadow: SOFT, background: "rgba(2,10,14,0.35)" }}>{text}</div>
    </div>
  );
};
const CUTS = [3, 8, 13, 16, 19, 24, 28, 31, 37, 42, 51, 56];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o * 0.45 }} />;
};
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 56.2;
  if (l < 0) return null;
  const a = interpolate(l, [0.15, 0.6], [0, 1], clamp);
  const b = interpolate(l, [0.4, 1.0], [0, 1], clamp);
  const c = interpolate(l, [1.8, 2.3], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,8,0,0.45) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 200, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>NO CORE · NO SHIELD · LOST BIRDS</div>
        <div style={{ fontFamily: SERIF, fontSize: 92, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          What would <span style={{ fontStyle: "italic", color: ACCENT }}>you</span> miss most?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT BELOW ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>Follow for more What Ifs with Pip</div>
    </AbsoluteFill>
  );
};

export const CoreOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,8,14,0.38) 0%, rgba(4,8,14,0) 28%, rgba(4,8,14,0) 64%, rgba(4,8,14,0.34) 100%)" }} />
      <CoreHud t={t} />
      <FieldHud t={t} />
      <SideHuds t={t} />
      <Captions t={t} />
      <Stamp t={t} at={LAND_AT + 0.1} len={1.0} text="COO?" top={300} rot={-6} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
