import { ThreeCanvas } from "@remotion/three";
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Pip, PipPose, defaultPose } from "./Pip";

// TikTok profile picture: square, shown as a circle, so the face sits dead centre
// and everything important stays inside the inner ~80% circle.

const POSE: PipPose = {
  ...defaultPose,
  squash: 1.02,
  armsUp: 0.3,
  wave: 0.62,
  wavePhase: -1.2,
  mouth: 1,
  blink: 0,
  lookX: 0.12,
  lookY: 0.05,
  tilt: -0.1,
  spin: -0.22,
};

const Camera: React.FC = () => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    camera.fov = 30;
    camera.position.set(0.05, 0.15, 3.45);
    camera.lookAt(0.02, 0.04, 0);
    camera.updateProjectionMatrix();
  }, [camera, gl]);
  return null;
};

export const PipAvatar: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #3fd9ff 0%, #1d7bff 48%, #2a2fb8 100%)" }}>
      {/* soft sunburst for energy */}
      <AbsoluteFill
        style={{
          background: "repeating-conic-gradient(from 0deg at 50% 46%, rgba(255,255,255,0.10) 0deg 9deg, rgba(255,255,255,0) 9deg 22.5deg)",
          maskImage: "radial-gradient(circle at 50% 46%, black 15%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(circle at 50% 46%, black 15%, transparent 70%)",
        }}
      />
      {/* warm glow behind the head so the orange separates from the blue */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 46%, rgba(255,240,190,0.55) 0%, rgba(255,240,190,0) 34%)" }} />
      <ThreeCanvas width={width} height={height} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} style={{ filter: "saturate(1.15) contrast(1.05)" }}>
        <Camera />
        <ambientLight intensity={0.55} />
        <hemisphereLight args={["#dff4ff", "#ff9a5a", 0.9]} />
        {/* key: warm, from upper left */}
        <directionalLight position={[-3, 4, 5]} intensity={3.2} color="#fff1dc" />
        {/* cyan rim from behind right for a crisp edge */}
        <directionalLight position={[4, 2, -3]} intensity={3.5} color="#7fe6ff" />
        <directionalLight position={[-4, 1, -3]} intensity={1.6} color="#ffd0a0" />
        <Pip pose={POSE} position={[0, -0.05, 0]} scale={1} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
