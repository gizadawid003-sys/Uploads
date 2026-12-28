import { Composition, registerRoot } from "remotion";
import { BALL_FRAMES, BallVideo } from "../ball/BallVideo";
registerRoot(() => <Composition id="ball" component={BallVideo} durationInFrames={BALL_FRAMES} fps={60} width={1080} height={1920} />);
