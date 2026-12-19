import type React from "react";
import { useCurrentFrame } from "remotion";
import { fontFamily } from "./primitives";
import { p01 } from "./kit3";
import { Fig } from "./kit5";
import type { Pose } from "./kit3";

/**
 * v6 additions on top of kit5 (19 Dec 2026 review: v5 frames were too empty and frame 0 was grey text).
 * Bigger figures on a lower floor, a giant all-white hook title as the thumbnail, money/day counters,
 * phone props and message cards, and a follow line at the end.
 */
export const FLOOR6 = 1450;
export const S6 = 1.4;

/** Giant white hook title, the first frame / thumbnail. Fades out at `until`. */
export const HookTitle: React.FC<{ text: string; em?: string; until: number; y?: number }> = ({ text, em, until, y = 520 }) => {
  const frame = useCurrentFrame();
  const a = 1 - p01(frame, until - 4, 6);
  if (a <= 0) return null;
  const words = text.split(" ");
  return (
    <div
      style={{
        position: "absolute",
        left: 540,
        top: y,
        translate: "-50% -50%",
        width: 960,
        textAlign: "center",
        opacity: a,
        fontFamily,
        fontWeight: 800,
        fontSize: 92,
        lineHeight: 1.08,
        letterSpacing: "-0.01em",
        color: "#fff",
        textTransform: "uppercase",
        textShadow: "0 0 26px rgba(255,255,255,0.35), 0 4px 0 #000",
      }}
    >
      {words.map((w, i) => (
        <span key={i} style={{ textDecoration: em && w.toLowerCase().startsWith(em) ? "underline" : "none", textDecorationThickness: 8, textUnderlineOffset: 14 }}>
          {w}{" "}
        </span>
      ))}
    </div>
  );
};

export const money = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");

/** Label + big number (top-left HUD or centred). */
export const Counter6: React.FC<{ label: string; value: string; x: number; y: number; size?: number; align?: "left" | "center"; opacity?: number; pulse?: number }> = ({
  label,
  value,
  x,
  y,
  size = 64,
  align = "left",
  opacity = 1,
  pulse = 0,
}) =>
  opacity <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x, top: y, translate: align === "center" ? "-50% 0" : "0 0", textAlign: align, fontFamily, opacity }}>
      <div style={{ fontWeight: 700, fontSize: size * 0.34, letterSpacing: "0.18em", color: "rgba(255,255,255,0.6)" }}>{label}</div>
      <div style={{ fontWeight: 800, fontSize: size, color: "#fff", scale: String(1 + 0.12 * pulse), transformOrigin: align === "center" ? "50% 50%" : "0 50%", textShadow: "0 0 20px rgba(255,255,255,0.4)", fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>
    </div>
  );

/** Incoming message card that slides in. */
export const Notif: React.FC<{ x?: number; y: number; at: number; until?: number; from: string; text: string }> = ({ x = 540, y, at, until = 1e9, from, text }) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 7) * (1 - p01(frame, until, 6));
  if (a <= 0.001) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: `-50% ${-50 + (1 - a) * -60}%`,
        opacity: a,
        width: 620,
        padding: "18px 26px",
        borderRadius: 26,
        border: "2px solid rgba(255,255,255,0.8)",
        background: "rgba(10,10,10,0.92)",
        boxShadow: "0 0 24px rgba(255,255,255,0.18)",
        fontFamily,
        color: "#fff",
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 20, letterSpacing: "0.16em", color: "rgba(255,255,255,0.55)" }}>{from} · NOW</div>
      <div style={{ fontWeight: 700, fontSize: 38, marginTop: 6 }}>{text}</div>
    </div>
  );
};

/** Lowercase inner-voice bubble. */
export const Bubble6: React.FC<{ x: number; y: number; at: number; until?: number; text: string }> = ({ x, y, at, until = 1e9, text }) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 7) * (1 - p01(frame, until, 6));
  if (a <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -100%", opacity: a, scale: String(0.9 + 0.1 * a), fontFamily }}>
      <div style={{ padding: "14px 30px", borderRadius: 30, border: "3px solid #fff", background: "#000", color: "#fff", fontWeight: 700, fontSize: 44, whiteSpace: "nowrap", boxShadow: "0 0 18px rgba(255,255,255,0.3)" }}>
        {text}
      </div>
      <div style={{ width: 22, height: 22, borderRight: "3px solid #fff", borderBottom: "3px solid #fff", background: "#000", rotate: "45deg", margin: "-13px auto 0" }} />
    </div>
  );
};

