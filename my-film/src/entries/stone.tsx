import { Composition, registerRoot } from "remotion";
import { STONE_FRAMES, StoneVideo } from "../stone/StoneVideo";
registerRoot(() => <Composition id="stone" component={StoneVideo} durationInFrames={STONE_FRAMES} fps={60} width={1080} height={1920} />);
