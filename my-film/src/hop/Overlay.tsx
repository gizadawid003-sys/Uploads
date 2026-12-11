import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { BASE_FPS, useT } from "./time";
import { rng } from "./materials";
import { END_CARD, MOON_LAND_CUT, MOON_START, SEGMENTS, TOTAL_FRAMES, altitudeAt, formatAltitude, formatImperial, segmentAt } from "./timeline";
import { getCallouts } from "./worlds";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffb35c";
const SERIF = "'DM Serif Display', serif";
const SANS = "Inter, sans-serif";
const MOON_LAND = MOON_START + MOON_LAND_CUT;
const GARDEN = SEGMENTS[0];
const HOOK_END = GARDEN.captions[0].to;
const BOUNDARIES = SEGMENTS.slice(1).map((s) => s.from);
const SOFT = "0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- Altitude readout: small and calm, the 3D does the talking ---------- */
const Counter: React.FC = () => {
  const frame = useT();
  const seg = segmentAt(frame);
  const h = altitudeAt(frame);
  const { value, unit } = formatAltitude(h);
  const hud = interpolate(frame, [HOOK_END - 8, HOOK_END + 6, END_CARD - 10, END_CARD + 8], [0, 1, 1, 0], clamp);
  const last = [...BOUNDARIES].reverse().find((b) => frame >= b) ?? -100;
  const bump = 1 + 0.06 * Math.max(0, 1 - spring({ frame: frame - last, fps: BASE_FPS, config: { damping: 12 } }));
  const progress = Math.log10(1 + h) / Math.log10(1 + 384400000);

  return (
    <div style={{ position: "absolute", left: 80, top: 150, opacity: hud, color: "white", textShadow: SOFT }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 26, letterSpacing: "0.24em", opacity: 0.9 }}>ALTITUDE</div>
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 108,
          lineHeight: 1.02,
          marginTop: 4,
          transform: `scale(${bump})`,
          transformOrigin: "left center",
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
        }}
      >
        {value}
        <span style={{ fontSize: 58, marginLeft: 10 }}>{unit}</span>
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, opacity: 0.85 }}>{formatImperial(h)}</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 27, letterSpacing: "0.12em", opacity: 0.9, marginTop: 10 }}>{seg.compare.toUpperCase()}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18 }}>
        <span style={{ width: 10, height: 10, borderRadius: 5, background: ACCENT, boxShadow: `0 0 12px ${ACCENT}` }} />
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: "0.16em", color: "#ffc27a", textShadow: "0 1px 3px rgba(0,0,0,0.75), 0 0 14px rgba(0,0,0,0.4)" }}>×10 EVERY 5 S</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 16 }}>
        <svg width="26" height="26" viewBox="0 0 40 40">
          <path d="M5 20 L20 6 L35 20 V35 H5 Z" fill="#fff" />
        </svg>
        <div style={{ width: 260, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.3)" }}>
          <div style={{ width: `${progress * 100}%`, height: "100%", background: "white", borderRadius: 2 }} />
        </div>
        <svg width="26" height="26" viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="15" fill="#fff" />
          <circle cx="14" cy="16" r="3.5" fill="#c9c5d4" />
          <circle cx="24" cy="25" r="4.5" fill="#c9c5d4" />
        </svg>
      </div>
    </div>
  );
};

