import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { CarOverlay } from "./Overlay";
import { CarScene } from "./scene";
import { ASK, BELT, CLICK, DOOR, DUR, GO, GUSH, LAST, MIN, PIN, POP, REAL, TIP, TON, VO, WINDOW, WINS } from "./timeline";

const s = (n: string) => `car/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("splash"), vol: 1.9 }, { at: 0.2, src: s("gurgle"), vol: 0.8 }, { at: ASK, src: s("tick"), vol: 0.8 }, { at: ASK + 0.14, src: s("tick"), vol: 0.8 },
  { at: DOOR, src: s("whoosh"), vol: 0.6 }, ...[0, 1, 2, 3].map((i) => ({ at: DOOR + 0.13 + i * 0.385, src: s("thunk"), vol: 1.3 })),
  { at: PIN, src: s("whoosh"), vol: 0.6 }, { at: PIN + 0.42, src: s("creak"), vol: 1.2 }, { at: TON, src: s("thunk"), vol: 1.7 }, { at: TON + 0.1, src: s("creak"), vol: 1.1 },
  { at: MIN, src: s("under"), vol: 1.0 }, { at: MIN, src: s("splash2"), vol: 0.9 }, { at: MIN + 0.5, src: s("tick"), vol: 0.9 }, { at: MIN + 1.0, src: s("tick"), vol: 0.9 },
  { at: BELT, src: s("whoosh"), vol: 0.6 }, { at: CLICK, src: s("click"), vol: 1.6 }, { at: WINDOW + 0.15, src: s("motor"), vol: 1.4 }, { at: WINDOW, src: s("under"), vol: 0.7 },
  { at: GUSH, src: s("splash"), vol: 1.2 }, { at: GUSH, src: s("gurgle"), vol: 1.3 }, { at: GO, src: s("whoosh"), vol: 1.0 }, { at: GO, src: s("under"), vol: 0.9 }, { at: POP, src: s("splash"), vol: 1.7 },
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ at: REAL + 0.02 + i * 0.42, src: s("splash2"), vol: 0.9 })), { at: WINS, src: s("click"), vol: 0.8 },
  { at: LAST, src: s("whoosh"), vol: 0.6 }, { at: TIP, src: s("creak"), vol: 0.9 }, { at: TIP + 0.32, src: s("splash"), vol: 1.6 },
];
export const CAR_FRAMES = Math.round(DUR * 60);
export const CarVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><CarScene t={t} /></Stage>
      <FilmLook vignette={0.3} grain={0.04} />
      <CarOverlay t={t} />
      <Voice src="car/vo.wav" />
      <Sounds music="car/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
