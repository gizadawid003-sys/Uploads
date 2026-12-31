import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, smooth } from "../kit";
import { spring01 } from "../kit/motion";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes } from "./scenes";
import { SFX_LIST } from "./sfx";
import { BLACK, CLIVE, DUR, FOUR, JUMP, LAPSE, VO, years } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `stars/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const STARS_FRAMES = Math.round(DUR * 60);
const HIS = { ...VO, lines: VO.lines.filter((l) => l.id !== "who") }, HERS = { ...VO, lines: VO.lines.filter((l) => l.id === "who") };
/** years since the cord was pulled */
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const from = t < CLIVE ? FOUR : LAPSE, to = t < CLIVE ? BLACK + 0.5 : JUMP + 0.2, a = t - from; if (a < 0 || t > to) return null;
  const s = spring01(a, 3, 0.45), y = Math.floor(years(t) + 0.001), o = Math.min(smooth(a / 0.1), smooth((to - t) / 0.12));
  return <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${0.6 + 0.4 * s})`, opacity: o }}><div style={{ display: "flex", alignItems: "baseline", gap: 24, padding: "10px 42px 14px", borderRadius: 34, background: "#101a44ee", border: "6px solid #fff", fontFamily: SANS, color: "#fff", boxShadow: "0 10px 30px #0008" }}><span style={{ fontSize: 48, fontWeight: 800, letterSpacing: 2 }}>YEAR</span><span style={{ fontSize: 92, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums", minWidth: y > 99 ? 250 : 70, textAlign: "center", color: "#ffe04a" }}>{y.toLocaleString("en-GB")}</span></div></div>;
};
export const StarsVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.06) saturate(1.18) brightness(1.06)"><Scenes t={t} /></Stage>
      <FilmLook vignette={0.2} grain={0.05} />
      <AbsoluteFill><Clock t={t} /><VoCaptions t={t} vo={HIS} top={1390} accent="#ffd23f" /><VoCaptions t={t} vo={HERS} top={1390} accent="#ff9ad0" /></AbsoluteFill>
      <Voice src="stars/vo.wav" />
      <Sounds music="stars/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
