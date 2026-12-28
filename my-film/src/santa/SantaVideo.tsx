import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { SantaOverlay } from "./Overlay";
import { SantaScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `santa/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.42 : 1) }));
export const SANTA_FRAMES = Math.round(DUR * 60);
const COLOR = "contrast(1.08) saturate(1.22) brightness(1.03)";
export const SantaVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter={COLOR}><SantaScene t={t} /></Stage>
      <FilmLook vignette={0.38} grain={0.05} />
      <SantaOverlay t={t} />
      <Voice src="santa/vo.wav" />
      <Sounds music="santa/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
