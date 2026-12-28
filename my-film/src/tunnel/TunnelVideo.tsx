import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { TunnelOverlay } from "./Overlay";
import { TunnelScene } from "./scene";
import { CUTS, DUR, GRAV0, POP, S_ASK, S_FALL, S_HOT, S_LOOP } from "./timeline";

const s = (n: string) => `tunnel/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0.0, src: s("gulp"), vol: 0.4 },
  { at: 0.3, src: s("wind"), vol: 0.7 },
  { at: S_FALL + 3.0, src: s("wind"), vol: 0.8 },
  { at: S_HOT, src: s("core"), vol: 0.8 },
  { at: GRAV0, src: s("float"), vol: 0.5 },
  { at: POP - 0.05, src: s("splash"), vol: 0.85 },
  { at: POP + 8.4, src: s("splash"), vol: 0.6 },
  { at: S_LOOP, src: s("whoosh"), vol: 0.4 },
  { at: S_ASK + 0.9, src: s("plop"), vol: 0.4 },
  { at: S_ASK + 1.25, src: s("plop"), vol: 0.4 },
  ...CUTS.map((at) => ({ at: Math.max(0, at - 0.06), src: s("whoosh"), vol: 0.3 })),
];

export const TUNNEL_FRAMES = Math.round(DUR * 60);
export const TunnelVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <TunnelScene t={t} />
      </Stage>
      <FilmLook vignette={0.4} grain={0.1} />
      <TunnelOverlay t={t} />
      <Voice src="tunnel/vo.wav" />
      <Sounds music="tunnel/music.wav" musicVol={0.3} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.6 }))} />
    </AbsoluteFill>
  );
};
