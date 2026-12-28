import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { CloudOverlay } from "./Overlay";
import { CloudScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `cloud/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) }));
export const CLOUD_FRAMES = Math.round(DUR * 60);
export const CloudVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><CloudScene t={t} /></Stage>
      <FilmLook vignette={0.34} grain={0.04} />
      <CloudOverlay t={t} />
      <Voice src="cloud/vo.wav" />
      <Sounds music="cloud/music.wav" musicVol={0.27} sfx={SFX} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
