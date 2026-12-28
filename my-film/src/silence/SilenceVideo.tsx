import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SilenceOverlay } from "./Overlay";
import { SilenceScene } from "./scene";
import { OW_AT, STUB_AT } from "./timeline";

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
  { at: 1.42, src: "silence/slap.wav", vol: 0.6 },
  { at: 1.5, src: "silence/mmph.wav", vol: 0.7 },
  { at: 3.95, src: "audio/whoosh.wav", vol: 0.5 },
  { at: 9.3, src: "silence/psst.wav", vol: 0.6 },
  { at: 10.95, src: "audio/whoosh.wav", vol: 0.5 },
  { at: 13.92, src: "silence/h.wav", vol: 0.8 },
  { at: 14.35, src: "silence/slap.wav", vol: 0.75 },
  { at: 14.42, src: "silence/mmph.wav", vol: 0.6 },
  { at: 24.95, src: "audio/whoosh.wav", vol: 0.5 },
  { at: 25.0, src: "silence/drone_a.wav", vol: 0.16 },
  { at: 25.3, src: "silence/tiptoe.wav", vol: 0.45 },
  { at: 30.95, src: "audio/whoosh.wav", vol: 0.5 },
  { at: 31.0, src: "silence/walk.wav", vol: 0.55 },
  { at: 34.4, src: "silence/slowmo.wav", vol: 0.7 },
  { at: STUB_AT, src: "silence/donk.wav", vol: 0.9 },
  { at: OW_AT, src: "silence/ow.wav", vol: 1.0 },
  { at: OW_AT, src: "silence/boom.wav", vol: 0.7 },
  { at: 35.9, src: "silence/alarm.wav", vol: 0.35 },
  { at: 37.62, src: "silence/slap.wav", vol: 0.6 },
  { at: 37.7, src: "silence/crickets.wav", vol: 0.6 },
  { at: 38.3, src: "silence/siren.wav", vol: 0.2 },
  { at: 38.9, src: "silence/drone_b.wav", vol: 0.15 },
  { at: 40.4, src: "silence/van_in.wav", vol: 0.45 },
  { at: 42.6, src: "silence/door_slide.wav", vol: 0.6 },
  { at: 42.8, src: "silence/beam.wav", vol: 0.3 },
  { at: 43.0, src: "silence/tape.wav", vol: 0.8 },
  { at: 43.2, src: "silence/cuffs.wav", vol: 0.8 },
  { at: 43.25, src: "silence/mmph.wav", vol: 0.5 },
  { at: 47.0, src: "silence/slam.wav", vol: 0.9 },
  { at: 47.8, src: "silence/van_out.wav", vol: 0.45 },
  { at: 50.25, src: "silence/flash.wav", vol: 0.8 },
  { at: 53.55, src: "silence/flash.wav", vol: 0.8 },
  { at: 56.0, src: "silence/clank.wav", vol: 0.8 },
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("silence/music.wav")} volume={(f) => interpolate(f, [0, r(0.3)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const SilenceVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  // slow-mo: desaturate and push contrast while time crawls
  const slow = Math.max(0, Math.min(1, (t - 34.4) / 0.2)) * (1 - Math.max(0, Math.min(1, (t - 35.55) / 0.08)));
  const filter = `contrast(${1.08 + slow * 0.12}) saturate(${1.3 * (1 - slow * 0.5)}) brightness(1.03)`;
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
        style={{ filter }}
      >
        <SilenceScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <SilenceOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
