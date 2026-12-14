import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { MoonOverlay } from "./Overlay";
import { MoonScene } from "./scene";
import { CUTS, ECLIPSE, JUMP, RAIN, RIP, S_ASK, S_DIES, S_RING, S_TIDE, S_WALL, DUR } from "./timeline";

const s = (n: string) => `moon/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("arrive"), vol: 0.75 },
  { at: 0, src: s("waves"), vol: 0.35 },
  { at: JUMP, src: s("float"), vol: 0.5 },
  { at: JUMP + 1.45, src: s("land"), vol: 0.45 },
  { at: ECLIPSE - 0.3, src: s("eclipse"), vol: 0.6 },
  { at: S_TIDE, src: s("waves"), vol: 0.35 },
  { at: S_WALL - 2.2, src: s("roar"), vol: 0.85 },
  { at: RIP - 0.25, src: s("crack"), vol: 0.85 },
  { at: S_RING, src: s("whoosh"), vol: 0.4 },
  ...[0, 0.35, 0.8, 1.2].map((d) => ({ at: RAIN - 0.4 + d, src: s("meteor"), vol: 0.55 })),
  { at: S_ASK + 0.3, src: s("ding"), vol: 0.4 },
  ...CUTS.filter((c) => c !== S_DIES).map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.3 })),
];

export const MOON_FRAMES = Math.round(DUR * 60);
export const MoonVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const split = t >= S_ASK;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {split ? (
        <>
          <div style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 960, overflow: "hidden" }}>
            <Stage w={1080} h={960}>
              <MoonScene t={t} force="moon" />
            </Stage>
          </div>
          <div style={{ position: "absolute", top: 960, left: 0, width: 1080, height: 960, overflow: "hidden" }}>
            <Stage w={1080} h={960}>
              <MoonScene t={t} force="ring" />
            </Stage>
          </div>
        </>
      ) : (
        <Stage>
          <MoonScene t={t} />
        </Stage>
      )}
      <FilmLook vignette={0.4} grain={0.1} />
      <MoonOverlay t={t} />
      <Voice src="moon/vo.wav" />
      <Sounds music="moon/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
