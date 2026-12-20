import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { GlideOverlay } from "./Overlay";
import { GlideScene } from "./scene";
import { CUTS, DIED, DUR, EIGHTY, POPS, SEVENTEEN, S_CLAP, S_GUESS, S_LEM, SURVIVED, TOUCH } from "./timeline";

const s = (n: string) => `glide/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("caution"), vol: 0.9 },
  { at: DIED - 0.05, src: s("spool"), vol: 1.0 },
  { at: S_GUESS, src: s("hiss"), vol: 0.7 },
  { at: S_LEM, src: s("caution"), vol: 0.5 },
  { at: SEVENTEEN, src: s("ding"), vol: 0.5 },
  { at: POPS - 0.05, src: s("clunk"), vol: 0.9 },
  { at: POPS, src: s("rat"), vol: 0.9 },
  { at: EIGHTY + 0.25, src: s("ding"), vol: 0.6 },
  { at: SURVIVED, src: s("ding"), vol: 0.6 },
  { at: TOUCH, src: s("touch"), vol: 1.0 },
  { at: S_CLAP + 0.05, src: s("applause"), vol: 0.9 },
  ...CUTS.map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.2 })),
];

export const GLIDE_FRAMES = Math.round(DUR * 60);
export const GlideVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <GlideScene t={t} />
      </Stage>
      <FilmLook vignette={0.38} grain={0.08} />
      <GlideOverlay t={t} />
      <Voice src="glide/vo.wav" />
      <Sounds music="glide/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
