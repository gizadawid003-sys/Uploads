/* "This domino is smaller than a pea" — PLAYBOOK v7. vo.json comes from scripts/make_topple_audio.py (maths in its header). */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import { clamp01 } from "../kit";
import raw from "./vo.json";

export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const CHOO = en("sneeze") + 0.42;
export const GUESS = st("guess");
export const YOU = st("you");
export const HOUSE = st("house");
export const BEN = wordAt(VO, "ben", /^Big/);
export const DARK = st("dark") - 0.12; // cut: Lemon on the roof
export const LAST = st("n29") - 0.12; // cut: the big one falls
export const HIT = en("n29") + 0.62;
export const BLESS = st("bless");
export const DUST = BLESS - 0.42; // cut: back in the garden
export const UP = wordAt(VO, "sneeze", /^and/i) - 0.08; // cut: Pip's face
export const BACK = CHOO - 0.42; // cut: back to the tiny one, just before it happens
/** the chase changes angle on these, so no camera set-up outstays its welcome */
export const ANG = [GUESS - 0.35, YOU - 0.12, HOUSE - 0.12, st("ben") - 0.1];
export const CUTS = [UP, BACK, ...ANG, DARK, LAST, DUST];

/* ---------------- the chain: 5 mm, each one 1.5x bigger ---------------- */
export const N = 29;
export const TH = 0.16; // thickness / height
export const GAP = 0.42; // face-to-face gap / height
export const hOf = (n: number) => 0.005 * Math.pow(1.5, n - 1);
export const X: number[] = [0, 0];
for (let n = 1; n < N; n++) X.push(X[n] + (TH * hOf(n)) / 2 + GAP * hOf(n) + (TH * hOf(n + 1)) / 2);
/** the tower stands where #30 would */
export const TW = { h: 381, th: 74, gap: 215 };
export const TWX = X[N] + (TH * hOf(N)) / 2 + TW.gap + TW.th / 2;
// when each domino starts to go
const KEY: [number, number][] = [[1, CHOO + 0.12], [2, CHOO + 0.42], [9, GUESS - 0.1], [12, YOU - 0.35], [16, YOU + 0.75], [20, HOUSE + 0.55], [23, st("ben") + 0.1], [26, BEN + 0.25], [28, LAST - 0.55], [29, LAST + 0.05], [30, HIT]];
export const start = (n: number) => {
  for (let i = 1; i < KEY.length; i++) {
    const [a, ta] = KEY[i - 1];
    const [b, tb] = KEY[i];
    if (n <= b) return ta + ((tb - ta) * (n - a)) / (b - a);
  }
  return HIT;
};
/** continuous index of the falling front */
export const front = (t: number) => {
  for (let i = 1; i < KEY.length; i++) {
    const [a, ta] = KEY[i - 1];
    const [b, tb] = KEY[i];
    if (t < tb) return a + (b - a) * clamp01((t - ta) / (tb - ta));
  }
  return 30;
};
const free = [0, ...Array.from({ length: N }, (_, i) => (i + 1 === N ? Math.asin(TW.gap / hOf(N)) : Math.asin(GAP)))];
/** exact contact: once a domino touches the next one its top corner slides down that one's back face */
export const angles = (t: number) => {
  const th: number[] = new Array(N + 2).fill(0);
  th[N + 1] = t > HIT ? Math.min(1.2, 0.9 * (t - HIT) ** 2 + 0.25 * (t - HIT)) : 0;
  for (let n = N; n >= 1; n--) {
    const t0 = start(n);
    const t1 = start(n + 1);
    if (t <= t0) th[n] = 0;
    else if (t < t1) th[n] = free[n] * Math.pow((t - t0) / (t1 - t0), n === N ? 2.1 : 1.7);
    else {
      const h = hOf(n);
      const tn = n === N ? TW.th : TH * hOf(n + 1);
      const g = n === N ? TW.gap : GAP * h;
      const psi = th[n + 1];
      th[n] = psi - Math.asin(Math.max(-1, Math.min(1, (tn - (g + tn) * Math.cos(psi)) / h)));
    }
  }
  return th;
};
