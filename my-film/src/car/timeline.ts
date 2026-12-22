/* "Your car's sinking" - PLAYBOOK v8, survival choice 1. vo.json comes from scripts/make_car_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const ASK = wordAt(VO, "hook", /^Do/) - 0.04;
export const DOOR = st("door") - 0.08;
export const PIN = st("pin") - 0.08;
export const TON = wordAt(VO, "pin", /^quarter/) - 0.1;
export const MIN = st("minute") - 0.08;
export const BELT = st("belt") - 0.08;
export const CLICK = wordAt(VO, "belt", /^off/) - 0.02;
export const WINDOW = wordAt(VO, "belt", /^Window/) - 0.06;
export const GUSH = wordAt(VO, "belt", /^still/) - 0.1;
export const GO = st("go") - 0.12;
export const POP = en("go") + 0.36; // heads break the surface
export const REAL = st("real") - 0.14;
export const WINS = wordAt(VO, "real", /^The/) - 0.1;
export const LAST = st("lem") - 0.16;
export const TIP = en("lem") + 0.12;
export const CUTS = [DOOR, PIN, TON, MIN, BELT, WINDOW, GUSH, GO, REAL, LAST];
/** seconds left on the clock: runs fast, it is a story clock */
export const left = (t: number) => Math.max(0, Math.round(60 - ((t - MIN) / (POP - MIN)) * 52));
