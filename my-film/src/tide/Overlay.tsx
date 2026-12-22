import { AbsoluteFill } from "remotion";
import { NextUp, Tag } from "../kit/quiz";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { CANT, CLASS, COMING, CUTS, DUR, FAST, FIRST, LAST, REAL, SAVED, SLAP, STAY, UP, VO } from "./timeline";

export const TideOverlay: React.FC<{ t: number }> = ({ t }) => {
  const n = Math.min(100, Math.round(((t - SAVED) / (LAST - SAVED - 0.45)) * 100));
  return (
    <AbsoluteFill>
      <Tag t={t} from={COMING + 0.25} to={FAST} text="BEHIND YOU" color="#ff5a3c" size={120} />
      <BigStat t={t} from={FAST + 0.05} to={UP} label="THE WAVE" value="30 mph" color={t < CANT ? "#fff" : "#ff5a3c"} top={245} size={190} />
      <Tag t={t} from={UP + 0.02} to={UP + 0.75} text="AWAY" color="#ff5a3c" size={130} bad />
      <Tag t={t} from={UP + 0.78} to={STAY} text="UP ↑" color="#7dff9a" size={170} />
      <BigStat t={t} from={STAY} to={REAL} label={t < FIRST + 0.9 ? "THAT WAS" : "HERE COMES"} value={t < FIRST + 0.9 ? "WAVE 1" : "WAVE 2"} color={t < FIRST + 0.9 ? "#fff" : "#ff5a3c"} top={245} size={170} />
      <BigStat t={t} from={REAL + 0.1} to={CLASS} label="THAILAND, 26 DECEMBER 2004" value="TILLY SMITH, 10" color="#ffd23f" top={250} size={112} />
      <BigStat t={t} from={SAVED + 0.02} to={LAST} label="PEOPLE SAVED" value={`${n >= 100 ? "about " : ""}${Math.max(1, n)}`} color="#7dff9a" top={245} size={n >= 100 ? 150 : 190} />
      <NextUp t={t} from={SLAP + 0.1} to={DUR} text="your pan's on fire" />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1380} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.14} />
    </AbsoluteFill>
  );
};
