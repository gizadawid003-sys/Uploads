import { Composition, registerRoot } from "remotion";
import { FALL_FRAMES, FallVideo } from "../fall/FallVideo";
registerRoot(() => <Composition id="fall" component={FallVideo} durationInFrames={FALL_FRAMES} fps={60} width={1080} height={1920} />);
