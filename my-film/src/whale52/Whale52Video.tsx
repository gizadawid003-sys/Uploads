import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { WhaleOverlay } from "./Overlay";
import { WhaleScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `whale52/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) }));
export const WHALE52_FRAMES = Math.round(DUR * 60);
export const Whale52Video: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><WhaleScene t={t} /></Stage>
      <FilmLook vignette={0.34} grain={0.04} />
      <WhaleOverlay t={t} />
      <Voice src="whale52/vo.wav" />
      <Sounds music="whale52/music.wav" musicVol={0.34} sfx={SFX} duck={{ lines: VO.lines, to: 0.34 }} />
    </AbsoluteFill>
  );
};
