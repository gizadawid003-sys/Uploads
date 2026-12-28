import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { camAt, limeHeadAt, micAt, pipHeadAt, project } from "./scene";
import { CAPTIONS, LIMIT_DB, OW_AT, bump, dayAt, sectionAt, smooth, voiceDb } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffb35c";
const RED = "#ff4d3a";
const SERIF = "'DM Serif Display', serif";
const SANS = "Inter, sans-serif";
const SOFT = "0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- voice meter ---------- */
const Meter: React.FC<{ t: number }> = ({ t }) => {
  if (t < 4 || t >= 49.8) return null;
  const db = voiceDb(t);
  const over = db > LIMIT_DB;
  const flash = over ? (Math.floor(t * 8) % 2 ? 1 : 0.55) : 1;
  const k = smooth((t - 4) / 0.4);
  const W = 420;
  const pct = Math.min(1, db / 110);
  return (
    <div style={{ position: "absolute", left: 64, top: 78, color: "white", textShadow: SOFT, opacity: k }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 24, letterSpacing: "0.22em", opacity: 0.9 }}>DAY {dayAt(t)} OF THE LAW</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 22, letterSpacing: "0.22em", opacity: 0.75, marginTop: 18 }}>YOUR VOICE</div>
      <div style={{ fontFamily: SERIF, fontSize: 112, lineHeight: 1, marginTop: 2, color: over ? RED : "white", opacity: flash }}>
        {Math.round(db)}
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, marginLeft: 10 }}>dB</span>
      </div>
      <div style={{ position: "relative", width: W, height: 16, marginTop: 14, borderRadius: 8, background: "rgba(255,255,255,0.22)", boxShadow: "0 1px 6px rgba(0,0,0,0.4)" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: W * pct, borderRadius: 8, background: over ? RED : "#5ee08a", boxShadow: over ? `0 0 18px ${RED}` : "none" }} />
        <div style={{ position: "absolute", left: (W * LIMIT_DB) / 110 - 2, top: -8, width: 4, height: 32, background: "white" }} />
      </div>
      <div style={{ position: "relative", width: W, height: 30, marginTop: 6, fontFamily: SANS, fontWeight: 700, fontSize: 18, letterSpacing: "0.08em" }}>
        <span style={{ position: "absolute", left: (W * LIMIT_DB) / 110 - 40 }}>LIMIT 30</span>
        <span style={{ position: "absolute", left: (W * 60) / 110 - 30, opacity: 0.7 }}>TALK 60</span>
        <span style={{ position: "absolute", left: (W * 92) / 110 - 30, opacity: 0.7 }}>YELL 90+</span>
      </div>
    </div>
  );
};

/* ---------- captions ---------- */
const Caption: React.FC<{ text: string; local: number; len: number; hook: boolean; danger: boolean }> = ({ text, local, len, hook, danger }) => {
  const lf = local * 30;
  const lenF = len * 30;
  const inO = hook && local < 0.01 ? 1 : interpolate(lf, [0, 8], [0, 1], clamp);
  const out = interpolate(lf, [lenF - 6, lenF], [1, 0], clamp);
  const words = text.split(" ");
  let accent = false;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: hook ? 330 : 1450, display: "flex", justifyContent: "center", opacity: Math.min(inO, out) }}>
      <div style={{ position: "absolute", inset: "-90px -40px", background: "radial-gradient(ellipse at center, rgba(8,4,20,0.58) 0%, rgba(8,4,20,0.26) 45%, rgba(8,4,20,0) 70%)" }} />
      <div style={{ position: "relative", textAlign: "center", fontFamily: SERIF, fontSize: hook ? 92 : 70, lineHeight: 1.08, color: "white", textShadow: SOFT, maxWidth: hook ? 940 : 900 }}>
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
                color: isAccent ? (danger ? "#ff7a64" : ACCENT) : "white",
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
  return <Caption key={c.from} text={c.text} local={t - c.from} len={c.to - c.from} hook={!!c.hook} danger={t >= 33.6 && t < 50} />;
};

