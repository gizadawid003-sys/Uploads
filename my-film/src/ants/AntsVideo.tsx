import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { AntsOverlay } from "./Overlay";
import { AntsScene } from "./scene";
import { ANT_GONE, CUTS, DUR, HUMAN_GONE, PIANO, S_EACH, S_MATE, S_NOT, S_YOU } from "./timeline";

const s = (n: string) => `ants/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("swarm"), vol: 0.9 },
  { at: 0.05, src: s("scream"), vol: 0.5 },
  { at: S_EACH, src: s("swarm"), vol: 0.7 },
  { at: S_MATE + 1.6, src: s("swarm"), vol: 0.4 },
  { at: PIANO, src: s("piano"), vol: 0.7 },
  { at: S_YOU, src: s("scream"), vol: 0.6 },
  { at: S_YOU, src: s("swarm"), vol: 0.8 },
  { at: S_NOT + 0.2, src: s("gasp"), vol: 0.4 },
  { at: HUMAN_GONE + 0.02, src: s("pop"), vol: 0.7 },
  { at: ANT_GONE + 0.02, src: s("pop"), vol: 0.7 },
  { at: ANT_GONE + 0.55, src: s("ding"), vol: 0.35 },
  ...CUTS.map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.3 })),
];

export const ANTS_FRAMES = Math.round(DUR * 60);
export const AntsVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <AntsScene t={t} />
      </Stage>
      <FilmLook vignette={0.4} grain={0.1} />
      <AntsOverlay t={t} />
      <Voice src="ants/vo.wav" />
      <Sounds music="ants/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
