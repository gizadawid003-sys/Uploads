import { AbsoluteFill } from "remotion";
import { SANS } from "../kit";
import { pill } from "../kit/hud";
import { ring } from "../kit/motion";
import { Tag } from "../kit/quiz";
import { Cloud } from "../kit/think";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { BEAR, CUTS, DEAD, DUR, HARD, HAT, HAT2, KEY, LEM, MORE, NIL, NIL2, NUM, OOPS, PHEW, PIG, POP, VO, YOU, ZERO, clockAt } from "./timeline";

const Timer: React.FC<{ t: number }> = ({ t }) => {
  if (t > PHEW) return null;
  const n = clockAt(t);
  const big = t >= NUM[0];
  const at = t >= ZERO ? ZERO : t >= NUM[2] ? NUM[2] : t >= NUM[1] ? NUM[1] : NUM[0];
  return <div style={{ position: "absolute", top: big ? 235 : 215, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${big ? 1 + 0.25 * ring(t - at, 3, 5) : 1})` }}><div style={{ ...pill(n <= 10 ? "#ff3b28" : "#14141c", "#fff"), fontSize: big ? 230 : 84, padding: big ? "0px 60px 14px" : "2px 30px 8px", borderRadius: 30, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{big ? n : `0:${String(n).padStart(2, "0")}`}</div></div>;
};
export const ThinkOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Cloud t={t + 0.5} from={0} to={HAT + 0.5 - 0.02} x={500} y={505} w={760} h={250} tail={[330, 860]} size={84}>why is everyone looking at me</Cloud>
    <Cloud t={t} from={HAT + 0.04} to={HAT2} x={480} y={500} w={700} h={230} tail={[330, 830]} size={84}>don't think about the hat</Cloud>
    <Cloud t={t} from={HAT2} to={PIG - 0.02} x={520} y={500} w={840} h={270} tail={[330, 830]} size={150} color="#e5261f">THE HAT</Cloud>
    <Cloud t={t} from={DEAD} to={LEM - 0.02} x={500} y={470} w={860} h={260} tail={[60, 900]} size={128} color="#e5261f">dead pigeon</Cloud>
    <Cloud t={t} from={NIL + 0.1} to={NIL2} x={420} y={500} w={560} h={210} tail={[330, 860]} size={92}>nothing</Cloud>
    <Cloud t={t} from={NIL2} to={KEY} x={460} y={500} w={660} h={220} tail={[330, 860]} size={112}>nothing.</Cloud>
    <Cloud t={t} from={KEY} to={HARD - 0.02} x={540} y={490} w={900} h={280} tail={[330, 860]} size={104} color="#e5261f">MY KEY IS UNDER THE MAT</Cloud>
    <Cloud t={t} from={HARD + 0.1} to={BEAR} x={300} y={400} w={480} h={180} tail={[430, 800]} size={70} rot={-5}>the smell is me</Cloud>
    <Cloud t={t} from={HARD + 0.45} to={BEAR} x={770} y={490} w={500} h={190} tail={[640, 820]} size={70} rot={4}>my PIN is 1234</Cloud>
    <Cloud t={t} from={HARD + 0.8} to={BEAR} x={300} y={640} w={440} h={170} tail={[420, 850]} size={66} rot={3}>who waved?</Cloud>
    <Cloud t={t} from={HARD + 1.1} to={BEAR} x={790} y={715} w={400} h={160} tail={[660, 880]} size={78} rot={-4} color="#e5261f">HAT</Cloud>
    <Cloud t={t} from={BEAR + 0.35} to={POP} x={480} y={520} w={640} h={220} tail={[340, 870]} size={92}>not a bear</Cloud>
    <BigStat t={t} from={MORE} to={CUTS[6]} label="THE THOUGHT CAME BACK" value="every minute" color="#ffd23f" top={330} size={128} />
    <Timer t={t} />
    <Tag t={t} from={OOPS + 0.3} to={CUTS[8]} text="he SAID that one" color="#ff5a3c" size={104} top={300} />
    {t >= YOU + 0.1 && <Cloud t={t} from={YOU + 0.1} to={DUR + 1} x={540} y={490} w={900} h={260} tail={[540, 1000]} size={88}><span>your first thought: <span style={{ color: "#e5261f", opacity: Math.floor(t * 3) % 2 ? 1 : 0.15 }}>_</span></span></Cloud>}
    <div style={{ fontFamily: SANS }} />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.1} />
  </AbsoluteFill>
);
