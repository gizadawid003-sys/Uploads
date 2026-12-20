/* "Both engines die at 35,000 ft. How far can you glide?" — V2 format, PLAYBOOK v4.
 * vo.json is written by scripts/make_glide_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const DIED = wordAt(VO, "hook", /^died/);
export const S_ENGINE = wordAt(VO, "hook", /^Thirty/) - 0.1;
export const S_GUESS = st("guess") - 0.1;
export const S_LEM = st("lem") - 0.12;
export const S_NO = st("no") - 0.1;
export const S_RATIO = st("ratio") - 0.1;
export const DOWN = wordAt(VO, "ratio", /^down/);
export const SEVENTEEN = wordAt(VO, "ratio", /^seventeen/);
export const S_RAT = st("rat") - 0.1;
export const POPS = wordAt(VO, "rat", /^pops/);
export const S_DIST = st("dist") - 0.1;
export const EIGHTY = wordAt(VO, "dist", /^eighty/);
export const S_REAL = st("real") - 0.15;
export const S_GLIDE = st("glide") - 0.1;
export const TWENTY = wordAt(VO, "glide", /^twenty/);
export const SURVIVED = wordAt(VO, "glide", /^Everyone/);
export const S_LAND = st("land") - 0.35;
export const TOUCH = wordAt(VO, "land", /^Touchdown/) + 0.05;
export const S_CLAP = st("clap") - 0.15;
export const S_END = st("end") - 0.15;

export type Shot = "hook" | "engine" | "guess" | "lem" | "no" | "ratio" | "rat" | "dist" | "real" | "glide" | "land" | "clap" | "end";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["engine", S_ENGINE],
  ["guess", S_GUESS],
  ["lem", S_LEM],
  ["no", S_NO],
  ["ratio", S_RATIO],
  ["rat", S_RAT],
  ["dist", S_DIST],
  ["real", S_REAL],
  ["glide", S_GLIDE],
  ["land", S_LAND],
  ["clap", S_CLAP],
  ["end", S_END],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
/** altitude in feet: a slow, readable count down once the engines are gone */
export const altFt = (t: number) => Math.max(0, 35000 - Math.max(0, t - DIED) * 330);
