/* "You just got swallowed by a whale" — PLAYBOOK v6: every beat reads on mute, last frame = first frame.
 * vo.json is written by scripts/make_gulp_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;

export const DUR = Math.round(VO.dur * 60) / 60;
export const SLAM = en("hook") - 0.12; // the jaws shut
export const EYES = SLAM + 0.34; // two eyes open in the dark
export const TORCH = wordAt(VO, "fine", /^You/) - 0.08;
export const SLAP = wordAt(VO, "fish", /^fish/) + 0.05;
export const SQ = st("squeeze") - 0.05;
export const PRESS = wordAt(VO, "squeeze", /^out/); // squashed against the roof
export const SW = st("swallow") - 0.05;
export const THROAT = st("fist") - 0.12;
export const FIST = wordAt(VO, "fist", /^throat/) + 0.42;
export const FACE = st("fit") - 0.08;
export const THIS = st("this") - 0.12;
export const LAUNCH = en("this") + 0.05;
export const REAL = st("real");
export const CHILE = wordAt(VO, "real", /^Chile/);
export const LAND = wordAt(VO, "real", /^Not/) - 0.1;
export const ONLY = st("only") - 0.1;
export const SPERM = st("sperm");
export const NOPE = st("nope");

export const CUTS = [THROAT, THIS, CHILE - 0.1];
