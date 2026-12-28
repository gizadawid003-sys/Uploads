/* "Your lift just snapped" — PLAYBOOK v7. vo.json comes from scripts/make_lift_audio.py (maths in its header). */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import { clamp01 } from "../kit";
import raw from "./vo.json";

export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const JUMPQ = wordAt(VO, "hook", /^Do/);
export const IN = st("jump") - 0.12; // cut: inside, eye level
export const JUMP = st("jump") + 0.12; // Lemon goes
export const OUT = st("fast") - 0.1; // cut: outside, racing down the shaft
export const SIX = st("six") - 0.1; // cut: inside again, Lemon on the ceiling
export const FLAT = st("flat") - 0.12; // cut: from above, lying down
export const PIT = wordAt(VO, "flat", /^It/) - 0.1; // the ground arrives
export const PRAY = st("pray") - 0.1; // cut: the brake shoe
export const BITE = en("pray") + 0.1; // sparks
export const STOP = BITE + 0.8;
export const SPLAT = STOP + 0.22; // Lemon comes off the ceiling
export const REAL = st("real") - 0.12; // cut: 1945
export const LIVED = wordAt(VO, "real", /^She/) - 0.1;
export const STAIRS = st("stairs") - 0.12;
export const CUTS = [IN, OUT, SIX, FLAT, PRAY, BITE + 0.42, REAL, STAIRS];
/** how far the car has fallen (metres) and how fast it goes. Story time, not real time. */
const V = 29.4;
export const drop = (t: number) => {
  const a = Math.min(t, 3.2);
  const v0 = 7;
  let y = v0 * a + (V - v0) * a * a * 0.5 / 3.2;
  if (t > 3.2) y += V * (Math.min(t, BITE) - 3.2);
  if (t > BITE) {
    const k = clamp01((t - BITE) / (STOP - BITE));
    y += V * (STOP - BITE) * (k - 0.5 * k * k);
  }
  return y;
};
export const speed = (t: number) => (t < 3.2 ? 7 + ((V - 7) * t) / 3.2 : t < BITE ? V : V * (1 - clamp01((t - BITE) / (STOP - BITE))));
export const mph = (t: number) => Math.round((speed(t) * 2.23694 * 66) / 65.77);
/** the display and the signs on the wall count the same floors */
export const END = drop(STOP) + 0.9; // the pit: the car stops just above the buffers
export const BASE = Math.round(END / 3.1) + 1; // the floor it all starts on
export const floorNo = (t: number) => Math.max(1, BASE - Math.round(drop(t) / 3.1));
