/* "My Nan's to-do list comes true." Every beat in seconds. Voices are cut on to these times in scripts/make_list_audio.py (src/list/vo.json).
 * The hook happens AFTER the story: 0 s carries straight on from the last frame (that is why Clive already has a moustache). */
import type { VoTrack } from "../kit/v2";
import type { Row } from "./board";
import raw from "./vo.json";
export const VO = raw as unknown as VoTrack;
export const DUR = 68.6;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
const u = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

// ---- HOOK (kitchen, after it all): Pip whispers to us, Nan goes over DEFROST behind him, Clive (moustache, towel) marches through, berg and cats pass the window
export const MARCH_IN = 0.45, HAPPENS = 3.42; // "happens": Nan dots the board, squeak, everything in the room jumps a little
// ---- MONDAY
export const MON = 4.27; // CUT board fills the frame. The pen finishes NO SHOES by 5.4
export const SHOES = 5.55; // CUT ground lens, the stampede. Shoes reach the lens at 6.4
export const LEMON = 6.92; // CUT he is still in his: horizontal, holding on to the door frame. 8.35 one glove pops off, 8.7 gone
// ---- TUESDAY
export const TUE = 8.92; // CUT board, DEFROST written by 9.95
export const BERG = 10.45; // CUT the lane. It slides at us and melts, k 0 at 10.7 to 1 at 12.85 (an ice cube at our feet; Clive steps off it with his towel)
export const BATH = 13.3; // CUT bathroom. 13.35 he lands in the foam, 14.6 scrubs his back
export const BITE = 16.4; // "He bites": without looking away from us he bites the rubber duck. It squeals
// ---- WEDNESDAY
export const WED = 17.0; // CUT board, FEED THE CAT written by 18.35
export const DOOR = 18.62; // CUT dark hall, green door shut. Pip shrugs at us: "We haven't GOT a cat"
export const KNOCK = [20.18, 20.34, 20.5];
export const OPEN = 20.65; // the door swings. One tiny kitten on the mat
export const MEW = 21.1;
export const GASP = 21.62, CRANE = 21.75; // his eyes go up; the camera goes over the kitten and rises: cats to the horizon
export const HEADS = 22.7; // every head turns to us together
export const MEOW = 24.3; // all of them at once. Bunting blows, 0.5 s
// ---- TODAY
export const TODAY = 24.88; // CUT kitchen. Nan with her washing-up, humming, stops
export const REVEAL = 25.95; // whip to the wall: the drawing. Pip beside it, crayon behind his back
export const CROSS = 27.35; // CUT Nan's face, "Oh, GROW UP!"
export const GROW0 = 28.62; // CUT she writes; Pip hangs on her arm. GROW UP is finished at 30.35
export const BURST = 30.45; // he swells: head hits the ceiling 30.95, through it
export const ROOF = 31.2; // CUT outside: he comes out of the roof
export const CLOUDS = 32.15; // CUT above the clouds. The moustache sprouts at 32.3, the tie knots itself at 33.1
export const LEMFLY = 33.95; // Lemon goes past, still hanging from his shoes
// ---- SNAIL
export const HAND = 34.72; // CUT kitchen: a glove as big as a sofa comes down through the hole with a tiny pen and writes PIP IS SMALL (35.0 to 36.75)
export const SMEAR0 = 37.0, SMEAR1 = 38.9; // CUT board macro at 36.85: the fingertip drags over the wet word. SMALL turns into SNAIL. Read it: 38.9 to 40.0
export const POP = 40.05; // CUT glued to the board under the word: a snail. Moustache, tie, his face
export const READS = 40.62; // he reads it to us, flat
// ---- THE CLOTH
export const CLOTH = 41.95; // CUT Nan wrings the yellow cloth, glasses up on the bun, humming. The snail starts climbing (he is on the board from here on)
export const WIPE_D = [43.15, 43.95]; // DEFROST goes, close behind him
export const GONE_C = 44.0, POOF = 44.5; // CUT bathroom, Clive scrubbing; POOF he is not there, the towel and the brush drop
export const SNAILFACE = 45.05; // CUT the snail's face: "...Clive?"
export const WIPE_S = [45.95, 46.45]; // NO SHOES goes
export const RAIN = 46.45; // CUT street: it rains shoes; Lemon lands on his face, last shoe on his head 47.25
export const TOP = 47.55; // CUT board as a landscape: the cloth rises behind him like a wave, he climbs, the top line fades up ahead, huge
export const READTOP = 50.15; // he crawls along "SOMEONE TO LOOK AFTER" as he reads it
export const TOUCH = 51.65; // the cloth reaches the S
export const MEFACE = 51.9; // CUT his face: "That's me." The shell goes see-through (GHOST)
export const GHOST = [52.2, 54.9];
export const STOPS = 55.05; // the cloth stops. SILENCE until 57.9: fridge hum, a drip
// ---- NAN SEES
export const NANFACE = 55.15; // CUT her face
export const SPECS = [55.55, 55.95]; // glasses down off the bun on to her nose
export const EYES = [56.35, 56.85, 57.4]; // the smudged line; Pip, tiny, see-through (in both lenses); the smudged line again. Her face goes soft
export const CLICK = 57.85; // the pen cap comes off
export const INK = [58.15, 60.55]; // CUT thick new ink over the old words, letter by letter; his colour comes back with it
export const THUMB = [60.7, 61.05]; // her thumb rubs out SNAIL
export const POP2 = 61.05; // CUT wide: Pip, himself, hanging on to her arm
export const NOTYET = [61.45, 62.3]; // she writes NOT YET after GROW UP
export const TACHEOFF = 62.45; // the moustache drops off, flops on the lino at 62.85
export const HUGS = 62.9; // the pose from the crayon drawing, the drawing beside them. No words till 64.4
// ---- AGAIN
export const AGAIN = 64.4; // CUT the hook's camera. Glasses up 64.5. "Now then. Where was I?"
export const REWRITE = [65.45, 66.35]; // DEFROST again
export const BACK_C = 66.4; // Clive drops in, wearing the moustache, picks up his towel, glares, sets off
export const LEANIN = 66.55; // Pip slides in to the lens, "She SO knows." Nan, behind him, winks at nobody (67.9). Flows into 0 s
export const CUTS = [MON, SHOES, LEMON, TUE, BERG, BATH, WED, DOOR, TODAY, REVEAL, CROSS, GROW0, ROOF, CLOUDS, HAND, 36.85, POP, CLOTH, GONE_C, SNAILFACE, RAIN, TOP, MEFACE, NANFACE, INK[0], POP2, AGAIN];

