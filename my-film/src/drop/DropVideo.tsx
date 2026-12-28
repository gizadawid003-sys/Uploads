import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { DropOverlay } from "./Overlay";
import { DropScene } from "./scene";
import { CHUTE, CUTS, DUR, FASTER, LAND, SLIP, S_LEMON, S_TEXT, TWENTIETH, WORKED } from "./timeline";

const s = (n: string) => `drop/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("wind"), vol: 0.8 },
  { at: SLIP + 0.1, src: s("scream"), vol: 0.5 },
  { at: SLIP, src: s("whoosh"), vol: 0.8 },
  { at: 7.0, src: s("wind"), vol: 0.7 },
  { at: FASTER, src: s("ding"), vol: 0.7 },
  { at: TWENTIETH, src: s("thud"), vol: 0.6 },
  { at: CHUTE - 0.02, src: s("chute"), vol: 1.0 },
  { at: CHUTE + 0.4, src: s("whoosh"), vol: 0.7 },
  { at: LAND - 0.02, src: s("rustle"), vol: 1.0 },
  { at: WORKED, src: s("ding"), vol: 0.6 },
  { at: S_TEXT + 0.1, src: s("notif"), vol: 0.9 },
  { at: S_TEXT + 0.12, src: s("buzz"), vol: 0.6 },
  { at: S_LEMON + 0.9, src: s("gasp"), vol: 0.5 },
  ...CUTS.map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.2 })),
];

export const DROP_FRAMES = Math.round(DUR * 60);
export const DropVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <DropScene t={t} />
      </Stage>
      <FilmLook vignette={0.38} grain={0.08} />
      <DropOverlay t={t} />
      <Voice src="drop/vo.wav" />
      <Sounds music="drop/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
