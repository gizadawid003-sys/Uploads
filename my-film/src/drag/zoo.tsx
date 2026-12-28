import { useCurrentFrame, AbsoluteFill } from "remotion";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import * as THREE from "three";
import { Stage, V3 } from "../kit";
import { Exposure } from "../core/rig";
import { Look } from "../kit/look";
import { Lane, RoofTop, CloudTop } from "../list/outside";
import { Kitchen } from "../list/kitchen";
import { Dragon, GasCan, Jet, Keith, Knight, keithBeak } from "./cast";
import { Hero } from "../tall/pip";
const C: React.FC<{ p: V3; l: V3; f: number }> = ({ p, l, f }) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = f; c.near = 0.05; c.far = 420; c.updateProjectionMatrix(); }); return null; };
export const Zoo: React.FC = () => {
  const n = Math.floor(useCurrentFrame() / 60), t = 1 + n;
  const K = { at: [0, 0, -1] as V3, r: [0, 0.35, 0] as V3 };
  const S = [
    <Lane key="0" t={t}><C p={[0.15, 0.42, 0.55]} l={[0, 0.27, -1]} f={36} /><Keith t={t} {...K} proud={1} look={[0.1, 0.1]} /></Lane>,
    <Lane key="1" t={t}><C p={[1.5, 0.5, -0.4]} l={[0, 0.3, -1]} f={40} /><Keith t={t} at={[0, 0, -1]} open={1} puff={1} neck={0.5} walk={0.2} /><Jet t={t} from={keithBeak({ at: [0, 0, -1], neck: 0.5 })} dir={[0, 0.1, 1]} len={2} w={0.5} /><GasCan at={[-0.4, 0, -1.6]} r={[0, 1.2, 0]} fuel={0.02} nozzle={[-0.1, 0.5, -1.3]} aim={[0, 0.1, 1]} /></Lane>,
    <Lane key="2" t={t}><C p={[0.6, 1.0, 3]} l={[0, 3.2, -9]} f={58} /><Dragon t={t} at={[0, 0, -11]} head={[0, 5.2, -7.6]} hr={[0.35, 0.1, 0]} wings={1} brow={1} jaw={0.4} /><Hero t={t} b={{ p: [0.5, 0, -1], ry: PIr }} /><Keith t={t} at={[-0.3, 0, -1.6]} r={[0, PIr, 0]} /></Lane>,
    <Lane key="3" t={t}><C p={[1.0, 1.4, 2.0]} l={[0, 1.4, -2]} f={50} /><Dragon t={t} at={[0, 0, -8]} head={[0, 1.6, -2.4]} hr={[0.05, 0, 0]} wings={0.4} soot={n > 3 ? 1 : 0} wide={0.5} /></Lane>,
    <RoofTop key="4" t={t} a={0}><C p={[0, 6.2, 5]} l={[0, 5, 0]} f={56} /><Keith t={t} at={[0, 4.6, 0]} /></RoofTop>,
    <Kitchen key="5" t={t} rows={[]}><C p={[0.2, 1.2, 3.2]} l={[-0.3, 0.9, 0]} f={56} /><Knight at={[0, 0, 1]} /><Keith t={t} at={[0.5, 0, 1]} /></Kitchen>,
    <CloudTop key="6" t={t}><C p={[0, 1.2, 4]} l={[0, 1, 0]} f={50} /><Keith t={t} at={[0, 1, 0]} flap={1} proud={1} /></CloudTop>,
    <Lane key="7" t={t}><C p={[0.6, 1.2, 1.6]} l={[0, 1.6, -2]} f={56} /><Dragon t={t} at={[0, 0, -8]} head={[0, 1.6, -2.4]} soot={1} wide={0.5} sad={0.6} /></Lane>,
  ][n % 8];
  return <AbsoluteFill><Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)">{S}<Exposure value={1} /><Look bloom={0.5} threshold={1} ao={0} /></Stage></AbsoluteFill>;
};
const PIr = Math.PI;
