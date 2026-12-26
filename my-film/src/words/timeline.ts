/* "Pip has 10 words left." Voices: scripts/make_words_audio.py. Every beat in seconds; scripts/make_words_audio.py uses the same numbers. */
import type { VoTrack } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
export const DUR = Math.round(VO.dur * 60) / 60; // 62.25
export const MILL = 3.17; // CUT shower: he sings, the number spins from 1,000,000 down
export const TOE = 6.5; // CUT his room: he walks, stubs his toe on the desk
export const OW = 7.0; // "Ow!" 9
export const OH = 8.22, NO = 8.58; // "Oh" 8, "no" 7
export const PLASTER = 9.05; // slaps a plaster over his mouth
export const WRITE = 9.72; // CUT desk at the window. Nan waves from her window up on the hill
export const HOLDUP = 11.7; // holds the card HI against the glass
export const HI = 12.35; // the word peels off the card and hits the number: 6
export const DROOP = 13.55;
export const STREET = 14.25; // CUT street. Lemon chats at everyone, 612,408 and ticking. A grand piano hangs above her on a rope
export const FALL = 15.35; // the rope goes
export const LOOK = 15.9, OUTW = 16.2; // rips off the plaster: "Look" 5, "out!" 4
export const CRASH = 17.0; // she has stepped aside; the piano explodes. The vase's one flower lands in Pip's hand at 17.75
export const HUSH = 17.55; // Lemon turns, sees it, and stops talking for the first time in her life. A piano key is stuck in her peel
export const FOUR = 18.3; // CUT Pip close, the 4, the flower
export const SLOTS = [19.15, 19.55, 19.95, 20.35]; // I / LOVE / YOU / NAN fill four slots
export const BONK = 21.35; // he sets off, and the last bit of piano lands on his foot
export const HOLD = 21.6; // cheeks balloon, face goes purple, leaf steams, the 4 rattles and holds
export const SCREAM = 23.9; // behind the wall, into the piano stool's cushion, no sound but a muffled puff
export const PHEW = 25.5; // smooths his leaf, picks up the flower, walks on. Still 4
export const RAIN = 26.55; // CUT ankle height in the rain: legs and big numbers cross; behind them a bench and a tiny blueberry
export const STOP = 28.85; // two red shoes stop
export const PAT = 29.4; // a pat: it hides its face deeper
export const FACE = 30.7; // a funny face: it does not look
export const THINK = 32.1; // he looks at his 4, then up at Nan's lit window
export const SAY = [33.45, 34.55, 35.6, 36.7]; // You / are / not / alone: 3 2 1 0. Each word falls as a glowing bead into the blueberry's lap; one slot empties each time
export const GONE = 37.7; // his number goes out like a candle
export const PEEK = 38.3; // the blueberry looks up
export const LEAN = 39.3; // leans on him
export const DOOR = 41.35; // CUT Nan's doorway, evening. She opens, arms wide
export const MUTE = 42.9; // he opens his mouth. Nothing
export const FLOWER = 44.2; // he holds up the flower instead
export const TUG = 45.25; // a tiny hand tugs him
export const HANDS = 46.1; // the blueberry opens its hands: the four words, still glowing. It kept them
export const GIVE = [47.9, 48.15, 48.4, 48.65]; // they jump up over his head: 1 2 3 4
export const LOVE = [49.32, 49.5, 49.7, 49.9]; // I / love / you, / Nan. 3 2 1 0
export const HUG = 50.5;
export const TOWN = 52.4; // Lemon, at the gate, throws the first word. Then everybody
export const COMETS = 53.2; // THE POSTER: low behind Pip and Nan, hundreds of golden words arc over the wet town toward us. Number whirls up to 8,204
export const BREATH = 56.2; // an enormous breath
export const SING = 56.95; // he sings, terribly. Everyone covers their ears. The number spins down
export const TEN = 60.3; // 12, 11, 10. Hands clap over his mouth. Hold and drift into frame 0
export const CUTS = [MILL, TOE, WRITE, STREET, FOUR, RAIN, DOOR, TOWN, BREATH];
/** the number over Pip's head */
export const left = (t: number): number => {
  if (t < MILL) return 10;
  if (t < TOE) { const u = Math.min(1, Math.max(0, (t - MILL - 0.35) / 2.6)); return Math.round(10 + 999990 * Math.pow(1 - u, 3)); }
  const hits = [OW, OH, NO, HI, LOOK, OUTW, ...SAY];
  if (t < GIVE[0]) return 10 - hits.filter((h) => t >= h).length;
  if (t < TOWN + 0.5) return GIVE.filter((h) => t >= h).length - LOVE.filter((h) => t >= h).length;
  if (t < SING) { const u = Math.min(1, (t - TOWN - 0.5) / 3.0); return Math.max(1, Math.round(8204 * u * u)); }
  const u = Math.min(1, (t - SING) / (TEN - SING)); return Math.round(10 + 8194 * Math.pow(1 - u, 2.2));
};
