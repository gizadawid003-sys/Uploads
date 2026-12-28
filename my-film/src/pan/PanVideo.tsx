import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage } from "../kit";
import { Voice } from "../kit/v2";
import { PanOverlay } from "./Overlay";
import { PanScene } from "./scene";
import { AGAIN, ASK, BIG, BOOM, CALL, CUPS, DUR, FLEE, GOT, HEAT, LAST, LEAVE, NO, OIL, OUT, PEEK, POUR, SHUT, SLIDE, STEAM, VO } from "./timeline";

const s = (n: string) => `pan/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("fire"), vol: 1.6 }, { at: ASK, src: s("tick"), vol: 0.8 }, { at: ASK + 0.14, src: s("tick"), vol: 0.8 },
  { at: GOT, src: s("whoosh"), vol: 0.8 }, { at: POUR, src: s("slosh"), vol: 1.5 }, { at: BOOM, src: s("fwoom"), vol: 2 },
  { at: STEAM, src: s("whoosh"), vol: 0.5 }, { at: STEAM + 0.05, src: s("hiss"), vol: 0.7 }, { at: CUPS, src: s("puff"), vol: 1.1 }, ...Array.from({ length: 12 }).map((_, i) => ({ at: CUPS + 0.05 + i * 0.07, src: s("clang"), vol: 0.22 + 0.06 * (i % 3) })),
  { at: OIL, src: s("fwoom2"), vol: 1.6 }, { at: OIL + 0.5, src: s("fire"), vol: 1.0 },
  { at: OUT, src: s("fire"), vol: 1.5 }, ...Array.from({ length: 8 }).map((_, i) => ({ at: OUT + 0.05 + i * 0.19, src: s("step"), vol: 0.7 })),
  { at: NO, src: s("fire"), vol: 1.0 }, { at: NO + 0.05, src: s("clang"), vol: 1.1 }, { at: HEAT + 0.12, src: s("click"), vol: 1.6 }, { at: SLIDE + 0.62, src: s("clang"), vol: 1.6 }, { at: SLIDE + 0.62, src: s("hiss"), vol: 1.0 },
  { at: LEAVE + 0.2, src: s("tick"), vol: 0.8 }, { at: LEAVE + 0.65, src: s("tick"), vol: 0.8 }, { at: LEAVE + 1.1, src: s("tick"), vol: 0.8 }, { at: PEEK, src: s("hiss"), vol: 0.6 }, { at: AGAIN, src: s("fwoom"), vol: 1.9 }, { at: AGAIN + 0.75, src: s("clang"), vol: 1.0 },
  { at: BIG, src: s("fire"), vol: 1.1 }, { at: BIG + 0.1, src: s("fwoom2"), vol: 0.6 }, { at: BIG + 0.05, src: s("beep"), vol: 0.2 },
  ...Array.from({ length: 5 }).map((_, i) => ({ at: FLEE + 0.05 + i * 0.17, src: s("step"), vol: 0.7 })), { at: FLEE, src: s("fire"), vol: 0.9 }, { at: SHUT, src: s("slam"), vol: 1.9 }, { at: CALL, src: s("click"), vol: 0.9 },
  { at: LAST, src: s("whoosh"), vol: 0.5 }, { at: LAST + 0.1, src: s("puff"), vol: 0.7 }, { at: DUR - 0.5, src: s("tick"), vol: 0.6 },
];
export const PAN_FRAMES = Math.round(DUR * 60);
export const PanVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage><PanScene t={t} /></Stage>
      <FilmLook vignette={0.34} grain={0.04} />
      <PanOverlay t={t} />
      <Voice src="pan/vo.wav" />
      <Sounds music="pan/music.wav" musicVol={0.27} sfx={SFX.map((x) => ({ ...x, vol: Math.min(1, x.vol * 0.5) }))} duck={{ lines: VO.lines, to: 0.32 }} />
    </AbsoluteFill>
  );
};
