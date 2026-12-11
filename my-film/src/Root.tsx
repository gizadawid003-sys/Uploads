import { Composition, Still } from "remotion";
import { MyComposition } from "./Composition";
import { HopVideo } from "./hop/HopVideo";
import { PipAvatar } from "./hop/Avatar";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition id="PipHop" component={HopVideo} durationInFrames={3180} fps={60} width={1080} height={1920} />
      <Still id="PipAvatar" component={PipAvatar} width={1080} height={1080} />
    </>
  );
};
