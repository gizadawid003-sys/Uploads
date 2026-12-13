import { makeVideo } from "../kit";
import { DATA, SCENES } from "./scenes";

export const SIXMONTHS_DURATION = DATA.totalFrames;
/** Voice + sound effects only (no music). */
export const SixMonthsVideo = makeVideo(DATA, SCENES, DATA.transition);
