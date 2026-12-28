/* v8 series dressing: the two-way vote, a one-word verdict, and the teaser for the next episode. */
import { SANS } from ".";
import { fade, pill } from "./hud";
import { spring01 } from "./motion";

export const Vote: React.FC<{ t: number; from: number; to: number; a: string; b: string; top?: number }> = ({ t, from, to, a, b, top = 255 }) => {
  const o = fade(t, from, to, 0.1);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 30, opacity: o }}>
      {[a, b].map((x, i) => (
        <div key={x} style={{ ...pill(["#ffd23f", "#4fd1ff"][i], "#111"), fontSize: 66, transform: `scale(${spring01(t - from - i * 0.14, 3.2, 0.5)}) rotate(${i ? 2 : -2}deg)` }}>{x}</div>
      ))}
    </div>
  );
};
export const Tag: React.FC<{ t: number; from: number; to: number; text: string; color?: string; top?: number; size?: number; bad?: boolean }> = ({ t, from, to, text, color = "#fff", top = 255, size = 104, bad }) => {
  const o = fade(t, from, to, 0.08);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", opacity: o, transform: `scale(${spring01(t - from, 3.2, 0.45)}) rotate(-2deg)` }}>
      <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: size, lineHeight: 1, color, WebkitTextStroke: "14px #000", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(0,0,0,0.4)" }}>{bad ? "✕ " : ""}{text}</span>
    </div>
  );
};
/** a reason to follow: names the next danger while the last joke plays */
export const NextUp: React.FC<{ t: number; from: number; to: number; text: string; top?: number }> = ({ t, from, to, text, top = 262 }) => {
  if (t < from || t >= to) return null;
  const k = spring01(t - from, 2.4, 0.6);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `translateY(${(1 - k) * -90}px)`, opacity: Math.min(1, k * 1.6) }}>
      <div style={{ ...pill("#fff", "#111"), fontSize: 46, padding: "12px 30px" }}><span style={{ color: "#e5261f" }}>NEXT:</span> {text}</div>
    </div>
  );
};
