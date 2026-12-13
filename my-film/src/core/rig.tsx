import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { V3 } from "./world";

export type Cam = { pos: V3; look: V3; fov: number; near?: number; far?: number };
/* ---------------- R3F helpers ---------------- */
export const CameraRig: React.FC<{ c: Cam; shake?: V3 }> = ({ c, shake = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(c.pos[0] + shake[0], c.pos[1] + shake[1], c.pos[2] + shake[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(c.look[0] + shake[0], c.look[1] + shake[1], c.look[2]);
    camera.fov = c.fov;
    camera.near = c.near ?? 0.05;
    camera.far = c.far ?? 90000;
    camera.updateProjectionMatrix();
  });
  return null;
};
export const Exposure: React.FC<{ value: number }> = ({ value }) => {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = value;
  });
  return null;
};
export const Fog: React.FC<{ color: string; density: number }> = ({ color, density }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    scene.fog = new THREE.FogExp2(color, density);
    return () => {
      scene.fog = null;
    };
  }, [scene, color, density]);
  return null;
};
export const Sun: React.FC<{ target: V3; dir: V3; size: number; dist: number; color: string; intensity: number }> = ({ target, dir, size, dist, color, intensity }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.radius = 3;
    return l;
  }, []);
  useLayoutEffect(() => {
    const d = new THREE.Vector3(...dir).normalize().multiplyScalar(dist);
    light.color.set(color);
    light.intensity = intensity;
    light.position.set(target[0] + d.x, target[1] + d.y, target[2] + d.z);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    light.shadow.bias = -0.0004 * (dist > 1000 ? 0.3 : 1);
    light.shadow.normalBias = size > 1000 ? 8 : 0.04;
    const c = light.shadow.camera;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = dist * 0.02;
    c.far = dist * 2.5;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

/** Physical sky that follows the camera (the set is km wide), plus image lighting.
 *  The scene's own environment stays dim (so the sun casts readable shadows); water gets
 *  a full-strength sky reflection through its own envMap. */
export const DaySky: React.FC<{ sun: V3; turbidity: number; rayleigh: number; center: V3; envIntensity: number }> = ({ sun, turbidity, rayleigh, center, envIntensity }) => {
  const { gl, scene } = useThree();
  const [sx, sy, sz] = sun;
  const make = () => {
    const sky = new Sky();
    sky.scale.setScalar(4000);
    const u = sky.material.uniforms;
    u.turbidity.value = turbidity;
    u.rayleigh.value = rayleigh;
    u.mieCoefficient.value = 0.0025;
    u.mieDirectionalG.value = 0.8;
    u.sunPosition.value.set(sx, sy, sz).normalize();
    return sky;
  };
  const sky = useMemo(make, [sx, sy, sz, turbidity, rayleigh]);
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new THREE.Scene();
    envScene.add(make());
    const rt = pmrem.fromScene(envScene, 0, 1, 5000);
    pmrem.dispose();
    return rt;
  }, [gl, sx, sy, sz, turbidity, rayleigh]);
  useLayoutEffect(() => {
    scene.environment = env.texture;
    scene.environmentIntensity = envIntensity;
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      if (o.userData.reflect && m && m.envMap !== env.texture) {
        m.envMap = env.texture;
        m.needsUpdate = true;
      }
    });
  });
  useLayoutEffect(
    () => () => {
      scene.environment = null;
      env.dispose();
      sky.material.dispose();
    },
    [env, sky, scene],
  );
  return <primitive object={sky} position={center} />;
};

