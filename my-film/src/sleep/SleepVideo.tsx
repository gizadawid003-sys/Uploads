import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { SleepOverlay } from "./Overlay";
import { SleepScene } from "./scene";
import { ALARM, ASLEEP, BONK, CUTS, DUR, JOLT, REWIND, S_D3, S_GUIN, S_LEM, S_MORN, S_REAL, S_SLEPT, YEAR } from "./timeline";

const s = (n: string) => `sleep/${n}.wav`;
const SFX: Sfx[] = [
  ...Array.from({ length: 8 }).map((_, i) => ({ at: REWIND + i * 0.075, src: s("tick"), vol: 0.5 })),
  { at: BONK, src: s("bonk"), vol: 1.0 },
  { at: BONK + 0.02, src: s("thud"), vol: 0.6 },
  { at: ASLEEP + 0.2, src: s("splash"), vol: 0.9 },
  { at: JOLT, src: s("gasp"), vol: 0.8 },
  { at: S_D3 + 0.6, src: s("ding"), vol: 0.5 },
  { at: S_LEM, src: s("ding"), vol: 0.4 },
  ...Array.from({ length: 10 }).map((_, i) => ({ at: S_REAL + 0.3 + i * ((YEAR + 2.5 - S_REAL) / 10), src: s("can"), vol: 0.45 })),
  { at: S_SLEPT + 0.2, src: s("snore"), vol: 0.7 },
  { at: S_GUIN + 0.4, src: s("snore"), vol: 0.6 },
  { at: ALARM, src: s("alarm"), vol: 0.9 },
  { at: S_MORN, src: s("gasp"), vol: 0.6 },
  ...CUTS.map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.2 })),
];

export const SLEEP_FRAMES = Math.round(DUR * 60);
export const SleepVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <SleepScene t={t} />
      </Stage>
      <FilmLook vignette={0.38} grain={0.08} />
      <SleepOverlay t={t} />
      <Voice src="sleep/vo.wav" />
      <Sounds music="sleep/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
