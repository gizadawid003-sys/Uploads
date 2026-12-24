import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { MayflyOverlay } from "./Overlay";
import { MayflyScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `mayfly/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) }));
export const MAYFLY_FRAMES = Math.round(DUR * 60);
export const MayflyVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><MayflyScene t={t} /></Stage>
      <FilmLook vignette={0.3} grain={0.04} />
      <MayflyOverlay t={t} />
      <Voice src="mayfly/vo.wav" vol={0.68} />
      <Sounds music="mayfly/music.wav" musicVol={0.27} sfx={SFX} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
