import { makeVideo } from "../kit";
import { DATA, SCENES } from "./scenes";

export const SCREEN2_DURATION = DATA.totalFrames;
/** Voice + sound effects only (no music). */
export const Screen2Video = makeVideo(DATA, SCENES, DATA.transition);
