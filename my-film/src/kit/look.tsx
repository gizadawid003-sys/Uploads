/* v11 finish: real bloom, soft contact shadows, focus blur and a film grade, done in the renderer instead of CSS.
 * Put <Look .../> as the LAST child inside <Stage>. Tone mapping moves into this pass, so keep <Exposure value/> as before. */
import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import type { V3 } from "./index";

export type LookProps = {
  /** 0..1.5: how much bright things glow */
  bloom?: number;
  /** brightness (linear) where the glow starts. 1 = only lamps, fire, magic */
  threshold?: number;
  /** soft shadow where things touch. 0 = off */
  ao?: number;
  aoRadius?: number;
  /** world point that stays sharp. Leave out for no blur */
  focus?: V3;
  /** metres either side of focus that stay sharp */
  range?: number;
  /** 0..6 blur size */
  blur?: number;
  msaa?: number;
};
export const Look: React.FC<LookProps> = ({ bloom = 0.6, threshold = 1, ao = 1.6, aoRadius = 0.5, focus, range = 2.5, blur = 2.2, msaa = 4 }) => {
  const target = useMemo(() => new THREE.Vector3(), []);
  if (focus) target.set(...focus);
  const gl = useThree((s) => s.gl);
  void gl;
  const kids = [
    ao > 0 ? <N8AO key="ao" aoRadius={aoRadius} intensity={ao} distanceFalloff={0.6} aoSamples={8} denoiseSamples={4} denoiseRadius={8} halfRes depthAwareUpsampling color="#1a1030" /> : null,
    focus ? <DepthOfField key="dof" target={target} worldFocusRange={range} bokehScale={blur} resolutionScale={0.5} /> : null,
    bloom > 0 ? <Bloom key="bloom" mipmapBlur intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.25} radius={0.72} levels={6} /> : null,
    <ToneMapping key="tm" mode={ToneMappingMode.ACES_FILMIC} />,
  ].filter(Boolean) as React.ReactElement[];
  return <EffectComposer multisampling={msaa} stencilBuffer={false}>{kids}</EffectComposer>;
};
