import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { fade, pill } from "../kit/hud";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { BITE, CUTS, JUMP, JUMPQ, PRAY, REAL, LIVED, SIX, SPLAT, STOP, VO, floorNo, mph } from "./timeline";
import { Tag } from "../kit/quiz";

/** the lift's own display: floors running out */
const Display: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, -1, REAL, 0.1);
  if (a <= 0) return null;
  const n = floorNo(t);
  const red = n < 12;
  return (
    <div style={{ position: "absolute", top: 232, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, background: "#0d0f14", border: "8px solid #d9a441", borderRadius: 22, padding: "10px 34px", boxShadow: "0 12px 34px rgba(0,0,0,0.5)" }}>
        <div style={{ width: 0, height: 0, borderLeft: "26px solid transparent", borderRight: "26px solid transparent", borderTop: `40px solid ${t < STOP ? "#ff3b30" : "#444a55"}`, transform: `translateY(${t < STOP ? 7 * Math.sin(t * 22) : 0}px)` }} />
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 132, lineHeight: 1, minWidth: 170, textAlign: "center", color: red ? "#ff3b30" : "#ffb02e", fontVariantNumeric: "tabular-nums", textShadow: `0 0 26px ${red ? "#ff3b30" : "#ff9a1e"}` }}>{n}</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 60, color: "#fff", minWidth: 250, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{mph(t)} mph</div>
      </div>
    </div>
  );
};
const Vote: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, JUMPQ, JUMP + 0.12, 0.1);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 455, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 30, opacity: a }}>
      {["JUMP", "LIE DOWN"].map((x, i) => (
        <div key={x} style={{ ...pill(["#ffd23f", "#4fd1ff"][i], "#111"), fontSize: 64, transform: `scale(${smooth(clamp01((t - JUMPQ - i * 0.16) / 0.14))}) rotate(${i ? 2 : -2}deg)` }}>{x}</div>
      ))}
    </div>
  );
};
export const LiftOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Display t={t} />
    <Vote t={t} />
    <BigStat t={t} from={SIX + 0.75} to={SIX + 1.62} label="" value="66 − 6 = 60" color="#ff5a4e" top={1215} size={120} />
    <BigStat t={t} from={REAL + 0.1} to={LIVED + 1.0} label="NEW YORK, 28 JULY 1945" value={t < LIVED - 0.12 ? "75 FLOORS" : "SHE LIVED"} color={t < LIVED - 0.12 ? "#ffd23f" : "#7dff9a"} top={262} size={140} />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1370} accent="#ffd23f" />
    <Tag t={t} from={PRAY + 0.05} to={BITE - 0.02} text="THE BRAKE" color="#ffd23f" top={470} size={112} />
    <CutFlash t={t} cuts={CUTS} amt={0.25} />
    <AbsoluteFill style={{ background: "#ffe9c0", opacity: 0.75 * Math.max(0, 1 - Math.abs(t - BITE) / 0.07) + 0.5 * Math.max(0, 1 - Math.abs(t - SPLAT) / 0.05) }} />
  </AbsoluteFill>
);
