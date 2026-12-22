import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { ToppleOverlay } from "./Overlay";
import { ToppleScene } from "./scene";
import { BACK, UP, CHOO, DARK, DUR, DUST, GUESS, HIT, LAST, YOU, start, VO } from "./timeline";

const s = (n: string) => `topple/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.4, src: s("inhale"), vol: 0.6 },
  { at: 1.3, src: s("inhale"), vol: 0.7 },
  { at: 2.4, src: s("inhale"), vol: 0.9 },
  { at: UP, src: s("whoosh"), vol: 0.6 },
  { at: BACK, src: s("whoosh"), vol: 0.5 },
  { at: CHOO - 0.3, src: s("choo"), vol: 1.5 },
  { at: CHOO, src: s("gust"), vol: 0.9 },
  ...Array.from({ length: 27 }).map((_, i) => ({ at: start(i + 2), src: s(i < 21 ? `clack${Math.min(4, Math.floor(i / 4))}` : "slab"), vol: i < 21 ? 1.1 : 0.9 })),
  { at: GUESS + 0.1, src: s("tick"), vol: 0.7 },
  { at: GUESS + 0.28, src: s("tick"), vol: 0.7 },
  { at: GUESS + 0.46, src: s("tick"), vol: 0.7 },
  { at: YOU + 0.55, src: s("whoosh"), vol: 0.6 },
  { at: DARK, src: s("whoosh"), vol: 0.6 },
  { at: LAST, src: s("groan"), vol: 1.3 },
  { at: LAST, src: s("rumble"), vol: 0.9 },
  { at: HIT, src: s("crash"), vol: 1.7 },
  { at: DUST + 0.12, src: s("clack4"), vol: 1.2 },
  { at: DUR - 0.75, src: s("inhale"), vol: 0.8 },
];
export const TOPPLE_FRAMES = Math.round(DUR * 60);
export const ToppleVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <ToppleScene t={t} />
      </Stage>
      <FilmLook vignette={0.3} grain={0.05} />
      <ToppleOverlay t={t} />
      <Voice src="topple/vo.wav" />
      <Sounds music="topple/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.6 }} />
    </AbsoluteFill>
  );
};
