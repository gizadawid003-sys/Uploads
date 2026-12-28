import { Composition, registerRoot } from "remotion";
import { WHALE52_FRAMES, Whale52Video } from "../whale52/Whale52Video";
registerRoot(() => <Composition id="whale52" component={Whale52Video} durationInFrames={WHALE52_FRAMES} fps={60} width={1080} height={1920} />);
