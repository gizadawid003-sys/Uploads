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
export const SEGMENTS: Segment[] = [
  {
    world: "garden",
    from: 0,
    to: 180,
    h0: 0,
    h1: 0.5,
    climbStart: 112,
    climbEnd: 150,
    compare: "Taller than a garden gnome",
    captions: [
      { from: 6, to: 95, text: "Meet Pip. Pip can jump.", hl: "Pip" },
      { from: 100, to: 180, text: "Every 5 seconds, 10× higher.", hl: "10× higher" },
    ],
  },
  {
    world: "rooftops",
    from: 180,
    to: 330,
    h0: 0.5,
    h1: 5,
    climbStart: 0,
    climbEnd: 110,
    compare: "Rooftop height",
    captions: [{ from: 10, to: 150, text: "5 m. Level with the chimneys.", hl: "5 m." }],
  },
  {
    world: "town",
    from: 330,
    to: 480,
    h0: 5,
    h1: 50,
    climbStart: 0,
    climbEnd: 110,
    compare: "As tall as Nelson's Column",
    captions: [{ from: 10, to: 150, text: "50 m. The whole street is watching.", hl: "50 m." }],
  },
  {
    world: "high",
    from: 480,
    to: 630,
    h0: 50,
    h1: 500,
    climbStart: 0,
    climbEnd: 110,
    compare: "Higher than The Shard",
    captions: [{ from: 10, to: 150, text: "500 m. The pigeons are confused.", hl: "500 m." }],
  },
  {
    world: "clouds",
    from: 630,
    to: 780,
    h0: 500,
    h1: 5000,
    climbStart: 0,
    climbEnd: 110,
    compare: "Above the clouds",
    captions: [{ from: 10, to: 150, text: "5 km. Seat 23A can't believe it.", hl: "5 km." }],
  },
  {
    world: "stratosphere",
    from: 780,
    to: 930,
    h0: 5000,
    h1: 50000,
    climbStart: 0,
    climbEnd: 110,
    compare: "Higher than a weather balloon",
    captions: [{ from: 10, to: 150, text: "50 km. The sky turns black.", hl: "black" }],
  },
  {
    world: "orbit",
    from: 930,
    to: 1080,
    h0: 50000,
    h1: 500000,
    climbStart: 0,
    climbEnd: 110,
    compare: "Past the Space Station",
    captions: [{ from: 10, to: 150, text: "500 km. The astronauts wave.", hl: "500 km." }],
  },
  {
    world: "globe",
    from: 1080,
    to: 1230,
    h0: 500000,
    h1: 5000000,
    climbStart: 0,
    climbEnd: 110,
    compare: "The whole planet in one look",
    captions: [{ from: 10, to: 150, text: "5,000 km. Earth looks tiny.", hl: "tiny" }],
  },
  {
    world: "moon",
    from: 1230,
    to: 1650,
    h0: 5000000,
    h1: 384400000,
    climbStart: 0,
    climbEnd: 130,
    compare: "Distance to the Moon",
    captions: [
      { from: 10, to: 140, text: "One last hop…", hl: "last" },
      { from: 150, to: 255, text: "384,400 km. Touchdown.", hl: "Touchdown." },
      { from: 262, to: 420, text: "One small hop for Pip.", hl: "small hop" },
    ],
  },
];

export const TOTAL_FRAMES = 1650;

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
  const p = s.world === "garden" ? easeOut(climbProgress(s, local)) : easeOut(climbProgress(s, local));
  if (s.h0 <= 0) return s.h1 * p;
  return s.h0 * Math.pow(s.h1 / s.h0, p);
};

export const formatAltitude = (m: number) => {
  if (m < 10) return { value: m.toFixed(1), unit: "m" };
  if (m < 1000) return { value: Math.round(m).toLocaleString("en-GB"), unit: "m" };
  return { value: Math.round(m / 1000).toLocaleString("en-GB"), unit: "km" };
};
