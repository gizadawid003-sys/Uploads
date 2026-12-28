import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { CutFlash, LikePrompt, VoCaptions } from "../kit/v2";
import { CUTS, DUR, HOLD, IN_AT, LIGHTS, LIVED, MOVIES, OUTCOLD, S_BOIL, S_END, S_LEM, S_MYTH, S_REAL, VO, secsAt } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";
const BIG: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" };
const fade = (t: number, a: number, b: number, f = 0.18) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));
const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: SANS, fontWeight: 900, padding: "10px 26px", borderRadius: 16, border: "5px solid #000" });

/** the one HUD: seconds without air. Big in the hook, then a small pill. */
const Counter: React.FC<{ t: number }> = ({ t }) => {
  if (t >= S_REAL - 0.05) return null;
  const n = secsAt(t);
  const shrink = smooth(clamp01((t - 2.0) / 0.4));
  const top = 250 - 140 * shrink;
  const size = 170 - 105 * shrink;
  const safe = t >= IN_AT;
  const col = safe ? "#3dff7a" : n >= 15 ? "#ff3b3b" : n >= 10 ? "#ffd23f" : "#ffffff";
  const label = safe ? "✅ BACK TO AIR" : n >= 15 ? "BLACKOUT · LIMIT ≈ 90" : "SECONDS WITHOUT AIR";
  const pulse = n >= 10 && !safe ? 1 + 0.05 * Math.abs(Math.sin(t * 9)) : 1;
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center" }}>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 50 - 20 * shrink, letterSpacing: 5, color: "#fff", textShadow: STROKE }}>{label}</div>
      <div style={{ ...BIG, fontSize: size, color: col, lineHeight: 1, transform: `scale(${pulse})`, WebkitTextStroke: `${8 - 4 * shrink}px #000` }}>
        {n}
        <span style={{ fontSize: size * 0.45 }}> s</span>
      </div>
    </div>
  );
};

const Myth: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, MOVIES - 0.15, S_MYTH + 2.15);
  if (a <= 0) return null;
  const pop = 1.4 - 0.4 * smooth(clamp01((t - MOVIES + 0.15) / 0.15));
  return (
    <div style={{ position: "absolute", top: 420, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ ...pill("#ff3b3b", "#fff"), fontSize: 64, transform: `rotate(-6deg) scale(${pop})` }}>EXPLODE? ❌ MYTH</div>
    </div>
  );
};

const Ask: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, HOLD - 0.1, S_BOIL);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 420, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${1 + 0.04 * Math.sin(t * 10)})` }}>
      <div style={{ ...pill("#fff", "#111"), fontSize: 52 }}>WOULD YOU HOLD IT? 👇</div>
    </div>
  );
};

/** blackout: an iris closes on "Lights out", reopens when Lemon arrives */
const Iris: React.FC<{ t: number }> = ({ t }) => {
  const close = smooth(clamp01((t - LIGHTS) / 0.45));
  const open = smooth(clamp01((t - S_LEM - 0.05) / 0.3));
  const k = close * (1 - open);
  if (k <= 0) return null;
  const r = 1400 * (1 - k);
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, rgba(0,0,0,0) ${r * 0.8}px, #000 ${r}px)` }} />;
};

const Story: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_REAL + 0.05, S_END - 0.05);
  if (a <= 0) return null;
  const line2 = smooth(clamp01((t - OUTCOLD) / 0.2));
  const line3 = smooth(clamp01((t - LIVED + 0.1) / 0.2));
  return (
    <div style={{ position: "absolute", top: 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: a }}>
      <div style={{ ...pill("#ff3b3b", "#fff"), fontSize: 46 }}>REAL STORY · NASA TEST</div>
      <div style={{ ...BIG, fontSize: 74, color: "#fff", textAlign: "center", lineHeight: 1.08 }}>
        SUIT LEAKED
        <br />
        <span style={{ opacity: line2, color: "#ffd23f" }}>OUT COLD IN 15 s</span>
        <br />
        <span style={{ opacity: line3, color: "#3dff7a" }}>HE LIVED ✅</span>
      </div>
    </div>
  );
};

export const VacOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Iris t={t} />
    <Counter t={t} />
    <Myth t={t} />
    <Ask t={t} />
    <Story t={t} />
    <LikePrompt t={t} from={S_END + 0.1} to={DUR} text={"♥ IF YOU THOUGHT\nYOU'D EXPLODE"} x0={540} y0={1700} top={300} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#7fe0ff" />
    <CutFlash t={t} cuts={CUTS} amt={0.2} />
  </AbsoluteFill>
);
