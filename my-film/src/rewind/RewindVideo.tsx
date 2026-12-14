import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage, popsAndWhooshes } from "../kit";
import { RewindOverlay } from "./Overlay";
import { RewindScene } from "./scene";
import { CUTS, LINES, LOOP_AT, PRESS_AT, RWS, SCRUB_FROM, SCRUB_TO, STUCK_TO, TURN_AT, inRewind } from "./timeline";

const SFX: Sfx[] = [
  { at: 0.0, src: "rewind/street.wav", vol: 0.3 },
  ...[0, 1, 2].map((i) => ({ at: 0.05 + i * 0.25, src: "rewind/step.wav", vol: 0.3 })),
  { at: 0.55, src: "rewind/slip.wav", vol: 0.6 },
  { at: 1.0, src: "rewind/thud.wav", vol: 0.55 },
  { at: 1.25, src: "rewind/splat.wav", vol: 0.6 },
  ...RWS.map((r) => ({ at: r.t0, src: r.t1 - r.t0 > 0.4 ? "rewind/rw_long.wav" : "rewind/rw_short.wav", vol: 0.5 })),
  ...RWS.map((r) => ({ at: r.t0 - 0.04, src: "rewind/click.wav", vol: 0.55 })),
  { at: 2.45, src: "rewind/boing.wav", vol: 0.4 },
  { at: 3.5, src: "rewind/chime.wav", vol: 0.45 },
  { at: 4.6, src: "rewind/click.wav", vol: 0.6 },
  ...[0, 1, 2].map((i) => ({ at: 10.0 + i * 0.28, src: "rewind/shake.wav", vol: 0.45 })),
  { at: 10.85, src: "rewind/hit.wav", vol: 0.5 },
  { at: 11.2, src: "rewind/buzz.wav", vol: 0.35 },
  ...[0, 1].map((i) => ({ at: 12.45 + i * 0.25, src: "rewind/shake.wav", vol: 0.45 })),
  { at: 13.05, src: "rewind/hit.wav", vol: 0.5 },
  { at: 13.3, src: "rewind/ding.wav", vol: 0.5 },
  ...[0, 1, 2, 3, 4].map((i) => ({ at: 14.82 + i * 0.68, src: "rewind/ding.wav", vol: 0.42 })),
  { at: 18.3, src: "rewind/suspense.wav", vol: 0.45 },
  { at: 21.0, src: "rewind/coo.wav", vol: 0.45 },
  { at: 21.2, src: "rewind/flap.wav", vol: 0.4 },
  { at: 22.55, src: "rewind/plop.wav", vol: 0.65 },
  { at: 24.2, src: "rewind/flap.wav", vol: 0.4 },
  { at: 24.6, src: "rewind/whip.wav", vol: 0.5 },
  { at: 24.95, src: "rewind/plop.wav", vol: 0.65 },
  { at: 25.2, src: "rewind/fanfare.wav", vol: 0.4 },
  { at: 27.0, src: "rewind/sadtrombone.wav", vol: 0.38 },
  { at: 29.3, src: "rewind/flap.wav", vol: 0.4 },
  { at: 29.65, src: "rewind/whip.wav", vol: 0.45 },
  { at: 30.25, src: "rewind/plop.wav", vol: 0.5 },
  { at: 30.4, src: "rewind/sparkle.wav", vol: 0.4 },
  { at: 33.7, src: "rewind/sneeze.wav", vol: 0.6 },
  { at: 34.6, src: "rewind/knock.wav", vol: 0.5 },
  { at: 35.95, src: "rewind/thud.wav", vol: 0.5 },
  { at: 37.15, src: "rewind/shutter.wav", vol: 0.55 },
  ...[0, 1, 2, 3].map((i) => ({ at: [34.0, 35.2, 36.4, 37.6][i] + 0.18, src: "rewind/stamp.wav", vol: 0.55 })),
  { at: 37.85, src: "rewind/counter.wav", vol: 0.5 },
  { at: 39.0, src: "rewind/clock.wav", vol: 0.45 },
  { at: PRESS_AT, src: "rewind/click.wav", vol: 0.7 },
  { at: PRESS_AT + 0.05, src: "rewind/zap.wav", vol: 0.6 },
  { at: SCRUB_FROM, src: "rewind/scrub.wav", vol: 0.55 },
  { at: SCRUB_TO, src: "rewind/clunk.wav", vol: 0.7 },
  { at: STUCK_TO, src: "rewind/drone.wav", vol: 0.4 },
  { at: TURN_AT + 0.4, src: "rewind/sigh.wav", vol: 0.5 },
  { at: LOOP_AT - 0.3, src: "rewind/rw_short.wav", vol: 0.45 },
  ...popsAndWhooshes(LINES.filter((l) => l.text.length > 3).map((l) => l.a), CUTS),
];

export const RewindVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const vhs = inRewind(t) || (t >= SCRUB_FROM && t < SCRUB_TO) || (t >= LOOP_AT - 0.3 && t < LOOP_AT);
  const stuck = t >= SCRUB_TO && t < STUCK_TO;
  const filter = stuck ? "grayscale(1) contrast(1.4) brightness(0.9)" : vhs ? "saturate(0.55) contrast(1.2) hue-rotate(-14deg) blur(0.8px)" : "contrast(1.08) saturate(1.25) brightness(1.02)";
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter={filter}>
        <RewindScene t={t} />
      </Stage>
      <FilmLook />
      <RewindOverlay t={t} />
      <Sounds music="rewind/music.wav" sfx={SFX} />
    </AbsoluteFill>
  );
};
