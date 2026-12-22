/* v7 HUD: one big live readout with a progress track to the thing the hook promised. */
import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from ".";
export const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: SANS, fontWeight: 800, padding: "12px 28px", borderRadius: 16, border: "5px solid #000", whiteSpace: "nowrap" });
export const fade = (t: number, a: number, b: number, f = 0.15) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));
export const Readout: React.FC<{ value: string; label: string; k: number; goal: string; color: string; opacity?: number; beat?: number; top?: number }> = ({ value, label, k, goal, color, opacity = 1, beat = 0, top = 226 }) =>
  opacity <= 0 ? null : (
    <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>
      <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", fontFamily: SANS, fontWeight: 800 }}>
        <div style={{ fontSize: 38, letterSpacing: 5, color: "#fff", WebkitTextStroke: "7px #000", paintOrder: "stroke fill" }}>{label}</div>
        <div style={{ fontSize: 142, lineHeight: 1, color, WebkitTextStroke: "12px #000", paintOrder: "stroke fill", fontVariantNumeric: "tabular-nums", transform: `scale(${1 + 0.1 * beat})` }}>{value}</div>
      </div>
      <div style={{ position: "absolute", top: top + 204, left: 200, right: 200, height: 24, borderRadius: 14, background: "rgba(0,0,0,0.55)", border: "5px solid #000" }}>
        <div style={{ width: `${100 * clamp01(k)}%`, height: "100%", borderRadius: 9, background: color }} />
      </div>
      <div style={{ position: "absolute", top: top + 197, left: 895, fontFamily: SANS, fontWeight: 800, fontSize: 32, color: "#fff", WebkitTextStroke: "7px #000", paintOrder: "stroke fill", whiteSpace: "nowrap" }}>{goal}</div>
    </AbsoluteFill>
  );
