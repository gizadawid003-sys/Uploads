import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { SpoonOverlay } from "./Overlay";
import { SpoonScene } from "./scene";
import { CUTS, DUR, EXPL, FLOOR, S_LIFT, S_OUT, SLICE, S_STAR, THROW, WRONG } from "./timeline";

const s = (n: string) => `spoon/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.18, src: s("crack"), vol: 0.9 },
  { at: 0.0, src: s("gasp"), vol: 0.4 },
  { at: S_STAR, src: s("hum"), vol: 0.6 },
  { at: S_LIFT + 0.1, src: s("creak"), vol: 0.7 },
  { at: SLICE - 0.02, src: s("crack"), vol: 0.9 },
  { at: FLOOR - 0.1, src: s("crack"), vol: 0.6 },
  { at: WRONG - 0.08, src: s("scratch"), vol: 0.9 },
  { at: S_OUT, src: s("hum"), vol: 0.8 },
  { at: EXPL - 0.03, src: s("blast"), vol: 1.0 },
  { at: THROW - 0.05, src: s("whoosh"), vol: 0.6 },
  ...CUTS.filter((c) => Math.abs(c - EXPL) > 0.2).map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.3 })),
];

export const SPOON_FRAMES = Math.round(DUR * 60);
export const SpoonVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <SpoonScene t={t} />
      </Stage>
      <FilmLook vignette={0.4} grain={0.1} />
      <SpoonOverlay t={t} />
      <Voice src="spoon/vo.wav" />
      <Sounds music="spoon/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
