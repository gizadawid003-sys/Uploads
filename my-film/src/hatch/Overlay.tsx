import { AbsoluteFill } from "remotion";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CUTS, HOUR, POP, VO } from "./timeline";
export const HatchOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <VoCaptions t={Math.max(t, 0.08)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS.filter((c) => c < HOUR && c !== POP)} amt={0.06} />
    <CutFlash t={t} cuts={[POP]} amt={0.55} />
  </AbsoluteFill>
);
