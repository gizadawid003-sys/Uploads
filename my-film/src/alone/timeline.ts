// "What if you woke up and everyone was gone?" — 60 s at 60 fps.
export const FPS = 60;

export type SectionId = "hook" | "count" | "lights" | "power" | "phone" | "night" | "shout" | "twist" | "reply" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "count", from: 3, to: 9 },
  { id: "lights", from: 9, to: 16 },
  { id: "power", from: 16, to: 23 },
  { id: "phone", from: 23, to: 30 },
  { id: "night", from: 30, to: 38 },
  { id: "shout", from: 38, to: 44 },
  { id: "twist", from: 44, to: 52 },
  { id: "reply", from: 52, to: 56 },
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

// key beats
export const GREEN_AT = 10.6; // the traffic light turns green for nobody
export const CROSS_AT = 11.7; // Pip crosses anyway
export const OUT_AT = 19.4; // the blackout wave starts at the far end of the street
export const FAIL_AT = 25.0; // "Call failed"
export const NOSIG_AT = 27.4; // "No Service"
export const SKY_AT = 33.4; // camera tilts up to the Milky Way
export const WOW_AT = 35.3; // cut back down to Pip
export const SHOUT_AT = 38.4;
export const BENCH_AT = 41.0;
export const PHONES_AT = 44.3; // every phone lights up at once
export const INSERT_AT = 47.0;
export const TYPE_AT = 52.3;
export const SENT_AT = 53.4;
export const DOTS_AT = 54.1;

// the population counter: 8.2 billion → 1
export const peopleAt = (t: number) => {
  const k = smooth(win(t, 4.6, 8.0));
  return Math.max(1, Math.round(8.2e9 * Math.pow(1 - k, 2.2)));
};

// When each light on the street dies: a wave from the far (+x) end towards the camera, with a flicker first.
export const powerAt = (t: number, x: number) => {
  const off = OUT_AT + clamp01((80 - x) / 40) * 1.1;
  if (t < off - 0.35) return 1;
  if (t >= off) return 0;
  const k = Math.floor((t - off) * 40 + x * 3.7);
  return (Math.sin(k * 12.9898) * 43758.5453) % 1 > 0.1 ? 1 : 0.15;
};

export const LINES: { a: number; b: number; who: "pip"; text: string }[] = [
  { a: 1.7, b: 2.95, who: "pip", text: "…HELLO?" },
  { a: 10.75, b: 11.75, who: "pip", text: "LOOK LEFT… LOOK RIGHT…" },
  { a: 13.0, b: 15.7, who: "pip", text: "FREE BREAD?!" },
  { a: 20.9, b: 22.8, who: "pip", text: "UH-OH." },
  { a: 35.45, b: 37.8, who: "pip", text: "WOW." },
  { a: SHOUT_AT, b: 40.3, who: "pip", text: "HELLO?! ANYONE?!" },
  { a: 44.45, b: 45.9, who: "pip", text: "?!" },
];

export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if you woke up and everyone was *gone?*", hook: true },
  { from: 3, to: 9, text: "8.2 billion people. Gone overnight. Except *you.*" },
  { from: 9, to: 12.5, text: "Traffic lights would keep changing. For *nobody.*" },
  { from: 12.5, to: 16, text: "Every shop open. Nobody to pay." },
  { from: 16, to: 19.5, text: "But power stations need people to run them." },
  { from: 19.5, to: 23, text: "Within a day or so, the lights go *out.*" },
  { from: 23, to: 26.5, text: "Phone masts run on backup batteries. For a few *hours.*" },
  { from: 26.5, to: 30, text: "Then: *No Service.* Anywhere." },
  { from: 30, to: 34, text: "With every light off, the city goes *pitch black.*" },
  { from: 34, to: 38, text: "And you'd see the Milky Way. From the high street." },
  { from: 38, to: 41, text: "You'd shout. Nothing shouts *back.*" },
  { from: 41, to: 44, text: "Then, at 3:07 AM…" },
  { from: 44, to: 47, text: "Every phone on the street *lights up.* At once." },
  { from: 47, to: 52, text: "The network was dead. Someone switched it back *on.*" },
  { from: 52, to: 56, text: "Someone's out there. And they're *typing…*" },
];