/** what is on the board. fade of the old top line: very faint until she inks it in */
export const FAINT = 0.86;
export const rowsAt = (t: number): Row[] => {
  const r = (id: Row["id"], text: string, k: number, more: Partial<Row> = {}): Row => ({ id, text, k, ...more });
  if (t < MON || t >= AGAIN) {
    return [
      r("someone", "SOMEONE TO LOOK AFTER", 1, { bold: 1 }),
      r("defrost", "DEFROST", t < MON ? 1 : u(t, REWRITE[0], REWRITE[1])),
      r("cat", "FEED THE CAT", 1), r("grow", "GROW UP", 1, { tail: { text: "NOT YET", k: 1 } }), r("snail", "PIP IS SNAIL", 1, { pip: true, wipe: 1 }),
    ];
  }
  const o: Row[] = [r("someone", "SOMEONE TO LOOK AFTER", 1, { fade: FAINT, wipe: 0.55 * u(t, TOUCH, STOPS), bold: u(t, INK[0], INK[1]) })];
  o.push(r("shoes", "NO SHOES", u(t, MON - 0.9, 5.4), { wipe: u(t, WIPE_S[0], WIPE_S[1]) }));
  if (t >= TUE) o.push(r("defrost", "DEFROST", u(t, TUE - 0.15, 9.95), { wipe: u(t, WIPE_D[0], WIPE_D[1]) }));
  if (t >= WED) o.push(r("cat", "FEED THE CAT", u(t, WED - 0.3, 18.35)));
  if (t >= GROW0) o.push(r("grow", "GROW UP", u(t, GROW0 + 0.1, 30.35), { tail: { text: "NOT YET", k: u(t, NOTYET[0], NOTYET[1]) } }));
  if (t >= HAND) o.push(r("snail", t < SMEAR1 ? "PIP IS SMALL" : "PIP IS SNAIL", u(t, 35.0, 36.75), { pip: true, wipe: u(t, THUMB[0], THUMB[1]) }));
  return o;
};
export const smearAt = (t: number) => u(t, SMEAR0, SMEAR1);
