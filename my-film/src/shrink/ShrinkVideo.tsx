import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ShrinkOverlay } from "./Overlay";
import { ShrinkScene } from "./scene";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const FilmLook: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(10,6,4,0.4) 100%)" }} />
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
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.9, src: "shrink/zap.wav", vol: 0.35 },
  { at: 3.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 4.1, src: "shrink/zap.wav", vol: 0.55 },
  { at: 8.5, src: "audio/pop.wav", vol: 0.4 },
  { at: 10.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 11.1, src: "shrink/zap.wav", vol: 0.5 },
  { at: 14.5, src: "shrink/steps.wav", vol: 0.55 },
  { at: 17.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 18.1, src: "shrink/zap.wav", vol: 0.5 },
  { at: 21.6, src: "shrink/purr.wav", vol: 0.6 },
  { at: 22.85, src: "audio/whoosh.wav", vol: 0.3 },
  { at: 23.05, src: "audio/pop.wav", vol: 0.55 },
  { at: 24.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 25.1, src: "shrink/zap.wav", vol: 0.5 },
  { at: 28.5, src: "shrink/ping.wav", vol: 0.7 },
  { at: 30.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 31.1, src: "shrink/zap.wav", vol: 0.55 },
  { at: 33.3, src: "shrink/roll.wav", vol: 0.6 },
  { at: 34.45, src: "shrink/clink.wav", vol: 0.7 },
  { at: 37.3, src: "shrink/riser_long.wav", vol: 0.45 },
  { at: 40.0, src: "shrink/scratch.wav", vol: 0.8 },
  { at: 42.5, src: "shrink/rewind.wav", vol: 0.6 },
  { at: 42.9, src: "audio/pop.wav", vol: 0.5 },
  { at: 44.3, src: "audio/pop.wav", vol: 0.5 },
  { at: 45.6, src: "shrink/wind.wav", vol: 0.32 },
  { at: 46.4, src: "shrink/heartbeat.wav", vol: 0.7 },
  { at: 46.8, src: "audio/pop.wav", vol: 0.5 },
  { at: 47.6, src: "shrink/crackle.wav", vol: 0.38 },
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("shrink/music.wav")} volume={(f) => interpolate(f, [0, r(0.3)], [0, 1], clamp)} />
      <Audio src={staticFile("shrink/ticks.wav")} volume={0.45} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const ShrinkVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const freeze = t >= 40 && t < 46.2 ? Math.min(1, (t - 40) / 0.15) * (1 - Math.max(0, Math.min(1, (t - 45.6) / 0.6))) : 0;
  const cold = t >= 45.6 && t < 54 ? Math.min(1, (t - 45.6) / 3) : 0;
  const filter = `contrast(${1.08 + freeze * 0.1}) saturate(${1.3 * (1 - freeze * 0.85) * (1 - cold * 0.35)}) brightness(${1.03 - freeze * 0.08}) hue-rotate(${cold * -8}deg)`;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance", logarithmicDepthBuffer: true }}
        camera={{ fov: 35, position: [0, 1, 6], near: 0.01, far: 9000 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
        style={{ filter }}
      >
        <ShrinkScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <ShrinkOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
