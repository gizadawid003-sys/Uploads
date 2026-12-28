import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, staticFile, useVideoConfig } from "remotion";
import { camAt, everestPeakY, project } from "./scene";
import { TRENCH_FLOOR } from "./objects";
import { CAPTIONS, clockAt, compareAt, depthAt, fmtClock, sectionAt, smooth } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
const SEA = "#7fc4ff";
const SERIF = "'DM Serif Display', serif";
const SANS = "Inter, sans-serif";
const SOFT = "0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- clock + sea level HUD ---------- */
const Hud: React.FC<{ t: number }> = ({ t }) => {
  if (t < 3 || t >= 45 || (t >= 35.5 && t < 40)) return null;
  const k = smooth((t - 3) / 0.4) * (1 - smooth((t - 44.6) / 0.4)) * (t >= 40 ? smooth((t - 40) / 0.3) : 1);
  const d = depthAt(t);
  const dropping = t < 40;
  const tick = dropping && Math.floor(t * 4) % 2 === 0;
  const txt = d < 0.5 ? "0" : `−${Math.round(d).toLocaleString("en-GB")}`;
  return (
    <div style={{ position: "absolute", top: 110, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", color: "white", textShadow: SOFT, opacity: k }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.16em" }}>
        <span style={{ width: 14, height: 14, borderRadius: 7, background: tick ? "#ff5a4a" : "rgba(255,90,74,0.35)" }} />
        {fmtClock(clockAt(t))}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 22, letterSpacing: "0.3em", opacity: 0.8, marginTop: 18 }}>SEA LEVEL</div>
      <div style={{ fontFamily: SERIF, fontSize: 120, lineHeight: 1, marginTop: 4, color: d > 10900 ? ACCENT : "white" }}>
        {txt}
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 44, marginLeft: 12 }}>m</span>
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.14em", marginTop: 10, padding: "8px 18px", borderRadius: 8, background: "rgba(10,24,48,0.55)", color: SEA }}>
        {compareAt(t)}
      </div>
    </div>
  );
};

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
      <div style={{ position: "absolute", inset: "-90px -40px", background: "radial-gradient(ellipse at center, rgba(4,10,24,0.6) 0%, rgba(4,10,24,0.28) 45%, rgba(4,10,24,0) 70%)" }} />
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

/* ---------- diagram labels (projected from the 3D cross-section) ---------- */
const Tag: React.FC<{ x: number; y: number; opacity: number; align?: "left" | "right"; title: string; sub?: string; color?: string }> = ({ x, y, opacity, align = "left", title, sub, color = "white" }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(${align === "left" ? "0" : "-100%"}, -50%)`,
      textAlign: align,
      opacity,
      color,
      textShadow: SOFT,
      whiteSpace: "nowrap",
    }}
  >
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.14em" }}>{title}</div>
    {sub && <div style={{ fontFamily: SERIF, fontSize: 46, lineHeight: 1.05 }}>{sub}</div>}
  </div>
);
const DiagramLabels: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  if (sectionAt(t).id !== "diagram") return null;
  const c = camAt(t);
  const P = (x: number, y: number) => project([x, y, 0], c, width, height);
  const base = smooth((t - 35.8) / 0.4);
  const late = smooth((t - 38.3) / 0.4);
  const peakY = everestPeakY(t);
  const sea = P(-2.6, 0);
  const floor = P(0.6, TRENCH_FLOOR);
  const peak = P(0.25, peakY);
  const brTop = P(1.35, 0);
  const brBot = P(1.35, -2.086);
  const ev = P(0.9, TRENCH_FLOOR + 4.2);
  return (
    <AbsoluteFill>
      <Tag x={sea.x} y={sea.y - 34} opacity={base} title="OLD SEA LEVEL" color={SEA} />
      <Tag x={floor.x + 20} y={floor.y + 10} opacity={base} title="CHALLENGER DEEP" sub="10,935 m" />
      <Tag x={ev.x + 20} y={ev.y} opacity={smooth((t - 37.9) / 0.4)} title="EVEREST" sub="8,849 m" color="#eaf6ff" />
      {late > 0 && (
        <>
          <div style={{ position: "absolute", left: peak.x - 14, top: peak.y - 14, width: 28, height: 28, borderRadius: 14, border: `4px solid ${ACCENT}`, opacity: late }} />
          <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0, opacity: late }}>
            <path d={`M ${brTop.x - 16} ${brTop.y} H ${brTop.x} V ${brBot.y} H ${brBot.x - 16}`} stroke={ACCENT} strokeWidth={5} fill="none" />
          </svg>
          <Tag x={brTop.x + 18} y={(brTop.y + brBot.y) / 2} opacity={late} title="STILL UNDER" sub="2,086 m" color={ACCENT} />
        </>
      )}
    </AbsoluteFill>
  );
};

/* ---------- cuts ---------- */
const CUTS = [3, 8, 13, 20, 22.6, 26, 33, 35.5, 40, 45, 53, 55, 57];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.14 : 0)));
  const pop = t > 1.72 && t < 1.9 ? (1 - (t - 1.72) / 0.18) * 0.5 : 0;
  const v = Math.max(o * 0.55, pop);
  if (v <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: v }} />;
};

/* ---------- end card ---------- */
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 57;
  if (l < 0) return null;
  const a = interpolate(l, [0.15, 0.6], [0, 1], clamp);
  const b = interpolate(l, [0.4, 1.0], [0, 1], clamp);
  const c = interpolate(l, [1.2, 1.7], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(0,0,0,0.65) 100%)", opacity: c }} />
      <div style={{ position: "absolute", top: 220, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>THE OCEAN IS GONE</div>
        <div style={{ fontFamily: SERIF, fontSize: 108, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          Where would <span style={{ fontStyle: "italic", color: ACCENT }}>you</span> walk first?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT BELOW ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>
        Follow for part 2: what if it all came back at once?
      </div>
    </AbsoluteFill>
  );
};

export const OceanOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,10,25,0.4) 0%, rgba(4,10,25,0) 30%, rgba(4,10,25,0) 64%, rgba(4,10,25,0.34) 100%)" }} />
      <Hud t={t} />
      <DiagramLabels t={t} />
      <Captions t={t} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
