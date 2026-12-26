import { AbsoluteFill } from "remotion";
import { HookTitle, VoCaptions } from "../kit/v2";
import { VO } from "./timeline";
/* the whole premise is readable on frame 0; captions take over after it */
const REST = { ...VO, lines: VO.lines.filter((l) => l.id !== "hook") };
export const TallOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <HookTitle t={t} text="Every time Pip helps someone, he shrinks." to={2.35} top={215} />
    <VoCaptions t={t} vo={REST} top={1390} accent="#ffd23f" />
  </AbsoluteFill>
);