/** Follow line under the last caption. */
export const Follow6: React.FC<{ at: number; text: string; y?: number }> = ({ at, text, y = 650 }) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 6);
  if (a <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: 540, top: y, translate: "-50% -50%", opacity: a, scale: String(0.9 + 0.1 * a), fontFamily, fontWeight: 800, fontSize: 34, letterSpacing: "0.08em", color: "#000", background: "#fff", padding: "14px 34px", borderRadius: 999, whiteSpace: "nowrap", boxShadow: "0 0 30px rgba(255,255,255,0.45)" }}>
      {text}
    </div>
  );
};

/** Mirror a figure horizontally around its own x. */
export const FigFlip: React.FC<React.ComponentProps<typeof Fig> & { flip?: boolean }> = ({ flip = false, ...p }) =>
  flip ? (
    <g transform={`translate(${2 * p.x} 0) scale(-1 1)`}>
      <Fig {...p} />
    </g>
  ) : (
    <Fig {...p} />
  );

/** Laughing pose: pointing, leaning back, bouncing. */
export const laughPose = (base: Pose, frame: number, k = 1): Pose => {
  const b = Math.abs(Math.sin(frame * 0.45));
  return { ...base, t: -6 - 6 * b * k, n: -10 - 8 * b * k, hy: base.hy + 4 * b * k, ls: -20 - 10 * b, le: 70 + 20 * b };
};

/** Line-art desk + laptop (svg). Desk front edge at x, laptop screen faces left (viewer sees the back glow). */
export const DeskLaptop: React.FC<{ x: number; floor: number; s?: number; glow?: number; opacity?: number }> = ({ x, floor, s = 1, glow = 1, opacity = 1 }) => {
  const top = floor - 150 * s;
  return (
    <g opacity={opacity} stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none">
      <ellipse cx={x - 40 * s} cy={top - 70 * s} rx={120 * s} ry={90 * s} fill="url(#pool5)" opacity={0.5 * glow} stroke="none" />
      <g filter="url(#soft5)" strokeOpacity={0.7}>
        <path d={`M ${x - 170 * s} ${top} L ${x + 30 * s} ${top} M ${x - 155 * s} ${top} L ${x - 155 * s} ${floor} M ${x + 15 * s} ${top} L ${x + 15 * s} ${floor}`} />
      </g>
      <g filter="url(#glow5)">
        <path d={`M ${x - 110 * s} ${top - 3} L ${x - 10 * s} ${top - 3} L ${x - 30 * s} ${top - 78 * s} L ${x - 125 * s} ${top - 78 * s} Z`} fill="#000" />
      </g>
    </g>
  );
};

/** Chair (svg) for a sitting figure at x. */
export const Chair6: React.FC<{ x: number; floor: number; s?: number; opacity?: number }> = ({ x, floor, s = 1, opacity = 1 }) => (
  <g opacity={opacity} stroke="#fff" strokeOpacity={0.6} strokeWidth={4} strokeLinecap="round" fill="none" filter="url(#soft5)">
    <path d={`M ${x - 60 * s} ${floor - 82 * s} L ${x + 50 * s} ${floor - 82 * s} L ${x + 50 * s} ${floor - 190 * s} M ${x - 50 * s} ${floor - 82 * s} L ${x - 50 * s} ${floor} M ${x + 40 * s} ${floor - 82 * s} L ${x + 40 * s} ${floor}`} />
  </g>
);

/** Bed (svg): mattress from x0 to x1, headboard at x0. */
export const Bed6: React.FC<{ x0: number; x1: number; floor: number; h?: number; opacity?: number }> = ({ x0, x1, floor, h = 130, opacity = 1 }) => (
  <g opacity={opacity} stroke="#fff" strokeOpacity={0.65} strokeWidth={4} strokeLinecap="round" fill="none" filter="url(#soft5)">
    <path d={`M ${x0} ${floor} L ${x0} ${floor - h - 110} M ${x0} ${floor - h} L ${x1} ${floor - h} L ${x1} ${floor} M ${x0} ${floor - h + 34} L ${x1} ${floor - h + 34}`} />
    <rect x={x0 + 14} y={floor - h - 30} width={90} height={28} rx={12} />
  </g>
);
