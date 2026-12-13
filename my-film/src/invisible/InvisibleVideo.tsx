import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { InvisibleOverlay } from "./Overlay";
import { InvisibleScene, thermalAt } from "./scene";
import { BARS_AT, BONK_AT, CAM_OFF, CAM_ON, CENSOR_AT, DRESS_AT, DROP_IC, LINES, LOCK_AT, REVEAL_AT, REWIND_AT, REWIND_END, SCREAM_AT, STRIP_AT, VANISH_AT } from "./timeline";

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
const WHOOSHES = [2.95, 7.95, 15.95, 22.95, 30.95, 37.95, 45.95, 53.95, 55.95];
const POPS = LINES.map((l) => l.a);
const SFX: { at: number; src: string; vol: number }[] = [
  { at: 0.0, src: "invisible/street.wav", vol: 0.3 },
  { at: VANISH_AT, src: "invisible/poof.wav", vol: 0.7 },
  { at: 1.4, src: "invisible/sip.wav", vol: 0.12 },
  ...[0, 1, 2, 3, 4].map((i) => ({ at: 3.05 + i * 0.3, src: "invisible/step.wav", vol: 0.3 })),
  { at: SCREAM_AT, src: "invisible/scream.wav", vol: 0.55 },
  { at: DROP_IC + 0.32, src: "invisible/splat.wav", vol: 0.6 },
  ...[0, 1, 2, 3].map((i) => ({ at: 6.7 + i * 0.22, src: "invisible/step.wav", vol: 0.3 })),
  ...[0, 1, 2, 3].map((i) => ({ at: STRIP_AT + 0.3 + i * 0.07, src: "invisible/thud.wav", vol: 0.45 })),
  { at: 9.6, src: "invisible/gasp.wav", vol: 0.45 },
  { at: 11.0, src: "invisible/dreamy.wav", vol: 0.55 },
  { at: CENSOR_AT, src: "invisible/bleep.wav", vol: 0.6 },
  { at: CENSOR_AT, src: "invisible/scratch.wav", vol: 0.55 },
  { at: 16.4, src: "invisible/ray.wav", vol: 0.4 },
  { at: 18.1, src: "invisible/ray.wav", vol: 0.4 },
  { at: BONK_AT, src: "invisible/bonk.wav", vol: 0.75 },
  { at: BONK_AT + 0.1, src: "invisible/twinkle.wav", vol: 0.35 },
  { at: 20.3, src: "invisible/sip.wav", vol: 0.25 },
  { at: 23.0, src: "invisible/scanner.wav", vol: 0.5 },
  { at: REVEAL_AT, src: "invisible/whip.wav", vol: 0.5 },
  { at: LOCK_AT, src: "invisible/lock.wav", vol: 0.55 },
  { at: 27.35, src: "invisible/stinger.wav", vol: 0.6 },
  { at: REWIND_AT, src: "invisible/rewind.wav", vol: 0.55 },
  { at: 36.9, src: "invisible/sip.wav", vol: 0.35 },
  ...[0, 1, 2, 3, 4].map((i) => ({ at: 38.0 + i * 0.26, src: "invisible/squelch.wav", vol: 0.35 })),
  { at: 44.3, src: "invisible/crickets.wav", vol: 0.45 },
  ...[0, 1, 2].map((i) => ({ at: 46.0 + i * 0.27, src: "invisible/step.wav", vol: 0.3 })),
  { at: CAM_ON, src: "invisible/scanner.wav", vol: 0.3 },
  { at: BARS_AT, src: "invisible/bleep.wav", vol: 0.28 },
  { at: CAM_OFF + 0.05, src: "invisible/shutter.wav", vol: 0.5 },
  ...[0, 1, 2, 3].map((i) => ({ at: 52.8 + i * 0.25, src: "invisible/step.wav", vol: 0.3 })),
  { at: DRESS_AT, src: "invisible/zipup.wav", vol: 0.5 },
  { at: 55.2, src: "invisible/clink.wav", vol: 0.45 },
  ...POPS.map((at) => ({ at, src: "audio/pop.wav", vol: 0.28 })),
  ...WHOOSHES.map((at) => ({ at, src: "audio/whoosh.wav", vol: 0.3 })),
];

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("invisible/music.wav")} volume={(f) => 0.6 * interpolate(f, [0, r(0.2)], [0, 1], clamp)} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const InvisibleVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* thermal false-colour: brightness -> black, purple, magenta, red, orange, yellow, white */}
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="thermal" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.03 0.22 0.55 0.85 0.98 1 1" />
            <feFuncG type="table" tableValues="0 0 0.04 0.2 0.5 0.82 1" />
            <feFuncB type="table" tableValues="0.1 0.38 0.52 0.32 0.06 0.15 0.85" />
          </feComponentTransfer>
        </filter>
      </svg>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: 35, position: [0, 1, 6], near: 0.05, far: 2000 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
        style={{ filter: thermalAt(t) ? "url(#thermal) contrast(1.1)" : t >= REWIND_AT && t < REWIND_END ? "saturate(0.6) contrast(1.15) hue-rotate(-12deg) blur(1px)" : "contrast(1.08) saturate(1.28) brightness(1.02)" }}
      >
        <InvisibleScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <InvisibleOverlay t={t} />
      <Sounds />
    </AbsoluteFill>
  );
};
