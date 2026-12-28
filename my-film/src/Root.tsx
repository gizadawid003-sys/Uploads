import { UnderVideo, UNDER_FRAMES } from "./under/UnderVideo";
import { MayflyVideo, MAYFLY_FRAMES } from "./mayfly/MayflyVideo";
import { CloudVideo, CLOUD_FRAMES } from "./cloud/CloudVideo";
import { Whale52Video, WHALE52_FRAMES } from "./whale52/Whale52Video";
import { FloatVideo, FLOAT_FRAMES } from "./float/FloatVideo";
import { SantaVideo, SANTA_FRAMES } from "./santa/SantaVideo";
import { DrawVideo, DRAW_FRAMES } from "./draw/DrawVideo";
import { HatchVideo, HATCH_FRAMES } from "./hatch/HatchVideo";
import { WordsVideo, WORDS_FRAMES } from "./words/WordsVideo";
import { LIST_FRAMES, ListVideo } from "./list/ListVideo";
import { TallVideo, TALL_FRAMES } from "./tall/TallVideo";
import { MatchVideo, MATCH_FRAMES } from "./match/MatchVideo";
import { FallVideo, FALL_FRAMES } from "./fall/FallVideo";
import { StoneVideo, STONE_FRAMES } from "./stone/StoneVideo";
import { AntsVideo, ANTS_FRAMES } from "./ants/AntsVideo";
import { ToppleVideo, TOPPLE_FRAMES } from "./topple/ToppleVideo";
import { BearVideo, BEAR_FRAMES } from "./bear/BearVideo";
import { ZapVideo, ZAP_FRAMES } from "./zap/ZapVideo";
import { CarVideo, CAR_FRAMES } from "./car/CarVideo";
import { TideVideo, TIDE_FRAMES } from "./tide/TideVideo";
import { PanVideo, PAN_FRAMES } from "./pan/PanVideo";
import { LiftVideo, LIFT_FRAMES } from "./lift/LiftVideo";
import { GravVideo, GRAV_FRAMES } from "./grav/GravVideo";
import { GumVideo, GUM_FRAMES } from "./gum/GumVideo";
import { CrowdVideo, CROWD_FRAMES } from "./crowd/CrowdVideo";
import { GulpVideo, GULP_FRAMES } from "./gulp/GulpVideo";
import { FreezeVideo, FREEZE_FRAMES } from "./freeze/FreezeVideo";
import { HoopsVideo, HOOPS_FRAMES } from "./hoops/HoopsVideo";
import { PennyVideo, PENNY_FRAMES } from "./penny/PennyVideo";
import { DropVideo, DROP_FRAMES } from "./drop/DropVideo";
import { GlideVideo, GLIDE_FRAMES } from "./glide/GlideVideo";
import { DoorVideo, DOOR_FRAMES } from "./door/DoorVideo";
import { SleepVideo, SLEEP_FRAMES } from "./sleep/SleepVideo";
import { VacVideo, VAC_FRAMES } from "./vac/VacVideo";
import { SunoutVideo, SUNOUT_FRAMES } from "./sunout/SunoutVideo";
import { SpoonVideo, SPOON_FRAMES } from "./spoon/SpoonVideo";
import { TunnelVideo, TUNNEL_FRAMES } from "./tunnel/TunnelVideo";
import { MoonVideo, MOON_FRAMES } from "./moon/MoonVideo";
import { HoleVideo } from "./hole/HoleVideo";
import { Composition, Still } from "remotion";
import { MyComposition } from "./Composition";
import { HopVideo } from "./hop/HopVideo";
import { PipAvatar } from "./hop/Avatar";
import { GrowVideo, growSchema } from "./grow/GrowVideo";
import { ShrinkVideo } from "./shrink/ShrinkVideo";
import { SilenceVideo } from "./silence/SilenceVideo";
import { OceanVideo } from "./ocean/OceanVideo";
import { DinoVideo } from "./dino/DinoVideo";
import { CanyonVideo } from "./canyon/CanyonVideo";
import { CoreVideo } from "./core/CoreVideo";
import { FlatVideo } from "./flat/FlatVideo";
import { HonestVideo } from "./honest/HonestVideo";
import { AloneVideo } from "./alone/AloneVideo";
import { InvisibleVideo } from "./invisible/InvisibleVideo";
import { RewindVideo } from "./rewind/RewindVideo";
import { MirrorVideo } from "./mirror/MirrorVideo";
import { GiantVideo } from "./giant/GiantVideo";
import { SpinVideo } from "./spin/SpinVideo";