/* ---------- speech + sign bubbles ---------- */
const Hand: React.FC<{ color: string }> = ({ color }) => (
  <svg width={38} height={42} viewBox="0 0 38 42" style={{ marginRight: 10, flex: "none" }}>
    <ellipse cx={19} cy={28} rx={13} ry={12} fill={color} />
    {[6, 13, 20, 27].map((x, i) => (
      <rect key={x} x={x} y={i === 0 || i === 3 ? 8 : 3} width={6} height={22} rx={3} fill={color} />
    ))}
    <rect x={0} y={22} width={12} height={6} rx={3} fill={color} transform="rotate(-30 6 25)" />
  </svg>
);
const Bubble: React.FC<{ x: number; y: number; opacity: number; children: React.ReactNode; dashed?: boolean; tailLeft?: boolean; scale?: number }> = ({
  x,
  y,
  opacity,
  children,
  dashed,
  tailLeft,
  scale = 1,
}) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%) scale(${scale})`, transformOrigin: "50% 100%", opacity }}>
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        background: "rgba(255,255,255,0.96)",
        color: "#14161d",
        borderRadius: 34,
        padding: "16px 28px",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: 40,
        whiteSpace: "nowrap",
        border: dashed ? "4px dashed #8a8f99" : "none",
        boxShadow: "0 8px 30px rgba(0,0,0,0.35)",
      }}
    >
      {children}
      <div style={{ position: "absolute", bottom: -18, left: tailLeft ? "28%" : "62%", width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: "22px solid rgba(255,255,255,0.96)" }} />
    </div>
  </div>
);
const SIGNS = [
  { a: 18.5, b: 20.3, who: "pip", text: "HI!" },
  { a: 20.0, b: 21.9, who: "lime", text: "NICE SHOES" },
  { a: 21.7, b: 23.3, who: "pip", text: "THANKS!" },
  { a: 23.1, b: 24.85, who: "lime", text: "QUIET DAY, HUH" },
];
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const cam = camAt(t);
  const pip = project(pipHeadAt(t), cam, width, height);
  const out: React.ReactNode[] = [];
  const psst = bump(t, 9.3, 10.4, 0.1, 0.2);
  if (psst > 0.01)
    out.push(
      <Bubble key="psst" x={pip.x - 40} y={pip.y - 40} opacity={psst} dashed>
        <span style={{ fontStyle: "italic", fontWeight: 700, color: "#5a606b" }}>psst…</span>
        <span style={{ marginLeft: 14, fontSize: 26, color: "#2c9a52" }}>24 dB ✓</span>
      </Bubble>,
    );
  const hi = bump(t, 13.95, 14.55, 0.06, 0.12);
  if (hi > 0.01)
    out.push(
      <Bubble key="hi" x={pip.x + 30} y={pip.y - 40} opacity={hi}>
        <span style={{ position: "relative" }}>
          H—
          <span style={{ position: "absolute", left: -8, right: -8, top: "50%", height: 6, background: RED, transform: "rotate(-12deg)" }} />
        </span>
      </Bubble>,
    );
  for (const s of SIGNS) {
    const o = bump(t, s.a, s.b, 0.15, 0.2);
    if (o <= 0.01) continue;
    const at = s.who === "pip" ? pip : project(limeHeadAt(t), cam, width, height);
    const pop = spring({ frame: Math.max(0, t - s.a) * 30, fps: 30, config: { damping: 11, stiffness: 220 } });
    out.push(
      <Bubble key={s.text} x={at.x + (s.who === "pip" ? -20 : 20)} y={at.y - 50} opacity={o} tailLeft={s.who === "lime"} scale={0.8 + 0.2 * pop}>
        <Hand color={s.who === "pip" ? "#ff7a1a" : "#5aa92e"} />
        {s.text}
      </Bubble>,
    );
  }
  return <>{out}</>;
};

/* ---------- OW! ---------- */
const Ow: React.FC<{ t: number }> = ({ t }) => {
  const l = t - OW_AT;
  if (l < 0 || l > 1.9) return null;
  const { width, height } = useVideoConfig();
  const pip = project(pipHeadAt(t), camAt(t), width, height);
  const s = spring({ frame: l * 60, fps: 60, config: { damping: 7, stiffness: 260 } });
  const o = interpolate(l, [1.5, 1.9], [1, 0], clamp);
  const jx = Math.sin(t * 90) * 8 * Math.exp(-l * 2);
  const pts = Array.from({ length: 28 })
    .map((_, i) => {
      const a = (i / 28) * Math.PI * 2;
      const r = i % 2 ? 230 : 330 + (i % 4 === 0 ? 40 : 0);
      return `${300 + Math.cos(a) * r * 0.9},${300 + Math.sin(a) * r * 0.62}`;
    })
    .join(" ");
  return (
    <div style={{ position: "absolute", left: Math.min(Math.max(pip.x, 330), width - 330) + jx, top: Math.max(pip.y - 280, 420), transform: `translate(-50%, -50%) scale(${0.3 + 0.7 * s}) rotate(-6deg)`, opacity: o }}>
      <svg width={600} height={600} viewBox="0 0 600 600" style={{ overflow: "visible" }}>
        <polygon points={pts} fill="#ffd23f" stroke="#1a1010" strokeWidth={10} strokeLinejoin="round" />
        <text x={300} y={345} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={190} fill={RED} stroke="#1a1010" strokeWidth={8} paintOrder="stroke">
          OW!
        </text>
      </svg>
    </div>
  );
};
const Violation: React.FC<{ t: number }> = ({ t }) => {
  const l = t - (OW_AT + 0.25);
  if (l < 0 || t >= 40) return null;
  const s = spring({ frame: l * 30, fps: 30, config: { damping: 9, stiffness: 240 } });
  const blink = Math.floor(t * 5) % 2 ? 1 : 0.75;
  return (
    <div style={{ position: "absolute", right: 56, top: 120, textAlign: "right", transform: `scale(${0.6 + s * 0.4}) rotate(4deg)`, transformOrigin: "100% 50%", opacity: blink }}>
      <div style={{ display: "inline-block", border: `6px solid ${RED}`, borderRadius: 14, padding: "8px 22px", background: "rgba(30,0,0,0.35)" }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, letterSpacing: "0.12em", color: RED, textShadow: `0 0 20px ${RED}` }}>VIOLATION</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 26, letterSpacing: "0.18em", color: "white" }}>VOICE DETECTED · 98 dB</div>
      </div>
    </div>
  );
};

/* ---------- mic callout ---------- */
const MicCallout: React.FC<{ t: number }> = ({ t }) => {
  const o = bump(t, 5.7, 7.3, 0.3, 0.3);
  if (o <= 0.01) return null;
  const { width, height } = useVideoConfig();
  const p = project(micAt(), camAt(t), width, height);
  const lx = Math.min(Math.max(p.x, 330), width - 330);
  const ey = p.y + 170;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <circle cx={p.x} cy={p.y} r={12} fill="none" stroke="white" strokeWidth={3} />
        <polyline points={`${p.x},${p.y + 13} ${p.x},${ey} `} fill="none" stroke="white" strokeWidth={3} />
      </svg>
      <div style={{ position: "absolute", top: ey + 10, left: lx, transform: "translateX(-50%)", textAlign: "center", color: "white", textShadow: SOFT, whiteSpace: "nowrap" }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.12em" }}>STREET MICROPHONE</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 38 }}>flags any voice over 30 dB</div>
      </div>
    </div>
  );
};

/* ---------- siren wash, letterbox, flashes ---------- */
const Siren: React.FC<{ t: number }> = ({ t }) => {
  const k = smooth((t - 38.3) / 0.3) * (1 - smooth((t - 49.4) / 0.4));
  if (k <= 0.01) return null;
  const red = Math.floor(t * 7) % 2 === 0;
  return (
    <AbsoluteFill
      style={{
        background: red
          ? "linear-gradient(90deg, rgba(255,30,30,0.55) 0%, rgba(255,30,30,0) 38%)"
          : "linear-gradient(270deg, rgba(40,90,255,0.55) 0%, rgba(40,90,255,0) 38%)",
        opacity: k,
        mixBlendMode: "screen",
      }}
    />
  );
};
const SlowMo: React.FC<{ t: number }> = ({ t }) => {
  const k = smooth((t - 34.4) / 0.2) * (1 - smooth((t - 35.55) / 0.08));
  if (k <= 0.01) return null;
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 120, background: "black" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 120, background: "black" }} />
    </AbsoluteFill>
  );
};
const CUTS = [4, 11, 25, 31, 40, 56];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  let o = 0;
  for (const c of CUTS) o = Math.max(o, interpolate(t, [c - 0.05, c, c + 0.22], [0, 0.4, 0], clamp));
  o = Math.max(o, interpolate(t, [OW_AT - 0.02, OW_AT, OW_AT + 0.25], [0, 0.55, 0], clamp));
  // mugshot camera flashes
  for (const c of [50.25, 53.55]) o = Math.max(o, interpolate(t, [c - 0.03, c, c + 0.35], [0, 0.95, 0], clamp));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o }} />;
};
const Dip: React.FC<{ t: number }> = ({ t }) => {
  const o = interpolate(t, [49.65, 49.95, 50.05, 50.2], [0, 1, 1, 0], clamp);
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "black", opacity: o }} />;
};

/* ---------- end card ---------- */
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 56;
  if (l < 0) return null;
  const a = interpolate(l, [0.2, 0.7], [0, 1], clamp);
  const b = interpolate(l, [0.5, 1.1], [0, 1], clamp);
  const c = interpolate(l, [1.4, 1.9], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <div style={{ position: "absolute", top: 220, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>YOU DECIDE</div>
        <div style={{ fontFamily: SERIF, fontSize: 110, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          Should Pip be <span style={{ fontStyle: "italic", color: ACCENT }}>pardoned</span>?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT BELOW ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 300, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 54 }}>Follow for more what-ifs.</div>
    </AbsoluteFill>
  );
};

export const SilenceOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  const sec = sectionAt(t).id;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,5,25,0.34) 0%, rgba(10,5,25,0) 28%, rgba(10,5,25,0) 64%, rgba(10,5,25,0.32) 100%)" }} />
      <Siren t={t} />
      <SlowMo t={t} />
      {sec !== "mugshot" && sec !== "cta" && <Bubbles t={t} />}
      <MicCallout t={t} />
      <Meter t={t} />
      <Violation t={t} />
      <Ow t={t} />
      <Captions t={t} />
      <EndCard t={t} />
      <Dip t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
