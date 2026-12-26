import { Composition, registerRoot } from "remotion";
import { MATCH_FRAMES, MatchVideo } from "../match/MatchVideo";
registerRoot(() => <Composition id="match" component={MatchVideo} durationInFrames={MATCH_FRAMES} fps={60} width={1080} height={1920} />);
