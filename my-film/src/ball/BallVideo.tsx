import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, clamp01, smooth } from "../kit";
import { hit } from "../kit/motion";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes } from "./scenes";
import { SFX_LIST } from "./sfx";
import { CHOO, DROP, DUR, MOLE, POP1, VO, count } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `ball/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const BALL_FRAMES = Math.round(DUR * 60);
const HOG = /^(hello|sorry|ah|choo)/, HIS = { ...VO, lines: VO.lines.filter((l) => !HOG.test(l.id)) }, HERS = { ...VO, lines: VO.lines.filter((l) => HOG.test(l.id)) };
/** the only number that matters */
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const mole = t > 38.6, n = count(t), holes = 1 + (t > 40.7 ? 1 : 0) + (t > 41.2 ? 1 : 0), prev = count(t - 0.07), bump = mole ? Math.max(hit(t - 38.6, 0.3), hit(t - DROP - 0.1, 0.3), hit(t - 40.7, 0.25), hit(t - 41.2, 0.25)) : n !== prev ? 1 : Math.max(hit(t - POP1, 0.35), 0), red = !mole && t > POP1 && t < CHOO + 3 && n < 99 ? 1 : 0, high = n > 120 && t < 33;
  return <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${1 + 0.13 * bump}) rotate(${(mole ? 2 : -2) * bump}deg)` }}><div style={{ display: "flex", alignItems: "center", gap: 18, background: "#fff", color: red && bump > 0.2 ? "#e01830" : high ? "#e06a00" : "#111", fontFamily: SANS, fontWeight: 900, fontSize: 84, lineHeight: 1, padding: "14px 36px 16px 28px", borderRadius: 26, border: "6px solid #000", fontVariantNumeric: "tabular-nums" }}><span style={{ fontSize: 74 }}>{mole ? "🕳️" : "🎈"}</span>{mole ? holes : n}</div></div>;
};
/** white cloud on both sides of the cut from the sky to the meadow */
const Veil: React.FC<{ t: number }> = ({ t }) => { const k = smooth(clamp01((t - 31.45) / 0.3)) * (1 - smooth(clamp01((t - 31.8) / 0.4))); return k <= 0 ? null : <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #fffaf2, #dfeaf4)", opacity: k }} />; };
export const BallVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)"><Scenes t={t} /></Stage>
      <Veil t={t} />
      <FilmLook vignette={0.22} grain={0.05} />
      <AbsoluteFill><Counter t={t} /><VoCaptions t={t} vo={HIS} top={1390} accent="#ffd23f" /><VoCaptions t={t} vo={HERS} top={1390} accent="#ff9a6a" /></AbsoluteFill>
      <Voice src="ball/vo.wav" />
      <Sounds music="ball/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
void MOLE;
