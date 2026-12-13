import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { AloneOverlay } from "./Overlay";
import { AloneScene } from "./scene";
import { CROSS_AT, DOTS_AT, FAIL_AT, GREEN_AT, LINES, NOSIG_AT, OUT_AT, PHONES_AT, SENT_AT, SHOUT_AT, SKY_AT, TYPE_AT } from "./timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const FilmLook: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(4,8,12,0.42) 100%)" }} />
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
const WHOOSHES = [2.95, 8.95, 15.95, 22.95, 29.95, 37.95, 55.95];
const POPS = LINES.map((l) => l.a);
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.0, src: "alone/morning.wav", vol: 0.4 },
  { at: 0.05, src: "alone/yawn.wav", vol: 0.5 },
  { at: 3.0, src: "alone/drone.wav", vol: 0.45 },
  { at: 4.6, src: "alone/countdown.wav", vol: 0.45 },
  { at: 8.0, src: "alone/one.wav", vol: 0.55 },
  { at: 9.0, src: "alone/morning.wav", vol: 0.3 },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ at: GREEN_AT + i * 0.32, src: "alone/beep.wav", vol: 0.35 })),
  ...[0, 1, 2].map((i) => ({ at: CROSS_AT + 0.1 + i * 0.27, src: "alone/step.wav", vol: 0.3 })),
  { at: 12.75, src: "alone/rustle.wav", vol: 0.45 },
  { at: 16.0, src: "alone/crickets.wav", vol: 0.35 },
  { at: OUT_AT - 0.4, src: "alone/buzz.wav", vol: 0.4 },
  { at: OUT_AT + 0.3, src: "alone/powerdown.wav", vol: 0.7 },
  { at: 24.0, src: "alone/ringback.wav", vol: 0.45 },
  { at: FAIL_AT, src: "alone/fail.wav", vol: 0.5 },
  { at: NOSIG_AT, src: "alone/blip.wav", vol: 0.45 },
  { at: 30.0, src: "alone/night.wav", vol: 0.45 },
  { at: SKY_AT, src: "alone/shimmer.wav", vol: 0.5 },
  { at: SHOUT_AT + 0.75, src: "alone/echo.wav", vol: 0.55 },
  { at: 41.3, src: "alone/clock.wav", vol: 0.4 },
  { at: PHONES_AT, src: "alone/buzzall.wav", vol: 0.8 },
  { at: 47.0, src: "alone/notif.wav", vol: 0.55 },
  ...[0, 1, 2, 3].map((i) => ({ at: TYPE_AT + i * 0.2, src: "alone/tap.wav", vol: 0.45 })),
  { at: SENT_AT, src: "alone/send.wav", vol: 0.55 },
  { at: DOTS_AT, src: "alone/typing.wav", vol: 0.35 },
  ...POPS.map((at) => ({ at, src: "audio/pop.wav", vol: 0.28 })),
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.3 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("alone/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.2)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const AloneVideo: React.FC = () => {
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
        camera={{ fov: 35, position: [0, 1, 6], near: 0.05, far: 2000 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
        style={{ filter: "contrast(1.08) saturate(1.28) brightness(1.02)" }}
      >
        <AloneScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <AloneOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