/* ---------- Captions: serif, soft dark halo behind, italic emphasis ---------- */
const Caption: React.FC<{ text: string; hl?: string; local: number; len: number; hook: boolean }> = ({ text, hl, local, len, hook }) => {
  const inO = hook ? 1 : interpolate(local, [0, 10], [0, 1], clamp);
  const out = interpolate(local, [len - 8, len], [1, 0], clamp);
  const hlWords = new Set((hl ?? "").split(" "));
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: hook ? 250 : 1230, display: "flex", justifyContent: "center", opacity: Math.min(inO, out) }}>
      <div
        style={{
          position: "absolute",
          inset: "-90px -40px",
          background: "radial-gradient(ellipse at center, rgba(8,4,20,0.55) 0%, rgba(8,4,20,0.25) 45%, rgba(8,4,20,0) 70%)",
        }}
      />
      <div style={{ position: "relative", textAlign: "center", fontFamily: SERIF, fontSize: hook ? 104 : 74, lineHeight: 1.08, color: "white", textShadow: SOFT, maxWidth: hook ? 900 : 860 }}>
        {text.split(" ").map((w, i) => {
          const d = i * 2;
          const wIn = hook ? 1 : interpolate(local, [d, d + 7], [0, 1], clamp);
          const isHl = hlWords.has(w);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: "0.24em",
                opacity: wIn,
                transform: `translateY(${(1 - wIn) * 14}px)`,
                filter: `blur(${(1 - wIn) * 6}px)`,
                fontStyle: isHl ? "italic" : "normal",
                color: isHl ? ACCENT : "white",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Captions: React.FC = () => {
  const frame = useT();
  const seg = segmentAt(frame);
  const local = frame - seg.from;
  const c = seg.captions.find((c) => local >= c.from && local < c.to);
  if (!c || frame >= END_CARD) return null;
  const hook = seg.from === 0 && c.from === 0;
  return <Caption key={`${seg.from}-${c.from}`} text={c.text} hl={c.hl} local={local - c.from} len={c.to - c.from} hook={hook} />;
};

/* ---------- Object labels: ring, thin leader line, small caps ---------- */
const Callouts: React.FC = () => {
  const frame = useT();
  const { width, height } = useVideoConfig();
  const items = getCallouts(frame, width, height);
  return (
    <>
      {items.map((c) => {
        const toLeft = c.x > width * 0.62;
        const dx = toLeft ? -110 : 110;
        const ex = c.x + dx;
        const ey = c.y - 90;
        return (
          <div key={c.key} style={{ position: "absolute", inset: 0, opacity: c.opacity }}>
            <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
              <circle cx={c.x} cy={c.y} r={7} fill="none" stroke="white" strokeWidth={2.5} />
              <circle cx={c.x} cy={c.y} r={2.5} fill="white" />
              <polyline points={`${c.x + (toLeft ? -5 : 5)},${c.y - 5} ${ex},${ey} ${ex + (toLeft ? -60 : 60)},${ey}`} fill="none" stroke="white" strokeWidth={2} strokeOpacity={0.9} />
            </svg>
            <div
              style={{
                position: "absolute",
                top: ey - 56,
                left: toLeft ? undefined : ex + 6,
                right: toLeft ? width - ex - 6 : undefined,
                textAlign: toLeft ? "right" : "left",
                color: "white",
                textShadow: SOFT,
                whiteSpace: "nowrap",
              }}
            >
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.14em" }}>{c.label}</div>
              <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 34, opacity: 0.95 }}>{c.sub}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};

/* ---------- x10 stamp at each world change ---------- */
const TimesTen: React.FC = () => {
  const frame = useT();
  const b = BOUNDARIES.find((x) => frame >= x && frame < x + 26);
  if (b === undefined) return null;
  const l = frame - b;
  const s = spring({ frame: l, fps: BASE_FPS, config: { damping: 9, stiffness: 220 } });
  const o = interpolate(l, [16, 26], [1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        right: 70,
        top: 110,
        textAlign: "right",
        transformOrigin: "100% 50%",
        fontFamily: SERIF,
        fontStyle: "italic",
        fontSize: 150,
        color: "white",
        opacity: o,
        transform: `scale(${0.6 + s * 0.4})`,
        textShadow: `0 0 40px ${ACCENT}, ${SOFT}`,
      }}
    >
      ×10
    </div>
  );
};

/* ---------- Speed lines + flash ---------- */
const lines = (() => {
  const r = rng(5);
  return Array.from({ length: 70 }).map(() => ({ a: r() * Math.PI * 2, w: 2 + r() * 6, inner: 0.45 + r() * 0.25, ph: r() * 10 }));
})();

const speedAmount = (frame: number) => {
  let amt = 0;
  if (frame < GARDEN.climbEnd) amt = interpolate(frame, [GARDEN.climbStart, GARDEN.climbStart + 6, GARDEN.climbStart + 30], [0, 0.7, 0.25], clamp);
  for (const s of SEGMENTS) amt = Math.max(amt, interpolate(frame, [s.to - 40, s.to - 2, s.to + 12], [0, 1, 0], clamp));
  if (frame >= MOON_START + 20 && frame < MOON_LAND) amt = Math.max(amt, interpolate(frame, [MOON_START + 20, MOON_LAND - 4], [0.25, 1], clamp));
  return amt;
};

const SpeedLines: React.FC = () => {
  const frame = useT();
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
        return (
          <line
            key={i}
            x1={cx + Math.cos(l.a) * inner}
            y1={cy + Math.sin(l.a) * inner}
            x2={cx + Math.cos(l.a) * R}
            y2={cy + Math.sin(l.a) * R}
            stroke="white"
            strokeWidth={l.w * amt}
            strokeOpacity={0.6 * amt * flicker}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
};

const Flash: React.FC = () => {
  const frame = useT();
  let o = 0;
  for (const b of BOUNDARIES) o = Math.max(o, interpolate(frame, [b - 2, b, b + 7], [0, 0.5, 0], clamp));
  o = Math.max(o, interpolate(frame, [MOON_LAND - 2, MOON_LAND, MOON_LAND + 9], [0, 0.6, 0], clamp));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o }} />;
};

/* ---------- End card ---------- */
const EndCard: React.FC = () => {
  const frame = useT();
  const l = frame - END_CARD;
  if (l < 0) return null;
  const a = interpolate(l, [0, 14], [0, 1], clamp);
  const b = interpolate(l, [12, 28], [0, 1], clamp);
  const c = interpolate(l, [34, 48], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <div style={{ position: "absolute", top: 170 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 24, letterSpacing: "0.3em", opacity: a * 0.85 }}>NEXT HOP</div>
        <div style={{ fontFamily: SERIF, fontSize: 168, lineHeight: 1, marginTop: 12, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          Mars<span style={{ fontStyle: "italic", color: ACCENT }}>?</span>
        </div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 40, marginTop: 18, opacity: b * 0.85 }}>225 million km. Pip is stretching.</div>
      </div>
      <div style={{ position: "absolute", bottom: 250, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 46 }}>Follow for part 2.</div>
    </AbsoluteFill>
  );
};

export const Overlay: React.FC = () => {
  const frame = useT();
  const fadeOut = interpolate(frame, [TOTAL_FRAMES - 12, TOTAL_FRAMES - 1], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,5,25,0.3) 0%, rgba(10,5,25,0) 30%, rgba(10,5,25,0) 62%, rgba(10,5,25,0.28) 100%)" }} />
      <SpeedLines />
      <Callouts />
      <Counter />
      <Captions />
      <TimesTen />
      <EndCard />
      <Flash />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
