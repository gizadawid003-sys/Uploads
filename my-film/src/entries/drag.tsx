import { Composition, registerRoot } from "remotion";
import { DRAG_FRAMES, DragVideo } from "../drag/DragVideo";
registerRoot(() => <Composition id="drag" component={DragVideo} durationInFrames={DRAG_FRAMES} fps={60} width={1080} height={1920} />);
