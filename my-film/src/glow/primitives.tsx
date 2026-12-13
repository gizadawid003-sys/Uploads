import type React from "react";
import { createContext, useContext } from "react";
import { loadFont } from "@remotion/fonts";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const fontFamily = "Montserrat";
for (const weight of ["500", "700", "800"]) {
  loadFont({
    family: fontFamily,
    url: staticFile(`fonts/montserrat-latin-${weight}-normal.woff2`),
    weight,
  });
}

/**
 * Layout modes. Scenes are authored on a 1920x1080 stage.
 * "h": horizontal, everything at native coords.
 * "vh": vertical header layer (1080 wide): headlines/top pills re-centred.
 * "vs": vertical stage: the 1920x1080 graphic is scaled into the phone frame,
 *       so labels get `boost` to stay readable.
 */
type Layout = { mode: "h" | "vh" | "vs"; boost: number };
const LayoutContext = createContext<Layout>({ mode: "h", boost: 1 });
const useLayout = () => useContext(LayoutContext);

/** Vertical frame regions (1080x1920), clear of TikTok's UI. */
const V = {
  w: 1080,
  h: 1920,
  stageLeft: 60,
  stageRight: 1000,
  stageCenterY: 1235,
};

export const W = 1920;
export const H = 1080;
export const GROUND = 820;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** 0→1 progress between two frames, eased. */
export const prog = (frame: number, from: number, dur: number, easing = ease) =>
  interpolate(frame, [from, from + dur], [0, 1], { ...clamp, easing });

export const GLOW_TEXT =
  "0 0 6px rgba(255,255,255,0.9), 0 0 18px rgba(255,255,255,0.55), 0 0 42px rgba(255,255,255,0.3)";

/** SVG filter definitions shared by all graphics layers. */
export const GlowDefs: React.FC = () => (
  <defs>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="6" result="b1" />
      <feGaussianBlur stdDeviation="16" result="b2" in="SourceGraphic" />
      <feMerge>
        <feMergeNode in="b2" />
        <feMergeNode in="b1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="softglow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="3" result="b1" />
      <feMerge>
        <feMergeNode in="b1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0.02" />
      <stop offset="1" stopColor="#fff" stopOpacity="0.22" />
    </linearGradient>
    <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </radialGradient>
  </defs>
);

/** Full-frame SVG canvas in 1920x1080 coordinates. */
export const Stage: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
  >
    <GlowDefs />
    {children}
  </svg>
);

