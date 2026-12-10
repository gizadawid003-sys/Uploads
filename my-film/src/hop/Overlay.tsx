import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { rng } from "./materials";
import { SEGMENTS, TOTAL_FRAMES, altitudeAt, formatAltitude, segmentAt } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ORANGE = "#ff9a2e";
const SERIF = "'DM Serif Display', serif";
const SANS = "Inter, sans-serif";
const MOON_LAND = 1230 + 130; // matches MOON_LAND_CUT in worlds
export const END_CARD = 1560;

const BOUNDARIES = SEGMENTS.slice(1).map((s) => s.from);

const outline = (c = "rgba(20,10,30,0.9)", w = 4) =>
  [`${w}px 0 ${c}`, `-${w}px 0 ${c}`, `0 ${w}px ${c}`, `0 -${w}px ${c}`, `${w * 0.7}px ${w * 0.7}px ${c}`, `-${w * 0.7}px ${w * 0.7}px ${c}`, `${w * 0.7}px -${w * 0.7}px ${c}`, `-${w * 0.7}px -${w * 0.7}px ${c}`, `0 10px 28px rgba(0,0,0,0.45)`].join(", ");

/* ---------- Top-left altitude counter ---------- */
const Counter: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seg = segmentAt(frame);
  const h = altitudeAt(frame);
  const { value, unit } = formatAltitude(h);
  const hud = interpolate(frame, [4, 20, END_CARD - 10, END_CARD + 8], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // little bump every time the number crosses into a new world
  const last = [...BOUNDARIES].reverse().find((b) => frame >= b) ?? -100;
  const bump = 1 + 0.12 * Math.max(0, 1 - spring({ frame: frame - last, fps, config: { damping: 12 } }));
  const progress = Math.log10(1 + h) / Math.log10(1 + 384400000);

  return (
    <div style={{ position: "absolute", left: 80, top: 130, opacity: hud, color: "white" }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.22em", textShadow: outline("rgba(20,10,30,0.55)", 2) }}>
        ALTITUDE · PIP
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 150,
          lineHeight: 1.0,
          marginTop: 6,
          transform: `scale(${bump})`,
          transformOrigin: "left center",
          textShadow: outline("rgba(20,10,30,0.75)", 3),
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
        }}
      >
        {value}
        <span style={{ fontSize: 76, marginLeft: 14 }}>{unit}</span>
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.08em", color: "#ffe2bf", textShadow: outline("rgba(20,10,30,0.6)", 2), marginTop: 4 }}>
        {seg.compare.toUpperCase()}
      </div>
      {/* house -> moon progress track */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22 }}>
        <svg width="40" height="40" viewBox="0 0 40 40"><path d="M5 20 L20 6 L35 20 V35 H5 Z" fill="#fff" stroke="#1b1020" strokeWidth="3" strokeLinejoin="round" /><rect x="16" y="23" width="8" height="12" fill={ORANGE} /></svg>
        <div style={{ width: 380, height: 14, borderRadius: 7, background: "rgba(20,10,30,0.45)", border: "2px solid rgba(255,255,255,0.7)", overflow: "hidden" }}>
          <div style={{ width: `${progress * 100}%`, height: "100%", background: ORANGE, borderRadius: 7 }} />
        </div>
        <svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#e9e6f0" stroke="#1b1020" strokeWidth="3" /><circle cx="14" cy="16" r="3.5" fill="#b9b5c4" /><circle cx="24" cy="25" r="4.5" fill="#b9b5c4" /></svg>
      </div>
      <div
        style={{
          display: "inline-block",
          marginTop: 18,
          padding: "8px 18px",
          borderRadius: 999,
          background: ORANGE,
          color: "#2a1020",
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 24,
          letterSpacing: "0.1em",
        }}
      >
        ×10 EVERY 5 SECONDS
      </div>
    </div>
  );
};

