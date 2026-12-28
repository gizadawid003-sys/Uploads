import * as THREE from "three";

// 3-step toon ramp: gives the flat, cel-shaded "cartoon in 3D" look.
const ramp = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
export const toonRamp = new THREE.DataTexture(ramp, 3, 1, THREE.RGBAFormat);
toonRamp.minFilter = THREE.NearestFilter;
toonRamp.magFilter = THREE.NearestFilter;
toonRamp.generateMipmaps = false;
toonRamp.needsUpdate = true;

export const Toon: React.FC<{ color: string; side?: THREE.Side }> = ({ color, side }) => (
  <meshToonMaterial color={color} gradientMap={toonRamp} side={side} />
);

// Inverted-hull outline material (render back faces of a slightly bigger copy, in black).
export const outlineMaterial = new THREE.MeshBasicMaterial({ color: "#1b1020", side: THREE.BackSide });

// Smooth physically based material for the environments.
export const Flat: React.FC<{
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  map?: THREE.Texture;
  roughness?: number;
  metalness?: number;
}> = ({ color, emissive, emissiveIntensity, map, roughness = 0.85, metalness = 0 }) => (
  <meshStandardMaterial
    color={color}
    map={map ?? null}
    roughness={roughness}
    metalness={metalness}
    emissive={emissive ?? "#000000"}
    emissiveIntensity={emissiveIntensity ?? 0}
  />
);

// Deterministic RNG so every render of a frame is identical.
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
