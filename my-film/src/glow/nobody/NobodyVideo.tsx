import { makeVideo } from "../kit";
import { DATA, SCENES } from "./scenes";

export const NOBODY_DURATION = DATA.totalFrames;
/** Voice + sound effects only (no music). */
export const NobodyVideo = makeVideo(DATA, SCENES, DATA.transition);
