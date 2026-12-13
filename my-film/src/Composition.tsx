import { Composition } from "remotion";
import { GLOW_DURATION, GlowVideo } from "./glow/GlowVideo";

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="GlowFitness"
        component={GlowVideo}
        durationInFrames={GLOW_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ withMusic: true }}
      />
      <Composition
        id="GlowFitnessNoMusic"
        component={GlowVideo}
        durationInFrames={GLOW_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ withMusic: false }}
      />
    </>
  );
};
