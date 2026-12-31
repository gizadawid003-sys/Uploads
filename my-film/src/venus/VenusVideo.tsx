import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, smooth } from "../kit";
import { spring01 } from "../kit/motion";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes } from "./scenes";
import { SFX_LIST } from "./sfx";
import { DUR, LINE, SET1, VO, WEST, days } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `venus/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const VENUS_FRAMES = Math.round(DUR * 60);
/** the day counter, ticking up to 117 */
const Days: React.FC<{ t: number }> = ({ t }) => {
  if (t > SET1 + 0.4) return null;
  const s = spring01(t + 0.3, 3, 0.4), n = days(t);
  return <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${0.6 + 0.4 * s})`, opacity: smooth((t + 0.3) / 0.1) }}><div style={{ display: "flex", alignItems: "baseline", gap: 18, padding: "12px 40px 16px", borderRadius: 34, background: "#8a3a10ee", border: "6px solid #fff", fontFamily: SANS, color: "#fff", boxShadow: "0 10px 30px #0008" }}><span style={{ fontSize: 46, fontWeight: 800, letterSpacing: 2 }}>DAY</span><span style={{ fontSize: 92, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums", minWidth: 150, textAlign: "right" }}>{n}</span></div></div>;
};
/** the one word the sun needs to be explained by */
const West: React.FC<{ t: number }> = ({ t }) => {
  const a = t - WEST; if (a < 0 || t > 18.2) return null;
  return <div style={{ position: "absolute", top: 330, right: 60, fontFamily: SANS, fontWeight: 900, fontSize: 96, color: "#fff", WebkitTextStroke: "14px #1b1420", paintOrder: "stroke fill", opacity: smooth(a / 0.2), transform: `translateX(${(1 - smooth(a / 0.3)) * 120}px)` }}>WEST →</div>;
};
export const VenusVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)"><Scenes t={t} /></Stage>
      <FilmLook vignette={0.22} grain={0.05} />
      <AbsoluteFill><Days t={t} /><West t={t} /><VoCaptions t={t} vo={VO} top={1390} accent="#ffd23f" /></AbsoluteFill>
      <Voice src="venus/vo.wav" />
      <Sounds music="venus/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
void LINE;
