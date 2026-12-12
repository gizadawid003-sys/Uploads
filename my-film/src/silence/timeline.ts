// "What if it was illegal to speak?" (Pip gets arrested for saying "OW").
// Authored in seconds; renders at 60fps. Pure maths only.

export const FPS = 60;
export const DURATION_S = 60;

export const LIMIT_DB = 30; // a whisper
export const OW_AT = 35.6; // the yell
export const STUB_AT = 35.0; // toe meets bollard
// slow motion around the stub: story time runs at 25% from 34.4 to 35.6
export const SLOW_A = 34.4;
export const SLOW_B = 35.6;

export type SectionId = "hook" | "law" | "words" | "signs" | "drones" | "incident" | "arrest" | "mugshot" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 4 },
  { id: "law", from: 4, to: 11 },
  { id: "words", from: 11, to: 18 },
  { id: "signs", from: 18, to: 25 },
  { id: "drones", from: 25, to: 31 },
  { id: "incident", from: 31, to: 40 },
  { id: "arrest", from: 40, to: 50 },
  { id: "mugshot", from: 50, to: 56 },
  { id: "cta", from: 56, to: 60 },
];
export const sectionAt = (t: number) => SECTIONS.find((s) => t >= s.from && t < s.to) ?? SECTIONS[SECTIONS.length - 1];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const win = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
export const bump = (t: number, a: number, b: number, fadeIn = 0.3, fadeOut = 0.3) => smooth((t - a) / fadeIn) * (1 - smooth((t - (b - fadeOut)) / fadeOut));

/** Story time: slows to 25% for the stub, so motion (not the edit) carries the slow-mo. */
export const storyT = (t: number) => {
  if (t < SLOW_A) return t;
  if (t < SLOW_B) return SLOW_A + (t - SLOW_A) * 0.25;
  return SLOW_A + (SLOW_B - SLOW_A) * 0.25 + (t - SLOW_B);
};

/* ---------- HUD: day of the law and the voice meter ---------- */
export const dayAt = (t: number) => {
  const s = sectionAt(t).id;
  return { hook: 0, law: 1, words: 3, signs: 12, drones: 30, incident: 31, arrest: 31, mugshot: 31, cta: 31 }[s];
};

/** Pip's voice level in dB as the street microphones hear it. */
export const voiceDb = (t: number): number => {
  // a whisper: "psst" (allowed)
  const whisper = bump(t, 9.3, 10.3, 0.15, 0.3) * 24;
  // the start of "H-" before he slaps his mouth shut
  const hi = smooth((t - 13.95) / 0.35) * (1 - smooth((t - 14.45) / 0.15)) * 44;
  // OW!
  const ow = t >= OW_AT ? 98 * Math.exp(-(t - OW_AT) * 0.5) * (1 - smooth((t - 37.6) / 0.4)) : 0;
  const v = Math.max(whisper, hi, ow);
  // microphone noise floor
  return v + 1.5 + Math.sin(t * 17) * 0.6 + Math.sin(t * 5.3) * 0.5;
};

/* ---------- captions ---------- */
export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 2.2, text: "What if it was *illegal* to speak?", hook: true },
  { from: 2.2, to: 4, text: "Even saying *one word*?", hook: true },
  { from: 4, to: 7.3, text: "Every street gets a *microphone*." },
  { from: 7.3, to: 11, text: "Anything louder than a *whisper* is a crime." },
  { from: 11, to: 14.4, text: "You say about *16,000 words* a day." },
  { from: 14.4, to: 18, text: "Now you get *zero*." },
  { from: 18, to: 21.5, text: "So everyone learns *sign language*." },
  { from: 21.5, to: 25, text: "There are already over *300* of them." },
  { from: 25, to: 28, text: "*Drones* listen on every street." },
  { from: 28, to: 31, text: "Day 30. You haven't made a *sound*." },
  { from: 31, to: 33.6, text: "Then, texting while walking…" },
  { from: 33.6, to: 35.55, text: "…you stub your *toe*." },
  { from: 36.4, to: 40, text: "One word. *98 decibels*." },
  { from: 40, to: 43.5, text: "Arrested in *8 seconds*." },
  { from: 43.5, to: 47, text: "The charge: saying *“ow”* in public." },
  { from: 47, to: 50, text: "No warnings. No *appeals*." },
  { from: 50, to: 53.4, text: "The twist? Saying *“ow”* actually helps you handle pain." },
  { from: 53.4, to: 56, text: "This law would make every stubbed toe *hurt more*." },
];
