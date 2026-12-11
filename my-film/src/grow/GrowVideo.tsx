import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { GrowOverlay } from "./Overlay";
import { GrowScene } from "./scene";

export const growSchema = z.object({
  // Path inside /public of a recorded voiceover (e.g. "audio/vo.m4a"). Empty = none.
  voiceover: z.string(),
});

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
  { at: 0.0, src: "grow/riser_short.wav", vol: 0.5 },
  { at: 3.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 10.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 13.2, src: "audio/ding.wav", vol: 0.7 },
  { at: 20.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 21.2, src: "grow/riser_short.wav", vol: 0.45 },
  { at: 22.3, src: "grow/horn.wav", vol: 0.5 },
  { at: 24.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 25.4, src: "grow/riser_short.wav", vol: 0.4 },
  { at: 30.95, src: "audio/whoosh.wav", vol: 0.55 },
  { at: 31.3, src: "grow/riser_long.wav", vol: 0.5 },
  { at: 35.0, src: "grow/boom.wav", vol: 0.7 },
  { at: 40.0, src: "grow/scratch.wav", vol: 0.8 },
  { at: 42.5, src: "grow/rewind.wav", vol: 0.6 },
  { at: 42.9, src: "audio/pop.wav", vol: 0.5 },
  { at: 44.2, src: "audio/pop.wav", vol: 0.5 },
  { at: 46.4, src: "grow/heartbeat.wav", vol: 0.8 },
  { at: 46.6, src: "audio/pop.wav", vol: 0.5 },
  { at: 52.05, src: "grow/crack.wav", vol: 0.9 },
  { at: 52.5, src: "grow/crack.wav", vol: 0.6 },
  { at: 53.1, src: "audio/thud.wav", vol: 0.8 },
];

const Sounds: React.FC<{ voiceover: string }> = ({ voiceover }) => {
  const { fps } = useVideoConfig();
  const r = (s: number) => Math.round(s * fps);
  const duck = voiceover ? 0.35 : 1;
  return (
    <>
      <Audio
        src={staticFile("grow/music.wav")}
        volume={(f) => duck * 0.8 * interpolate(f, [0, r(0.3)], [0, 1], clamp)}
      />
      <Sequence from={0} durationInFrames={r(11)} layout="none">
        <Audio src={staticFile("grow/ticks.wav")} volume={0.55} />
      </Sequence>
      {SFX.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
      {voiceover && <Audio src={staticFile(voiceover)} volume={1} />}
    </>
  );
};

export const GrowVideo: React.FC<z.infer<typeof growSchema>> = ({ voiceover }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const freeze = t >= 40 && t < 46.2 ? Math.min(1, (t - 40) / 0.15) * (1 - Math.max(0, Math.min(1, (t - 45.6) / 0.6))) : 0;
  const filter = `contrast(${1.08 + freeze * 0.1}) saturate(${1.32 * (1 - freeze * 0.85)}) brightness(${1.03 - freeze * 0.08})`;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: 35, position: [0, 1, 6], near: 0.05, far: 9000 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
        style={{ filter }}
      >
        <GrowScene t={t} />
      </ThreeCanvas>
      <FilmLook />
      <GrowOverlay t={t} />
      <Sounds voiceover={voiceover} />
    </AbsoluteFill>
  );
};
