/* "The sun went out. Everyone got one match." Voices: scripts/make_match_audio.py. Every beat in seconds. */
import type { VoTrack } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
export const DUR = Math.round(VO.dur * 60) / 60; // 31.53
export const GUST = 0.05; // frame 0: bright day, Pip's big face looking up, a gust with confetti in it crosses the frame (it is the puff from the last frame)
export const TICK = 0.45; // the giant sun goes out like a bulb
export const DROPS = 1.05; // matches float down on tiny paper parachutes, one each
export const GRAB = 1.95; // he catches his
export const PLAN = 2.6; // chalk drawing: ladder, match, sun
export const GO = 4.6; // off he runs with a ladder
export const HID = 5.15; // a man hugging his match in bed
export const HID2 = 5.75; // one in a safe
export const HID3 = 6.4; // Lemon behind forty padlocks
export const TOP = 7.35; // top of the hill, ladder against the giant dark sun
export const STRIKE = 7.95; // the match flares
export const TOUCH = 8.6; // he holds it to the sun
export const PATCH = 8.8; // an orange patch spreads. It is working. The match is burning down
export const SNIFF = 10.15; // somebody is crying
export const KID = 11.42; // CUT: a baby moth in a party hat, holding a cupcake with a candle that is not lit
export const CHOOSE = 12.3; // sun, match, kid
export const DOWN = 12.75; // one unbroken shot down the ladder. Behind him the patch shrinks and dies
export const LIGHT = 14.95; // he lights the candle
export const BURNT = 15.55; // the match reaches his fingers and goes out
export const GLOW = 15.7; // the little face, lit up. It stops shaking
export const OFFER = 17.0; // it holds the cupcake up to the sun for him. One orange speck. It fades
export const WIDE = 18.4; // enormous: one warm dot in a blue-violet country
export const MAN = 20.55; // the hugging man sees it. Looks at his own match
export const WINDOWS = 21.55; // windows light up, one, three, thirty. Lemon attacks her padlocks
export const RIVER = 22.4; // rivers of flame climb the hill
export const UPALL = 24.35; // everybody holds them up
export const FIRE = 24.95; // THE POSTER: the sun catches from one edge, gold sweeps across it, daylight pours over the land
export const DAY = 26.7; // everyone cheers
export const LATE = 27.35; // Lemon arrives, last padlock swinging, match held high. Too late
export const CAKE = 28.5; // the moth looks at the sun: the biggest birthday candle ever
export const INHALE = 28.95; // cheeks swell to twice its body, everything leans in, Lemon's hat goes
export const PUFF = 30.75; // it blows. The gust races up toward the sun: cut on it = frame 0
export const CUTS = [PLAN, HID, HID2, HID3, TOP, KID, WIDE, MAN, WINDOWS, RIVER, UPALL, DAY, CAKE];
