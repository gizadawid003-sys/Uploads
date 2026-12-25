import { AbsoluteFill } from "remotion";
import { SANS, clamp01 } from "../kit";
import { CutFlash, VoCaptions } from "../kit/v2";
import { DIVE, SKY, VO } from "./path";
import { FLOORS } from "./scene";
/** how many floors down he is, ticking over each time one breaks */
const Tag: React.FC<{ t: number }> = ({ t }) => { let n = 0; FLOORS.forEach((f) => { if (t >= f) n++; }); const a = t - FLOORS[n - 1], k = 1 + 0.45 * Math.exp(-a * 13), o = clamp01((SKY + 0.15 - t) / 0.15); return o <= 0 ? null : <div style={{ position: "absolute", top: 210, left: 0, right: 0, textAlign: "center", fontFamily: SANS, fontWeight: 900, fontSize: 74, color: "#ffd23f", WebkitTextStroke: "14px #1a1020", paintOrder: "stroke fill", opacity: o, transform: `scale(${k}) rotate(${(n % 2 ? -1 : 1) * 2.5}deg)`, letterSpacing: 1 }}>FLOOR −{n}</div>; };
export const FallOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Tag t={t} />
    <VoCaptions t={Math.max(t, 0.08)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={[DIVE]} amt={0.5} />
  </AbsoluteFill>
);
