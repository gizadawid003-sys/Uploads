import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { PennyOverlay } from "./Overlay";
import { PennyScene } from "./scene";
import { CUTS, DUR, MILLION, PICK1, S_D10, S_D20, S_D25, S_D27, S_D28, S_D30, S_LAUGH, S_LEM, S_NO, S_PICK, S_WAIT, STATION, TENPT } from "./timeline";

const s = (n: string) => `penny/${n}.wav`;
const SFX: Sfx[] = [
  { at: S_PICK + 0.1, src: s("coin"), vol: 0.8 },
  { at: S_PICK + 1.0, src: s("coin"), vol: 0.8 },
  { at: PICK1, src: s("ding"), vol: 0.6 },
  { at: S_LEM + 0.1, src: s("kaching"), vol: 0.7 },
  { at: S_D10 + 0.1, src: s("pour"), vol: 0.7 },
  { at: S_LAUGH + 0.05, src: s("laugh"), vol: 0.4 },
  { at: S_D20, src: s("rise"), vol: 0.8 },
  { at: S_D20 + 0.1, src: s("pour"), vol: 0.6 },
  { at: S_D25, src: s("rise"), vol: 0.6 },
  { at: S_D27 + 0.1, src: s("pour"), vol: 0.7 },
  { at: MILLION - 0.1, src: s("kaching"), vol: 1.0 },
  { at: S_WAIT + 0.05, src: s("gasp"), vol: 0.6 },
  { at: STATION - 0.3, src: s("whoosh"), vol: 0.6 },
  { at: TENPT - 0.05, src: s("kaching"), vol: 0.9 },
  { at: S_D30 + 0.1, src: s("thud"), vol: 0.6 },
  { at: S_NO + 0.2, src: s("coin"), vol: 0.8 },
  ...CUTS.filter((c) => ![S_D25, S_D28].includes(c)).map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.2 })),
];
void S_D28;

export const PENNY_FRAMES = Math.round(DUR * 60);
export const PennyVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <PennyScene t={t} />
      </Stage>
      <FilmLook vignette={0.38} grain={0.08} />
      <PennyOverlay t={t} />
      <Voice src="penny/vo.wav" />
      <Sounds music="penny/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
