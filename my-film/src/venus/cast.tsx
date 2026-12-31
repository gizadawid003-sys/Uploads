/* VENUS: the sun's crawl. Uses the loud pieces for the sky and the sun. */
import { Mood, Lane } from "../list/outside";
import { GOLD, moodAt } from "../loud/cast";
import { Sun } from "../loud/cast";

export { Sun };
/** the sky at height u, with the day sky at the top */
export const skyAt = (u: number): Mood => (u >= 1 ? GOLD : moodAt(u));
export { Lane };
