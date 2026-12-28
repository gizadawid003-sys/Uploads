/* "A bear's charging at you" - PLAYBOOK v8, survival choice 2. vo.json comes from scripts/make_bear_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const ASK = wordAt(VO, "hook", /^Do/);
export const RUN = st("run") - 0.08;
export const SIDE = st("speed") - 0.06; // the bear in full gallop, from the side
export const BOLT = wordAt(VO, "speed", /^Usain/) - 0.08; // it draws level and has a look
export const BLACK = st("rule") - 0.1;
export const GRIZ = wordAt(VO, "rule", /^If/ ) > st("rule") + 0.5 ? wordAt(VO, "rule", /^If/) : lineAt(VO, "rule").words.filter((w) => /^If/.test(w.w))[1].s - 0.08;
export const TRICK = st("trick") - 0.1;
export const CHECK = wordAt(VO, "trick", /^check/) - 0.12;
export const HUMP = st("hump") - 0.1;
export const FRONT = st("front") - 0.12;
export const SNIFF = en("front") - 0.25;
export const ONE = st("one") - 0.1;
export const FRUIT = st("fruit") - 0.1;
export const LICK = wordAt(VO, "fruit", /^fruit/) - 0.1;
export const LAST = st("lem") - 0.3;
export const CUTS = [RUN, SIDE, BOLT, BLACK, GRIZ, TRICK, HUMP, FRONT, SNIFF, ONE, FRUIT, LAST];
