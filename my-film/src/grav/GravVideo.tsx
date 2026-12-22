import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { GravOverlay } from "./Overlay";
import { GravScene } from "./scene";
import { ANKLE, ZAPS, CARS, CITY, DUR, FACE, HOUSE, OFF, RIP, SKY, SLAM, T0, THIN, VO } from "./timeline";

const s = (n: string) => `grav/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("boing"), vol: 0.8 },
  { at: 1.35, src: s("boing"), vol: 0.6 },
  { at: RIP - 0.4, src: s("groan"), vol: 0.9 },
  { at: SLAM, src: s("slam"), vol: 1.7 },
  { at: SLAM, src: s("splat"), vol: 1.0 },
  ...Array.from({ length: 15 }).map((_, i) => ({ at: T0 + 3 + i, src: s("thump"), vol: 1.2 })),
  ...Array.from({ length: 14 }).map((_, i) => ({ at: FACE + 0.27 + i * 0.21, src: s("splat"), vol: 0.35 })),
  ...[FACE, CARS, SKY, ANKLE].map((at) => ({ at, src: s("whoosh"), vol: 0.6 })),
  { at: CARS + 0.05, src: s("crash"), vol: 0.7 },
  { at: CITY, src: s("groan"), vol: 1.0 },
  { at: CITY + 0.3, src: s("crash"), vol: 1.6 },
  { at: SKY, src: s("skyfall"), vol: 1.1 },
  { at: HOUSE, src: s("crash"), vol: 1.3 },
  { at: HOUSE + 0.8, src: s("skyfall"), vol: 0.8 },
  ...ZAPS.map((at) => ({ at, src: s("crash"), vol: 0.45 })),
  { at: OFF, src: s("boing"), vol: 1.6 },
  { at: OFF, src: s("whoosh"), vol: 1.2 },
  { at: THIN, src: s("boing"), vol: 0.7 },
  { at: DUR - 0.32, src: s("boing"), vol: 0.7 },
];
export const GRAV_FRAMES = Math.round(DUR * 60);
export const GravVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <GravScene t={t} />
      </Stage>
      <FilmLook vignette={0.3} grain={0.05} />
      <GravOverlay t={t} />
      <Voice src="grav/vo.wav" />
      <Sounds music="grav/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.62 }} />
    </AbsoluteFill>
  );
};
