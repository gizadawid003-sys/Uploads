/* "Your shadow just moved without you" - PLAYBOOK v9, weird rule 3. vo.json comes from scripts/make_shade_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const TURN = 0.72; // Pip looks round
export const BACK = 1.55; // and turns back
export const UP = st("up") - 0.12;
export const PEEL = wordAt(VO, "up", /^stands/) - 0.12;
export const LIFE = st("life") - 0.12;
export const JOKES = lineAt(VO, "life").words.filter((w) => /^It/.test(w.w))[1].s - 0.08;
export const LEM = st("lem") - 0.08;
export const WORSE = st("worse") - 0.14;
export const IDEA = st("idea") - 0.14;
export const CLICK = en("idea") + 0.22;
export const DARK = st("dark");
export const ALL = wordAt(VO, "dark", /^all/) - 0.1;
export const MORN = st("now") - 0.36;
export const DOES = wordAt(VO, "now", /^you$/) - 0.05;
export const CUTS = [UP, LIFE, JOKES, LEM, WORSE, IDEA, MORN];
