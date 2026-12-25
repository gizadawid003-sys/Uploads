/* "Everyone turned to stone. Except Pip." vo.json comes from scripts/make_stone_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const KNOCK = 0.3; // he knocks on his friend's stone head, three times, 0.2 s apart
export const TOWN = wordAt(VO, "hook", /^Except/) - 0.14; // the whole square is stone
export const PIGEON = TOWN + 0.5; // a stone pigeon drops out of the sky
export const ROPE = st("bell") - 0.14; // he swings on the rope of the big bell
export const DING = en("bell") + 0.08; // it rings once: colour runs out a few metres and snaps back
export const CRACK = DING + 1.0; // the beam breaks, the bell drops half a metre and jams
export const UNDER = st("falls") - 0.14; // it hangs by a splinter
export const DUCKS = st("duck") - 0.16; // straight below it: the duck
export const TON = st("ton") - 0.14; // he heaves, nothing
export const PUSH = st("push") - 0.14; // shoulder to it
export const TICK = wordAt(VO, "push", /^millimeter/) + 0.05; // it moves a hair
export const Y1 = en("push") + 0.1; // rain
export const Y3 = Y1 + 0.75; // autumn, a short beard
export const Y5 = Y3 + 0.75; // snow. The duck gets his scarf
export const CAKE = Y5 + 0.85; // night: a candle in a muffin, a paper hat on the duck
export const QUIT = CAKE + 1.1; // he has had enough and walks off. He comes back
export const LAST = QUIT + 1.5; // year nine, spring, beard to his knees: clear
export const SNAP = LAST + 1.1; // the splinter goes
export const BONG = SNAP + 0.42; // it lands: colour floods the whole town (the screenshot shot)
export const GO = st("knew") + 0.12; // the duck shakes, quacks, waddles off
export const AGAIN = st("again") - 0.14; // the grey comes back
export const GOT = wordAt(VO, "again", /^got/) - 0.04; // and Pip is stone. The duck is not
export const JUMP = en("again") + 0.4; // to him it is one blink later
export const SEE = JUMP + 1.05; // he is not where he was. And there is the duck
export const SEE2 = SEE + 1.15; // face to face
export const HUG = SEE2 + 0.9;
export const WIDE = HUG + 0.95; // the two of them, and how far they came
export const LOOP = DUR - 0.65; // his friend hops in to say hi, and the grey comes again: frame one
export const CUTS = [TOWN, ROPE, DING, CRACK, UNDER, DUCKS, TON, PUSH, Y1, Y3, Y5, CAKE, QUIT, LAST, SNAP, BONG, GO, AGAIN, GOT, JUMP, SEE, SEE2];
