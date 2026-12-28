import { Composition, registerRoot } from "remotion";
import { LIST_FRAMES, ListVideo } from "../list/ListVideo";
registerRoot(() => <Composition id="list" component={ListVideo} durationInFrames={LIST_FRAMES} fps={60} width={1080} height={1920} />);
