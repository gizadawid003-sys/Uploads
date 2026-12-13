import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CoreOverlay } from "./Overlay";
import { CoreScene } from "./scene";
import { CHAOS_AT, LAND_AT, MAP_AT, UTURN_AT } from "./timeline";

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
const WHOOSHES = [2.95, 7.95, 12.95, 15.95, 18.95, 23.95, 30.95, 36.95, 41.95, 50.95, 55.95];
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.0, src: "core/wind.wav", vol: 0.35 },
  { at: 0.2, src: "core/honks.wav", vol: 0.5 },
  { at: UTURN_AT, src: "core/honks.wav", vol: 0.6 },
  { at: UTURN_AT + 0.1, src: "audio/squeak.wav", vol: 0.3 },
  { at: 3.0, src: "core/rumble.wav", vol: 0.38 },
  { at: 3.1, src: "core/lava.wav", vol: 0.5 },
  { at: 8.0, src: "core/hum.wav", vol: 0.45 },
  { at: 8.2, src: "core/hiss.wav", vol: 0.35 },
  { at: 13.0, src: "core/ffwd.wav", vol: 0.5 },
  { at: 13.6, src: "core/cooldown.wav", vol: 0.55 },
  { at: 16.0, src: "core/powerdown.wav", vol: 0.42 },
  { at: 16.2, src: "core/hiss.wav", vol: 0.4 },
  { at: 19.0, src: "core/wind.wav", vol: 0.25 },
  { at: 20.3, src: "core/spin.wav", vol: 0.45 },
  { at: 21.6, src: "audio/boing.wav", vol: 0.25 },
  { at: 24.0, src: "core/waves.wav", vol: 0.4 },
  { at: 24.2, src: "core/shimmer.wav", vol: 0.5 },
  { at: 31.0, src: "core/crickets.wav", vol: 0.3 },
  { at: 32.4, src: "core/zap.wav", vol: 0.5 },
  { at: 33.2, src: "core/blackout.wav", vol: 0.55 },
  { at: 34.4, src: "core/zap.wav", vol: 0.35 },
  { at: 37.0, src: "core/hiss.wav", vol: 0.4 },
  { at: 42.0, src: "core/wind.wav", vol: 0.3 },
  { at: 42.3, src: "core/honks.wav", vol: 0.45 },
  { at: CHAOS_AT, src: "core/honks.wav", vol: 0.65 },
  { at: CHAOS_AT + 0.6, src: "core/flaps.wav", vol: 0.45 },
  { at: 47.5, src: "core/honks.wav", vol: 0.5 },
  { at: 51.1, src: "core/flaps.wav", vol: 0.55 },
  { at: LAND_AT, src: "audio/thud.wav", vol: 0.25 },
  { at: LAND_AT + 0.1, src: "core/coo.wav", vol: 0.6 },
  { at: MAP_AT - 0.2, src: "core/paper.wav", vol: 0.55 },
  { at: 54.6, src: "core/coo.wav", vol: 0.5 },
  { at: 55.2, src: "core/flaps.wav", vol: 0.5 },
  { at: 56.2, src: "core/honks.wav", vol: 0.35 },
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.34 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("core/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.2)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const CoreVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance", logarithmicDepthBuffer: true }}
        camera={{ fov: 35, position: [0, 1, 6], near: 0.05, far: 90000 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
        style={{ filter: "contrast(1.06) saturate(1.18) brightness(1.03)" }}
      >
        <CoreScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <CoreOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
