import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, clamp01, smooth } from "../kit";
import { hit, spring01 } from "../kit/motion";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes } from "./scenes";
import { SFX_LIST } from "./sfx";
import { DUR, PASS, SHOE1, SHOE2, VO, metres } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `slip/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const SLIP_FRAMES = Math.round(DUR * 60);
const HIS = { ...VO, lines: VO.lines.filter((l) => l.id !== "no") }, HERS = { ...VO, lines: VO.lines.filter((l) => l.id === "no") };
/** how far away the truck is: the only clock */
const Meter: React.FC<{ t: number }> = ({ t }) => {
  const a = t - 5.35; if (a < 0 || t > PASS + 0.12) return null;
  const m = Math.ceil(metres(t)), hot = clamp01((22 - m) / 8), beat = Math.max(hit((t * lerpN(1.6, 4, hot)) % 1, 0.5) * 0.06 * (0.4 + hot), 0), s = spring01(a, 3, 0.4);
  return <div style={{ position: "absolute", top: 176, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${(0.6 + 0.4 * s) * (1 + beat)})`, opacity: smooth(a / 0.1) }}><div style={{ display: "flex", alignItems: "baseline", gap: 20, padding: "12px 40px 16px", borderRadius: 34, background: hot > 0.5 ? "#e0162b" : "#1b1420ee", border: "6px solid #fff", fontFamily: SANS, color: "#fff", boxShadow: "0 10px 30px #0006" }}><span style={{ fontSize: 46, fontWeight: 800, letterSpacing: 2 }}>TRUCK</span><span style={{ fontSize: 92, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums", minWidth: 118, textAlign: "right" }}>{m}</span><span style={{ fontSize: 50, fontWeight: 800 }}>m</span></div></div>;
};
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
/** the whole trick in two arrows */
const Arrows: React.FC<{ t: number }> = ({ t }) => {
  const A = (at: number, dir: 1 | -1, label: string, color: string, y: number, x: number) => { const a = t - at; if (a < 0 || t > 12.62) return null; const s = spring01(a, 3, 0.45), w = 250 * s; return <div style={{ position: "absolute", top: y, left: x - 170 + dir * 18 * Math.sin(t * 9), width: 340, transform: "scale(1.22)", textAlign: "center", fontFamily: SANS, opacity: 1 - smooth((t - 12.45) / 0.15) }}><svg width={340} height={110} viewBox="0 0 340 110" style={{ overflow: "visible" }}><g transform={`translate(170 55) scale(${dir} 1)`}><path d={`M ${-w / 2} -16 H ${w / 2 - 46} V -46 L ${w / 2 + 14} 0 L ${w / 2 - 46} 46 V 16 H ${-w / 2} Z`} fill={color} stroke="#fff" strokeWidth={9} strokeLinejoin="round" /></g></svg><div style={{ fontSize: 58, fontWeight: 900, color: "#fff", WebkitTextStroke: "14px #1b1420", paintOrder: "stroke fill", marginTop: -6, transform: `scale(${s})` }}>{label}</div></div>; };
  return <>{A(SHOE1 + 0.12, 1, "SHOE", "#ff1838", 470, 800)}{A(SHOE2 + 0.1, -1, "YOU", "#ff8a1a", 470, 280)}</>;
};
export const SlipVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)"><Scenes t={t} /></Stage>
      <FilmLook vignette={0.22} grain={0.05} />
      <AbsoluteFill><Meter t={t} /><Arrows t={t} /><VoCaptions t={t} vo={HIS} top={1390} accent="#ffd23f" /><VoCaptions t={t} vo={HERS} top={1390} accent="#fff27a" /></AbsoluteFill>
      <Voice src="slip/vo.wav" />
      <Sounds music="slip/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
