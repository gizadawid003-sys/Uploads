import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, clamp01, smooth } from "../kit";
import { hit, spring01 } from "../kit/motion";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes } from "./scenes";
import { SFX_LIST } from "./sfx";
import { DUR, LAPSE, NAN, SMUG, SUCK, VO, days } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `venus/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const VENUS_FRAMES = Math.round(DUR * 60);
const HIS = { ...VO, lines: VO.lines.filter((l) => l.id !== "nan") }, HERS = { ...VO, lines: VO.lines.filter((l) => l.id === "nan") };
/** how long until he has to tidy up */
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const a = t - SMUG - 0.25; if (a < 0 || t > SUCK) return null;
  const n = days(t), hot = n <= 1, fast = t > LAPSE && t < 16.8, s = spring01(a, 3, 0.45) * (1 + (n === 0 ? 0.35 * hit(t - NAN + 0.25, 0.4) : 0)), sh = fast ? 5 * Math.sin(t * 80) : 0;
  return <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `translateX(${sh}px) scale(${0.6 + 0.4 * s})`, opacity: smooth(clamp01(a / 0.1)) }}><div style={{ display: "flex", alignItems: "center", gap: 24, padding: "10px 40px 12px", borderRadius: 34, background: hot ? "#e0162b" : "#4a1a0eee", border: "6px solid #fff", fontFamily: SANS, color: "#fff", boxShadow: "0 10px 30px #0006" }}><span style={{ fontSize: 44, fontWeight: 800, letterSpacing: 1 }}>TOMORROW IN</span><span style={{ fontSize: 92, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums", minWidth: 165, textAlign: "center", color: "#ffe04a" }}>{n}</span><span style={{ fontSize: 44, fontWeight: 800 }}>{n === 1 ? "DAY" : "DAYS"}</span></div></div>;
};
export const VenusVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.05) saturate(1.12) brightness(1.02)"><Scenes t={t} /></Stage>
      <FilmLook vignette={0.2} grain={0.05} />
      <AbsoluteFill><Clock t={t} /><VoCaptions t={t} vo={HIS} top={1390} accent="#ffd23f" /><VoCaptions t={t} vo={HERS} top={1390} accent="#ff9ad0" /></AbsoluteFill>
      <Voice src="venus/vo.wav" />
      <Sounds music="venus/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
