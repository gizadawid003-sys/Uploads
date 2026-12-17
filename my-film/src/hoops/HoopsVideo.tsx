import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { HoopsOverlay } from "./Overlay";
import { HoopsScene } from "./scene";
import { BUZZ, CUTS, DUR, FORTY, REL, S_ANGLE, S_HOW, S_SLOW, S_SPEED, S_SPIN, STOPS, SWISH, WRONG } from "./timeline";

const s = (n: string) => `hoops/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("murmur"), vol: 0.7 },
  { at: 0.95, src: s("squeak"), vol: 0.6 },
  { at: S_SLOW + 0.3, src: s("timestop"), vol: 1.0 },
  { at: STOPS - 0.6, src: s("scribble"), vol: 0.8 },
  { at: S_ANGLE + 0.1, src: s("scribble"), vol: 0.7 },
  { at: WRONG - 0.05, src: s("bounce"), vol: 0.6 },
  { at: FORTY - 0.2, src: s("ding"), vol: 0.7 },
  { at: S_SPEED + 0.1, src: s("scribble"), vol: 0.6 },
  { at: S_SPIN + 0.1, src: s("scribble"), vol: 0.6 },
  { at: REL - 0.3, src: s("squeak"), vol: 0.8 },
  { at: REL - 0.02, src: s("whoosh"), vol: 0.9 },
  { at: BUZZ, src: s("buzzer"), vol: 1.0 },
  { at: SWISH - 0.02, src: s("swish"), vol: 1.0 },
  { at: SWISH + 0.08, src: s("crowd"), vol: 1.0 },
  { at: SWISH + 0.9, src: s("bounce"), vol: 0.5 },
  { at: S_HOW + 0.2, src: s("gasp"), vol: 0.6 },
  ...CUTS.filter((c) => Math.abs(c - SWISH) > 1.0).map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.22 })),
];

export const HOOPS_FRAMES = Math.round(DUR * 60);
export const HoopsVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <HoopsScene t={t} />
      </Stage>
      <FilmLook vignette={0.4} grain={0.08} />
      <HoopsOverlay t={t} />
      <Voice src="hoops/vo.wav" />
      <Sounds music="hoops/music.wav" musicVol={0.32} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
