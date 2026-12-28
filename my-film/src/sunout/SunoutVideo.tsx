import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { SunoutOverlay } from "./Overlay";
import { SunoutScene } from "./scene";
import { CUTS, DARK, DUR, HUG, LIGHTS, S_COLD, S_LIGHT, S_SUNNY, S_VENTS, VANISHED } from "./timeline";

const s = (n: string) => `sunout/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("wind"), vol: 0.8 },
  { at: 0.05, src: s("shiver"), vol: 0.5 },
  { at: S_SUNNY, src: s("pop"), vol: 0.5 },
  { at: S_LIGHT + 0.28, src: s("thunk"), vol: 0.6 },
  { at: LIGHTS - 0.02, src: s("thunk"), vol: 1.0 },
  { at: LIGHTS + 0.1, src: s("gasp"), vol: 0.5 },
  { at: DARK - 0.02, src: s("thunk"), vol: 0.5 },
  { at: S_COLD, src: s("wind"), vol: 0.7 },
  { at: S_COLD + 1.5, src: s("shiver"), vol: 0.5 },
  { at: HUG, src: s("ding"), vol: 0.5 },
  { at: S_VENTS, src: s("bubbles"), vol: 0.7 },
  { at: VANISHED, src: s("ding"), vol: 0.35 },
  ...CUTS.filter((c) => Math.abs(c - LIGHTS) > 0.3).map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.3 })),
];

export const SUNOUT_FRAMES = Math.round(DUR * 60);
export const SunoutVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <SunoutScene t={t} />
      </Stage>
      <FilmLook vignette={0.4} grain={0.1} />
      <SunoutOverlay t={t} />
      <Voice src="sunout/vo.wav" />
      <Sounds music="sunout/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
