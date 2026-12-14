import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage, popsAndWhooshes } from "../kit";
import { MirrorOverlay } from "./Overlay";
import { MirrorScene, isSplit } from "./scene";
import { BOO, COUNTDOWNS, CUTS, DANCE, DARK_AT, DECISIONS, KNOCK, LEMON_IN, LINES, LOOK, POKE, POV_AT, SQUIRT } from "./timeline";

const ticks = (from: number, at: number) => {
  const out: number[] = [];
  for (let k = Math.ceil(at - from); k >= 1; k--) if (at - k >= from) out.push(at - k);
  return out;
};
const SFX: Sfx[] = [
  { at: 0.0, src: "mirror/room.wav", vol: 0.35 },
  { at: 0.0, src: "mirror/brush.wav", vol: 0.35 },
  { at: 0.8, src: "mirror/squirt.wav", vol: 0.25 },
  { at: 1.25, src: "mirror/sting.wav", vol: 0.5 },
  { at: SQUIRT - 0.1, src: "mirror/squirt.wav", vol: 0.6 },
  { at: SQUIRT + 0.02, src: "mirror/splat.wav", vol: 0.55 },
  { at: KNOCK - 5 + 0.2, src: "mirror/shatter.wav", vol: 0.18 },
  ...DECISIONS.map((d) => ({ at: d, src: "mirror/glitch.wav", vol: 0.5 })),
  { at: 8.65, src: "mirror/slide.wav", vol: 0.4 },
  { at: KNOCK - 0.1, src: "mirror/whoosh.wav", vol: 0.35 },
  { at: LEMON_IN - 0.6, src: "mirror/door.wav", vol: 0.45 },
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ at: LEMON_IN + 0.1 + i * 0.35, src: "mirror/tiptoe.wav", vol: 0.3 })),
  { at: BOO, src: "mirror/boo.wav", vol: 0.55 },
  { at: BOO + 0.15, src: "mirror/scream.wav", vol: 0.5 },
  { at: BOO + 0.9, src: "mirror/thud.wav", vol: 0.45 },
  { at: POKE, src: "mirror/poke.wav", vol: 0.55 },
  { at: DANCE - 0.1, src: "mirror/kazoo.wav", vol: 0.45 },
  { at: DANCE + 0.2, src: "mirror/laugh.wav", vol: 0.45 },
  { at: 33.3, src: "mirror/dread.wav", vol: 0.5 },
  { at: LOOK, src: "mirror/turn.wav", vol: 0.55 },
  { at: LOOK + 0.85, src: "mirror/hit.wav", vol: 0.6 },
  { at: POV_AT, src: "mirror/rec.wav", vol: 0.45 },
  { at: DARK_AT - 2.4, src: "mirror/static.wav", vol: 0.4 },
  { at: DARK_AT, src: "mirror/off.wav", vol: 0.55 },
  ...COUNTDOWNS.flatMap((c) => ticks(c.from, c.at).map((at) => ({ at, src: "mirror/tick.wav", vol: c.at > 33 ? 0.5 : 0.35 }))),
  ...popsAndWhooshes(LINES.map((l) => l.a), CUTS),
];

export const MirrorVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {isSplit(t) ? (
        <>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 960, overflow: "hidden" }}>
            <Stage w={1080} h={960} filter="contrast(1.04) saturate(1.12) brightness(1.1)" style={{ transform: "scaleX(-1)" }}>
              <MirrorScene t={t} view="mirror" />
            </Stage>
          </div>
          <div style={{ position: "absolute", left: 0, top: 960, width: 1080, height: 960, overflow: "hidden" }}>
            <Stage w={1080} h={960} filter="contrast(1.06) saturate(1.18) brightness(1.02)">
              <MirrorScene t={t} view="real" />
            </Stage>
          </div>
        </>
      ) : (
        <Stage filter="contrast(1.06) saturate(1.18) brightness(1.02)">
          <MirrorScene t={t} view="real" />
        </Stage>
      )}
      <FilmLook vignette={0.5} />
      <MirrorOverlay t={t} />
      <Sounds music="mirror/music.wav" musicVol={0.42} sfx={SFX.map((s) => ({ ...s, vol: s.vol * 0.7 }))} />
    </AbsoluteFill>
  );
};
