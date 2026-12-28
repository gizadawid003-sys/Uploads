/* A thought cloud anyone can read. Grows out of a head, wobbles, bursts. */
import { SANS } from ".";
import { fade } from "./hud";
import { ring, spring01 } from "./motion";
export const Cloud: React.FC<{ t: number; from: number; to: number; x: number; y: number; w: number; h: number; tail: [number, number]; children: React.ReactNode; size?: number; color?: string; rot?: number; fill?: string }> = ({ t, from, to, x, y, w, h, tail, children, size = 80, color = "#17151f", rot = 0, fill = "#ffffff" }) => {
  if (t < from || t >= to) return null;
  const a = t - from;
  const k = spring01(a, 2.8, 0.5);
  const n = 11;
  const puffs = Array.from({ length: n }).map((_, i) => { const u = (i / n) * Math.PI * 2; return [w / 2 + (w / 2 - 46) * Math.cos(u), h / 2 + (h / 2 - 40) * Math.sin(u), 62 + 20 * Math.sin(i * 2.7) + 5 * Math.sin(t * 5 + i * 1.7)] as const; });
  const dots = [0.22, 0.52, 0.8].map((u, i) => [x + (tail[0] - x) * u, y + h / 2 - 20 + (tail[1] - y - h / 2 + 20) * u, [34, 23, 14][i]] as const);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade(t, from - 0.2, to, 0.07) }}>
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>{dots.map(([dx, dy, r], i) => <circle key={i} cx={dx} cy={dy} r={r * Math.min(1, Math.max(0, a / 0.08 - (2 - i) * 0.5))} fill={fill} stroke="#000" strokeWidth="9" />)}</svg>
      <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `scale(${Math.max(0.001, k)}) rotate(${rot + 1.2 * ring(a, 3, 3)}deg)`, transformOrigin: "50% 80%" }}>
        <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {puffs.map(([px, py, r], i) => <circle key={i} cx={px} cy={py} r={r + 10} fill="#000" />)}
          {puffs.map(([px, py, r], i) => <circle key={`f${i}`} cx={px} cy={py} r={r} fill={fill} />)}
          <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 36} ry={h / 2 - 30} fill={fill} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: size, lineHeight: 1.04, color }}><div>{children}</div></div>
      </div>
    </div>
  );
};
