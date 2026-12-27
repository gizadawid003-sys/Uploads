import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { VoCaptions } from "../kit/v2";
import { MON, VO } from "./timeline";
/* premise readable on frame 0; captions carry the rest. Nan speaks in pink. Lines that sit on the board already ("NO SHOES", "DEFROST"...) are not captioned twice */
const ONBOARD = new Set(["mon2", "tue2", "wed2", "someone"]);
const nan = new Set(["growup", "now", "where"]);
const HIS = { ...VO, lines: VO.lines.filter((l) => !ONBOARD.has(l.id) && !nan.has(l.id)) }, HERS = { ...VO, lines: VO.lines.filter((l) => nan.has(l.id)) };
export const ListOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {t < MON && <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: 1 - smooth(clamp01((t - 3.0) / 0.2)) }}><div style={{ background: "#fff", color: "#111", fontFamily: SANS, fontWeight: 800, fontSize: 62, lineHeight: 1.12, padding: "16px 32px", borderRadius: 20, boxShadow: "0 10px 30px rgba(0,0,0,0.35)", textAlign: "center" }}>My Nan&rsquo;s to-do list comes true</div></div>}
    <VoCaptions t={t} vo={HIS} top={1390} accent="#ffd23f" />
    <VoCaptions t={t} vo={HERS} top={1390} accent="#ff9ec4" />
  </AbsoluteFill>
);
