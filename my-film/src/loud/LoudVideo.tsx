import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, clamp01, smooth } from "../kit";
import { spring01 } from "../kit/motion";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes } from "./scenes";
import { SFX_LIST } from "./sfx";
import { BATH, BIG, DUR, FISH, MIME, NAN, OH, VO, WHALE, WHAT, dB, loud } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `loud/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const LOUD_FRAMES = Math.round(DUR * 60);
const HIS = { ...VO, lines: VO.lines.filter((l) => l.id !== "bath") };
/** how loud the Sun is */
const Meter: React.FC<{ t: number }> = ({ t }) => {
  const a = t < 2.2 ? spring01(t + 0.4, 3, 0.4) : 1, L = loud(t), n = dB(t), hot = L > 0.6;
  return <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${a * (1 + 0.025 * L * Math.sin(t * 44))})` }}><div style={{ display: "flex", alignItems: "center", gap: 20, padding: "10px 34px 12px", borderRadius: 34, background: hot ? "#e0162b" : "#16204aee", border: "6px solid #fff", fontFamily: SANS, color: "#fff", boxShadow: "0 10px 30px #0006" }}><span style={{ fontSize: 46, fontWeight: 800, letterSpacing: 2 }}>SUN</span><div style={{ display: "flex", gap: 7, alignItems: "flex-end", height: 62 }}>{Array.from({ length: 9 }).map((_, i) => <div key={i} style={{ width: 13, borderRadius: 7, background: "#ffe04a", height: 8 + 54 * L * (0.35 + 0.65 * Math.abs(Math.sin(t * (13 + i * 1.7) + i * 2))) }} />)}</div><span style={{ fontSize: 80, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums", minWidth: 140, textAlign: "right" }}>{n}</span><span style={{ fontSize: 44, fontWeight: 800 }}>dB</span></div></div>;
};
/** what Nan is shouting, as far as anybody can tell */
const Bubble: React.FC<{ t: number }> = ({ t }) => {
  const day = (t > NAN && t < WHAT) || (t > MIME && t < FISH) || (t > BIG && t < WHALE), night = t > 15.68 && t < OH; if (!day && !night) return null;
  const from = night ? 15.68 : t < WHAT ? NAN + 0.05 : t < FISH ? MIME : BIG, s = spring01(t - from, 3, 0.45), sh = (night ? 0.4 : 1) * 5, w = (k: number, word: string) => { const l = VO.lines.find((q) => q.id === "bath")!, at = l.start + (k === 0 ? 0.62 : 0.92) * 0.7, u = night ? clamp01((t - at) / 0.10) : 0; return <span style={{ position: "relative", display: "inline-block", color: u > 0.5 ? "#e0162b" : "transparent", transform: `scale(${1 + 0.25 * (u > 0 && u < 1 ? 1 : 0)})` }}>{word}{u <= 0.5 && <span style={{ position: "absolute", left: 0, right: 0, bottom: 10, top: 12, borderRadius: 14, background: "repeating-linear-gradient(115deg,#1b1420 0 16px,#3a3044 16px 32px)", transform: `translate(${3 * Math.sin(t * 50 + k)}px,0)` }} />}</span>; };
  const small = !night && t > MIME;
  return <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `translate(${sh * Math.sin(t * 57)}px,${sh * Math.sin(t * 49)}px) scale(${s * (small ? 0.72 : 1)}) rotate(-1.5deg)`, transformOrigin: "50% 100%", opacity: smooth(s) }}><div style={{ position: "relative", background: "#fff", border: "9px solid #1b1420", borderRadius: 54, padding: "24px 44px 30px", fontFamily: SANS, fontWeight: 900, fontSize: 88, lineHeight: 1.12, color: "#1b1420", textAlign: "center", letterSpacing: -1 }}>YOU LEFT THE<br />{w(0, "BATH")} {w(1, "RUNNING!")}
    <svg width={110} height={80} style={{ position: "absolute", left: "50%", bottom: -74, marginLeft: -30 }}><path d="M 8 0 L 92 0 L 60 70 Z" fill="#fff" stroke="#1b1420" strokeWidth={9} strokeLinejoin="round" /><rect x={8} y={-10} width={84} height={14} fill="#fff" /></svg></div></div>;
};
export const LoudVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps, glare = smooth((t - (DUR - 0.22)) / 0.2) * 0.75;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)"><Scenes t={t} /></Stage>
      <FilmLook vignette={0.22} grain={0.05} />
      <AbsoluteFill><Bubble t={t} /><Meter t={t} /><VoCaptions t={t} vo={HIS} top={1390} accent="#ffd23f" /></AbsoluteFill>
      {glare > 0 && <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 30%, #fffbe0, #ffd86a 70%)", opacity: glare }} />}
      <Voice src="loud/vo.wav" />
      <Sounds music="loud/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
void BATH;
