import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { ThinkOverlay } from "./Overlay";
import { ThinkScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `think/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) }));
export const THINK_FRAMES = Math.round(DUR * 60);
export const ThinkVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><ThinkScene t={t} /></Stage>
      <FilmLook vignette={0.34} grain={0.04} />
      <ThinkOverlay t={t} />
      <Voice src="think/vo.wav" />
      <Sounds music="think/music.wav" musicVol={0.27} sfx={SFX} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
