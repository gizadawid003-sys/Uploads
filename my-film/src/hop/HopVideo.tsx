import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Overlay } from "./Overlay";
import { toReal, useT } from "./time";
import { MOON_LAND_CUT, MOON_START, MOON_TOUCHDOWN, SEGMENTS, segmentAt } from "./timeline";
import { Exposure, WORLD_COMPONENTS } from "./worlds";

const Scene3D: React.FC = () => {
  const frame = useT();
  const seg = segmentAt(frame);
  const World = WORLD_COMPONENTS[seg.world];
  return (
    <>
      <Exposure world={seg.world} />
      <World key={seg.world} seg={seg} local={frame - seg.from} frame={frame} />
    </>
  );
};

// Camera-like finishing done in the 2D layer (deterministic and cheap):
// a filmic tone curve on the renderer, then vignette, gentle grade and film grain.
const FilmLook: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(10,6,4,0.42) 100%)" }} />
      <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.18 }}>
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(frame) % 97} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </>
  );
};

const GARDEN = SEGMENTS[0];
const CLOUDS = SEGMENTS.find((s) => s.world === "clouds")!;

const Sounds: React.FC = () => {
  const { fps } = useVideoConfig();
  const r = (t: number) => toReal(t, fps);
  return (
  <>
    <Audio src={staticFile("audio/music.wav")} volume={(f) => interpolate(f, [0, 12], [0.25, 0.55], { extrapolateRight: "clamp" })} />
    <Sequence from={r(GARDEN.climbStart - 2)} layout="none">
      <Audio src={staticFile("audio/boing.wav")} volume={0.6} />
    </Sequence>
    <Sequence from={r(8)} layout="none">
      <Audio src={staticFile("audio/squeak.wav")} volume={0.3} />
    </Sequence>
    {SEGMENTS.slice(1).map((s) => (
      <Sequence key={s.from} from={r(s.from - 26)} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.65} />
      </Sequence>
    ))}
    {SEGMENTS.slice(1).map((s) => (
      <Sequence key={`p${s.from}`} from={r(s.from)} layout="none">
        <Audio src={staticFile("audio/pop.wav")} volume={0.4} />
      </Sequence>
    ))}
    <Sequence from={r(CLOUDS.from + 15)} layout="none">
      <Audio src={staticFile("audio/plane.wav")} volume={0.6} />
    </Sequence>
    <Sequence from={r(MOON_START + MOON_LAND_CUT - 26)} layout="none">
      <Audio src={staticFile("audio/whoosh.wav")} volume={0.7} />
    </Sequence>
    <Sequence from={r(MOON_START + MOON_TOUCHDOWN)} layout="none">
      <Audio src={staticFile("audio/thud.wav")} volume={0.9} />
    </Sequence>
    <Sequence from={r(MOON_START + MOON_TOUCHDOWN + 100)} layout="none">
      <Audio src={staticFile("audio/ding.wav")} volume={0.5} />
    </Sequence>
  </>
  );
};

export const HopVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: 42, position: [0, 1, 4], near: 0.1, far: 9000 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
        style={{ filter: "contrast(1.1) saturate(1.38) brightness(1.03)" }}
      >
        <Scene3D />
      </ThreeCanvas>
      <FilmLook />
      <Overlay />
      <Sounds />
    </AbsoluteFill>
  );
};
