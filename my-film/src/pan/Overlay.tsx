import { AbsoluteFill } from "remotion";
import { pill } from "../kit/hud";
import { spring01 } from "../kit/motion";
import { Tag, Vote } from "../kit/quiz";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { AGAIN, ASK, BIG, BOOM, CALL, CUPS, CUTS, DUR, GOT, HEAT, LAST, LEAVE, NO, OIL, OUT, PEEK, SLIDE, STEAM, VO } from "./timeline";

export const PanOverlay: React.FC<{ t: number }> = ({ t }) => {
  const n = Math.round(1700 * Math.min(1, Math.max(0, (t - CUPS) / 0.95)) ** 0.8);
  const end = VO.lines[VO.lines.length - 1].end;
  const q = spring01(t - end - 0.05, 2.4, 0.6);
  return (
    <AbsoluteFill>
      <Vote t={t} from={ASK} to={GOT} a="WATER" b="LID" />
      <BigStat t={t} from={STEAM + 0.05} to={OIL} label={t < CUPS ? "WATER IN" : "STEAM OUT"} value={t < CUPS ? "1 cup" : `${Math.max(1, n).toLocaleString("en-GB")} cups`} color={t < CUPS ? "#7fd4ff" : "#ff5a3c"} top={245} size={170} />
      <Tag t={t} from={OUT + 0.55} to={NO} text="NOT THIS" color="#ff5a3c" size={120} bad />
      <Tag t={t} from={NO + 0.02} to={HEAT} text="LEAVE IT PUT" color="#fff" size={104} />
      <Tag t={t} from={HEAT} to={SLIDE} text="1. HEAT OFF" color="#ffd23f" size={118} />
      <Tag t={t} from={SLIDE} to={LEAVE} text="2. LID ON" color="#7dff9a" size={118} />
      <Tag t={t} from={LEAVE + 0.1} to={PEEK - 0.25} text="3. WAIT" color="#fff" size={118} />
      <Tag t={t} from={PEEK - 0.25} to={AGAIN} text="LEMON. NO." color="#ff5a3c" size={118} />
      <Tag t={t} from={BIG + 0.05} to={CALL} text="GET OUT" color="#ff5a3c" size={140} />
      <Tag t={t} from={CALL} to={LAST} text="999 · 112 · 911" color="#fff" size={104} />
      {t > end + 0.05 && t < DUR && (
        <div style={{ position: "absolute", top: 262, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `translateY(${(1 - q) * -90}px)`, opacity: Math.min(1, q * 1.6) }}>
          <div style={{ ...pill("#fff", "#111"), fontSize: 46, padding: "12px 30px" }}>be honest: water or lid?</div>
        </div>
      )}
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.14} />
      <AbsoluteFill style={{ background: "#fff2d8", opacity: 0.7 * Math.max(0, t >= BOOM ? 1 - (t - BOOM) / 0.12 : 0) }} />
    </AbsoluteFill>
  );
};
