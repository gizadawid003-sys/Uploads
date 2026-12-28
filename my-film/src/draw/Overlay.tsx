import { AbsoluteFill } from "remotion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CUTS, DOG, LAND, SNAP, VO } from "./timeline";
export const DrawOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Tag t={t} from={SNAP} to={SNAP + 0.42} text="SNAP!" color="#ffd23f" size={150} top={215} />
    <VoCaptions t={Math.max(t, 0.08)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS.filter((c) => c < DOG)} amt={0.06} />
    <CutFlash t={t} cuts={[LAND]} amt={0.4} />
  </AbsoluteFill>
);
