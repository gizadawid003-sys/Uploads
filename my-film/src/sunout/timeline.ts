/* "What if the Sun vanished?" — V2 format, cut to the voiceover.
 * vo.json is written by scripts/make_sunout_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const S_SUNNY = wordAt(VO, "hook", /^And/) - 0.12;
export const S_LIGHT = st("light") - 0.1;
export const EIGHT = wordAt(VO, "light", /^Eight/);
export const S_NORMAL = st("normal") - 0.1;
export const S_LOVELY = st("lovely") - 0.15;
export const S_OUT = st("out") - 0.15;
export const LIGHTS = wordAt(VO, "out", /^Lights/);
export const S_MOON = st("moon") - 0.1;
export const DARK = wordAt(VO, "moon", /^dark/);
export const NEVER = wordAt(VO, "moon", /^never/);
export const S_FLY = st("fly") - 0.1;
export const S_COLD = st("cold") - 0.1;
export const YEAR = wordAt(VO, "cold", /^year/) - 0.25;
export const S_HUG = st("hug") - 0.15;
export const HUG = wordAt(VO, "hug", /^Hug/);
export const S_VENTS = st("vents") - 0.15;
export const S_CREEPY = st("creepy") - 0.1;
export const VANISHED = wordAt(VO, "creepy", /^vanished/);

/** seconds of sunlight still on its way (8 min 20 s at the moment it vanishes) */
export const lightLeft = (t: number) => {
  if (t < S_LIGHT) return 500;
  if (t >= LIGHTS) return 0;
  const k = (t - S_LIGHT) / (LIGHTS - S_LIGHT);
  return 500 * (1 - Math.pow(k, 1.6));
};

export type Shot = "frozen" | "sunny" | "light" | "normal" | "lovely" | "out" | "moon" | "fly" | "cold" | "hug" | "vents" | "creepy";
export const SHOTS: [Shot, number][] = [
  ["frozen", 0],
  ["sunny", S_SUNNY],
  ["light", S_LIGHT],
  ["normal", S_NORMAL],
  ["lovely", S_LOVELY],
  ["out", S_OUT],
  ["moon", S_MOON],
  ["fly", S_FLY],
  ["cold", S_COLD],
  ["hug", S_HUG],
  ["vents", S_VENTS],
  ["creepy", S_CREEPY],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
