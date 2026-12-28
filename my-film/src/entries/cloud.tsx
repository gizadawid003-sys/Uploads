import { Composition, registerRoot } from "remotion";
import { CLOUD_FRAMES, CloudVideo } from "../cloud/CloudVideo";
registerRoot(() => <Composition id="cloud" component={CloudVideo} durationInFrames={CLOUD_FRAMES} fps={60} width={1080} height={1920} />);
