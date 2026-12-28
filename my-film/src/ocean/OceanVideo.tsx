import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { OceanOverlay } from "./Overlay";
import { OceanScene } from "./scene";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const FilmLook: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(2,6,14,0.42) 100%)" }} />
      <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.16 }}>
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
const WHOOSHES = [2.95, 7.95, 12.95, 19.95, 25.95, 32.95, 35.45, 39.95, 44.95, 52.95, 54.95, 56.95];
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.45, src: "ocean/chain.wav", vol: 0.55 },
  { at: 0.95, src: "ocean/chain.wav", vol: 0.6 },
  { at: 1.5, src: "ocean/chain.wav", vol: 0.7 },
  { at: 1.72, src: "ocean/pop.wav", vol: 0.9 },
  { at: 1.74, src: "audio/whoosh.wav", vol: 0.45 },
  { at: 1.85, src: "ocean/drain.wav", vol: 0.7 },
  { at: 2.32, src: "ocean/thud.wav", vol: 0.85 },
  { at: 3.0, src: "ocean/rush.wav", vol: 0.55 },
  { at: 3.35, src: "audio/whoosh.wav", vol: 0.4 },
  { at: 8.0, src: "ocean/flop.wav", vol: 0.55 },
  { at: 11.5, src: "audio/whoosh.wav", vol: 0.45 },
  { at: 12.4, src: "ocean/splat.wav", vol: 0.75 },
  { at: 13.0, src: "ocean/steps_walk.wav", vol: 0.5 },
  { at: 20.0, src: "ocean/steps_edge.wav", vol: 0.45 },
  { at: 23.1, src: "ocean/pebble.wav", vol: 0.7 },
  { at: 26.0, src: "ocean/steps_deep.wav", vol: 0.4 },
  { at: 29.4, src: "ocean/groan.wav", vol: 0.45 },
  { at: 36.4, src: "ocean/fall.wav", vol: 0.6 },
  { at: 38.2, src: "ocean/boom.wav", vol: 0.85 },
  { at: 45.0, src: "ocean/wind.wav", vol: 0.28 },
  { at: 45.3, src: "ocean/gasp.wav", vol: 0.5 },
  { at: 48.5, src: "ocean/creak.wav", vol: 0.45 },
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.4 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("ocean/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.3)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const OceanVideo: React.FC = () => {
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
        style={{ filter: "contrast(1.08) saturate(1.25) brightness(1.03)" }}
      >
        <OceanScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <OceanOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
