import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { TideOverlay } from "./Overlay";
import { TideScene } from "./scene";
import { BACK, CLASS, COMING, DUR, FAST, FIRST, FISH, LAST, REAL, SAVED, SLAP, STAY, UP, VO } from "./timeline";

const s = (n: string) => `tide/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("drain"), vol: 1.7 }, { at: 0.7, src: s("flop"), vol: 0.7 }, { at: 1.1, src: s("flop"), vol: 0.7 },
  { at: FISH, src: s("whoosh"), vol: 0.7 }, ...[0.05, 0.3, 0.55, 0.8].map((d) => ({ at: FISH + d, src: s("flop"), vol: 0.9 })),
  { at: BACK, src: s("whoosh"), vol: 0.6 }, { at: COMING, src: s("roar"), vol: 0.8 }, { at: COMING + 0.45, src: s("hit"), vol: 1.0 },
  { at: FAST, src: s("roar"), vol: 1.5 }, ...Array.from({ length: 13 }).map((_, i) => ({ at: FAST + 0.05 + i * 0.165, src: s("step"), vol: 0.5 })),
  { at: UP, src: s("roar"), vol: 1.1 }, { at: UP + 0.6, src: s("splash"), vol: 1.2 }, ...Array.from({ length: 13 }).map((_, i) => ({ at: UP + 0.05 + i * 0.165, src: s("step"), vol: 0.6 })), { at: UP + 1.5, src: s("splash"), vol: 1.0 },
  { at: STAY, src: s("whoosh"), vol: 0.6 }, { at: FIRST + 0.3, src: s("slap"), vol: 0.7 }, { at: FIRST + 0.7, src: s("roar"), vol: 1.4 }, { at: FIRST + 0.9, src: s("hit"), vol: 1.1 },
  { at: REAL, src: s("whoosh"), vol: 0.6 }, { at: REAL + 0.1, src: s("drain"), vol: 0.55 }, { at: CLASS, src: s("whoosh"), vol: 0.6 }, ...[0.15, 0.5, 0.85, 1.2].map((d) => ({ at: CLASS + d, src: s("tick"), vol: 0.6 })),
  { at: SAVED, src: s("whoosh"), vol: 0.6 }, ...Array.from({ length: 16 }).map((_, i) => ({ at: SAVED + 0.03 + i * 0.11, src: s("step"), vol: 0.45 })),
  { at: LAST, src: s("whoosh"), vol: 0.5 }, { at: LAST + 0.5, src: s("flop"), vol: 0.6 }, { at: SLAP, src: s("slap"), vol: 1.8 }, { at: SLAP + 0.35, src: s("flop"), vol: 0.7 },
];
export const TIDE_FRAMES = Math.round(DUR * 60);
export const TideVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><TideScene t={t} /></Stage>
      <FilmLook vignette={0.3} grain={0.04} />
      <TideOverlay t={t} />
      <Voice src="tide/vo.wav" />
      <Sounds music="tide/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
