import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { UnderOverlay } from "./Overlay";
import { UnderScene, footage } from "./scene";
import { DUR, VO } from "./timeline";
import { SFX_LIST } from "./sfx";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `under/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.42 : 1) }));
export const UNDER_FRAMES = Math.round(DUR * 60);
const COLOR = "contrast(1.08) saturate(1.22) brightness(1.03)";
const NV = "grayscale(1) contrast(1.12) brightness(1.02) sepia(0.45) hue-rotate(75deg) saturate(1.15)";
export const UnderVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter={footage(t) ? NV : COLOR}><UnderScene t={t} /></Stage>
      <FilmLook vignette={0.42} grain={footage(t) ? 0.16 : 0.05} />
      <UnderOverlay t={t} />
      <Voice src="under/vo.wav" />
      <Sounds music="under/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
