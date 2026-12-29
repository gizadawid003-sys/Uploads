import { Composition, registerRoot } from "remotion";
import { LOUD_FRAMES, LoudVideo } from "../loud/LoudVideo";
registerRoot(() => <Composition id="loud" component={LoudVideo} durationInFrames={LOUD_FRAMES} fps={60} width={1080} height={1920} />);
