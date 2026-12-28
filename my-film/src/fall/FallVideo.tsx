import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { FallOverlay } from "./Overlay";
import { FallScene } from "./scene";
import { DUR, VO } from "./path";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `fall/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.42 : 1) }));
export const FALL_FRAMES = Math.round(DUR * 60);
const COLOR = "contrast(1.05) saturate(1.14) brightness(1.03)";
export const FallVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter={COLOR}><FallScene t={t} /></Stage>
      <FilmLook vignette={0.3} grain={0.05} />
      <FallOverlay t={t} />
      <Voice src="fall/vo.wav" />
      <Sounds music="fall/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
