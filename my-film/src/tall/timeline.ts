/* "Every time Pip helps someone, he shrinks." Voices: scripts/make_tall_audio.py. Every beat in seconds. */
import type { VoTrack } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
export const DUR = Math.round(VO.dur * 60) / 60; // 32.76
export const CATCH = 0.3; // frame 0: the old pear's bag has just split, an apple is in mid-air beside Pip's face. He catches it
export const RETURN = 0.8; // hands it back
export const POP1 = 1.2; // POP: a head shorter than the red line. One bulb of LAST RIDE dies with a tink
export const SIGN = 2.5; // the red line is above him now
export const TIDY = 3.55; // the pear straightens his leaf: he pops UP a hair, the sign goes "ding", nobody notices (plants the rule)
export const NOBODY = 4.6; // eyes shut, fingers in ears, marching
export const HOOKED = 6.45; // his own foot catches a balloon string. The kid. Oh no
export const POP2 = 7.6; // gives it back. POP: he drops straight out of his shoes, which stay standing. The kid skips past him into the queue
export const SNAIL = 8.65; // he runs, tiny. A snail, a runaway pram wheel
export const POP3 = 9.6;
export const ANT = 10.35; // an ant, a stuck crumb
export const POP4 = 11.3;
export const DRIP = 12.0; // puddle world. A baby ladybug on a petal raft, trapped under a hanging drip as big as a car. The lit coaster hangs upside down inside it
export const BACK = 13.7; // he looks back at the ride. One bulb left
export const SMILE = 14.9;
export const PUSH = 15.3;
export const POP5 = 16.4; // gone
export const SPLASH = 16.9; // the drip lands. The raft is clear
export const LEAF = 16.6; // only his own little green leaf floats down
export const LANDS = 18.3; // onto the ant's head. The ant looks round. Runs
export const SEARCH = 19.85; // everyone he helped, on hands and knees, a magnifying glass
export const FOUND = 21.7; // the ant finds a dot
export const UPS = [22.2, 22.8, 23.5, 24.3, 25.55]; // ant lifts him, snail carries him, kid lifts him, pear drops him into his shoes, ladybug lands on his leaf
export const SHORT = 24.75; // one hair below the line. Everybody holds their breath
export const DING = 25.7; // over it. The ride man's jaw drops
export const RIDE = 26.3; // the coaster: all of them, arms up, the whole fair lit below, fireworks
export const DROPP = 27.5; // over the top
export const AGAIN = 30.0; // back at the sign, exactly at the line, a RIDE AGAIN ticket in his hand
export const SPLIT = 31.55; // behind him, a bag creaks and splits. His eyes move
export const FLY = 32.3; // the apple is in the air = frame 0
export const CUTS = [SIGN, NOBODY, SNAIL, ANT, DRIP, LANDS, SEARCH, FOUND, RIDE, AGAIN];
/** Pip's height in metres (1.2 is the red line). Springy pops */
export const SIZES: [number, number][] = [[-1, 1.2], [POP1, 0.94], [TIDY + 0.12, 0.97], [POP2, 0.42], [POP3, 0.16], [POP4, 0.045], [POP5, 0.004], [UPS[0], 0.05], [UPS[1], 0.17], [UPS[2], 0.45], [UPS[3], 1.16], [UPS[4], 1.22], [AGAIN - 0.01, 1.2]];
