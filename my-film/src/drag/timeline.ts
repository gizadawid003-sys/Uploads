/* "This is my dragon. He's a chicken. Nobody tell him." Every beat in seconds. Voices are cut on to these times in scripts/make_drag_audio.py.
 * The trick: the can's dial says EMPTY in every fire after Tuesday, in plain sight. The last line is the first line with a new meaning. */
import type { VoTrack } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as unknown as VoTrack;
export const DUR = 41.4;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
export const HOOKFIRE = [-0.8, 1.35]; // Keith on the chimney, fire. The camera swings round and there is Pip
export const TUE = 4.2, TUEFIRE = [5.42, 6.5], CLUNK = 6.62; // the kitchen: candles, and Lemon. The needle falls on E for good
export const FLY = 6.95, REVEAL = 7.95; // CUT sky. Then the rod, the string, the boy, the cotton wool
export const KNIGHTS = 9.75, PECK = [10.45, 11.55]; // CUT chess
export const WED = 12.3, WEDFIRE = [12.62, 13.75]; // CUT barbecue. EMPTY, and it still works
export const SHADOW = 14.15; // it goes dark
export const LAND = 15.9, THUMP = 16.42, ROAR = [16.72, 17.5]; // CUT she comes down
export const RUN = 17.42; // CUT everybody
export const NOTKEITH = 18.95; // the dust clears
export const HIDE = 20.25; // CUT Pip behind the postbox
export const PROUD = 22.2; // CUT Keith looks back at him
export const BEST = 23.05; // CUT Pip decides
export const BUK = 25.1; // CUT the two of them. Buk?
export const NOZZLE = 26.35; // Pip creeps up with the empty can to help
export const INHALE = 26.85, FIRE = [27.5, 29.35], WIDE = 28.2; // the real thing
export const SOOT = 29.45; // CUT her face
export const WOW = 31.0, DIAL = 32.35; // CUT Pip, then the dial
export const REPLAY = [34.0, 34.55, 35.1]; // Wednesday, and the chimney: the dial was on empty
export const MUM = 35.1; // CUT "Buk?"
export const END = 38.1, EYE = 39.95, LASTFIRE = 40.75; // CUT the chimney again. Behind Pip an eye opens
export const CUTS = [TUE, FLY, KNIGHTS, WED, LAND, RUN, HIDE, PROUD, BEST, BUK, WIDE, SOOT, WOW, DIAL, REPLAY[0], REPLAY[1], MUM, END];
