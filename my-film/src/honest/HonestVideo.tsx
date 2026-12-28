import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { HonestOverlay } from "./Overlay";
import { HonestScene } from "./scene";
import { AD1_AT, AD2_AT, FLIP_AT, GAVEL_AT, GIFT_OPEN, LINES, NOTSURE_AT, PAPER_OPEN, ZIP_AT } from "./timeline";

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
const WHOOSHES = [2.95, 8.95, 15.95, 22.95, 29.95, 37.95, 43.95, 55.95];
const POPS = LINES.map((l) => l.a);
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.0, src: "honest/street.wav", vol: 0.35 },
  { at: ZIP_AT, src: "honest/zip.wav", vol: 0.6 },
  { at: ZIP_AT + 0.35, src: "honest/mmm.wav", vol: 0.45 },
  { at: 3.2, src: "honest/chatter.wav", vol: 0.4 },
  { at: 5.2, src: "honest/countdown.wav", vol: 0.5 },
  { at: 8.2, src: "honest/ding.wav", vol: 0.5 },
  { at: 9.0, src: "honest/street.wav", vol: 0.3 },
  { at: 11.3, src: "honest/crickets.wav", vol: 0.45 },
  { at: GIFT_OPEN, src: "honest/rip.wav", vol: 0.55 },
  { at: 14.7, src: "honest/sadtrombone.wav", vol: 0.4 },
  { at: 16.0, src: "honest/street.wav", vol: 0.3 },
  { at: AD1_AT, src: "honest/glitch.wav", vol: 0.5 },
  { at: AD2_AT, src: "honest/glitch.wav", vol: 0.5 },
  { at: 23.0, src: "honest/room.wav", vol: 0.4 },
  { at: 25.2, src: "honest/gasp.wav", vol: 0.45 },
  { at: GAVEL_AT, src: "honest/gavel.wav", vol: 0.7 },
  { at: 30.0, src: "honest/crowd.wav", vol: 0.4 },
  { at: NOTSURE_AT + 0.2, src: "honest/crickets.wav", vol: 0.4 },
  { at: 36.2, src: "honest/murmur.wav", vol: 0.45 },
  { at: 38.0, src: "honest/street.wav", vol: 0.3 },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ at: 40.9 + i * 0.42, src: "honest/step.wav", vol: 0.25 })),
  { at: 44.0, src: "honest/birds.wav", vol: 0.4 },
  { at: PAPER_OPEN - 0.4, src: "honest/paper.wav", vol: 0.6 },
  { at: 47.0, src: "honest/paper.wav", vol: 0.3 },
  { at: FLIP_AT, src: "honest/paper.wav", vol: 0.6 },
  { at: 54.6, src: "audio/boing.wav", vol: 0.2 },
  ...POPS.map((at) => ({ at, src: "audio/pop.wav", vol: 0.28 })),
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.3 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("honest/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.2)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const HonestVideo: React.FC = () => {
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
        <HonestScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <HonestOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
