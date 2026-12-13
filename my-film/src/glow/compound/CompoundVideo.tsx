import { makeVideo } from "../kit";
import { DATA, SCENES } from "./scenes";

export const COMPOUND_DURATION = DATA.totalFrames;
/** Voice + sound effects only (no music). */
export const CompoundVideo = makeVideo(DATA, SCENES, DATA.transition);
