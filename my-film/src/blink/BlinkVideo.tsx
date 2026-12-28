import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { BlinkOverlay } from "./Overlay";
import { BlinkScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `blink/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) }));
export const BLINK_FRAMES = Math.round(DUR * 60);
export const BlinkVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><BlinkScene t={t} /></Stage>
      <FilmLook vignette={0.34} grain={0.04} />
      <BlinkOverlay t={t} />
      <Voice src="blink/vo.wav" />
      <Sounds music="blink/music.wav" musicVol={0.27} sfx={SFX} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
