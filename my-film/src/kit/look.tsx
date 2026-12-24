/* v11 finish: real bloom, soft contact shadows, focus blur and a film grade, done in the renderer instead of CSS.
 * Put <Look .../> as the LAST child inside <Stage>. Tone mapping moves into this pass, so keep <Exposure value/> as before. */
import { useLayoutEffect, useRef } from "react";
import { useDelayRender } from "remotion";
import { useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import type { EffectComposer as Composer } from "postprocessing";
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
  // a new vector every frame: the library ignores one that is changed in place, so focus would never move
  const target = focus && new THREE.Vector3(...focus);
  const kids = [
    ao > 0 ? <N8AO key="ao" aoRadius={aoRadius} intensity={ao} distanceFalloff={0.6} aoSamples={8} denoiseSamples={4} denoiseRadius={8} halfRes depthAwareUpsampling color="#1a1030" /> : null,
    focus ? <DepthOfField key="dof" target={target} worldFocusRange={range} bokehScale={blur} resolutionScale={0.5} /> : null,
    bloom > 0 ? <Bloom key="bloom" mipmapBlur intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.25} radius={0.72} levels={6} /> : null,
    <ToneMapping key="tm" mode={ToneMappingMode.ACES_FILMIC} />,
  ].filter(Boolean) as React.ReactElement[];
  // The composer and its passes only exist after a few React commits, so the first frame of every tab (and any frame where
  // the set of effects changes) would come out black or stale. Hold the screenshot until they are in, then draw again.
  const advance = useThree((x) => x.advance);
  const { delayRender, continueRender } = useDelayRender();
  const comp = useRef<Composer | null>(null);
  const cfg = `${kids.map((k) => k.key).join()}|${range}|${msaa}`;
  useLayoutEffect(() => {
    const h = delayRender("Look: waiting for the effect passes");
    let n = 0, id = 0;
    const go = () => {
      if ((!comp.current || comp.current.passes.length < 2) && n++ < 400) { id = window.setTimeout(go, 5); return; }
      id = window.setTimeout(() => { advance(performance.now()); continueRender(h); }, 0);
    };
    id = window.setTimeout(go, 0);
    return () => { window.clearTimeout(id); continueRender(h); };
  }, [cfg, advance, delayRender, continueRender]);
  return <EffectComposer ref={comp as never} multisampling={msaa} stencilBuffer={false}>{kids}</EffectComposer>;
};
