import { Composition, registerRoot } from "remotion";
import { DRAW_FRAMES, DrawVideo } from "../draw/DrawVideo";
registerRoot(() => <Composition id="draw" component={DrawVideo} durationInFrames={DRAW_FRAMES} fps={60} width={1080} height={1920} />);
