import { Composition, registerRoot } from "remotion";
import { Zoo } from "../drag/zoo";
registerRoot(() => <Composition id="dragzoo" component={Zoo} durationInFrames={480} fps={60} width={1080} height={1920} />);
