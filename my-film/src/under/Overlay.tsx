import { AbsoluteFill } from "remotion";
import { MONO, clamp01 } from "../kit";
import { fade } from "../kit/hud";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CAMERA, COLD, CUTS, NEVER, NG, SNAP, TAPEON, VO } from "./timeline";

const Rec: React.FC<{ t: number }> = ({ t }) => {
  if (t < CAMERA || t >= COLD) return null;
  const a = t - TAPEON, live = t >= TAPEON;
  const sec = 7 + a, n = t < NEVER ? -1 : Math.min(2, Math.floor((t - NEVER) / NG));
  const clock = live ? (n < 0 ? `3:12:${String(Math.floor(sec)).padStart(2, "0")} AM` : ["3:12:19 AM", "3:12:22 AM", "3:12:17 AM"][n]) : "11:58:04 PM";
  const st: React.CSSProperties = { position: "absolute", fontFamily: MONO, fontWeight: 800, color: "white", textShadow: "0 0 12px rgba(0,0,0,.8), 3px 3px 0 rgba(0,0,0,.65)" };
  const c = "8px solid rgba(255,255,255,.85)";
  const glitch = n >= 0 ? clamp01(1 - (t - NEVER - n * NG) / 0.12) : clamp01(1 - a / 0.14) * (live ? 1 : 0);
  return (
    <AbsoluteFill>
      {live && <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,20,10,0.16) 0px, rgba(0,20,10,0.16) 3px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 7px)" }} />}
      {live && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 48%, rgba(0,14,8,.62) 100%)" }} />}
      {live && <div style={{ position: "absolute", left: 0, right: 0, top: ((t * 460) % 2300) - 200, height: 150, background: "linear-gradient(180deg, rgba(200,255,220,0), rgba(200,255,220,.07), rgba(200,255,220,0))" }} />}
      {glitch > 0 && [0, 1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", left: -20, right: -20, top: 200 + ((i * 431 + Math.floor(t * 40) * 173) % 1300), height: 24 + i * 22, background: "rgba(210,255,225,.22)", opacity: glitch }} />)}
      <div style={{ position: "absolute", left: 60, top: 190, width: 90, height: 90, borderLeft: c, borderTop: c }} />
      <div style={{ position: "absolute", right: 60, top: 190, width: 90, height: 90, borderRight: c, borderTop: c }} />
      <div style={{ ...st, left: 100, top: 232, fontSize: 54, display: "flex", alignItems: "center", gap: 18 }}><span style={{ width: 38, height: 38, borderRadius: 19, background: "#ff2b2b", opacity: Math.floor(t * 2) % 2 ? 1 : 0.25, boxShadow: "0 0 22px #ff2b2b" }} />REC</div>
      <div style={{ ...st, right: 100, top: 232, fontSize: 54 }}>{clock}</div>
      {n >= 0 && <div style={{ ...st, left: 0, right: 0, top: 330, textAlign: "center", fontSize: 128, letterSpacing: 4 }}>{`NIGHT ${n + 1}`}</div>}
    </AbsoluteFill>
  );
};
export const UnderOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Rec t={t} />
    <Tag t={t} from={SNAP} to={SNAP + 0.42} text="SNAP!" color="#ffd23f" size={150} top={185} />
    <VoCaptions t={Math.max(t, 0.08)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS.filter((c) => c < COLD)} amt={0.08} />
  </AbsoluteFill>
);
void fade;
