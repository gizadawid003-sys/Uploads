import { Composition, registerRoot } from "remotion";
import { HATCH_FRAMES, HatchVideo } from "../hatch/HatchVideo";
registerRoot(() => <Composition id="hatch" component={HatchVideo} durationInFrames={HATCH_FRAMES} fps={60} width={1080} height={1920} />);
