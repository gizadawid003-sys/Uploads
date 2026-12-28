import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, SANS, Sfx, Sounds, Stage, clamp01, smooth } from "../kit";
import { VoCaptions, Voice } from "../kit/v2";
import { Scenes, replayDial } from "./scenes";
import { SFX_LIST } from "./sfx";
import { DUR, REPLAY, VO } from "./timeline";
const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `drag/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.5 : 1) }));
export const DRAG_FRAMES = Math.round(DUR * 60);
const HIS = { ...VO, lines: VO.lines.filter((l) => !/^(buk|mum)/.test(l.id)) }, HENS = { ...VO, lines: VO.lines.filter((l) => /^(buk|mum)/.test(l.id)) };
/** the first line of the story, readable with the sound off. It comes back at the very end, so the loop has no seam */
const Card: React.FC<{ t: number }> = ({ t }) => { const out = 1 - smooth(clamp01((t - 1.35) / 0.18)), back = smooth(clamp01((t - DUR + 0.30) / 0.14)), k = t < 5 ? out : back; return k <= 0 ? null : <div style={{ position: "absolute", top: 190, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - k) * -40}px)` }}><div style={{ background: "#fff", color: "#111", fontFamily: SANS, fontWeight: 800, fontSize: 64, padding: "16px 34px", borderRadius: 22, border: "5px solid #000" }}>Nobody tell him 🤫</div></div>; };
const Replay: React.FC<{ t: number }> = ({ t }) => { if (t < REPLAY[0] || t >= REPLAY[2]) return null; const q = t < REPLAY[1] ? t - REPLAY[0] : t - REPLAY[1], k = smooth(clamp01((q - 0.08) / 0.2)), c = replayDial(t), L = 6.6 * c[2]; return <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(20,10,30,0) 40%, rgba(20,10,30,0.55) 100%)" }}><svg width={1080} height={1920}><ellipse cx={c[0]} cy={c[1]} rx={c[2] * 1.03} ry={c[2] * 0.98} fill="none" stroke="#ff2a2a" strokeWidth={16} strokeLinecap="round" strokeDasharray={L * 1.25} strokeDashoffset={L * 1.25 * (1 - k)} transform={`rotate(-70 ${c[0]} ${c[1]})`} /></svg></AbsoluteFill>; };
export const DragVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)"><Scenes t={t} /></Stage>
      <FilmLook vignette={0.22} grain={0.05} />
      <AbsoluteFill><Card t={t} /><Replay t={t} /><VoCaptions t={t} vo={HIS} top={1390} accent="#ffd23f" /><VoCaptions t={t} vo={HENS} top={1390} accent="#ff8a4a" /></AbsoluteFill>
      <Voice src="drag/vo.wav" />
      <Sounds music="drag/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
