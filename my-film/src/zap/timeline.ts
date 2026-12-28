/* "Your hair just stood up" - PLAYBOOK v8, survival choice 3. vo.json comes from scripts/make_zap_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const PICK = wordAt(VO, "hook", /^Light/) - 0.06;
export const LIE = st("lie") - 0.08;
export const Z1 = en("lie") + 0.1; // strike one, into the grass beside him
export const GROUND = st("ground") + 0.38;
export const Z2 = wordAt(VO, "ground", /^straight/) - 0.05;
export const TREE = st("tree") - 0.08;
export const Z3 = en("tree") + 0.12;
export const JUMP = st("jump") + 0.5;
export const Z4 = wordAt(VO, "jump", /^from/) - 0.02;
export const HOT = st("hot") - 0.08;
export const Z5 = wordAt(VO, "hot", /^five/) - 0.02;
export const Z6 = wordAt(VO, "hot", /^surface/);
export const CAR = st("car") - 0.1;
export const SLAM = CAR + 0.72;
export const ZC = en("car") + 0.14; // the car takes one
export const METAL = st("metal") - 0.1;
export const REAL = st("real") - 0.1;
export const SEVEN = [0, 1, 2, 3, 4, 5, 6].map((i) => wordAt(VO, "real", /^got/) + 0.1 + i * 0.17);
export const LIVED = wordAt(VO, "real", /^and/) - 0.05;
export const LAST = st("lem") - 0.12;
export const Z8 = en("lem") + 0.18;
export const HITS = [Z1, Z2, Z2 + 0.45, Z3, Z4, Z5, Z6];
export const hits = (t: number) => HITS.filter((h) => t >= h).length + (t >= Z8 ? 1 : 0);
export const STRIKES = [Z1, Z3, Z5, Z6, ZC, Z8];
export const CUTS = [LIE, GROUND, TREE, JUMP, HOT, CAR, METAL, REAL, LAST];
