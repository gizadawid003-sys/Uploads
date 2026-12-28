import { AbsoluteFill } from "remotion";
import { SANS } from "../kit";
import { fade } from "../kit/hud";
import { ring } from "../kit/motion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { BACK, CLICK, CUTS, DARK, DOES, DUR, IDEA, JOKES, LEM, LIFE, TURN, UP, VO, WORSE } from "./timeline";

/** who is living this life right now */
const Bar: React.FC<{ t: number }> = ({ t }) => {
  const steps: [number, number][] = [[LIFE, 72], [JOKES, 55], [LEM, 34], [WORSE, 12]];
  const cur = [...steps].reverse().find((s) => t >= s[0]);
  if (!cur || t > IDEA) return null;
  const i = steps.indexOf(cur);
  const prev = i ? steps[i - 1][1] : 100;
  const v = prev + (cur[1] - prev) * Math.min(1, Math.max(0, (t - cur[0] - 0.15) / 0.45));
  return (
    <div style={{ position: "absolute", top: 250, left: 110, right: 110, opacity: fade(t, LIFE, IDEA, 0.12), transform: `scale(${1 + 0.05 * ring(t - cur[0] - 0.15, 4, 6)})` }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SANS, fontWeight: 800, fontSize: 74, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", marginBottom: 10 }}><span style={{ color: "#ff8a1f" }}>YOU</span><span style={{ color: "#b9a6ff" }}>IT</span></div>
      <div style={{ height: 62, borderRadius: 31, border: "7px solid #000", background: "#6a4fe0", overflow: "hidden" }}><div style={{ width: `${v}%`, height: "100%", background: "#ff8a1f", borderRight: "7px solid #000" }} /></div>
    </div>
  );
};
export const ShadeOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Tag t={t} from={TURN + 0.12} to={BACK} text="..." color="#fff" size={170} />
    <Tag t={t} from={BACK + 0.2} to={UP} text="it's looking at you" color="#ffd23f" size={86} />
    <Bar t={t} />
    <Tag t={t} from={IDEA + 0.2} to={CLICK} text="LIGHTS OFF" color="#7dff9a" size={118} />
    <Tag t={t} from={DOES + 0.05} to={DUR + 1} text="check yours." color="#fff" size={104} />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.1} />
    <AbsoluteFill style={{ background: "#0b0818", opacity: t >= CLICK && t < DARK ? Math.max(0, 1 - (t - CLICK) / 0.25) : 0 }} />
  </AbsoluteFill>
);
