/* "Everything Pip draws comes to life. He can't draw." vo.json comes from scripts/make_draw_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const OUT = 0.5; // the dog lets go of the paper
export const CANT = wordAt(VO, "hook", /^He/) - 0.12; // what he drew, in full
export const LEGS = st("legs") - 0.14;
export const REV = wordAt(VO, "legs", /^No/); // wheels spinning
export const GO = wordAt(VO, "legs", /^any/); // and he is off
export const CRASH = GO + 0.42; // Pip's feet go
export const SUN = st("sun") - 0.5;
export const SUNPOP = SUN + 0.42;
export const HOUSE = st("house") - 0.55;
export const HPOP = HOUSE + 0.1;
export const TIP = en("house") + 0.12; // it starts to go
export const FALL = TIP + 0.86; // flat
export const LEMON = st("lemon") - 0.16;
export const LPOP = LEMON + 0.12;
export const RUB = st("rub") - 0.14;
export const WIPE = en("rub") + 0.02; // the house goes
export const HIDE = st("hide") - 0.3;
export const DIVE = st("hide") + 0.12;
export const DOG = st("dog") - 0.14;
export const SEES = en("dog") + 0.52; // he drops the crayon and looks up
export const LEG = st("leg") - 0.42; // close on him
export const TUCK = wordAt(VO, "leg", /^hides/) - 0.02;
export const LOOK = en("leg") + 0.5; // Pip
export const SNAP = LOOK + 1.3;
export const DRAWL = SNAP + 0.62; // Pip draws one on himself
export const LEGPOP = DRAWL + 1.0;
export const BACK = LEGPOP + 0.55; // the dog's comes out again
export const LAND = st("match") - 0.5; // into the drawing
export const TRIP = en("match") + 0.18;
export const HEAP = TRIP + 0.55;
export const CUTS = [CANT, LEGS, SUN, HOUSE, LEMON, RUB, HIDE, DOG, LEG, LOOK, DRAWL, LAND];
