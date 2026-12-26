import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { TallOverlay } from "./Overlay";
import { TallScene } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `tall/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.42 : 1) }));
export const TALL_FRAMES = Math.round(DUR * 60);
const COLOR = "contrast(1.06) saturate(1.16) brightness(1.03)";
export const TallVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter={COLOR}><TallScene t={t} /></Stage>
      <FilmLook vignette={0.22} grain={0.05} />
      <TallOverlay t={t} />
      <Voice src="tall/vo.wav" />
      <Sounds music="tall/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
