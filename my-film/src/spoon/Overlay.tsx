import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth, win } from "../kit";
import { BigStat, CutFlash, HookTitle, VoCaptions, wordAt } from "../kit/v2";
import { COMBINED, CUTS, DUR, EXPL, S_BET, S_DINO, S_DOUBLE, S_LIFT, S_OUT, S_SINK, S_SLICE, S_WEIGH, S_WRONG, VO, WRONG } from "./timeline";

const WEIGHS = wordAt(VO, "weigh", /^weighs/);
const THOUSANDS = wordAt(VO, "dino", /Thousands/);

/** red rubber stamp on "They're wrong" */
const Stamp: React.FC<{ t: number }> = ({ t }) => {
  if (t < WRONG - 0.05 || t >= S_OUT) return null;
  const k = clamp01((t - WRONG + 0.05) / 0.12);
  const sc = 1.8 - 0.8 * smooth(k);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 600, transform: `rotate(-12deg) scale(${sc})`, opacity: k, border: "14px solid #e0262f", borderRadius: 24, padding: "6px 40px", color: "#e0262f", fontFamily: SANS, fontWeight: 900, fontSize: 200, letterSpacing: 8, background: "rgba(255,255,255,0.12)", textShadow: "0 0 2px #fff" }}>WRONG</div>
    </AbsoluteFill>
  );
};

/** desaturate + darken the frozen frame */
const Freeze: React.FC<{ t: number }> = ({ t }) => (t >= WRONG - 0.05 && t < S_OUT ? <AbsoluteFill style={{ background: "rgba(40,0,0,0.25)", backdropFilter: "grayscale(0.8)" }} /> : null);

/** the blast: white-out, then orange */
const Blast: React.FC<{ t: number }> = ({ t }) => {
  const a = t - EXPL;
  if (a < -0.05 || t >= S_DINO + 0.3) return null;
  const white = a < 0.25 ? 1 : Math.max(0, 1 - (a - 0.25) / 0.5);
  return <AbsoluteFill style={{ background: a < 0.25 ? "#ffffff" : `rgba(255,${Math.round(240 - 80 * clamp01((a - 0.25) / 0.4))},200,${white})` }} />;
};

/** name tags on the seesaw */
const Tag: React.FC<{ t: number; from: number; to: number; x: number; y: number; text: string; color: string }> = ({ t, from, to, x, y, text, color }) => {
  if (t < from || t >= to) return null;
  const a = smooth(clamp01((t - from) / 0.15)) * (1 - smooth(clamp01((t - to + 0.15) / 0.15)));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, 0) scale(${0.8 + 0.2 * a})`, opacity: a, background: color, color: "#111", fontFamily: SANS, fontWeight: 900, fontSize: 46, padding: "8px 22px", borderRadius: 14, border: "5px solid #000", whiteSpace: "nowrap" }}>{text}</div>
  );
};

export const SpoonOverlay: React.FC<{ t: number }> = ({ t }) => {
  const depth = Math.round(6371 * smooth(win(t, S_SINK + 0.2, S_WRONG - 0.3)));
  return (
    <AbsoluteFill>
      <HookTitle t={t} text="What if you had a teaspoon of neutron star?" to={S_WEIGH + 0.25} top={200} />
      <BigStat t={t} from={WEIGHS - 0.1} to={COMBINED - 0.05} label="ONE TEASPOON WEIGHS" value="2 BILLION" color="#9fd4ff" />
      <BigStat t={t} from={COMBINED - 0.05} to={S_BET} label="THAT'S HEAVIER THAN" value="4× ALL HUMANS" color="#ffd23f" size={118} />
      <BigStat t={t} from={S_LIFT + 0.5} to={S_SLICE} label="LIFTED" value="0 mm" color="#ffffff" />
      <BigStat t={t} from={S_SINK + 0.15} to={S_WRONG} label="DEPTH" value={`${depth.toLocaleString("en-GB")} km`} color="#ffd23f" />
      <BigStat t={t} from={THOUSANDS - 0.1} to={S_DOUBLE} label="BIGGER THAN THE DINO ASTEROID" value="×1,000s" color="#ff8a3a" />
      <Tag t={t} from={S_WEIGH + 0.4} to={S_BET} x={300} y={1010} text="EVERY HUMAN" color="#ffd23f" />
      <Tag t={t} from={S_WEIGH + 0.4} to={S_BET} x={860} y={1110} text="1 TEASPOON" color="#9fd4ff" />
      <Freeze t={t} />
      <Stamp t={t} />
      <Blast t={t} />
      <VoCaptions t={t} vo={VO} top={1250} accent="#9fd4ff" hide={(x) => x >= WRONG - 0.05 && x < S_OUT} />
      <CutFlash t={t} cuts={CUTS.filter((c) => Math.abs(c - EXPL) > 0.2 && Math.abs(c - S_DINO) > 0.1)} amt={0.25} />
    </AbsoluteFill>
  );
};
export { DUR };
