import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { GulpOverlay } from "./Overlay";
import { GulpScene } from "./scene";
import { DUR, EYES, FACE, FIST, LAND, LAUNCH, NOPE, ONLY, PRESS, SLAM, SLAP, SPERM, SQ, SW, THIS, THROAT, TORCH } from "./timeline";

const s = (n: string) => `gulp/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("splash"), vol: 0.8 },
  { at: 0, src: s("rush"), vol: 0.8 },
  { at: 0.05, src: s("scream"), vol: 0.35 },
  { at: SLAM - 0.03, src: s("slam"), vol: 1.6 },
  { at: SLAM + 0.02, src: s("gulp"), vol: 0.8 },
  { at: EYES, src: s("blink"), vol: 0.8 },
  { at: EYES + 0.72, src: s("blink"), vol: 0.5 },
  { at: EYES + 0.92, src: s("blink"), vol: 0.5 },
  { at: TORCH, src: s("click"), vol: 1.4 },
  { at: TORCH + 0.1, src: s("whale2"), vol: 0.5 },
  { at: SLAP, src: s("slap"), vol: 1.3 },
  { at: SQ, src: s("drain"), vol: 0.9 },
  { at: PRESS, src: s("squelch"), vol: 0.9 },
  { at: SW, src: s("rush"), vol: 0.6 },
  { at: SW + 0.25, src: s("scream"), vol: 0.4 },
  { at: THROAT - 0.05, src: s("gulp"), vol: 1.2 },
  { at: FIST - 0.12, src: s("pop"), vol: 0.9 },
  { at: FACE - 0.15, src: s("pop"), vol: 0.6 },
  { at: FACE + 0.08, src: s("squelch"), vol: 1.1 },
  { at: FACE + 0.6, src: s("squelch"), vol: 0.6 },
  { at: THIS, src: s("whale2"), vol: 1.0 },
  { at: LAUNCH - 0.02, src: s("splash"), vol: 1.4 },
  { at: LAUNCH, src: s("slam"), vol: 0.7 },
  { at: LAUNCH + 0.05, src: s("scream"), vol: 0.5 },
  { at: LAUNCH + 0.6, src: s("whale"), vol: 0.6 },
  { at: LAND - 0.3, src: s("whoosh"), vol: 0.7 },
  { at: LAND, src: s("splash"), vol: 0.9 },
  { at: LAND, src: s("slap"), vol: 0.8 },
  { at: ONLY + 0.6, src: s("whale2"), vol: 0.8 },
  { at: SPERM + 0.1, src: s("whale2"), vol: 1.0 },
  { at: NOPE + 0.12, src: s("paddle"), vol: 1.1 },
  { at: DUR - 0.6, src: s("rush"), vol: 0.9 },
];

export const GULP_FRAMES = Math.round(DUR * 60);
export const GulpVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <GulpScene t={t} />
      </Stage>
      <FilmLook vignette={0.3} grain={0.06} />
      <GulpOverlay t={t} />
      <Voice src="gulp/vo.wav" />
      <Sounds music="gulp/music.wav" musicVol={0.32} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.6) }))} />
    </AbsoluteFill>
  );
};
