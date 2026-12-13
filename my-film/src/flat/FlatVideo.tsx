import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FlatOverlay } from "./Overlay";
import { FlatScene } from "./scene";
import { BONK_AT, COIN_AT, COLLAPSE_AT, LIT_AT, REVEAL_AT, THROW_AT, TOP_AT } from "./timeline";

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
const WHOOSHES = [2.95, 8.95, 15.95, 22.95, 28.95, 39.95, 43.95, 45.75, 49.95, 54.95];
const STEPS = Array.from({ length: 30 }).map((_, i) => 29.4 + i * 0.36 * (1 + i * 0.03)).filter((s) => s < 39.6);
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.0, src: "flat/whirr.wav", vol: 0.45 },
  { at: 3.6, src: "flat/stretch.wav", vol: 0.55 },
  { at: 6.6, src: "flat/ding.wav", vol: 0.4 },
  ...Array.from({ length: 6 }).map((_, i) => ({ at: 9.4 + i * 0.4, src: "flat/plink.wav", vol: 0.3 })),
  ...Array.from({ length: 4 }).map((_, i) => ({ at: 12.6 + i * 0.35, src: "audio/squeak.wav", vol: 0.18 })),
  { at: 16.4, src: "flat/slosh.wav", vol: 0.6 },
  { at: 19.6, src: "flat/air.wav", vol: 0.45 },
  { at: LIT_AT - 0.05, src: "flat/sunrise.wav", vol: 0.55 },
  { at: 25.1, src: "flat/tick.wav", vol: 0.45 },
  { at: 29.2, src: "flat/thinwind.wav", vol: 0.5 },
  ...STEPS.map((at, i) => ({ at, src: at > 35.5 ? "flat/chink.wav" : "flat/step.wav", vol: at > 35.5 ? 0.32 : 0.26 + 0.002 * i })),
  { at: 40.0, src: "flat/scrape.wav", vol: 0.45 },
  { at: TOP_AT, src: "audio/thud.wav", vol: 0.25 },
  { at: REVEAL_AT, src: "flat/sting.wav", vol: 0.6 },
  { at: REVEAL_AT + 0.1, src: "flat/clang.wav", vol: 0.32 },
  { at: COIN_AT, src: "flat/coin.wav", vol: 0.55 },
  { at: COIN_AT + 0.25, src: "flat/click.wav", vol: 0.5 },
  { at: THROW_AT, src: "flat/throw.wav", vol: 0.5 },
  { at: BONK_AT, src: "flat/bonk.wav", vol: 0.6 },
  { at: BONK_AT + 0.35, src: "flat/tweet.wav", vol: 0.3 },
  { at: COLLAPSE_AT, src: "flat/collapse.wav", vol: 0.5 },
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.32 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("flat/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.2)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const FlatVideo: React.FC = () => {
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
        <FlatScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <FlatOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
