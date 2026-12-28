import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { CrowdOverlay } from "./Overlay";
import { CrowdScene } from "./scene";
import { DROP, DUR, ELBOW, END, GUESS, HAIR, HATE, HIT, KM, LET_GO, LOOP, LOVE, SPACE, THIS, WIDE, YOU, ZOOM } from "./timeline";

const s = (n: string) => `crowd/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("crowd"), vol: 0.7 },
  { at: ZOOM, src: s("zoom"), vol: 0.9 },
  { at: YOU, src: s("squish"), vol: 1.0 },
  { at: YOU + 0.05, src: s("crowd"), vol: 0.45 },
  { at: ELBOW - 0.15, src: s("squish"), vol: 0.9 },
  { at: KM, src: s("whoosh"), vol: 0.9 },
  { at: WIDE + 0.1, src: s("tick"), vol: 0.9 },
  { at: DROP, src: s("whoosh"), vol: 0.7 },
  { at: LET_GO + 0.3, src: s("fall"), vol: 0.7 },
  { at: GUESS + 0.15, src: s("plip"), vol: 0.8 },
  { at: GUESS + 0.35, src: s("plip"), vol: 0.8 },
  { at: GUESS + 0.55, src: s("plip"), vol: 0.8 },
  { at: HIT, src: s("hit"), vol: 1.6 },
  { at: HIT, src: s("splash"), vol: 1.5 },
  { at: THIS + 0.1, src: s("plip"), vol: 1.0 },
  { at: HAIR + 0.03, src: s("hit"), vol: 0.9 },
  { at: LOVE, src: s("sea"), vol: 0.6 },
  { at: LOVE, src: s("crowd"), vol: 0.35 },
  { at: HATE, src: s("squish"), vol: 1.0 },
  { at: HATE + 0.02, src: s("splash"), vol: 0.6 },
  { at: END + 0.1, src: s("zoom"), vol: 0.5 },
  { at: SPACE + 0.25, src: s("plip"), vol: 0.5 },
  { at: LOOP - 0.1, src: s("whoosh"), vol: 1.0 },
];
export const CROWD_FRAMES = Math.round(DUR * 60);
export const CrowdVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <CrowdScene t={t} />
      </Stage>
      <FilmLook vignette={0.28} grain={0.06} />
      <CrowdOverlay t={t} />
      <Voice src="crowd/vo.wav" />
      <Sounds music="crowd/music.wav" musicVol={0.32} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.6) }))} />
    </AbsoluteFill>
  );
};
