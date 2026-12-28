import { Composition, registerRoot } from "remotion";
import { SANTA_FRAMES, SantaVideo } from "../santa/SantaVideo";
registerRoot(() => <Composition id="santa" component={SantaVideo} durationInFrames={SANTA_FRAMES} fps={60} width={1080} height={1920} />);
