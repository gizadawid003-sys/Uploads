import { AbsoluteFill } from "remotion";
import { clamp01, lerp, smooth, win } from "../kit";
import { fade, pill } from "../kit/hud";
import { ring, spring01 } from "../kit/motion";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CAKE, CLOCK, CUTS, DUR, EAT, HATON, HB, LAKE, MORN, ONE, SAW, VO, ZERO, left } from "./timeline";

const two = (n: number) => String(n).padStart(2, "0");
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const s = Math.round(left(t));
  const end = t >= MORN;
  const o = end ? (t < HATON + 0.26 ? 0 : 1) : 1 - smooth(win(t, ZERO + 0.05, ZERO + 0.45));
  if (o <= 0) return null;
  const low = !end && t >= CLOCK;
  const beat = Math.max(-9, ...[ONE, CAKE, CAKE + HB, CAKE + 2 * HB, EAT, SAW].filter((x) => t >= x));
  const tick = low ? 0.05 * Math.max(0, 1 - ((t - CLOCK) % 0.42) / 0.2) * (t < SAW + 1.2 ? 1 : 0) : 0;
  const pop = end ? lerp(0.5, 1, spring01(t - HATON - 0.26, 3, 0.55)) : 1;
  const big = 1 + 0.12 * ring(t - beat, 4, 6) + 0.22 * smooth(win(t, SAW - 0.05, SAW + 0.12)) * (1 - smooth(win(t, SAW + 0.9, SAW + 1.4))) + tick;
  const gone = win(t, ZERO, ZERO + 0.45);
  return (
    <div style={{ position: "absolute", top: 226, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, transform: `translateY(${-60 * gone}px) scale(${pop * big})` }}>
      <div style={{ ...pill("#fff", low ? "#e5261f" : "#14141c"), display: "flex", flexDirection: "column", alignItems: "center", padding: "9px 34px 9px", borderRadius: 32, lineHeight: 1 }}>
        <div style={{ fontSize: 33, letterSpacing: 4.5, color: low ? "#e5261f" : "#ff3d7f", marginBottom: 2 }}>TIME TO LIVE</div>
        <div style={{ fontSize: 98, fontVariantNumeric: "tabular-nums", letterSpacing: -2 }}>{two(Math.floor(s / 3600))}:{two(Math.floor(s / 60) % 60)}:{two(s % 60)}</div>
      </div>
    </div>
  );
};
export const MayflyOverlay: React.FC<{ t: number }> = ({ t }) => {
  const dawn = smooth(win(t, MORN - 0.42, MORN - 0.02)) * (1 - smooth(win(t, MORN + 0.02, MORN + 0.75))); // the sun comes up through the lake
  return (
    <AbsoluteFill>
      {dawn > 0 && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 62% 40%, #fff6dc 0%, #ffd79a 60%, #ffb877 100%)", opacity: 0.92 * dawn }} />}
      <Counter t={t} />
      <VoCaptions t={Math.max(t, 0.14)} vo={VO} top={1390} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.08} />
    </AbsoluteFill>
  );
};
void fade; void clamp01; void DUR; void LAKE;
