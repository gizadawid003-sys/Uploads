/* "What if the Moon was as close as the ISS?" — V2 format: the voiceover drives the cut.
 * vo.json is written by scripts/make_moon_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.9;
const st = (id: string) => lineAt(VO, id).start;

export const S_SKY = st("sky") - 0.1;
export const S_LIGHT = st("light") - 0.1;
export const S_LAP = st("lap") - 0.1;
export const ECLIPSE = wordAt(VO, "lap", /blocks/); // the Sun is covered as "blocks" is said
export const S_GOOD = st("good") - 0.15;
export const S_TIDE = st("tide") - 0.2;
export const S_WALL = st("wall") - 0.05;
export const S_DIES = st("dies") - 0.25;
export const S_RIP = st("rip") - 0.1;
export const NEAR = wordAt(VO, "rip", /near/);
export const FAR = wordAt(VO, "rip", /far/);
export const RIP = wordAt(VO, "rip", /rips/);
export const S_RING = st("ring") - 0.2;
export const S_RAIN = wordAt(VO, "ring", /^and/) - 0.25;
export const RAIN = wordAt(VO, "ring", /rains/);
export const S_ASK = st("ask") - 0.2;
export const JUMP = wordAt(VO, "light", /you/) - 0.15;

export type Shot = "drop" | "iss" | "jump" | "lap" | "face" | "tide" | "wall" | "space" | "rip" | "ring" | "rain" | "ask";
export const SHOTS: [Shot, number][] = [
  ["drop", 0],
  ["iss", S_SKY],
  ["jump", S_LIGHT],
  ["lap", S_LAP],
  ["face", S_GOOD],
  ["tide", S_TIDE],
  ["wall", S_WALL],
  ["space", S_DIES],
  ["rip", S_RIP],
  ["ring", S_RING],
  ["rain", S_RAIN],
  ["ask", S_ASK],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
