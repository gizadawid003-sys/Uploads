import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { VacOverlay } from "./Overlay";
import { VacScene } from "./scene";
import { BOIL, CUTS, DUR, EXHALE, IN_AT, LIGHTS, PUFF, SHUT, S_BOIL, S_LEM, S_REAL, WEAR } from "./timeline";

const s = (n: string) => `vac/${n}.wav`;
const SFX: Sfx[] = [
  { at: SHUT, src: s("hatch"), vol: 1.0 },
  { at: SHUT + 0.05, src: s("hiss"), vol: 0.6 },
  { at: EXHALE, src: s("exhale"), vol: 0.9 },
  { at: S_BOIL + 0.1, src: s("fizz"), vol: 0.7 },
  { at: BOIL - 0.2, src: s("fizz"), vol: 0.6 },
  { at: PUFF - 0.1, src: s("stretch"), vol: 0.8 },
  { at: LIGHTS + 0.1, src: s("heart"), vol: 0.9 },
  { at: S_LEM + 0.05, src: s("zip"), vol: 0.9 },
  { at: S_LEM + 0.55, src: s("clunk"), vol: 0.6 },
  { at: IN_AT + 0.15, src: s("hatch"), vol: 0.9 },
  { at: IN_AT + 0.3, src: s("hiss"), vol: 0.8 },
  { at: S_REAL + 0.2, src: s("gasp"), vol: 0.9 },
  { at: WEAR + 0.2, src: s("clunk"), vol: 0.7 },
  { at: WEAR + 0.25, src: s("ding"), vol: 0.4 },
  ...CUTS.map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.2 })),
];

export const VAC_FRAMES = Math.round(DUR * 60);
export const VacVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <VacScene t={t} />
      </Stage>
      <FilmLook vignette={0.38} grain={0.08} />
      <VacOverlay t={t} />
      <Voice src="vac/vo.wav" />
      <Sounds music="vac/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
