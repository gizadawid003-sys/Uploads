import { AbsoluteFill } from "remotion";
import { SANS, bump, clamp01, smooth, win } from "../kit";
import { pill } from "../kit/hud";
import { ring, spring01 } from "../kit/motion";
import { CutFlash, VoCaptions } from "../kit/v2";
import { NN, nightAt } from "./scene";
import { CALM, CUTS, GS, HI, LAST, LOW, NAVY, NIGHTS, NOTE, NOTHING, TUBA, UP, VO } from "./timeline";

const Label: React.FC<{ t: number; from: number; to: number; top: number; left: number; a: string; b: string; color: string }> = ({ t, from, to, top, left, a, b, color }) => {
  if (t < from || t > to) return null; const k = spring01(t - from, 3, 0.6);
  return <div style={{ position: "absolute", top, left, transform: `scale(${0.7 + 0.3 * k})`, transformOrigin: "left center", opacity: smooth(clamp01((t - from) / 0.1)), display: "flex", alignItems: "center", gap: 16 }}><div style={{ ...pill(color, "#04121c"), fontSize: 50, padding: "8px 24px" }}>{a}</div><div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 50, color: "#fff", WebkitTextStroke: "8px #04121c", paintOrder: "stroke fill" }}>{b}</div></div>;
};
export const WhaleOverlay: React.FC<{ t: number }> = ({ t }) => {
  const n = nightAt(t), st = t >= NOTHING ? NOTHING : NIGHTS + (n * (NOTHING - NIGHTS)) / (NN.length - 1), g = spring01(t - GS + 0.02, 3, 0.5);
  const veil = t < CALM ? smooth(win(t, CALM - 0.26, CALM)) : 1 - smooth(win(t, CALM, CALM + 0.55));
  return (
    <AbsoluteFill>
      {veil > 0 && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 60% 40%, rgba(225,255,252,1) 0%, rgba(120,235,232,0.96) 45%, rgba(24,140,170,0.92) 100%)", opacity: 0.86 * veil }} />}
      <Label t={t} from={LOW + 0.3} to={UP + 0.1} top={985} left={56} a="BLUE WHALES" b="" color="#8fb4ff" />
      <Label t={t} from={UP + 0.16} to={NAVY} top={250} left={64} a="THIS ONE" b="52 HERTZ" color="#5df5e6" />
      {t > GS - 0.02 && t < TUBA && <div style={{ position: "absolute", top: 236, left: 0, right: 0, display: "flex", justifyContent: "center" }}><div style={{ ...pill("#ffd23f", "#0c1a2c"), fontSize: 104, padding: "6px 44px 14px", lineHeight: 1.1, transform: `scale(${0.5 + 0.5 * g}) rotate(${-3 + 6 * ring(t - GS, 3, 5)}deg)` }}>52 HZ = G♯</div></div>}
      {t >= NIGHTS && t < LAST && <div style={{ position: "absolute", top: 236, left: 0, right: 0, display: "flex", justifyContent: "center" }}><div style={{ ...pill("#fff", "#0c1a2c"), fontSize: 92, padding: "6px 40px 12px", lineHeight: 1.1, transform: `scale(${1 + 0.16 * ring(t - st, 4, 7)})`, fontVariantNumeric: "tabular-nums" }}>NIGHT {NN[n]}</div></div>}
      <VoCaptions t={Math.max(t, 0.1)} vo={VO} top={1390} accent="#5df5e6" hide={(x) => x > NOTE + 0.15 && x < HI - 0.05} />
      <CutFlash t={t} cuts={CUTS.filter((c) => c !== CALM)} amt={0.08} />
      <AbsoluteFill style={{ background: "#021018", opacity: 0.0 * bump(t, 0, 1) }} />
    </AbsoluteFill>
  );
};
