import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Overlay } from "./Overlay";
import { SEGMENTS, segmentAt } from "./timeline";
import { MOON_LAND_CUT, MOON_TOUCHDOWN, WORLD_COMPONENTS } from "./worlds";

const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  const seg = segmentAt(frame);
  const World = WORLD_COMPONENTS[seg.world];
  return <World key={seg.world} seg={seg} local={frame - seg.from} frame={frame} />;
};

const MOON = SEGMENTS[SEGMENTS.length - 1].from;

const Sounds: React.FC = () => (
  <>
    <Audio
      src={staticFile("audio/music.wav")}
      volume={(f) => interpolate(f, [0, 10], [0, 0.55], { extrapolateRight: "clamp" })}
    />
    {/* jump */}
    <Sequence from={110} layout="none">
      <Audio src={staticFile("audio/boing.wav")} volume={0.7} />
    </Sequence>
    {/* wave squeak in the garden */}
    <Sequence from={24} layout="none">
      <Audio src={staticFile("audio/squeak.wav")} volume={0.35} />
    </Sequence>
    {/* whoosh into each new world + x10 pop */}
    {SEGMENTS.slice(1).map((s) => (
      <Sequence key={s.from} from={s.from - 26} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.65} />
      </Sequence>
    ))}
    {SEGMENTS.slice(1).map((s) => (
      <Sequence key={`p${s.from}`} from={s.from} layout="none">
        <Audio src={staticFile("audio/pop.wav")} volume={0.5} />
      </Sequence>
    ))}
    {/* plane flyby in the cloud world */}
    <Sequence from={630 + 15} layout="none">
      <Audio src={staticFile("audio/plane.wav")} volume={0.6} />
    </Sequence>
    {/* cut to the Moon's surface + touchdown + flag */}
    <Sequence from={MOON + MOON_LAND_CUT - 26} layout="none">
      <Audio src={staticFile("audio/whoosh.wav")} volume={0.7} />
    </Sequence>
    <Sequence from={MOON + MOON_TOUCHDOWN} layout="none">
      <Audio src={staticFile("audio/thud.wav")} volume={0.9} />
    </Sequence>
    <Sequence from={MOON + MOON_TOUCHDOWN + 100} layout="none">
      <Audio src={staticFile("audio/ding.wav")} volume={0.5} />
    </Sequence>
  </>
);

export const HopVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ fov: 42, position: [0, 1, 4], near: 0.1, far: 9000 }}
      >
        <Scene3D />
      </ThreeCanvas>
      <Overlay />
      <Sounds />
    </AbsoluteFill>
  );
};