/** Near-black backdrop with vignette, faint dot grid and drifting dust. */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { width: BW, height: BH } = useVideoConfig();
  const dust = new Array(46).fill(0).map((_, i) => {
    const x0 = random(`dx${i}`) * BW;
    const y0 = random(`dy${i}`) * BH;
    const sp = 0.15 + random(`ds${i}`) * 0.35;
    const r = 0.8 + random(`dr${i}`) * 1.8;
    const y = (((y0 - frame * sp) % BH) + BH) % BH;
    const x = x0 + Math.sin(frame / 60 + i) * 12;
    const tw = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(frame / 20 + i * 1.7));
    return { x, y, r, tw };
  });
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 50% 45%, #141414 0%, #070707 55%, #000 100%)",
      }}
    >
      <svg
        viewBox={`0 0 ${BW} ${BH}`}
        style={{ width: "100%", height: "100%" }}
      >
        <defs>
          <pattern
            id="dots"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="24" cy="24" r="1.3" fill="#fff" fillOpacity="0.045" />
          </pattern>
        </defs>
        <rect width={BW} height={BH} fill="url(#dots)" />
        {dust.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={d.r}
            fill="#fff"
            opacity={d.tw * 0.5}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

/** Dashed horizon the figures stand on. */
export const Ground: React.FC<{ y?: number; opacity?: number }> = ({
  y = GROUND,
  opacity = 1,
}) => (
  <line
    x1={0}
    x2={W}
    y1={y}
    y2={y}
    stroke="#fff"
    strokeOpacity={0.28 * opacity}
    strokeWidth={2}
    strokeDasharray="10 12"
  />
);

/** The pawn-style person: round head over an arched body. */
export const Figure: React.FC<{
  x: number;
  y?: number;
  size?: number;
  color?: string;
  opacity?: number;
  glow?: boolean;
  pointing?: number; // 0..1 arm raise
  hideInVertical?: boolean; // decorative figure dropped in 9:16 so the graphic can be bigger
}> = ({
  x,
  y = GROUND,
  size = 1,
  color = "#fff",
  opacity = 1,
  glow = true,
  pointing = 0,
  hideInVertical = false,
}) => {
  const { mode } = useLayout();
  if (hideInVertical && mode === "vs") return null;
  const bw = 64 * size;
  const bh = 92 * size;
  const hr = 23 * size;
  const top = y - bh;
  const body = `M ${x - bw / 2} ${y} L ${x - bw / 2} ${top + bw / 2} A ${bw / 2} ${bw / 2} 0 0 1 ${x + bw / 2} ${top + bw / 2} L ${x + bw / 2} ${y} Z`;
  const ang = interpolate(pointing, [0, 1], [80, -35]);
  const sx = x + bw * 0.38;
  const sy = top + bw * 0.42;
  const len = 70 * size;
  const ex = sx + Math.cos((ang * Math.PI) / 180) * len;
  const ey = sy + Math.sin((ang * Math.PI) / 180) * len;
  return (
    <g opacity={opacity} filter={glow ? "url(#glow)" : undefined}>
      <path d={body} fill={color} />
      <circle cx={x} cy={top - hr - 10 * size} r={hr} fill={color} />
      {pointing > 0.01 ? (
        <line
          x1={sx}
          y1={sy}
          x2={ex}
          y2={ey}
          stroke={color}
          strokeWidth={18 * size}
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
};

/** Overhead light cone with a pool on the ground. */
export const Spotlight: React.FC<{
  x: number;
  y?: number;
  intensity: number;
  width?: number;
}> = ({ x, y = GROUND, intensity, width = 170 }) => (
  <g opacity={intensity}>
    <polygon
      points={`${x - 34},0 ${x + 34},0 ${x + width},${y} ${x - width},${y}`}
      fill="url(#beam)"
    />
    <ellipse cx={x} cy={y} rx={width * 1.05} ry={26} fill="url(#pool)" />
    <ellipse
      cx={x}
      cy={y}
      rx={width * 0.7}
      ry={14}
      fill="none"
      stroke="#fff"
      strokeOpacity={0.35}
      strokeWidth={2}
      strokeDasharray="6 8"
    />
  </g>
);

/** Rounded label. "solid" = white pill with black text, "outline" = glowing outline. */
export const Pill: React.FC<{
  text: string;
  x: number;
  y: number;
  appear: number; // 0..1
  variant?: "solid" | "outline";
  size?: number;
}> = ({ text, x, y, appear, variant = "outline", size: baseSize = 22 }) => {
  const { mode, boost } = useLayout();
  const size =
    mode === "vs"
      ? baseSize * boost
      : mode === "vh"
        ? baseSize * 1.25
        : baseSize;
  return (
    <div
      style={{
        position: "absolute",
        left: mode === "vh" ? V.w / 2 : x,
        top: mode === "vh" ? y + 210 : y,
        translate: "-50% -50%",
        scale: interpolate(appear, [0, 1], [0.6, 1]),
        opacity: appear,
        fontFamily,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: "0.14em",
        padding: `${size * 0.45}px ${size * 1.1}px`,
        borderRadius: 999,
        whiteSpace: "nowrap",
        color: variant === "solid" ? "#000" : "#fff",
        background: variant === "solid" ? "#fff" : "rgba(0,0,0,0.55)",
        border: "2.5px solid #fff",
        boxShadow:
          variant === "solid"
            ? "0 0 18px rgba(255,255,255,0.55)"
            : "0 0 14px rgba(255,255,255,0.35), inset 0 0 10px rgba(255,255,255,0.12)",
        textShadow: variant === "solid" ? "none" : GLOW_TEXT,
      }}
    >
      {text}
    </div>
  );
};

/** Small letter-spaced caption. */
export const Caption: React.FC<{
  text: string;
  x: number;
  y: number;
  opacity: number;
  size?: number;
  align?: "center" | "left" | "right";
  color?: string;
}> = ({
  text,
  x,
  y,
  opacity,
  size: baseSize = 22,
  align = "center",
  color = "rgba(255,255,255,0.7)",
}) => {
  const { mode, boost } = useLayout();
  const size = mode === "vs" ? baseSize * boost : baseSize;
  return (
    <div
      style={{
        position: "absolute",
        left: mode === "vh" ? V.w / 2 : x,
        top: mode === "vh" ? y + 480 : y,
        translate:
          mode === "vh" || align === "center"
            ? "-50% -50%"
            : align === "right"
              ? "-100% -50%"
              : "0 -50%",
        opacity,
        fontFamily,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: "0.22em",
        color,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

/**
 * Big glowing headline, revealed word by word with a blur-in.
 * Words listed in `highlight` get an underline drawn after they land.
 */
export const Headline: React.FC<{
  text: string;
  start: number;
  y: number;
  size?: number;
  highlight?: string[];
  out?: number; // frame to fade out at
  stagger?: number;
  maxWidth?: number;
}> = ({
  text,
  start,
  y,
  size = 92,
  highlight = [],
  out,
  stagger = 4,
  maxWidth: baseMaxWidth = 1600,
}) => {
  const frame = useCurrentFrame();
  const { mode } = useLayout();
  const vertical = mode === "vh";
  const maxWidth = vertical ? Math.min(baseMaxWidth, 980) : baseMaxWidth;
  const words = text.split(" ");
  const fadeOut =
    out === undefined ? 1 : 1 - prog(frame, out, 6, Easing.in(Easing.quad));
  return (
    <div
      style={{
        position: "absolute",
        left: vertical ? V.w / 2 : W / 2,
        top: vertical ? y + 370 : y,
        width: maxWidth,
        translate: "-50% -50%",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: size * 0.28,
        rowGap: size * 0.05,
        opacity: fadeOut,
        filter: `blur(${(1 - fadeOut) * 12}px)`,
      }}
    >
      {words.map((w, i) => {
        // fast "slam" entrance: scale down from big, quick blur clear
        const p = prog(frame, start + i * stagger, 7, Easing.out(Easing.cubic));
        const clean = w.replace(/[^A-Z0-9+.']/gi, "");
        const hl = highlight.includes(clean);
        const u = prog(frame, start + words.length * stagger + 2, 8);
        return (
          <span
            key={i}
            style={{
              position: "relative",
              fontFamily,
              fontWeight: 800,
              fontSize: vertical ? size * 1.12 : size,
              lineHeight: 1.12,
              color: "#fff",
              opacity: Math.min(1, p * 1.6),
              scale: interpolate(p, [0, 1], [1.45, 1]),
              filter: `blur(${(1 - p) * 6}px)`,
              display: "inline-block",
              textShadow: GLOW_TEXT,
              letterSpacing: "0.01em",
            }}
          >
            {w}
            {hl ? (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: size * 0.02,
                  height: Math.max(4, size * 0.06),
                  width: `${u * 100}%`,
                  background: "#fff",
                  borderRadius: 4,
                  boxShadow: "0 0 12px rgba(255,255,255,0.9)",
                }}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
};

/** Region of the 1920x1080 stage that matters for a scene (used to reframe for 9:16). */
export type Focus = { x0: number; x1: number; y0: number; y1: number };

/**
 * Scene wrapper: backdrop plus a slow push-in so nothing sits dead still.
 * Horizontal: header and stage render together at native coords.
 * Vertical: header goes in the top third; the stage is scaled so `focus`
 * fills the safe width, and labels are boosted to stay readable.
 */
export const SceneFrame: React.FC<{
  children: React.ReactNode;
  header?: React.ReactNode;
  focus?: Focus;
}> = ({
  children,
  header,
  focus = { x0: 260, x1: 1660, y0: 340, y1: 1000 },
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  const push = interpolate(frame, [0, durationInFrames], [1, 1.035], clamp);
  if (width >= height) {
    return (
      <AbsoluteFill>
        <Backdrop />
        <AbsoluteFill style={{ scale: push }}>
          {children}
          {header}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }
  const s = (V.stageRight - V.stageLeft) / (focus.x1 - focus.x0);
  const boost = Math.max(1, 0.95 / s);
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ scale: push, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: V.stageLeft - focus.x0 * s,
            top: V.stageCenterY - ((focus.y0 + focus.y1) / 2) * s,
            width: W,
            height: H,
            transformOrigin: "0 0",
            scale: String(s),
          }}
        >
          <LayoutContext.Provider value={{ mode: "vs", boost }}>
            {children}
          </LayoutContext.Provider>
        </div>
        <LayoutContext.Provider value={{ mode: "vh", boost: 1 }}>
          {header}
        </LayoutContext.Provider>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * The brand lifter (same figure as the profile picture): pawn figure pressing a barbell.
 * `press` 0 = bar at chin, 1 = arms locked out overhead.
 */
export const Lifter: React.FC<{
  x: number;
  y?: number;
  size?: number;
  press?: number;
  opacity?: number;
}> = ({ x, y = GROUND, size = 1, press = 1, opacity = 1 }) => {
  const bw = 64 * size;
  const bh = 92 * size;
  const hr = 23 * size;
  const top = y - bh;
  const headY = top - hr - 10 * size;
  const shoulderY = top + bw * 0.42;
  const barHigh = headY - hr - 28 * size;
  const barLow = headY + hr * 0.2;
  const barY = interpolate(press, [0, 1], [barLow, barHigh]);
  const gripX = 60 * size;
  const half = 120 * size;
  const body = `M ${x - bw / 2} ${y} L ${x - bw / 2} ${top + bw / 2} A ${bw / 2} ${bw / 2} 0 0 1 ${x + bw / 2} ${top + bw / 2} L ${x + bw / 2} ${y} Z`;
  return (
    <g opacity={opacity} filter="url(#glow)">
      <path d={body} fill="#fff" />
      <circle cx={x} cy={headY} r={hr} fill="#fff" />
      {[-1, 1].map((side) => (
        <g key={side}>
          <line
            x1={x + side * bw * 0.36}
            y1={shoulderY}
            x2={x + side * gripX}
            y2={barY}
            stroke="#fff"
            strokeWidth={15 * size}
            strokeLinecap="round"
          />
          <rect
            x={x + side * 92.8 * size - 8 * size}
            y={barY - 34 * size}
            width={16 * size}
            height={68 * size}
            rx={5.6 * size}
            fill="#fff"
          />
          <rect
            x={x + side * 111 * size - 5.2 * size}
            y={barY - 23.2 * size}
            width={10.4 * size}
            height={46.4 * size}
            rx={4 * size}
            fill="#fff"
          />
        </g>
      ))}
      <line x1={x - half} y1={barY} x2={x + half} y2={barY} stroke="#fff" strokeWidth={6.4 * size} strokeLinecap="round" />
    </g>
  );
};
