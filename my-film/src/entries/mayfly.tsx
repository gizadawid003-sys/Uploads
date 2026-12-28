import { Composition, registerRoot } from "remotion";
import { MAYFLY_FRAMES, MayflyVideo } from "../mayfly/MayflyVideo";
registerRoot(() => <Composition id="mayfly" component={MayflyVideo} durationInFrames={MAYFLY_FRAMES} fps={60} width={1080} height={1920} />);