/* ---------- Captions ---------- */
const Caption: React.FC<{ text: string; hl?: string; local: number; len: number }> = ({ text, hl, local, len }) => {
  const { fps } = useVideoConfig();
  const inS = spring({ frame: local, fps, config: { damping: 14, stiffness: 160 } });
  const out = interpolate(local, [len - 8, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const words = text.split(" ");
  const hlWords = new Set((hl ?? "").split(" "));
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top: 1330,
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: 70,
        lineHeight: 1.15,
        color: "white",
        opacity: Math.min(inS, out),
        transform: `translateY(${(1 - inS) * 40}px) scale(${0.9 + inS * 0.1})`,
        textShadow: outline(),
      }}
    >
      {words.map((w, i) => {
        const wordIn = interpolate(local, [i * 2, i * 2 + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <span key={i} style={{ color: hlWords.has(w) ? ORANGE : "white", opacity: wordIn, display: "inline-block", marginRight: 18 }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const seg = segmentAt(frame);
  const local = frame - seg.from;
  const c = seg.captions.find((c) => local >= c.from && local < c.to);
  if (!c || frame >= END_CARD) return null;
  return <Caption key={`${seg.from}-${c.from}`} text={c.text} hl={c.hl} local={local - c.from} len={c.to - c.from} />;
};

/* ---------- x10 badge ---------- */
const TimesTen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = BOUNDARIES.find((x) => frame >= x && frame < x + 30);
  if (b === undefined) return null;
  const l = frame - b;
  const s = spring({ frame: l, fps, config: { damping: 8, stiffness: 220 } });
  const o = interpolate(l, [18, 30], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 640,
        textAlign: "center",
        fontFamily: SERIF,
        fontStyle: "italic",
        fontSize: 230,
        color: ORANGE,
        opacity: o,
        transform: `scale(${s}) rotate(${(1 - s) * -12}deg)`,
        textShadow: outline("#ffffff", 6),
      }}
    >
      ×10
    </div>
  );
};

/* ---------- Speed lines + flash ---------- */
const lines = (() => {
  const r = rng(5);
  return Array.from({ length: 70 }).map(() => ({ a: r() * Math.PI * 2, w: 2 + r() * 7, inner: 0.45 + r() * 0.25, ph: r() * 10 }));
})();

const speedAmount = (frame: number) => {
  let amt = 0;
  for (const s of SEGMENTS) {
    if (s.world === "garden") {
      amt = Math.max(amt, interpolate(frame, [s.climbStart, s.climbStart + 6, s.climbStart + 30], [0, 0.7, 0.25], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * (frame < 150 ? 1 : 0));
    }
    amt = Math.max(amt, interpolate(frame, [s.to - 40, s.to - 2, s.to + 12], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  amt = Math.max(amt, interpolate(frame, [1230 + 20, MOON_LAND - 4], [0.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * (frame >= 1250 && frame < MOON_LAND ? 1 : 0));
  return amt;
};

const SpeedLines: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const amt = speedAmount(frame);
  if (amt <= 0.01 || frame >= TOTAL_FRAMES - 1) return null;
  const cx = width / 2;
  const cy = height * 0.47;
  const R = Math.hypot(width, height);
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
      {lines.map((l, i) => {
        const flicker = (Math.sin(frame * 1.7 + l.ph * 3) + 1) / 2;
        if (flicker < 0.35) return null;
        const inner = (l.inner - amt * 0.12) * R * 0.5;
        const x1 = cx + Math.cos(l.a) * inner;
        const y1 = cy + Math.sin(l.a) * inner;
        const x2 = cx + Math.cos(l.a) * R;
        const y2 = cy + Math.sin(l.a) * R;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="white" strokeWidth={l.w * amt} strokeOpacity={0.75 * amt * flicker} strokeLinecap="round" />;
      })}
    </svg>
  );
};

const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  let o = 0;
  for (const b of [...BOUNDARIES, MOON_LAND]) {
    o = Math.max(o, interpolate(frame, [b - 3, b, b + 10], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o * 0.9 }} />;
};

/* ---------- End card ---------- */
const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const l = frame - END_CARD;
  if (l < 0) return null;
  const a = spring({ frame: l, fps, config: { damping: 14 } });
  const b = spring({ frame: l - 12, fps, config: { damping: 14 } });
  const c = spring({ frame: l - 30, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center" }}>
      <div style={{ position: "absolute", top: 150, opacity: a, transform: `translateY(${(1 - a) * -40}px)` }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.3em", color: ORANGE, textShadow: outline("rgba(20,10,30,0.7)", 2) }}>
          NEXT HOP
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 170, lineHeight: 1, marginTop: 10, textShadow: outline("rgba(20,10,30,0.8)", 4), transform: `scale(${0.8 + b * 0.2})`, opacity: b }}>
          Mars?
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 260,
          opacity: c,
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 44,
          padding: "20px 40px",
          borderRadius: 999,
          background: "rgba(20,10,30,0.55)",
          border: `3px solid ${ORANGE}`,
        }}
      >
        Follow so Pip doesn't hop without you
      </div>
    </AbsoluteFill>
  );
};

export const Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeOut = interpolate(frame, [TOTAL_FRAMES - 12, TOTAL_FRAMES - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {/* readability scrim + vignette */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,5,25,0.38) 0%, rgba(10,5,25,0) 32%, rgba(10,5,25,0) 58%, rgba(10,5,25,0.35) 100%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)" }} />
      <SpeedLines />
      <Counter />
      <Captions />
      <TimesTen />
      <EndCard />
      <Flash />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
