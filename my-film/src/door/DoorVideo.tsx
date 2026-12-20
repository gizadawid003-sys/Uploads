import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { DoorOverlay } from "./Overlay";
import { DoorScene } from "./scene";
import { CUTS, DUR, EASY, HEAVE, NINE, SIX, S_CROWD, S_LOW, S_PULL, S_REAL, S_WEE, TWOH } from "./timeline";

const s = (n: string) => `door/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("hum"), vol: 0.6 },
  { at: 0.02, src: s("clunk"), vol: 0.9 },
  { at: 0.1, src: s("strain"), vol: 0.6 },
  { at: S_PULL, src: s("strain"), vol: 0.7 },
  { at: S_PULL + 0.9, src: s("clunk"), vol: 0.6 },
  ...Array.from({ length: 6 }).map((_, i) => ({ at: NINE - 0.15 + (i * (SIX + 0.25 - NINE)) / 6 + 0.16, src: s("bump"), vol: 0.7 })),
  { at: S_CROWD, src: s("hum"), vol: 0.5 },
  { at: TWOH + 0.7, src: s("ding"), vol: 0.5 },
  { at: HEAVE, src: s("heave"), vol: 0.8 },
  { at: HEAVE + 0.05, src: s("strain"), vol: 0.6 },
  { at: S_REAL, src: s("rush"), vol: 0.6 },
  { at: S_LOW, src: s("rush"), vol: 0.9 },
  { at: EASY - 0.25, src: s("clunk"), vol: 0.8 },
  { at: S_WEE, src: s("slide"), vol: 1.0 },
  { at: S_WEE + 0.05, src: s("chime"), vol: 0.5 },
  { at: S_WEE + 1.3, src: s("bump"), vol: 0.8 },
  ...CUTS.map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.2 })),
];

export const DOOR_FRAMES = Math.round(DUR * 60);
export const DoorVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <DoorScene t={t} />
      </Stage>
      <FilmLook vignette={0.38} grain={0.08} />
      <DoorOverlay t={t} />
      <Voice src="door/vo.wav" />
      <Sounds music="door/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
