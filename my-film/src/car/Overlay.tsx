import { AbsoluteFill } from "remotion";
import { SANS, clamp01 } from "../kit";
import { fade } from "../kit/hud";
import { spring01 } from "../kit/motion";
import { NextUp, Tag, Vote } from "../kit/quiz";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { ASK, BELT, CLICK, CUTS, DOOR, DUR, GO, LAST, MIN, PIN, POP, REAL, TON, VO, WINDOW, WINS, left } from "./timeline";

const Clock: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, MIN, REAL, 0.12);
  if (o <= 0) return null;
  const n = left(Math.min(t, POP));
  const safe = t >= POP;
  const c = safe ? "#7dff9a" : n < 25 ? "#ff4b33" : "#ffd23f";
  return (
    <div style={{ position: "absolute", top: 232, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, background: "rgba(8,14,22,0.88)", border: `8px solid ${c}`, borderRadius: 26, padding: "8px 36px", transform: `scale(${0.7 + 0.3 * spring01(t - MIN, 2.6, 0.5) + 0.12 * (safe ? 1 - spring01(t - POP, 3, 0.4) : 0)})` }}>
        <svg width={92} height={92} viewBox="-50 -50 100 100"><circle r={42} fill="none" stroke="#ffffff33" strokeWidth={12} /><circle r={42} fill="none" stroke={c} strokeWidth={12} strokeDasharray={264} strokeDashoffset={264 * (1 - clamp01(n / 60))} transform="rotate(-90)" /></svg>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: safe ? 104 : 126, lineHeight: 1.05, color: c, fontVariantNumeric: "tabular-nums", minWidth: 180, textAlign: "center" }}>{safe ? "OUT!" : `${n}s`}</div>
      </div>
    </div>
  );
};
export const CarOverlay: React.FC<{ t: number }> = ({ t }) => {
  const n = Math.min(100, Math.round(((t - REAL) / (WINS - REAL - 0.3)) * 100));
  return (
    <AbsoluteFill>
      <Vote t={t} from={ASK} to={DOOR} a="DOOR" b="WINDOW" />
      <Tag t={t} from={PIN + 0.02} to={TON} text="WON'T OPEN" color="#ff5a3c" size={120} bad />
      <BigStat t={t} from={TON} to={MIN} label="WATER ON THE DOOR" value="250 kg" color="#ff5a3c" top={245} size={170} />
      <Clock t={t} />
      <Tag t={t} from={BELT + 0.02} to={WINDOW} text={t < CLICK ? "1. BELT" : "1. BELT ✓"} color={t < CLICK ? "#fff" : "#7dff9a"} top={420} size={92} />
      <Tag t={t} from={WINDOW} to={GO} text="2. WINDOW" color="#fff" top={420} size={92} />
      <Tag t={t} from={GO} to={POP + 0.5} text="3. OUT" color="#fff" top={420} size={92} />
      <BigStat t={t} from={REAL + 0.05} to={LAST} label="CARS SUNK FOR SCIENCE" value={t < WINS ? `${Math.max(1, n)}${n >= 100 ? "+" : ""}` : "WINDOW WINS"} color={t < WINS ? "#ffd23f" : "#7dff9a"} top={250} size={t < WINS ? 190 : 128} />
      <NextUp t={t} from={LAST + 0.1} to={DUR} text="a bear charges you" />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1400} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.14} />
    </AbsoluteFill>
  );
};
