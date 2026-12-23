import { AbsoluteFill } from "remotion";
import { clamp01, smooth } from "../kit";
import { fade, pill } from "../kit/hud";
import { ring, spring01 } from "../kit/motion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CUTS, DUR, FOLLOW, FREE, HIM, OOH, VO, WAIT, Y1, Y2, Y3 } from "./timeline";

/** the score. The other side gets its real name at the end */
const Score: React.FC<{ t: number }> = ({ t }) => {
  const hits = [0.05, Y1 + 0.1, Y2 + 0.1, Y3 + 0.05];
  const n = hits.filter((x) => t >= x).length;
  const last = Math.max(-9, ...hits.filter((x) => t >= x));
  const o = Math.max(fade(t, -1, FOLLOW + 0.1, 0.15), t > HIM ? smooth(clamp01((t - HIM - 0.35) / 0.1)) * fade(t, -1, OOH, 0.12) : 0);
  if (o <= 0) return null;
  const rev = t > HIM;
  const flip = rev ? spring01(t - HIM - 0.6, 3, 0.45) : 0;
  const box: React.CSSProperties = { display: "flex", alignItems: "center", gap: 22, fontSize: 92, padding: "8px 34px 12px", lineHeight: 1.08 };
  return (
    <div style={{ position: "absolute", top: 236, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18, opacity: o }}>
      <div style={{ ...pill("#ff8a1f", "#fff"), ...box, WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>PIP <span>0</span></div>
      <div style={{ ...pill(flip > 0.3 ? "#ff8a1f" : "#fff", flip > 0.3 ? "#fff" : "#14141c"), ...box, ...(flip > 0.3 ? { WebkitTextStroke: "8px #000", paintOrder: "stroke fill" as const } : {}), transform: `scale(${1 + 0.2 * ring(t - last, 4, 6) + (flip > 0 ? 0.18 * ring(t - HIM - 0.6, 3, 5) : 0)})` }}>{flip > 0.3 ? "PIP" : "ROPE"} <span style={{ color: flip > 0.3 ? "#fff" : "#e5261f" }}>{n}</span></div>
    </div>
  );
};
export const RopeOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Score t={t} />
    <Tag t={t} from={WAIT + 0.75} to={WAIT + 1.35} text="AGAIN?!" color="#ffd23f" size={130} />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.1} />
  </AbsoluteFill>
);
void DUR; void FREE;
