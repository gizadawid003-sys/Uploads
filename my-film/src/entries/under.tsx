import { Composition, registerRoot } from "remotion";
import { UNDER_FRAMES, UnderVideo } from "../under/UnderVideo";
registerRoot(() => <Composition id="under" component={UnderVideo} durationInFrames={UNDER_FRAMES} fps={60} width={1080} height={1920} />);
