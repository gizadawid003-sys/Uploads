import type { CaptionDef, Line } from "../kit";

export const STOP_AT = 1.7; // the sudden stop
export const WIND_TO = 9.6;
export const PLAN_B = 9.9;
export const RECEDE_FROM = 14.0;
export const RECEDE_TO = 21.5;
export const YEAR_AT = 24.0; // day = year section
export const DUSK_AT = 30.8;
export const NIGHT_AT = 31.6;
export const DAWN_AT = 36.0;
export const DROP_AT = 39.6; // Pip puts the coconut down
export const WALK_AT = 40.8;
export const HOME_AT = 50.6;
export const PICK_AT = 53.0;
export const END_AT = 56.1;
export const LOOP_AT = 59.72;

export const SETS = [
  { from: WALK_AT, to: 43.3, id: "jungle", label: "📍 CONGO · DAY 31" },
  { from: 43.3, to: 45.8, id: "seabed", label: "📍 THE DRY ATLANTIC · DAY 118" },
  { from: 45.8, to: 48.2, id: "andes", label: "📍 THE ANDES · DAY 160" },
  { from: 48.2, to: HOME_AT, id: "dunes", label: "📍 THE DRY PACIFIC · DAY 247" },
] as const;
export const setAt = (t: number) => SETS.find((s) => t >= s.from && t < s.to) ?? null;

export const CUTS = [PLAN_B + 0.5, WALK_AT, 43.3, 45.8, 48.2, HOME_AT];

/** speed at the equator, km/h */
export const spinAt = (t: number) => {
  if (t < STOP_AT) return 1670;
  if (t < PLAN_B + 0.5) return 0;
  if (t < 13.2) return 1670 * (1 - Math.min(1, (t - PLAN_B - 0.5) / 2.6) ** 1.5);
  return 0;
};

export const CAPTIONS: CaptionDef[] = [
  { from: 0, to: 2.35, text: "What if Earth *stopped spinning?*", hook: true, top: 530 },
  { from: 2.5, to: 5.0, text: "Everything not bolted down keeps going *east*… at 1,670 km/h." },
  { from: 5.1, to: 7.4, text: "Faster than sound. *4×* the strongest wind ever recorded." },
  { from: 7.5, to: 9.6, text: "The oceans keep going too. *Kilometre-high* waves." },
  { from: 10.5, to: 13.0, text: "OK. What if it slowed down *gently*, over years?" },
  { from: 13.2, to: 16.0, text: "Spinning makes Earth bulge. The equator sticks out *21 km*." },
  { from: 16.2, to: 19.4, text: "Without the spin, the oceans slide *toward the poles*…" },
  { from: 19.6, to: 23.8, text: "…and the equator becomes *one giant continent.*" },
  { from: 24.2, to: 27.2, text: "One spin now takes *a whole year.*" },
  { from: 27.4, to: 30.8, text: "So one day = *six months of sunshine*…" },
  { from: 31.2, to: 35.8, text: "…then *six months of freezing night.*" },
  { from: 36.0, to: 40.6, text: "But sunset now moves at *4.6 km/h.* Walking speed." },
  { from: 40.8, to: 45.0, text: "Walk west with it… and it's *golden hour forever.*" },
  { from: 45.2, to: 50.4, text: "Keep walking, day and night, *for a whole year*…" },
  { from: 50.6, to: 53.4, text: "40,075 km later… you're *back where you started.*" },
  { from: 53.6, to: 55.95, text: "Check the footprints at *0:01* 👀" },
];

export const LINES: Line[] = [
  { a: 1.8, b: 2.9, who: "pip", text: "?!" },
  { a: 3.4, b: 5.4, who: "pip", text: "AAAAAAAAH!" },
  { a: 10.7, b: 12.6, who: "pip", text: "…LET'S NEVER DO THAT AGAIN." },
  { a: 15.4, b: 17.2, who: "pip", text: "UH… WHERE'S IT GOING?" },
  { a: 19.9, b: 21.6, who: "pip", text: "WAIT! COME BACK!" },
  { a: 26.0, b: 27.6, who: "pip", text: "STILL NOON?" },
  { a: 29.0, b: 30.6, who: "pip", text: "I'M SO CRISPY." },
  { a: 33.6, b: 35.4, who: "pip", text: "B-B-BRRR…" },
  { a: 38.0, b: 39.9, who: "pip", text: "SO IF I JUST… KEEP WALKING…" },
  { a: 42.0, b: 43.2, who: "pip", text: "GOLDEN HOUR!" },
  { a: 46.4, b: 47.9, who: "pip", text: "FOREVER!" },
  { a: 52.6, b: 54.3, who: "pip", text: "…OH HEY. MY COCONUT." },
];
