import { makeVideo } from "../kit";
import { DATA, SCENES } from "./scenes";

export const CONSISTENCY_DURATION = DATA.totalFrames;
/** Voice + sound effects only (no music). */
export const ConsistencyVideo = makeVideo(DATA, SCENES, DATA.transition);
