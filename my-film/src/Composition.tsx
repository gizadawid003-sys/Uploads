import { Composition, Still } from "remotion";
import { ProfilePic } from "./glow/ProfilePic";
import { PART2_DURATION, Part2Video } from "./glow/part2/Part2Video";
import { GLOW_DURATION, GlowVideo } from "./glow/GlowVideo";
import { CAGE_DURATION, CageVideo } from "./glow/cage/CageVideo";
import { PATHS_DURATION, PathsVideo } from "./glow/paths/PathsVideo";
import { SCALE_DURATION, ScaleVideo } from "./glow/scale/ScaleVideo";
import { PRIVATE_DURATION, PrivateVideo } from "./glow/private/PrivateVideo";
import { SIXMONTHS_DURATION, SixMonthsVideo } from "./glow/sixmonths/SixMonthsVideo";
import { NOBODY_DURATION, NobodyVideo } from "./glow/nobody/NobodyVideo";
import { SCREEN_DURATION, ScreenVideo } from "./glow/screen/ScreenVideo";
import { CONSISTENCY_DURATION, ConsistencyVideo } from "./glow/consistency/ConsistencyVideo";
import { SCREEN2_DURATION, Screen2Video } from "./glow/screen2/Screen2Video";
import { TIRED_DURATION, TiredVideo } from "./glow/tired/TiredVideo";
import { SAME24_DURATION, Same24Video } from "./glow/same24/scenes";
import { STARE_DURATION, StareVideo } from "./glow/stare/scenes";
import { SCHOOL5_DURATION, School5MusicVideo, School5Video } from "./glow/school5/scenes";
import { PLAN5_DURATION, Plan5MusicVideo, Plan5Video } from "./glow/plan5/scenes";
import { LAUGH6_DURATION, Laugh6MusicVideo, Laugh6Video } from "./glow/laugh6/scenes";
import { SIGN6_DURATION, Sign6MusicVideo, Sign6Video } from "./glow/sign6/scenes";
import { LOOK6_DURATION, Look6Video } from "./glow/look6/scenes";
import { MONDAY6_DURATION, Monday6Video } from "./glow/monday6/scenes";
import { HOURS7_DURATION, Hours7Video } from "./glow/hours7/scenes";
import { FACE8_DURATION, Face8Video } from "./glow/face8/scenes";
import { TRADE8_DURATION, Trade8Video } from "./glow/trade8/scenes";
import { FAIL7_DURATION, Fail7Video } from "./glow/fail7/scenes";
import { READY5_DURATION, Ready5MusicVideo, Ready5Video } from "./glow/ready5/scenes";
import { TIME5_DURATION, Time5MusicVideo, Time5Video } from "./glow/time5/scenes";
import { STARE4_DURATION, Stare4MusicVideo, Stare4Video } from "./glow/stare4/scenes";
import { SAME24V4_DURATION, Same24v4MusicVideo, Same24v4Video } from "./glow/same24v4/scenes";
import { COMPOUND_DURATION, CompoundVideo } from "./glow/compound/CompoundVideo";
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
      <Composition
        id="CompoundVertical"
        component={CompoundVideo}
        durationInFrames={COMPOUND_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SixMonthsVertical"
        component={SixMonthsVideo}
        durationInFrames={SIXMONTHS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="NobodyVertical"
        component={NobodyVideo}
        durationInFrames={NOBODY_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ScreenVertical"
        component={ScreenVideo}
        durationInFrames={SCREEN_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ConsistencyVertical"
        component={ConsistencyVideo}
        durationInFrames={CONSISTENCY_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Screen2Vertical"
        component={Screen2Video}
        durationInFrames={SCREEN2_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TiredVertical"
        component={TiredVideo}
        durationInFrames={TIRED_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Same24Vertical"
        component={Same24Video}
        durationInFrames={SAME24_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="StareVertical"
        component={StareVideo}
        durationInFrames={STARE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="School5Vertical"
        component={School5Video}
        durationInFrames={SCHOOL5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="School5MusicVertical"
        component={School5MusicVideo}
        durationInFrames={SCHOOL5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Hours7Vertical"
        component={Hours7Video}
        durationInFrames={HOURS7_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Fail7Vertical"
        component={Fail7Video}
        durationInFrames={FAIL7_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Trade8Vertical"
        component={Trade8Video}
        durationInFrames={TRADE8_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Face8Vertical"
        component={Face8Video}
        durationInFrames={FACE8_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Monday6Vertical"
        component={Monday6Video}
        durationInFrames={MONDAY6_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Look6Vertical"
        component={Look6Video}
        durationInFrames={LOOK6_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Laugh6Vertical"
        component={Laugh6Video}
        durationInFrames={LAUGH6_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Laugh6MusicVertical"
        component={Laugh6MusicVideo}
        durationInFrames={LAUGH6_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Sign6Vertical"
        component={Sign6Video}
        durationInFrames={SIGN6_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Sign6MusicVertical"
        component={Sign6MusicVideo}
        durationInFrames={SIGN6_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Plan5Vertical"
        component={Plan5Video}
        durationInFrames={PLAN5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Plan5MusicVertical"
        component={Plan5MusicVideo}
        durationInFrames={PLAN5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ready5Vertical"
        component={Ready5Video}
        durationInFrames={READY5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ready5MusicVertical"
        component={Ready5MusicVideo}
        durationInFrames={READY5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Time5Vertical"
        component={Time5Video}
        durationInFrames={TIME5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Time5MusicVertical"
        component={Time5MusicVideo}
        durationInFrames={TIME5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Stare4Vertical"
        component={Stare4Video}
        durationInFrames={STARE4_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Stare4MusicVertical"
        component={Stare4MusicVideo}
        durationInFrames={STARE4_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Same24v4Vertical"
        component={Same24v4Video}
        durationInFrames={SAME24V4_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Same24v4MusicVertical"
        component={Same24v4MusicVideo}
        durationInFrames={SAME24V4_DURATION}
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
