import { Composition, Still } from "remotion";
import { ProfilePic } from "./glow/ProfilePic";
import { PART2_DURATION, Part2Video } from "./glow/part2/Part2Video";
import { GLOW_DURATION, GlowVideo } from "./glow/GlowVideo";
import { CAGE_DURATION, CageVideo } from "./glow/cage/CageVideo";
import { PATHS_DURATION, PathsVideo } from "./glow/paths/PathsVideo";
import { SCALE_DURATION, ScaleVideo } from "./glow/scale/ScaleVideo";
import { PRIVATE_DURATION, PrivateVideo } from "./glow/private/PrivateVideo";
import {
  MOTIVATION_DURATION,
  MotivationVideo,
} from "./glow/motivation/MotivationVideo";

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
      <Composition
        id="GlowFitnessVertical"
        component={GlowVideo}
        durationInFrames={GLOW_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: true }}
      />
      <Composition
        id="GlowFitnessVerticalNoMusic"
        component={GlowVideo}
        durationInFrames={GLOW_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: false }}
      />
      <Composition
        id="Part2Vertical"
        component={Part2Video}
        durationInFrames={PART2_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: true }}
      />
      <Composition
        id="Part2VerticalNoMusic"
        component={Part2Video}
        durationInFrames={PART2_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: false }}
      />
      <Composition
        id="MotivationVertical"
        component={MotivationVideo}
        durationInFrames={MOTIVATION_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="CageVertical"
        component={CageVideo}
        durationInFrames={CAGE_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: true }}
      />
      <Composition
        id="CageVerticalNoMusic"
        component={CageVideo}
        durationInFrames={CAGE_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: false }}
      />
      <Composition
        id="PathsVertical"
        component={PathsVideo}
        durationInFrames={PATHS_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: true }}
      />
      <Composition
        id="PathsVerticalNoMusic"
        component={PathsVideo}
        durationInFrames={PATHS_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ withMusic: false }}
      />
      <Composition
        id="ScaleVertical"
        component={ScaleVideo}
        durationInFrames={SCALE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PrivateVertical"
        component={PrivateVideo}
        durationInFrames={PRIVATE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Still
        id="ProfilePic"
        component={ProfilePic}
        width={1080}
        height={1080}
        defaultProps={{ ring: false }}
      />
      <Still
        id="ProfilePicRing"
        component={ProfilePic}
        width={1080}
        height={1080}
        defaultProps={{ ring: true }}
      />
    </>
  );
};
