import { AGAIN, ANT, BACK, CATCH, DING, DRIP, DROPP, FLY, FOUND, HOOKED, LANDS, NOBODY, POP1, POP2, POP3, POP4, POP5, PUSH, RETURN, RIDE, SEARCH, SHORT, SIGN, SMILE, SNAIL, SPLASH, SPLIT, TIDY, UPS } from "./timeline";

/** printed by the script: how much of the first beat the player's fade-in eats */
const M0 = 0.95;
type S = [number, string, number];
/** a rising whistle that ends in its cork: the cork, not the whistle, lands on the beat */
const up = (i: number, v: number): S => [UPS[i] - (0.185 + 0.03 * i), `up${i + 1}`, v];
/* [time, name, volume]. POP5 to LANDS is left alone on purpose: one drop lands, then nothing at all until the leaf. */
export const SFX_LIST: S[] = [
  // frame 0: the split bag, the flying apple. m0 is the first beat of the music, which the player would fade in
  [0, "m0", M0], [0, "bedA", 1.0], [0, "appledown", 0.55], [0.04, "apples", 1.0], [0.1, "ladyoh", 0.4], [CATCH, "catch", 1.8], [RETURN, "give", 1.4], [RETURN + 0.06, "ladyooh", 0.3],
  // POP: the world gets bigger
  [POP1, "pop1", 2.0], [POP1 + 0.06, "grow1", 0.6], [POP1 + 0.3, "tink1", 1.4], [2.12, "pipuhoh", 0.7],
  // the sign
  [SIGN, "signcreak", 0.9], [SIGN + 0.02, "neon", 0.6], [SIGN + 0.45, "gulp", 0.7], [TIDY - 0.06, "tidy", 1.3], [TIDY + 0.05, "hair", 1.6], [TIDY + 0.12, "ding", 2.0], [TIDY + 0.5, "huff", 0.6],
  // nobody
  [NOBODY - 0.08, "plug", 1.4], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): S => [NOBODY + i * 0.23125, `march${(i % 3) + 1}`, 1.5]),
  [HOOKED, "snag", 1.1], [HOOKED + 0.3, "kidoh", 0.5], [HOOKED + 0.42, "rubber", 0.4], [HOOKED + 0.72, "kidsniff", 0.45],
  [POP2, "pop2", 1.9], [POP2 + 0.06, "grow2", 0.9], [POP2 + 0.12, "shoes", 1.3], [POP2 + 0.26, "tink2", 0.7], [7.93, "kidyay", 0.33], [7.98, "giant1", 1.0], [8.2, "giant1", 1.6], [8.44, "giant1", 1.6],
  // the snail and the wheel
  [SNAIL, "patter1", 1.6], [SNAIL - 0.02, "pram", 2.0], [SNAIL + 0.4, "eep", 0.7], [POP3 - 0.24, "shove", 1.0], [POP3, "pop3", 1.6], [POP3 + 0.06, "grow3", 0.7], [POP3 + 0.24, "tink3", 0.85],
  // the ant and the crumb
  [9.98, "giant2", 1.1], [ANT, "patter2", 1.4], [ANT + 0.24, "hnn1", 0.8], [ANT + 0.34, "giant2", 1.2], [ANT + 0.54, "hnn2", 0.7], [POP4 - 0.19, "crumb", 1.0], [POP4, "pop4", 1.7], [POP4 + 0.05, "grow4", 1.0], [POP4 + 0.1, "antyay", 0.45], [POP4 + 0.24, "tink4", 0.7], [11.62, "giant3", 0.8],
  // the puddle: the drop groans as it grows
  [DRIP, "lake", 0.22], [DRIP + 0.25, "swell1", 0.19], [DRIP + 0.8, "babyeep", 0.22], [13.2, "giant4", 0.28], [13.4, "swell2", 0.21], [BACK + 0.15, "lastbulb", 0.4], [14.35, "babysob", 0.2], [SMILE + 0.02, "smile", 0.18],
  [PUSH, "strain", 0.17], [PUSH + 0.05, "raft", 0.2], [PUSH + 0.05, "swell3", 0.2], [POP5, "pop5", 0.7], [SPLASH, "bigdrip", 0.65],
  // the leaf lands
  [LANDS, "leaftap", 0.55], [LANDS + 0.38, "anthuh", 0.32], [LANDS + 0.7, "antmm", 0.3], [LANDS + 0.86, "antgasp", 0.35], [LANDS + 0.92, "antrun", 0.55],
  // everyone, on hands and knees
  [SEARCH - 0.3, "bedB", 0.35], [SEARCH + 0.02, "shuffle", 0.7], [SEARCH + 0.5, "glass", 0.8], [SEARCH + 0.75, "shuffle", 1.4], [SEARCH + 1.05, "hmm", 0.5], [SEARCH + 1.35, "shuffle", 1.3], [FOUND, "found", 0.8], [FOUND + 0.12, "antgasp", 0.45],
  // up and up
  up(0, 1.2), [UPS[0] - 0.05, "hup", 0.55], up(1, 1.4), [UPS[1] - 0.05, "slime", 0.8], up(2, 1.6), [UPS[2] + 0.03, "whee", 0.55], up(3, 1.35), [UPS[3] + 0.02, "inshoes", 1.3],
  [SHORT + 0.02, "breathin", 0.7], [SHORT + 0.28, "flit", 0.45], [UPS[4], "sit", 1.2], [DING, "ding", 1.5], [DING + 0.08, "jaw", 1.3], [DING + 0.15, "yays", 0.6],
  // the ride
  [RIDE, "chain", 1.5], [DROPP - 0.33, "gaspall", 0.8], [DROPP, "coaster", 0.9], [DROPP, "scream1", 0.95], [DROPP + 1.3, "scream2", 0.9], [27.92, "fire1", 1.2], [28.75, "fire2", 1.2], [29.583, "fire3", 1.0],
  // the sign again, and a bag that creaks
  [AGAIN, "bedC", 0.4], [AGAIN + 0.12, "ticket", 0.9], [AGAIN + 0.35, "pipphew", 0.6], [AGAIN + 0.95, "piphappy", 0.4], [SPLIT, "split", 1.4], [SPLIT + 0.36, "eye1", 0.7], [SPLIT + 0.55, "eye2", 0.7], [FLY, "appleup", 0.6], [FLY + 0.02, "ladyoh", 0.4],
];
