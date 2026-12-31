import { Composition, registerRoot } from "remotion";
import { STARS_FRAMES, StarsVideo } from "../stars/StarsVideo";
registerRoot(() => <Composition id="stars" component={StarsVideo} durationInFrames={STARS_FRAMES} fps={60} width={1080} height={1920} />);
