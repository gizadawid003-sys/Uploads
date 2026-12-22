/* "This is every human alive" — PLAYBOOK v6. vo.json comes from scripts/make_crowd_audio.py (maths in its header). */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;

export const DUR = Math.round(VO.dur * 60) / 60;
export const ZOOM = wordAt(VO, "you", /^All/) + 0.1; // the crash zoom starts
export const YOU = wordAt(VO, "you", /^you\./) - 0.05; // it lands on Pip
export const ELBOW = st("elbow");
export const KM = st("km") - 0.1; // back out again
export const WIDE = wordAt(VO, "km", /^only/);
export const DROP = st("drop") - 0.12; // cut: hanging over the sea
export const LET_GO = wordAt(VO, "drop", /^in/);
export const GUESS = st("guess");
export const HIT = en("guess") + 0.62;
export const THIS = st("this") - 0.18; // cut: microscopic
export const HAIR = st("hair");
export const LOVE = st("love") - 0.15; // cut: bobbing in the sea
export const HATE = wordAt(VO, "love", /^hate/) - 0.35;
export const END = st("end") - 0.1; // rise to space
export const SPACE = wordAt(VO, "end", /^didn/) - 0.05;
export const LOOP = DUR - 0.3; // back through the cloud to frame 0
export const CUTS = [DROP, THIS, LOVE];
