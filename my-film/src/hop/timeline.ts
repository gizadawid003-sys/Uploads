// Every beat of the video lives here so timings and copy are easy to tweak.
export const FPS = 30;

export type WorldId =
  | "garden"
  | "rooftops"
  | "town"
  | "high"
  | "clouds"
  | "stratosphere"
  | "orbit"
  | "globe"
  | "moon";

export type Segment = {
  world: WorldId;
  from: number; // start frame
  to: number; // end frame (exclusive)
  h0: number; // altitude at start (metres)
  h1: number; // altitude reached (metres)
  climbStart: number; // frame (relative) the climb starts
  climbEnd: number; // frame (relative) the target is reached
  compare: string; // small line under the big number
  captions: { from: number; to: number; text: string; hl?: string }[];
};

// Relative caption frames are measured from the segment start.
const S = (
  world: WorldId,
  from: number,
  to: number,
  h0: number,
  h1: number,
  compare: string,
  captions: Segment["captions"],
  climbStart = 0,
  climbEnd = 110,
): Segment => ({ world, from, to, h0, h1, climbStart, climbEnd, compare, captions });

export const SEGMENTS: Segment[] = [
  S("garden", 0, 120, 0, 0.5, "Taller than a garden gnome", [
    { from: 0, to: 58, text: "What if every jump went 10× higher?", hl: "10× higher?" },
    { from: 62, to: 120, text: "Pip is about to find out.", hl: "find out." },
  ], 62, 92),
  S("rooftops", 120, 270, 0.5, 5, "Rooftop height", [{ from: 10, to: 150, text: "5 m. Level with the chimneys.", hl: "chimneys." }]),
  S("town", 270, 420, 5, 50, "As tall as Nelson's Column", [{ from: 10, to: 150, text: "50 m. The whole street looks up.", hl: "looks up." }]),
  S("high", 420, 570, 50, 500, "Higher than The Shard", [{ from: 10, to: 150, text: "500 m. The pigeons file a complaint.", hl: "complaint." }]),
  S("clouds", 570, 720, 500, 5000, "Above the clouds", [{ from: 10, to: 150, text: "5 km. Seat 23A can't believe it.", hl: "can't believe it." }]),
  S("stratosphere", 720, 870, 5000, 50000, "Higher than a weather balloon", [{ from: 10, to: 150, text: "50 km. The sky runs out of blue.", hl: "out of blue." }]),
  S("orbit", 870, 1020, 50000, 500000, "Past the Space Station", [{ from: 10, to: 150, text: "500 km. The astronauts wave back.", hl: "wave back." }]),
  S("globe", 1020, 1170, 500000, 5000000, "The whole planet in one look", [{ from: 10, to: 150, text: "5,000 km. Home fits in one look.", hl: "one look." }]),
  S("moon", 1170, 1590, 5000000, 384400000, "Distance to the Moon", [
    { from: 10, to: 140, text: "One last hop…", hl: "last" },
    { from: 150, to: 255, text: "384,400 km. Touchdown.", hl: "Touchdown." },
    { from: 262, to: 330, text: "One small hop for Pip.", hl: "small hop" },
  ], 0, 130),
];

export const MOON_START = 1170;
export const MOON_LAND_CUT = 130; // local frame: cut from approach to surface
export const MOON_TOUCHDOWN = 158; // local frame: feet hit the ground
export const END_CARD = MOON_START + 330;
export const TOTAL_FRAMES = 1590;

export const segmentAt = (frame: number): Segment => {
  for (const s of SEGMENTS) {
    if (frame >= s.from && frame < s.to) return s;
  }
  return SEGMENTS[SEGMENTS.length - 1];
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeIn = (x: number) => Math.pow(clamp01(x), 3);

// Progress (0..1) of the climb inside a segment.
export const climbProgress = (s: Segment, local: number) =>
  clamp01((local - s.climbStart) / (s.climbEnd - s.climbStart));

// Altitude in metres for a frame: geometric interpolation so the counter "accelerates".
export const altitudeAt = (frame: number): number => {
  const s = segmentAt(frame);
  const local = frame - s.from;
  const p = easeOut(climbProgress(s, local));
  if (s.h0 <= 0) return s.h1 * p;
  return s.h0 * Math.pow(s.h1 / s.h0, p);
};

// Secondary imperial line, like the "0 mph" under the km/h in the references.
export const formatImperial = (m: number) => {
  const ft = m * 3.28084;
  if (ft < 5280) return `${ft < 10 ? ft.toFixed(1) : Math.round(ft).toLocaleString("en-GB")} ft`;
  return `${Math.round(m / 1609.344).toLocaleString("en-GB")} miles`;
};

export const formatAltitude = (m: number) => {
  if (m < 10) return { value: m.toFixed(1), unit: "m" };
  if (m < 1000) return { value: Math.round(m).toLocaleString("en-GB"), unit: "m" };
  return { value: Math.round(m / 1000).toLocaleString("en-GB"), unit: "km" };
};
