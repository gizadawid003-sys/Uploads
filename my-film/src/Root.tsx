import "./style/fonts";
import { Composition } from "remotion";
import { CastSheet } from "./films/everyone-is-an-npc/CastSheet";
import { FILM_FRAMES, Film } from "./films/everyone-is-an-npc/Film";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="EveryoneIsAnNpc" component={Film} durationInFrames={FILM_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="CastSheet" component={CastSheet} durationInFrames={60} fps={30} width={1920} height={1080} />
    </>
  );
};
