import { AbsoluteFill } from "remotion";
import { pill } from "../kit/hud";
import { spring01 } from "../kit/motion";
import { CutFlash, VoCaptions } from "../kit/v2";
import { clamp01, smooth } from "../kit";
import { CUTS, DUR, EVER, UMB, VO } from "./timeline";

const Day: React.FC<{ t: number; from: number; to: number; text: string; color: string }> = ({ t, from, to, text, color }) => {
  if (t < from || t >= to) return null;
  const s = from <= 0 ? 1 : 0.7 + 0.3 * spring01(t - from, 3.2, 0.5);
  return <div style={{ position: "absolute", top: 118, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: 1 - smooth(clamp01((t - to + 0.12) / 0.12)), transform: `scale(${s})` }}><div style={{ ...pill(color, "#14141c"), fontSize: 84, padding: "6px 40px 10px", borderRadius: 30, lineHeight: 1.08 }}>{text}</div></div>;
};
export const CloudOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Day t={t} from={-1} to={UMB} text="DAY 3" color="#ffffff" />
    <Day t={t} from={EVER + 0.3} to={DUR + 1} text="DAY 412" color="#ffd23f" />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#8fdcff" />
    <CutFlash t={t} cuts={CUTS} amt={0.06} />
  </AbsoluteFill>
);
