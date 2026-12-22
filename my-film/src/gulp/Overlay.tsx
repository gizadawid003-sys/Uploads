import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CHILE, CUTS, DUR, EYES, LAND, NOPE, SLAM, TORCH, VO } from "./timeline";

const fade = (t: number, a: number, b: number, f = 0.15) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));

/** two eyes open in the pitch dark, look around, blink at you */
const Eyes: React.FC<{ t: number }> = ({ t }) => {
  if (t < SLAM || t >= TORCH) return null;
  const a = t - EYES;
  const open = smooth(clamp01(a / 0.09)) * (1 - Math.max(0, 1 - Math.abs(a - 0.72) / 0.07)) * (1 - Math.max(0, 1 - Math.abs(a - 0.92) / 0.06));
  const lx = a < 0.2 ? 0 : a < 0.42 ? -34 : a < 0.66 ? 34 : 0;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[410, 670].map((x) => (
          <g key={x} transform={`translate(${x} 830) scale(1 ${Math.max(0.0001, open)})`}>
            <ellipse rx={104} ry={126} fill="#fbfaf6" />
            <circle cx={lx} cy={6} r={50} fill="#5b3a1e" />
            <circle cx={lx} cy={6} r={29} fill="#0b0708" />
            <circle cx={lx + 18} cy={-14} r={13} fill="#fff" />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
};

const Receipt: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, CHILE - 0.05, LAND - 0.45);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `translateY(${(1 - a) * -24}px)` }}>
      <div style={{ background: "#ff3b3b", color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 54, padding: "12px 30px", borderRadius: 16, border: "5px solid #000" }}>TRUE STORY · CHILE 2025</div>
    </div>
  );
};

const Heart: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, NOPE + 0.05, DUR - 0.12);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${1 + 0.05 * Math.sin(t * 14)})` }}>
      <div style={{ background: "#fff", color: "#111", fontFamily: SANS, fontWeight: 800, fontSize: 54, padding: "12px 30px", borderRadius: 16, border: "5px solid #000" }}>
        <span style={{ color: "#ff2d55" }}>♥</span> IF YOU'D PADDLE TOO
      </div>
    </div>
  );
};

export const GulpOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {t >= SLAM && t < TORCH && <AbsoluteFill style={{ background: "#000" }} />}
    <Eyes t={t} />
    <Receipt t={t} />
    <Heart t={t} />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1270} accent="#ffd23f" />
    <CutFlash t={t} cuts={[...CUTS, TORCH]} amt={0.25} />
  </AbsoluteFill>
);
