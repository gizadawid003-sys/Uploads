/* "Pip's best friend only gets one day to live." - v11 likes rules, one-day friend. vo.json comes from scripts/make_mayfly_audio.py. */
import { clamp01, lerp, smooth, win } from "../kit";
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const PH = 2.28; // one phrase of the slow tune
export const ONE = wordAt(VO, "hook", /^one/) - 0.04;
export const CAKE = st("cake") - 0.1;
export const EAT = st("eat") - 0.1;
export const HB = (EAT - CAKE) / 3; // three birthdays, three cuts
export const CANT = wordAt(VO, "eat", /^can/) - 0.05;
export const MAY = wordAt(VO, "eat", /^Mayflies/) - 0.06;
export const MOUTHS = wordAt(VO, "eat", /^mouths/) - 0.05;
export const PIPE = st("pip") - 0.1;
export const BURP = en("pip") + 0.03;
export const SEA = st("sea") - 0.12;
export const SEE = wordAt(VO, "sea", /^seeing/) - 0.08;
export const FLY = st("fly") - 0.12;
export const DANCE = st("dance") - 0.12;
export const CLOCK = st("clock") - 0.2;
export const SAW = wordAt(VO, "clock", /^saw/) - 0.05;
export const ALREADY = st("already") - 0.1;
export const TEAR = en("already") + 0.3;
export const LAKE = TEAR + PH;
export const ZERO = LAKE + 1.3; // the counter runs out, she turns into light
export const WIDE = LAKE + PH; // the tune's top note: the whole lake
export const MORN = LAKE + 2 * PH;
export const LAND = MORN + 0.95; // a new one lands on his nose
export const HATON = st("bday") + 0.55;
export const BDAY = st("bday");
export const BEAT = 60 / 116;
export const CUTS = [CAKE, CAKE + HB, CAKE + 2 * HB, EAT, PIPE, SEA, FLY, DANCE];
/** seconds of life left on the counter */
const H = 3600;
export const left = (t: number): number => {
  const seg = (a: number, b: number, x: number, y: number) => lerp(x, y, clamp01((t - a) / (b - a)));
  if (t < CAKE) return 24 * H - Math.floor((t + 0.12) / 0.42);
  if (t < EAT) return (23 - Math.floor((t - CAKE) / HB)) * H - Math.floor((t - CAKE) * 40);
  if (t < PIPE) return seg(EAT, PIPE, 20.4 * H, 19.2 * H);
  if (t < SEA) return seg(PIPE, SEA, 19 * H, 13.4 * H);
  if (t < FLY) return seg(SEA, FLY, 12.6 * H, 11.7 * H);
  if (t < DANCE) return seg(FLY, DANCE, 8.9 * H, 8.1 * H);
  if (t < CLOCK) return seg(DANCE, CLOCK, 5.2 * H, 4.1 * H);
  if (t < TEAR) return H - Math.floor((t - CLOCK) / 0.42);
  if (t < LAKE) return lerp(46 * 60, 12, smooth(win(t, TEAR, LAKE)) ** 0.6);
  if (t < MORN) return Math.max(0, Math.ceil(5 * (1 - (t - LAKE) / (ZERO - LAKE))));
  return 24 * H * smooth(win(t, HATON + 0.3, HATON + 0.92));
};
