import { Composition, registerRoot } from "remotion";
import { WORDS_FRAMES, WordsVideo } from "../words/WordsVideo";
registerRoot(() => <Composition id="words" component={WordsVideo} durationInFrames={WORDS_FRAMES} fps={60} width={1080} height={1920} />);
