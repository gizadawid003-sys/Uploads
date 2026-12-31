import { Composition, registerRoot } from "remotion";
import { VENUS_FRAMES, VenusVideo } from "../venus/VenusVideo";
registerRoot(() => <Composition id="venus" component={VenusVideo} durationInFrames={VENUS_FRAMES} fps={60} width={1080} height={1920} />);
