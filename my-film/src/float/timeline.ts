/* "Gravity just switched off. But only for Pip." - PLAYBOOK v11. vo.json comes from scripts/make_float_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const SLIP = en("hook") - 0.02; // the last finger goes
export const POPS = [0.42, 0.98, 1.36, 1.74, SLIP - 0.38]; // right hand, then the fingers of the left
export const RISE = SLIP + 0.38; // past the wall
export const GOT = st("got") - 0.55; // the roof edge
export const CATCH = st("got") + 0.1;
export const NOPE = st("nope") - 0.05;
export const G1 = st("chain") - 0.12;
export const C1 = wordAt(VO, "chain", /^grabbed/) + 0.1;
const l = lineAt(VO, "chain").words;
export const G2 = l[4].s - 0.1; // The postman
export const C2 = l[6].s + 0.1;
export const G3 = l[9].s - 0.1; // The dog
export const C3 = l[11].s + 0.1;
export const TOWN = en("chain") + 0.06; // looking down the chain
export const LETGO = st("let") - 0.2; // the edge of the sky
export const NOBODY = st("nobody") - 0.14; // Lemon's face, then all the way down
export const DIVE = en("nobody") - 0.12;
export const POLE = DIVE + 2.2; // one arm round the lamp post
export const TIGHT = POLE + 0.54; // Pip stops dead
export const HAUL = TIGHT + 0.72;
export const DOWN = HAUL + 1.15; // his face, through the clouds
export const HOME = DOWN + 1.0; // into everybody's arms
export const S1 = st("never") - 0.12; // walked to school
export const S2 = lineAt(VO, "never").words[2].s + 0.42; // tied to the shop
export const S3 = S2 + 1.0; // asleep
export const FINAL = en("never") + 0.22;
export const OPEN = FINAL + 0.95; // the hand opens
export const LEAVE = DUR - 0.62; // the string slips past
export const CUTS = [RISE, GOT, G1, G2, G3, TOWN, LETGO, NOBODY, TIGHT, HAUL, DOWN, HOME, S1, S2, S3, FINAL];
