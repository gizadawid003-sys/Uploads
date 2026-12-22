import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { ZapOverlay } from "./Overlay";
import { ZapScene } from "./scene";
import { CAR, DUR, GROUND, HOT, LAST, LIE, METAL, PICK, REAL, SEVEN, SLAM, TREE, VO, Z1, Z2, Z3, Z4, Z5, Z6, Z8, ZC } from "./timeline";

const s = (n: string) => `zap/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("fizz"), vol: 1.2 }, { at: 0, src: s("rumble"), vol: 0.9 }, { at: 0, src: s("rain"), vol: 0.5 }, { at: PICK - 0.2, src: s("charge"), vol: 1.0 },
  { at: LIE, src: s("whoosh"), vol: 0.7 }, { at: Z1, src: s("zap0"), vol: 1.9 }, { at: Z1 + 0.05, src: s("fizz"), vol: 1.0 },
  { at: GROUND, src: s("zap2"), vol: 0.9 }, { at: Z2, src: s("zap1"), vol: 1.0 }, { at: Z2 + 0.45, src: s("zap2"), vol: 1.0 },
  { at: TREE, src: s("whoosh"), vol: 0.7 }, { at: TREE, src: s("rain"), vol: 0.5 }, { at: TREE + 0.45, src: s("ding"), vol: 0.7 }, { at: Z3, src: s("zap0"), vol: 1.9 },
  { at: Z4, src: s("zap1"), vol: 1.2 }, { at: Z4 + 0.1, src: s("fizz"), vol: 1.0 },
  { at: HOT + 0.14, src: s("zap2"), vol: 0.9 }, { at: Z5, src: s("zap1"), vol: 1.1 }, { at: Z5 + 0.62, src: s("zap2"), vol: 0.8 }, { at: Z6, src: s("zap1"), vol: 1.1 },
  { at: CAR, src: s("whoosh"), vol: 0.8 }, { at: SLAM, src: s("door"), vol: 1.6 }, { at: ZC, src: s("zap0"), vol: 1.9 }, { at: METAL, src: s("fizz"), vol: 1.0 }, { at: METAL + 0.6, src: s("fizz"), vol: 0.7 },
  { at: REAL, src: s("whoosh"), vol: 0.6 }, ...SEVEN.map((at, i) => ({ at, src: s(`zap${1 + (i % 2)}`), vol: 0.55 })),
  { at: LAST, src: s("puff"), vol: 0.8 }, { at: Z8, src: s("zap0"), vol: 1.9 }, { at: DUR - 0.12, src: s("tick"), vol: 0.6 },
];
export const ZAP_FRAMES = Math.round(DUR * 60);
export const ZapVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><ZapScene t={t} /></Stage>
      <FilmLook vignette={0.36} grain={0.05} />
      <ZapOverlay t={t} />
      <Voice src="zap/vo.wav" />
      <Sounds music="zap/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