import { BLINK_FRAMES, BlinkVideo } from "./blink/BlinkVideo";
import { DEEP_FRAMES, DeepVideo } from "./deep/DeepVideo";
import { THINK_FRAMES, ThinkVideo } from "./think/ThinkVideo";
import { DOORS_FRAMES, DoorsVideo } from "./doors/DoorsVideo";
import { HUG_FRAMES, HugVideo } from "./hug/HugVideo";
import { ROPE_FRAMES, RopeVideo } from "./rope/RopeVideo";
import { SHADE_FRAMES, ShadeVideo } from "./shade/ShadeVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition id="PipHop" component={HopVideo} durationInFrames={3180} fps={60} width={1080} height={1920} />
      <Composition id="GrowInch" component={GrowVideo} schema={growSchema} defaultProps={{ voiceover: "" }} durationInFrames={58 * 60} fps={60} width={1080} height={1920} />
      <Composition id="ShrinkInch" component={ShrinkVideo} durationInFrames={58 * 60} fps={60} width={1080} height={1920} />
      <Composition id="SilenceLaw" component={SilenceVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="OceanDrain" component={OceanVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="DinoCity" component={DinoVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="CanyonFill" component={CanyonVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="CoreCold" component={CoreVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="FlatEarth" component={FlatVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="NoLies" component={HonestVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="AllGone" component={AloneVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="Invisible" component={InvisibleVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="Rewind" component={RewindVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="MirrorAhead" component={MirrorVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="Giant" component={GiantVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="BlackHole" component={HoleVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="MoonClose" component={MoonVideo} durationInFrames={MOON_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="TunnelThrough" component={TunnelVideo} durationInFrames={TUNNEL_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="NeutronSpoon" component={SpoonVideo} durationInFrames={SPOON_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="AntsForYou" component={AntsVideo} durationInFrames={ANTS_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="SunVanished" component={SunoutVideo} durationInFrames={SUNOUT_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="InfiniteIQ" component={HoopsVideo} durationInFrames={HOOPS_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="PennyOrMillion" component={PennyVideo} durationInFrames={PENNY_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="PlaneDoor" component={DoorVideo} durationInFrames={DOOR_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="BlinkHour" component={BlinkVideo} durationInFrames={BLINK_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="LiftDown" component={DeepVideo} durationInFrames={DEEP_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="HearThoughts" component={ThinkVideo} durationInFrames={THINK_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="TenDoors" component={DoorsVideo} durationInFrames={DOORS_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="LastHug" component={HugVideo} durationInFrames={HUG_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="RopePlanet" component={RopeVideo} durationInFrames={ROPE_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="ShadowSwap" component={ShadeVideo} durationInFrames={SHADE_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="Topple" component={ToppleVideo} durationInFrames={TOPPLE_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="BearCharge" component={BearVideo} durationInFrames={BEAR_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="Zapped" component={ZapVideo} durationInFrames={ZAP_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="CarSink" component={CarVideo} durationInFrames={CAR_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="SeaGone" component={TideVideo} durationInFrames={TIDE_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="PanFire" component={PanVideo} durationInFrames={PAN_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="LiftFall" component={LiftVideo} durationInFrames={LIFT_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="Gravity" component={GravVideo} durationInFrames={GRAV_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="GumBubble" component={GumVideo} durationInFrames={GUM_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="EveryHuman" component={CrowdVideo} durationInFrames={CROWD_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="Swallowed" component={GulpVideo} durationInFrames={GULP_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="NoSleep" component={SleepVideo} durationInFrames={SLEEP_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="NoSuit" component={VacVideo} durationInFrames={VAC_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="EngineOut" component={GlideVideo} durationInFrames={GLIDE_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="PhoneDrop" component={DropVideo} durationInFrames={DROP_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="StopTime" component={FreezeVideo} durationInFrames={FREEZE_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="EarthStops" component={SpinVideo} durationInFrames={60 * 60} fps={60} width={1080} height={1920} />
      <Composition id="UnderBed" component={UnderVideo} durationInFrames={UNDER_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="OneDayFriend" component={MayflyVideo} durationInFrames={MAYFLY_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="RainCloud" component={CloudVideo} durationInFrames={CLOUD_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="Whale52" component={Whale52Video} durationInFrames={WHALE52_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="GravityOffPip" component={FloatVideo} durationInFrames={FLOAT_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="SantaSkipsPip" component={SantaVideo} durationInFrames={SANTA_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="PipCantDraw" component={DrawVideo} durationInFrames={DRAW_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="NansToDoList" component={ListVideo} durationInFrames={LIST_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="TenWordsLeft" component={WordsVideo} durationInFrames={WORDS_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="ShrinksWhenHeHelps" component={TallVideo} durationInFrames={TALL_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="OneMatch" component={MatchVideo} durationInFrames={MATCH_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="FellThroughFloor" component={FallVideo} durationInFrames={FALL_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="MoonHatched" component={HatchVideo} durationInFrames={HATCH_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="TurnedToStone" component={StoneVideo} durationInFrames={STONE_FRAMES} fps={60} width={1080} height={1920} />
      <Still id="PipAvatar" component={PipAvatar} width={1080} height={1080} />
    </>
  );
};
