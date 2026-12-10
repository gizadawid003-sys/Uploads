import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { HopVideo } from "./hop/HopVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition id="PipHop" component={HopVideo} durationInFrames={1650} fps={30} width={1080} height={1920} />
    </>
  );
};
