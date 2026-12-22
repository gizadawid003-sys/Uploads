import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { GumOverlay } from "./Overlay";
import { GumScene } from "./scene";
import { CITY1, DUR, FALLOUT, MORE, ORBIT, PIN, PLANET, POP, RIDE1, RIDE2, VO } from "./timeline";

const s = (n: string) => `gum/${n}.wav`;
const SFX: Sfx[] = [
  ...Array.from({ length: 20 }).map((_, i) => ({ at: i, src: s(i < 5 ? "stretch" : "pump"), vol: i < 5 ? 0.8 : 0.9 })),
  { at: 2.36, src: s("ding"), vol: 0.9 },
  ...[RIDE1, CITY1, RIDE2, PLANET].map((at) => ({ at, src: s("whoosh"), vol: 0.7 })),
  { at: RIDE1, src: s("wind"), vol: 0.5 },
  { at: RIDE2, src: s("wind"), vol: 0.6 },
  { at: 12.35, src: s("whoosh"), vol: 0.6 },
  { at: 16.1, src: s("whoosh"), vol: 0.6 },
  { at: ORBIT, src: s("wind"), vol: 0.35 },
  { at: 19.93, src: s("ding"), vol: 1.0 },
  { at: PIN, src: s("sniff"), vol: 0.8 },
  { at: POP, src: s("bang"), vol: 1.7 },
  { at: FALLOUT, src: s("splat"), vol: 1.2 },
  { at: FALLOUT + 0.3, src: s("splat"), vol: 0.8 },
  { at: MORE - 0.2, src: s("sniff"), vol: 0.7 },
];
export const GUM_FRAMES = Math.round(DUR * 60);
export const GumVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <GumScene t={t} />
      </Stage>
      <FilmLook vignette={0.28} grain={0.05} />
      <GumOverlay t={t} />
      <Voice src="gum/vo.wav" />
      <Sounds music="gum/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.38 }} />
    </AbsoluteFill>
  );
};
