import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, LikePrompt, VoCaptions } from "../kit/v2";
import { CUTS, DIED, DUR, EIGHTY, S_CLAP, S_DIST, S_GLIDE, S_GUESS, S_LAND, S_LEM, S_NO, S_RAT, S_RATIO, S_REAL, SEVENTEEN, DOWN, SURVIVED, TWENTY, VO, altFt } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";
const BIG: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" };
const fade = (t: number, a: number, b: number, f = 0.18) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));
const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: SANS, fontWeight: 900, padding: "10px 26px", borderRadius: 16, border: "5px solid #000" });

/** one compact line on frame 0 */
const HookTag: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, 0, S_GUESS, 0.12);
  if (a <= 0) return null;
  const blink = t < DIED + 1.2 && Math.sin(t * 9) < -0.2 ? 0.55 : 1;
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a * blink }}>
      <div style={{ ...pill("#000", "#ff3b3b"), fontSize: 58, border: "4px solid #ff3b3b" }}>0 ENGINES · 35,000 ft</div>
    </div>
  );
};

/** a live altimeter once the engines are gone */
const Alt: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_GUESS, S_REAL, 0.15) * (t >= S_RATIO && t < S_RAT ? 0 : 1) * (t >= S_DIST ? 0 : 1);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ background: "rgba(0,0,0,0.6)", borderRadius: 14, padding: "6px 22px", fontFamily: SANS, fontWeight: 900, fontSize: 44, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
        ALT <span style={{ color: "#7fe0ff" }}>{Math.round(altFt(t) / 10) * 10 < 0 ? 0 : (Math.round(altFt(t) / 10) * 10).toLocaleString("en-GB")} ft</span> · ENGINES <span style={{ color: "#ff3b3b" }}>0</span>
      </div>
    </div>
  );
};

const Guess: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_GUESS + 0.5, S_NO + 0.05);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${1 + 0.04 * Math.sin(t * 10)})` }}>
      <div style={{ ...pill("#fff", "#111"), fontSize: 56 }}>HOW FAR? GUESS IN KM 👇</div>
    </div>
  );
};

/** 1 down = 17 forward */
const Ratio: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, DOWN - 0.15, S_RAT);
  if (a <= 0) return null;
  const f = smooth(clamp01((t - SEVENTEEN + 0.1) / 0.2));
  return (
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 30, opacity: a }}>
      <div style={{ ...BIG, fontSize: 120, color: "#ff4b4b" }}>1 km ↓</div>
      <div style={{ ...BIG, fontSize: 120, color: "#ffd23f", opacity: f, transform: `scale(${0.7 + 0.3 * f})` }}>17 km →</div>
    </div>
  );
};

const Range: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_DIST + 0.1, S_REAL);
  if (a <= 0) return null;
  const km = 180 * smooth(clamp01((t - S_DIST - 0.2) / (EIGHTY + 0.25 - S_DIST - 0.2)));
  const done = t >= EIGHTY + 0.25;
  return (
    <div style={{ position: "absolute", top: 240, left: 0, right: 0, textAlign: "center", opacity: a }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 42, letterSpacing: 5, color: "#fff", textShadow: STROKE }}>HOW FAR YOU CAN GLIDE</div>
      <div style={{ ...BIG, fontSize: 160, color: done ? "#39f0ff" : "#fff", transform: `scale(${done ? 1 + 0.15 * Math.max(0, 1 - (t - EIGHTY - 0.25) / 0.3) : 1})` }}>{Math.round(km)} km</div>
    </div>
  );
};

const Story: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_REAL + 0.15, S_GLIDE + 0.1);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 260, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: a }}>
      <div style={{ ...pill("#ff3b3b", "#fff"), fontSize: 46 }}>REAL STORY · AUG 2001</div>
      <div style={{ ...BIG, fontSize: 82, color: "#fff", textAlign: "center", lineHeight: 1.05 }}>
        OUT OF FUEL
        <br />
        OVER THE ATLANTIC
      </div>
    </div>
  );
};

export const GlideOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <HookTag t={t} />
    <Alt t={t} />
    <Guess t={t} />
    <Ratio t={t} />
    <Range t={t} />
    <Story t={t} />
    <BigStat t={t} from={TWENTY - 0.1} to={SURVIVED - 0.05} label="BOTH ENGINES OUT · GLIDED" value="120 km" color="#ffd23f" top={270} size={150} />
    <BigStat t={t} from={SURVIVED - 0.05} to={S_LAND + 0.3} label="ALL 306 ON BOARD" value="SURVIVED ✓" color="#3dff7a" top={270} size={130} />
    <LikePrompt t={t} from={S_CLAP + 0.35} to={DUR} text={"♥ IF YOU CLAP\nON LANDING"} x0={330} y0={1700} top={190} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#7fe0ff" />
    <CutFlash t={t} cuts={CUTS} amt={0.2} />
  </AbsoluteFill>
);
export { S_LEM };
