import { AbsoluteFill } from "remotion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { ARRIVE, CUTS, HIDE, LIGHTS, NOPE, RUN, SIGN, VO } from "./timeline";
export const SantaOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {([[SIGN, LIGHTS, "YEAR 1"], [LIGHTS, RUN, "YEAR 2"], [RUN, NOPE, "YEAR 3"], [HIDE, ARRIVE, "YEAR 4"]] as const).map(([a, b, x]) => <Tag key={x} t={t} from={a + 0.04} to={b} text={x} color="#ffd23f" size={120} top={225} />)}
    <VoCaptions t={Math.max(t, 0.08)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS.filter((c) => c < HIDE)} amt={0.07} />
  </AbsoluteFill>
);
