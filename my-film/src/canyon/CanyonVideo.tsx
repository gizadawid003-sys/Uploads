import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CanyonOverlay } from "./Overlay";
import { CanyonScene } from "./scene";
import { BOOP_AT, BREACH_AT, JUMP_AT, SPLASH_AT } from "./timeline";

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
const WHOOSHES = [2.95, 7.95, 11.95, 17.95, 21.95, 31.95, 43.95, 49.95, 54.95];
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.0, src: "canyon/lap.wav", vol: 0.5 },
  { at: 0.3, src: "canyon/ping.wav", vol: 0.35 },
  { at: 1.4, src: "canyon/ping.wav", vol: 0.4 },
  { at: 0.6, src: "canyon/swell.wav", vol: 0.55 },
  { at: 3.0, src: "canyon/wind.wav", vol: 0.35 },
  { at: 8.4, src: "canyon/slam.wav", vol: 0.42 },
  { at: 9.0, src: "canyon/slam.wav", vol: 0.48 },
  { at: 10.2, src: "audio/ding.wav", vol: 0.4 },
  { at: 12.2, src: "canyon/rush.wav", vol: 0.6 },
  { at: 12.3, src: "canyon/tick.wav", vol: 0.4 },
  { at: 18.9, src: "canyon/blips.wav", vol: 0.45 },
  { at: 22.2, src: "canyon/steps.wav", vol: 0.45 },
  { at: JUMP_AT, src: "audio/boing.wav", vol: 0.35 },
  { at: JUMP_AT + 0.05, src: "audio/whoosh.wav", vol: 0.35 },
  { at: SPLASH_AT, src: "canyon/splash.wav", vol: 0.85 },
  { at: 26.0, src: "canyon/underwater.wav", vol: 0.4 },
  { at: 26.05, src: "canyon/bubbles.wav", vol: 0.5 },
  { at: 32.0, src: "canyon/lap.wav", vol: 0.45 },
  { at: 32.0, src: "canyon/paddle.wav", vol: 0.5 },
  { at: 33.4, src: "canyon/sonar.wav", vol: 0.3 },
  { at: 36.8, src: "canyon/bubbles.wav", vol: 0.35 },
  { at: 38.3, src: "canyon/creak.wav", vol: 0.35 },
  { at: 39.6, src: "canyon/heartbeat.wav", vol: 0.28 },
  { at: BREACH_AT - 0.1, src: "canyon/surge.wav", vol: 0.8 },
  { at: BREACH_AT + 0.05, src: "canyon/splash.wav", vol: 0.7 },
  { at: 41.5, src: "audio/squeak.wav", vol: 0.45 },
  { at: 44.2, src: "canyon/wake.wav", vol: 0.5 },
  { at: 47.0, src: "audio/ding.wav", vol: 0.35 },
  { at: 50.3, src: "canyon/wake.wav", vol: 0.45 },
  { at: BOOP_AT, src: "canyon/boop.wav", vol: 0.8 },
  { at: BOOP_AT + 0.05, src: "canyon/splash.wav", vol: 0.45 },
  { at: BOOP_AT + 0.1, src: "audio/pop.wav", vol: 0.5 },
  { at: 55.0, src: "canyon/lap.wav", vol: 0.4 },
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.36 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("canyon/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.2)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const CanyonVideo: React.FC = () => {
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
        <CanyonScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <CanyonOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
