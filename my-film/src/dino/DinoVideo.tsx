import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { DinoOverlay } from "./Overlay";
import { DinoScene } from "./scene";
import { LICK_AT, PIGEON_LAND, SIT_AT, STEPS, TREAT_AT, WAG_HIT } from "./timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const FilmLook: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(14,6,2,0.42) 100%)" }} />
      <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.14 }}>
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 97} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </>
  );
};

// Sound design, in seconds.
const WHOOSHES = [2.95, 7.95, 13.95, 15.95, 17.95, 19.95, 21.95, 43.95, 49.95, 55.95];
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.0, src: "dino/stomp_far.wav", vol: 0.4 },
  { at: 1.1, src: "dino/stomp_far.wav", vol: 0.5 },
  { at: 1.15, src: "dino/alarm.wav", vol: 0.32 },
  { at: 1.95, src: "dino/alarm.wav", vol: 0.2 },
  { at: 2.2, src: "dino/stomp_far.wav", vol: 0.42 },
  { at: 3.1, src: "dino/rumble.wav", vol: 0.5 },
  { at: 4.7, src: "dino/meteor.wav", vol: 0.8 },
  { at: 5.6, src: "audio/ding.wav", vol: 0.5 },
  { at: 5.7, src: "dino/tick.wav", vol: 0.5 },
  { at: 7.3, src: "dino/boom.wav", vol: 0.7 },
  { at: 8.2, src: "dino/jungle.wav", vol: 0.45 },
  { at: 9.4, src: "dino/stomp.wav", vol: 0.7 },
  { at: 9.75, src: "audio/squeak.wav", vol: 0.6 },
  { at: 11.0, src: "dino/scratch.wav", vol: 0.75 },
  { at: 14.0, src: "dino/honk.wav", vol: 0.4 },
  { at: 14.6, src: "dino/stomp_far.wav", vol: 0.32 },
  { at: 15.3, src: "dino/low_call.wav", vol: 0.5 },
  { at: 16.1, src: "dino/peck.wav", vol: 0.6 },
  { at: 18.15, src: "dino/screech.wav", vol: 0.55 },
  { at: 19.0, src: "audio/pop.wav", vol: 0.6 },
  { at: 20.6, src: "dino/clack.wav", vol: 0.7 },
  { at: 22.0, src: "audio/whoosh.wav", vol: 0.35 },
  { at: 26.3, src: "dino/alarm.wav", vol: 0.18 },
  { at: 27.6, src: "dino/clack.wav", vol: 0.4 },
  { at: 36.6, src: "dino/roar.wav", vol: 0.55 },
  { at: 38.0, src: "dino/silence_sting.wav", vol: 0.5 },
  { at: 38.6, src: "dino/jingle.wav", vol: 0.6 },
  { at: 40.0, src: "dino/jingle.wav", vol: 0.45 },
  { at: 42.0, src: "dino/rawr.wav", vol: 0.7 },
  { at: 44.2, src: "dino/skid.wav", vol: 0.45 },
  { at: SIT_AT + 0.35, src: "dino/stomp.wav", vol: 0.6 },
  { at: SIT_AT + 0.4, src: "dino/crack.wav", vol: 0.7 },
  { at: TREAT_AT - 0.1, src: "audio/whoosh.wav", vol: 0.4 },
  { at: TREAT_AT + 0.5, src: "dino/gulp.wav", vol: 0.85 },
  { at: WAG_HIT - 0.25, src: "dino/wag.wav", vol: 0.5 },
  { at: WAG_HIT, src: "dino/crunch.wav", vol: 0.65 },
  { at: WAG_HIT + 0.05, src: "dino/alarm.wav", vol: 0.3 },
  { at: 50.4, src: "dino/flutter.wav", vol: 0.6 },
  { at: PIGEON_LAND, src: "audio/boing.wav", vol: 0.45 },
  { at: PIGEON_LAND + 0.6, src: "dino/coo.wav", vol: 0.8 },
  { at: 53.2, src: "dino/coo.wav", vol: 0.7 },
  { at: LICK_AT, src: "dino/slurp.wav", vol: 0.8 },
  { at: LICK_AT + 0.5, src: "audio/thud.wav", vol: 0.4 },
  ...STEPS.map((at, i) => ({ at, src: "dino/stomp.wav", vol: 0.36 + i * 0.022 })),
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.38 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("dino/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.2)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const DinoVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: 35, position: [0, 1, 6], near: 0.05, far: 4000 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
        style={{ filter: "contrast(1.06) saturate(1.2) brightness(1.03)" }}
      >
        <DinoScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <DinoOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
