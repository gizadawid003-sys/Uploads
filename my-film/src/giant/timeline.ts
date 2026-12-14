import type { CaptionDef, Line } from "../kit";

/* ---------------- beats ---------------- */
export const ANT_AT = 2.6;
export const ANT_DOWN = 8.2;
export const MOUSE_AT = 10.0;
export const MOUSE_FLOP = 16.0;
export const PIGEON_AT = 18.5;
export const PIGEON_LAND = 19.7;
export const FLAP_FROM = 22.2;
export const FLAP_TO = 25.0;
export const POOP_AT = 26.3;
export const ELE_AT = 28.0;
export const ELE_SNAP = 32.8;
export const ELE_DOWN = 34.2;
export const ELE_BOOM = ELE_SNAP + 3.0; // 1 km away: the sound takes 3 s
export const CAT_WAKE = 37.4;
export const CAT_UP = 40.2;
export const CAT_SHIFT = 44.6;
export const ECLIPSE = 46.6;
export const STARE = 51.6;
export const DILATE = 52.6;
export const WIGGLE = 53.6;
export const POUNCE = 55.0;
export const BLACK = 55.75;
export const END_AT = 56.1;
export const LOOP_AT = 59.72;

export const CUTS = [ANT_AT, MOUSE_AT, PIGEON_AT, 25.6, ELE_AT, CAT_WAKE, CAT_UP, STARE];

/* ---------------- the five animals ---------------- */
export type Beast = {
  emoji: string;
  name: string;
  from: number; // when its section starts
  real: number; // metres
  big: number; // metres
  realTxt: string;
  bigTxt: string;
  weight: string;
  like: string; // "= a ..." comparison
  verdict: string;
  verdictAt: number;
  ok: boolean;
};
export const BEASTS: Beast[] = [
  { emoji: "🐜", name: "ANT", from: ANT_AT + 0.3, real: 0.005, big: 0.5, realTxt: "5 mm", bigTxt: "50 cm", weight: "5 kg", like: "= 🐕 A DOG", verdict: "SUFFOCATED", verdictAt: ANT_DOWN + 0.5, ok: false },
  { emoji: "🐭", name: "MOUSE", from: MOUSE_AT + 0.3, real: 0.08, big: 8, realTxt: "8 cm", bigTxt: "8 m", weight: "20 t", like: "= LONGER THAN 🐘", verdict: "LEGS GAVE OUT", verdictAt: MOUSE_FLOP + 0.5, ok: false },
  { emoji: "🐦", name: "PIGEON", from: PIGEON_AT + 0.3, real: 0.7, big: 70, realTxt: "70 cm", bigTxt: "70 m", weight: "350 t", like: "= WIDER THAN ✈️", verdict: "GROUNDED", verdictAt: 24.35, ok: false },
  { emoji: "🐘", name: "ELEPHANT", from: ELE_AT + 0.3, real: 3.2, big: 320, realTxt: "3.2 m", bigTxt: "320 m", weight: "6,000,000 t", like: "= 🗼 EIFFEL TOWER", verdict: "CRUSHED ITSELF", verdictAt: ELE_DOWN + 0.4, ok: false },
  { emoji: "🐈", name: "CAT", from: CAT_UP + 0.1, real: 0.4, big: 40, realTxt: "40 cm", bigTxt: "40 m", weight: "4,000 t", like: "= 🏢 13 FLOORS", verdict: "IT'S A CAT", verdictAt: 43.4, ok: true },
];
export const beastAt = (t: number) => {
  let b: Beast | null = null;
  for (const x of BEASTS) if (t >= x.from) b = x;
  if (t >= STARE) return null;
  return b;
};

/* ---------------- words ---------------- */
export const CAPTIONS: CaptionDef[] = [
  { from: 0, to: 2.55, text: "What if every animal was *100× bigger?*", hook: true },
  { from: 2.9, to: 5.6, text: "An ant: *50 cm.* The size of a dog." },
  { from: 5.75, to: 8.1, text: "But insects breathe through *tiny holes* in their sides." },
  { from: 8.25, to: 9.9, text: "At 100×, air can't reach the middle." },
  { from: 10.4, to: 12.9, text: "A mouse: *8 metres.* Longer than an elephant." },
  { from: 13.1, to: 15.8, text: "100× bigger = 10,000× stronger… but *1,000,000× heavier.*" },
  { from: 16.0, to: 18.3, text: "Every step: *100× the stress* on its bones." },
  { from: 18.8, to: 21.8, text: "A pigeon: *70 m* wings. Wider than a jumbo jet." },
  { from: 22.0, to: 25.1, text: "350 tonnes. As heavy as a loaded jumbo jet. *No engines.*" },
  { from: 25.7, to: 27.9, text: "It can't take off… but it can still do *that.*" },
  { from: 28.3, to: 31.0, text: "An elephant: *320 m.* As tall as the Eiffel Tower." },
  { from: 31.2, to: 33.6, text: "It weighs as much as *the Great Pyramid.*" },
  { from: 33.8, to: 37.2, text: "Its legs snap on one step. The sound takes *3 seconds* to arrive." },
  { from: 37.5, to: 40.0, text: "Remember the hill at *0:01?* 👀" },
  { from: 40.4, to: 43.2, text: "A cat: *40 m.* Physics says it can't stand up either." },
  { from: 43.3, to: 45.4, text: "It's a cat. *It doesn't care.*" },
  { from: 45.6, to: 48.6, text: "And when a 40 m cat finds a sunbeam… *nobody else gets one.*" },
  { from: 48.8, to: 51.4, text: "Noon. *Street lights on.*" },
  { from: 51.8, to: 55.6, text: "And to a cat that size… you're *a toy.*" },
];

export const LINES: Line[] = [
  { a: 0.45, b: 1.9, who: "pip", text: "?!" },
  { a: 4.2, b: 5.3, who: "pip", text: "AWW. HI!" },
  { a: 5.5, b: 6.9, who: "pip", text: "WHO'S A GOOD BOY?" },
  { a: 8.7, b: 9.9, who: "pip", text: "…BUDDY?" },
  { a: 11.4, b: 12.8, who: "pip", text: "…HELLO?" },
  { a: 16.5, b: 17.9, who: "pip", text: "OOF." },
  { a: 20.0, b: 21.6, who: "pip", text: "THAT WAS A CAR." },
  { a: 23.0, b: 24.6, who: "pip", text: "WHOA WHOA WHOA" },
  { a: 26.7, b: 28.0, who: "pip", text: "…REALLY?" },
  { a: 35.1, b: 36.9, who: "pip", text: "SO… NOTHING SURVIVES." },
  { a: 41.2, b: 42.9, who: "pip", text: "IT'S STANDING?!" },
  { a: 48.2, b: 50.4, who: "pip", text: "WHO TURNED OFF THE SUN?" },
  { a: 52.9, b: 54.2, who: "pip", text: "…NICE KITTY?" },
  { a: 54.5, b: 55.6, who: "pip", text: "NO NO NO—" },
];
