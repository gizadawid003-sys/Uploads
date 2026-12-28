/* "This whale is real. And it sings the wrong note." PLAYBOOK v11. vo.json comes from scripts/make_whale52_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const SING = wordAt(VO, "hook", /^sings/) - 0.1; // the light runs down its body
export const LOW = st("low") - 0.14;
export const UP = wordAt(VO, "low", /^This/) - 0.05; // eyes go up to the other wave
export const NAVY = st("navy") - 0.16;
export const ODD = wordAt(VO, "navy", /^picked/); // the odd line jumps on the chart
export const FACE = st("face") - 0.06; // up comes the drawing
export const SHARP = st("sharp") - 0.12;
export const GS = wordAt(VO, "sharp", /^G/);
export const TUBA = st("tuba") - 0.12;
export const BLAT = en("tuba") + 0.16;
export const SORRY = st("sorry");
export const NIGHTS = st("nights") - 0.14;
export const NOTHING = wordAt(VO, "nights", /^Nothing/) - 0.08;
export const LAST = st("last") - 0.16;
export const NOTE = en("last") + 0.02; // the long one
export const AERIAL = NOTE + 0.62;
export const QUIET = NOTE + 2.2; // back on him, nothing
export const ANSWER = QUIET + 0.95; // the same note, from below
export const BREACH = ANSWER + 1.3;
export const CALM = BREACH + 2.3;
export const HI = st("hi");
export const REPLY = en("hi") + 0.12; // it sings back, softly
export const CUTS = [LOW, NAVY, TUBA, NIGHTS, LAST, AERIAL, QUIET, BREACH, CALM];
