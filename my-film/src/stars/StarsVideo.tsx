import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, smooth } from "../kit";
import { spring01 } from "../kit/motion";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes } from "./scenes";
import { SFX_LIST } from "./sfx";
import { DUR, FACT, VO, years } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `stars/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const STARS_FRAMES = Math.round(DUR * 60);
/** how long the light has been travelling */
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const a = t - FACT + 0.3; if (a < 0 || t > 16.8) return null;
  const s = spring01(a, 3, 0.4), y = years(t);
  return <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${0.6 + 0.4 * s})`, opacity: smooth(a / 0.1) }}><div style={{ display: "flex", alignItems: "baseline", gap: 18, padding: "12px 40px 16px", borderRadius: 34, background: "#0b1030ee", border: "6px solid #fff", fontFamily: SANS, color: "#fff", boxShadow: "0 10px 30px #0008" }}><span style={{ fontSize: 46, fontWeight: 800, letterSpacing: 2 }}>LIGHT</span><span style={{ fontSize: 92, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums", minWidth: 150, textAlign: "right" }}>{y.toFixed(1)}</span><span style={{ fontSize: 50, fontWeight: 800 }}>years</span></div></div>;
};
export const StarsVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)"><Scenes t={t} /></Stage>
      <FilmLook vignette={0.22} grain={0.05} />
      <AbsoluteFill><Clock t={t} /><VoCaptions t={t} vo={VO} top={1390} accent="#ffd23f" /></AbsoluteFill>
      <Voice src="stars/vo.wav" />
      <Sounds music="stars/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
