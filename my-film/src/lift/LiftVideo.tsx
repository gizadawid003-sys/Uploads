import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { LiftOverlay } from "./Overlay";
import { LiftScene } from "./scene";
import { BITE, DUR, FLAT, IN, JUMP, JUMPQ, LIVED, OUT, PRAY, REAL, SIX, SPLAT, STAIRS, STOP, VO } from "./timeline";

const s = (n: string) => `lift/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("snap"), vol: 1.6 },
  { at: 0, src: s("fall"), vol: 0.7 },
  { at: JUMPQ, src: s("tick"), vol: 0.8 },
  { at: JUMPQ + 0.16, src: s("tick"), vol: 0.8 },
  { at: IN, src: s("whoosh"), vol: 0.7 },
  { at: JUMP + 0.4, src: s("bonk"), vol: 1.3 },
  { at: OUT, src: s("whoosh"), vol: 0.9 },
  { at: OUT, src: s("fall"), vol: 0.9 },
  { at: SIX, src: s("whoosh"), vol: 0.6 },
  { at: FLAT, src: s("whoosh"), vol: 0.6 },
  { at: FLAT, src: s("fall"), vol: 0.7 },
  { at: PRAY, src: s("whoosh"), vol: 0.7 },
  { at: BITE, src: s("clunk"), vol: 1.7 },
  { at: BITE, src: s("screech"), vol: 1.2 },
  { at: STOP, src: s("clunk"), vol: 1.4 },
  { at: SPLAT, src: s("splat"), vol: 1.6 },
  { at: REAL, src: s("whoosh"), vol: 0.7 },
  { at: REAL + 0.35, src: s("fall"), vol: 0.6 },
  { at: LIVED - 0.12, src: s("clunk"), vol: 1.6 },
  { at: STAIRS - 0.05, src: s("ding"), vol: 0.9 },
  { at: STAIRS + 0.05, src: s("door"), vol: 0.7 },
  { at: DUR - 0.12, src: s("tick"), vol: 0.8 },
];
export const LIFT_FRAMES = Math.round(DUR * 60);
export const LiftVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <LiftScene t={t} />
      </Stage>
      <FilmLook vignette={0.4} grain={0.06} />
      <LiftOverlay t={t} />
      <Voice src="lift/vo.wav" />
      <Sounds music="lift/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
