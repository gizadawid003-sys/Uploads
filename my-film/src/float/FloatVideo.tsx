import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { FloatOverlay } from "./Overlay";
import { FloatScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `float/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) }));
export const FLOAT_FRAMES = Math.round(DUR * 60);
export const FloatVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><FloatScene t={t} /></Stage>
      <FilmLook vignette={0.3} grain={0.04} />
      <FloatOverlay t={t} />
      <Voice src="float/vo.wav" />
      <Sounds music="float/music.wav" musicVol={0.45} sfx={SFX} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
