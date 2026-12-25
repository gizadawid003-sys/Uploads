/* "Santa has never stopped at Pip's house." - Christmas 2026. vo.json comes from scripts/make_santa_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const ONCE = wordAt(VO, "hook", /^Not/) - 0.1; // he looks at next door's pile
export const SIGN = st("sign") - 0.14;
export const DROP = SIGN + 0.22; // the sign lands
export const PASS1 = en("sign") - 0.1; // across the moon
export const LIGHTS = st("lights") - 0.16;
export const FLICK = wordAt(VO, "lights", /^lights/) + 0.04;
export const RUN = st("runway") - 0.16;
export const OVER = en("runway") + 0.12; // the sleigh goes over
export const NOPE = st("nope") - 0.3; // a snowman-shaped Pip
export const HIDE = st("hide") - 0.16;
export const ARRIVE = en("hide") + 0.2;
export const LAND = ARRIVE + 0.85; // boots in the hearth
export const SACK = st("last") - 0.2;
export const TIP = wordAt(VO, "last", /^So/) - 0.3; // upside down: nothing
export const EYES = wordAt(VO, "last", /^empty/) + 0.12; // Pip in the tree has seen it
export const REST = st("rest") - 0.12;
export const FLOP = REST + 0.55;
export const GIVE = st("give") - 0.45;
export const TAG = wordAt(VO, "give", /^He/) - 0.12; // the tag
export const OPEN = en("give") + 0.3;
export const LID = OPEN + 0.85;
export const LIFT = LID + 0.45;
export const END = OPEN + 3.35; // one sofa, one blanket
export const CUTS = [SIGN, LIGHTS, RUN, NOPE, HIDE, ARRIVE, SACK, REST, GIVE, OPEN, END];
