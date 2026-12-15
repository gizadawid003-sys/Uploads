import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, HookTitle, VoCaptions, wordAt } from "../kit/v2";
import { CUTS, PIANO, S_CARRY, S_EACH, S_MATE, S_NOT, S_VANISH, S_WEIGH, S_YOU, VO } from "./timeline";

const X375 = wordAt(VO, "carry", /375/);
const FIFTY = wordAt(VO, "lift", /fifty/);
const MILLION = wordAt(VO, "farm", /million/);

const Tag: React.FC<{ t: number; from: number; to: number; x: number; y: number; text: string; color: string }> = ({ t, from, to, x, y, text, color }) => {
  if (t < from || t >= to) return null;
  const a = smooth(clamp01((t - from) / 0.15)) * (1 - smooth(clamp01((t - to + 0.15) / 0.15)));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, 0) scale(${0.8 + 0.2 * a})`, opacity: a, background: color, color: "#111", fontFamily: SANS, fontWeight: 900, fontSize: 44, padding: "8px 22px", borderRadius: 14, border: "5px solid #000", whiteSpace: "pre", textAlign: "center", lineHeight: 1.05 }}>{text}</div>
  );
};

/** comic scream burst for the hook */
const Burst: React.FC<{ t: number; from: number; to: number }> = ({ t, from, to }) => {
  if (t < from || t >= to) return null;
  const k = clamp01((t - from) / 0.12);
  const wob = Math.sin(t * 40) * 3;
  return (
    <div style={{ position: "absolute", left: 540, top: 470, transform: `rotate(${12 + wob}deg) scale(${0.6 + 0.4 * smooth(k)})`, opacity: 1 - smooth(clamp01((t - to + 0.15) / 0.15)) }}>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 120, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", letterSpacing: -2, textShadow: "0 8px 0 rgba(0,0,0,0.5)" }}>AAAH!</div>
    </div>
  );
};

export const AntsOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <HookTitle t={t} text="What if your 2.5 million ants came for you?" to={S_EACH + 0.3} top={200} />
    <BigStat t={t} from={S_EACH + 0.3} to={S_WEIGH} label="ANTS FOR EVERY HUMAN" value="2,500,000" color="#ffd23f" />
    <BigStat t={t} from={S_WEIGH + 0.15} to={S_MATE} label="ANTS ON EARTH" value="20 QUADRILLION" color="#ffd23f" size={100} />
    <Tag t={t} from={S_WEIGH + 0.5} to={S_MATE} x={330} y={560} text="ANTS" color="#ffd23f" />
    <Tag t={t} from={S_WEIGH + 0.5} to={S_MATE} x={790} y={760} text={"WILD BIRDS\n+ MAMMALS"} color="#9fd4ff" />
    <BigStat t={t} from={FIFTY - 0.1} to={S_CARRY} label="ITS OWN WEIGHT" value="50×" color="#ffd23f" />
    <BigStat t={t} from={X375 - 0.1} to={PIANO - 0.1} label="YOUR ANTS COULD CARRY" value="375 kg" color="#ffd23f" />
    <BigStat t={t} from={PIANO - 0.1} to={S_YOU} label="THAT'S A" value="GRAND PIANO" color="#ffffff" size={120} />
    <BigStat t={t} from={MILLION - 0.2} to={S_VANISH} label="ANTS STARTED FARMING" value="50 MILLION YRS AGO" color="#7fe08a" size={88} />
    <Burst t={t} from={0} to={S_EACH} />
    <Burst t={t} from={S_YOU} to={S_NOT} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.25} />
  </AbsoluteFill>
);
