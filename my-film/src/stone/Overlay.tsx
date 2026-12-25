import { AbsoluteFill } from "remotion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { clamp01 } from "../kit";
import { BONG, CAKE, JUMP, LAST, SEE, SNAP, VO, Y1, Y3, Y5 } from "./timeline";
export const StoneOverlay: React.FC<{ t: number }> = ({ t }) => {
  const e = clamp01((t - JUMP - 0.05) / 0.16), shut = t >= JUMP - 0.05 && e < 1 ? 1 - e * e : 0;
  return (
    <AbsoluteFill>
      {([[Y1, Y3, "YEAR 1"], [Y3, Y5, "YEAR 3"], [Y5, CAKE, "YEAR 5"], [LAST, SNAP, "YEAR 9"], [JUMP + 0.16, SEE, "YEAR 18"]] as const).map(([a, b, x]) => <Tag key={x} t={t} from={a + 0.02} to={b} text={x} color="#ffd23f" size={130} top={225} />)}
      <VoCaptions t={Math.max(t, 0.08)} vo={VO} top={1390} accent="#ffd23f" />
      <CutFlash t={t} cuts={[BONG]} amt={0.45} />
      {/* his eyelids: to him it was one blink */}
      {shut > 0 && [0, 1].map((i) => <div key={i} style={{ position: "absolute", left: -900, right: -900, height: 1700, background: "#7a3208", borderBottom: i ? undefined : "26px solid #2a0f04", borderTop: i ? "26px solid #2a0f04" : undefined, borderRadius: "50%", [i ? "bottom" : "top"]: -1700 + (1920 / 2 + 130) * shut } as React.CSSProperties} />)}
    </AbsoluteFill>
  );
};
