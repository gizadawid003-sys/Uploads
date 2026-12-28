import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, LikePrompt, VoCaptions } from "../kit/v2";
import { ALARM, CUTS, DANGER, DAYS, DUR, REWIND, S_H24, S_H48, S_SLEPT, VO, YEAR, hoursAt } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";
const BIG: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" };
const fade = (t: number, a: number, b: number, f = 0.18) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));
const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: SANS, fontWeight: 900, padding: "10px 26px", borderRadius: 16, border: "5px solid #000" });

/** the one HUD: hours awake. Big in the hook (it IS the hook), then a small pill. */
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const { label, h } = hoursAt(t);
  const shrink = smooth(clamp01((t - REWIND - 0.5) / 0.35));
  const top = 250 - 140 * shrink;
  const size = 170 - 110 * shrink;
  const col = label === "ASLEEP" ? "#7fe0ff" : h >= 72 ? "#ff3b3b" : h >= 24 ? "#ffd23f" : "#ffffff";
  const flash = t >= YEAR && t < S_SLEPT && h === 264 ? 1 + 0.06 * Math.sin(t * 30) : 1;
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center" }}>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 52 - 22 * shrink, letterSpacing: 6, color: "#fff", textShadow: STROKE }}>{label === "ASLEEP" ? "💤 ASLEEP" : t < REWIND ? "DAY 11 · NO SLEEP" : "HOURS AWAKE"}</div>
      <div style={{ ...BIG, fontSize: size, color: col, lineHeight: 1, transform: `scale(${flash})`, WebkitTextStroke: `${8 - 4 * shrink}px #000` }}>
        {h}
        <span style={{ fontSize: size * 0.4 }}> HRS</span>
      </div>
    </div>
  );
};

const Ask: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_H24 + 0.35, S_H48 - 0.05);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 420, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${1 + 0.04 * Math.sin(t * 10)})` }}>
      <div style={{ ...pill("#fff", "#111"), fontSize: 50 }}>LONGEST YOU'VE STAYED AWAKE? 👇</div>
    </div>
  );
};

const Story: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, YEAR - 0.15, S_SLEPT - 0.05);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 420, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: a }}>
      <div style={{ ...pill("#ff3b3b", "#fff"), fontSize: 46 }}>REAL STORY · 1964</div>
      <div style={{ ...BIG, fontSize: 78, color: "#fff", textAlign: "center", lineHeight: 1.05 }}>
        17 YEARS OLD
        <br />
        <span style={{ color: smooth(clamp01((t - DAYS) / 0.2)) > 0.5 ? "#ffd23f" : "#fff" }}>11 DAYS AWAKE</span>
      </div>
    </div>
  );
};

export const SleepOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {t < ALARM && <Counter t={t} />}
    <Ask t={t} />
    <Story t={t} />
    <BigStat t={t} from={DANGER - 0.25} to={ALARM} label="GUINNESS BANNED THE RECORD" value="TOO RISKY ⚠️" color="#ffd23f" top={420} size={130} />
    <LikePrompt t={t} from={ALARM + 0.05} to={DUR} text={"♥ IF YOU'RE WATCHING\nTHIS AT 3AM"} x0={540} y0={1700} top={300} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.2} />
  </AbsoluteFill>
);

