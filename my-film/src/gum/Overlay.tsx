import { AbsoluteFill } from "remotion";
import { clamp01, smooth } from "../kit";
import { Readout } from "../kit/hud";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CUTS, PIN, POP, VO, diam } from "./timeline";

const size = (d: number) => (d < 0.995 ? `${Math.round(d * 100)} cm` : d < 9.95 ? `${d.toFixed(1)} m` : d < 995 ? `${Math.round(d)} m` : d < 9950 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d / 1000)} km`);
export const GumOverlay: React.FC<{ t: number }> = ({ t }) => {
  const flash = Math.max(0, 1 - Math.abs(t - POP - 0.02) / 0.1);
  return (
    <AbsoluteFill>
      <Readout value={size(diam(t))} label={`SECOND ${Math.min(20, Math.floor(t))}`} k={t / 20} goal="SPACE" color="#ff7dbb" opacity={1 - smooth(clamp01((t - PIN + 0.1) / 0.1))} beat={Math.exp(-(t % 1) * 7)} />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1300} accent="#ffe14a" />
      <CutFlash t={t} cuts={CUTS} amt={0.22} />
      <AbsoluteFill style={{ background: "#ffd1e6", opacity: flash }} />
    </AbsoluteFill>
  );
};
