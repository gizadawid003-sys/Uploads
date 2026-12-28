import { Composition, registerRoot } from "remotion";
import { TALL_FRAMES, TallVideo } from "../tall/TallVideo";
registerRoot(() => <Composition id="tall" component={TallVideo} durationInFrames={TALL_FRAMES} fps={60} width={1080} height={1920} />);
