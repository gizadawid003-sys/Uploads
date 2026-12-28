import { Composition, registerRoot } from "remotion";
import { Zoo } from "../ball/zoo";
registerRoot(() => <Composition id="ballzoo" component={Zoo} durationInFrames={480} fps={60} width={1080} height={1920} />);
