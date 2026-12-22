import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { BearOverlay } from "./Overlay";
import { BearScene } from "./scene";
import { ASK, BLACK, BOLT, DUR, FRONT, FRUIT, GRIZ, HUMP, LAST, LICK, ONE, RUN, SIDE, SNIFF, TRICK, VO } from "./timeline";

const s = (n: string) => `bear/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("roar"), vol: 1.7 },
  { at: 0, src: s("gallop"), vol: 1.3 },
  { at: ASK, src: s("tick"), vol: 0.8 },
  { at: ASK + 0.14, src: s("tick"), vol: 0.8 },
  { at: RUN, src: s("skid"), vol: 0.9 },
  { at: SIDE, src: s("whoosh"), vol: 0.8 },
  { at: SIDE, src: s("gallop"), vol: 1.2 },
  { at: BOLT, src: s("whoosh"), vol: 0.7 },
  { at: BOLT + 0.55, src: s("growl"), vol: 0.8 },
  { at: BLACK, src: s("roar"), vol: 1.1 },
  { at: GRIZ, src: s("whoosh"), vol: 0.7 },
  { at: GRIZ + 0.25, src: s("roar"), vol: 1.2 },
  { at: GRIZ + 0.86, src: s("thud"), vol: 1.6 },
  { at: TRICK, src: s("whoosh"), vol: 0.7 },
  { at: HUMP, src: s("ping"), vol: 0.9 },
  { at: HUMP + 0.6, src: s("growl"), vol: 1.2 },
  { at: FRONT + 0.36, src: s("thud"), vol: 1.6 },
  { at: SNIFF + 0.1, src: s("sniff"), vol: 1.6 },
  { at: SNIFF + 0.75, src: s("sniff"), vol: 1.4 },
  { at: ONE + 0.45, src: s("tick"), vol: 0.9 },
  { at: FRUIT, src: s("growl"), vol: 0.7 },
  { at: LICK, src: s("lick"), vol: 1.7 },
  { at: LAST + 0.5, src: s("roar"), vol: 1.5 },
];
export const BEAR_FRAMES = Math.round(DUR * 60);
export const BearVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><BearScene t={t} /></Stage>
      <FilmLook vignette={0.34} grain={0.05} />
      <BearOverlay t={t} />
      <Voice src="bear/vo.wav" />
      <Sounds music="bear/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
