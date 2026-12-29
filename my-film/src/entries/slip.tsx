import { Composition, registerRoot } from "remotion";
import { SLIP_FRAMES, SlipVideo } from "../slip/SlipVideo";
registerRoot(() => <Composition id="slip" component={SlipVideo} durationInFrames={SLIP_FRAMES} fps={60} width={1080} height={1920} />);
