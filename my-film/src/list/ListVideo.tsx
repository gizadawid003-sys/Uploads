import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import "./hand";
import { ListOverlay } from "./Overlay";
import { SceneA } from "./sceneA";
import { SceneB } from "./sceneB";
import { SFX_LIST } from "./sfx";
import { DUR, HAND, MON, VO } from "./timeline";

const SFX: Sfx[] = SFX_LIST.map((x) => ({ at: Math.max(0, x[0]), src: `list/${x[1]}.wav`, vol: Math.min(1, x[2] * 0.5) * (VO.lines.some((l) => x[0] > l.start - 0.25 && x[0] < l.end) ? 0.42 : 1) }));
export const LIST_FRAMES = Math.round(DUR * 60);
const COLOR = "contrast(1.06) saturate(1.16) brightness(1.02)";
export const ListVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter={COLOR}>{t >= MON && t < HAND ? <SceneA t={t} /> : <SceneB t={t} />}</Stage>
      <FilmLook vignette={0.22} grain={0.05} />
      <ListOverlay t={t} />
      <Voice src="list/vo.wav" />
      <Sounds music="list/music.wav" musicVol={0.42} sfx={SFX} duck={{ lines: VO.lines, to: 0.42 }} />
    </AbsoluteFill>
  );
};
