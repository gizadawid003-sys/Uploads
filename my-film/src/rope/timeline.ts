/* "Every time Pip pulls this rope, it pulls back." - PLAYBOOK v10, story 2. vo.json comes from scripts/make_rope_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const Y1 = wordAt(VO, "hook", /^it/) + 0.06; // it pulls back
export const HARD = st("hard") - 0.12;
export const Y2 = en("hard") + 0.14;
export const HITC = Y2 + 0.34; // the cactus
export const CAR = st("car") - 0.14;
export const GOCAR = en("car") - 0.05;
export const Y3 = GOCAR + 0.72; // out of the seat
export const WHO = st("who") - 0.16;
export const FOLLOW = st("follow") - 0.12;
export const PCAR = wordAt(VO, "follow", /^car/);
export const PCAC = wordAt(VO, "follow", /^cactus/) + 0.1;
export const OUCH = PCAC + 0.02; // same cactus, second time
export const WAIT = st("wait") - 0.12;
export const ROUND = st("round") - 0.14;
export const TIED = st("tied") - 0.1;
export const HIM = wordAt(VO, "tied", /^tied/) - 0.06;
export const LET = st("let") - 0.14;
export const FREE = wordAt(VO, "let", /^He's/) - 0.05;
export const OOH = st("ooh") - 0.12;
export const GRAB = en("ooh") + 0.02;
export const CUTS = [HARD, CAR, WHO, FOLLOW, LET];
