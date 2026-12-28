import { Composition, registerRoot } from "remotion";
import { FLOAT_FRAMES, FloatVideo } from "../float/FloatVideo";
registerRoot(() => <Composition id="float" component={FloatVideo} durationInFrames={FLOAT_FRAMES} fps={60} width={1080} height={1920} />);
