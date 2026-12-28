/* "A rain cloud's been following Pip for three days." vo.json comes from scripts/make_cloud_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const GLARE = wordAt(VO, "hook", /^Pip/) - 0.05; // he stops and looks up at it
export const UMB = st("umb") - 0.1;
export const POPU = wordAt(VO, "umb", /^umbrella/) - 0.02;
export const SQZ = wordAt(VO, "umb", /^It/) - 0.02;
export const RUN = st("run") - 0.12;
export const GAME = wordAt(VO, "run", /^It/) - 0.02;
export const DOOR = st("door") - 0.14;
export const SLAM = wordAt(VO, "door", /^locks/) + 0.02;
export const CHIM = wordAt(VO, "door", /^It/) + 0.1; // the whip pan
export const POOF = CHIM + 0.3;
export const OVER = en("door") - 0.12; // it is above him again
export const SHOUT = st("shout") - 0.2;
export const HURT = en("shout") + 0.1;
export const LEAVE = st("does") + 0.25;
export const NIGHT = st("night") - 0.12;
export const WINC = en("night") + 0.1;
export const POPIN = WINC + 0.85;
export const WOW = WINC + 1.12;
export const BURST = WOW + 0.5;
export const CU = WOW + 2.2;
export const REACH = CU + 1.1;
export const LAST = REACH + 0.85;
export const DRIP = LAST + 0.72; // the very last drop lets go
export const HISS = DRIP + 0.22;
export const MADE = st("made") - 0.42;
export const IDEA = wordAt(VO, "made", /^remembers/) - 0.05;
export const SCOOP = wordAt(VO, "made", /^how/) + 0.05;
export const KET = en("made") + 0.1;
export const WHIST = KET + 0.55;
export const FORM = KET + 0.85;
export const WAKE = KET + 1.55;
export const DROP = KET + 2.3;
export const NOSE = DROP + 0.2;
export const EVER = st("ever") - 0.12;
export const GOOD = st("good");
export const CUTS = [UMB, RUN, DOOR, SHOUT, HURT, NIGHT, WINC, WOW, CU, REACH, LAST, MADE, KET, EVER];
