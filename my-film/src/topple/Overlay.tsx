import { AbsoluteFill } from "remotion";
import { clamp01, smooth } from "../kit";
import { Readout, fade, pill } from "../kit/hud";
import { CutFlash, VoCaptions } from "../kit/v2";
import { UP, BACK, CHOO, CUTS, DARK, GUESS, HIT, LAST, VO, YOU, front, hOf } from "./timeline";

const size = (h: number) => (h < 0.0995 ? `${(h * 1000).toFixed(h < 0.02 ? 1 : 0)} mm` : h < 0.995 ? `${Math.round(h * 100)} cm` : h < 9.95 ? `${h.toFixed(1)} m` : `${Math.round(h)} m`);
const Guess: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, GUESS + 0.1, YOU + 0.05, 0.12);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 520, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 26, opacity: a }}>
      {["29", "290", "2,900"].map((x, i) => (
        <div key={x} style={{ ...pill(["#ff5a4e", "#ffd23f", "#4fd1ff"][i], "#111"), fontSize: 72, transform: `scale(${smooth(clamp01((t - GUESS - 0.1 - i * 0.18) / 0.14))})` }}>{x}</div>
      ))}
    </div>
  );
};
export const ToppleOverlay: React.FC<{ t: number }> = ({ t }) => {
  const n = Math.min(29, Math.max(1, Math.floor(front(t))));
  const vis = t < CHOO ? fade(t, -1, UP, 0.05) + fade(t, BACK, CHOO, 0.05) : fade(t, CHOO + 0.35, DARK, 0.1) + fade(t, LAST, HIT + 0.12, 0.1);
  return (
    <AbsoluteFill>
      <Readout value={size(hOf(n))} label={`DOMINO ${n}`} k={(n - 1) / 28} goal="TOWER" color="#ffd23f" opacity={vis} beat={t > CHOO && t < LAST ? Math.exp(-(front(t) % 1) * 5) : 0} />
      <Guess t={t} />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1400} accent="#ffd23f" />
      <CutFlash t={t} cuts={[...CUTS, HIT]} amt={0.3} />
    </AbsoluteFill>
  );
};
