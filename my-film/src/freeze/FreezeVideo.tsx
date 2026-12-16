import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { FreezeOverlay } from "./Overlay";
import { FreezeScene } from "./scene";
import { CHOO, CUTS, DUR, S_AIR, S_BUT, SNAP, STEP, THIS, TOTAL, UNSNAP, YOUD } from "./timeline";

const s = (n: string) => `freeze/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("freeze"), vol: 0.6 },
  { at: SNAP - 0.03, src: s("snap"), vol: 1.0 },
  { at: SNAP + 0.05, src: s("freeze"), vol: 0.9 },
  { at: SNAP - 0.8, src: s("buzz"), vol: 0.3 },
  { at: THIS - 0.2, src: s("squeak"), vol: 0.8 },
  { at: THIS + 0.6, src: s("squeak"), vol: 0.8 },
  { at: S_BUT, src: s("ding"), vol: 0.4 },
  { at: TOTAL - 0.1, src: s("gasp"), vol: 0.5 },
  { at: S_AIR + 0.2, src: s("thud"), vol: 0.5 },
  { at: STEP + 1.0, src: s("thud"), vol: 0.9 },
  { at: YOUD - 0.05, src: s("thud"), vol: 0.8 },
  { at: UNSNAP - 0.03, src: s("snap"), vol: 1.0 },
  { at: UNSNAP + 0.03, src: s("unfreeze"), vol: 0.8 },
  { at: UNSNAP + 0.35, src: s("splash"), vol: 0.7 },
  { at: UNSNAP + 0.1, src: s("buzz"), vol: 0.5 },
  { at: CHOO + 0.15, src: s("splash"), vol: 0.5 },
  ...CUTS.filter((c) => Math.abs(c - S_BUT) > 0.01).map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.25 })),
];

export const FREEZE_FRAMES = Math.round(DUR * 60);
export const FreezeVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <FreezeScene t={t} />
      </Stage>
      <FilmLook vignette={0.4} grain={0.1} />
      <FreezeOverlay t={t} />
      <Voice src="freeze/vo.wav" />
      <Sounds music="freeze/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
