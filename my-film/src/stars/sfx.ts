import { BLACK, CLUNK, CLUNK2, FOUR, FULL, GRAB, JUMP, NOTH, OLD, PING, POP1, SKY, SWING, WAIT, YANK } from "./timeline";
/* start, file, level (0..2) */
export const SFX_LIST: [number, string, number][] = [
  [0, "creakrope", 0.9], [CLUNK - 0.02, "clunk", 2], [CLUNK + 0.42, "boing", 0.9], [1.0, "thud", 0.8], [1.3, "whoosh", 0.6],
  [NOTH + 0.02, "cricket", 0.9], [2.42, "blink", 0.7], [3.5, "cricket", 0.5], [YANK, "rip", 1.5], [YANK + 0.27, "rip", 1.5], [YANK + 0.54, "rip", 1.6], [OLD - 0.05, "zoom", 1.5],
  [6.95, "whoosh", 0.7], [FOUR - 0.05, "whoosh", 0.9], [FOUR + 0.35, "snore", 0.8], [POP1, "pop", 1.8], [POP1 + 0.16, "huh", 1.0],
  [SKY + 0.35, "gasp", 0.9], [11.5, "whoosh", 0.8], [BLACK - 0.05, "thud", 0.8], ...[12.12, 12.28, 12.42, 12.55, 12.66, 12.76].map((a): [number, string, number] => [a, "torch", 1.9]),
  [13.72, "whoosh", 0.7], [SWING, "whoosh", 1.0], [14.32, "blink", 1.2], [14.6, "blink", 0.7], [15.35, "creakrope", 0.8], [CLUNK2 - 0.02, "clunk", 2], [CLUNK2 + 0.42, "boing", 0.7], [16.35, "cricket", 0.9], [16.72, "blink", 0.8],
  [WAIT + 0.95, "aww", 1.3], [17.96, "flump", 1.5], [18.15, "whoosh", 0.8], [PING, "pop", 1.5], [PING + 0.12, "ooh", 1.0], [FULL, "cheer", 1.0], [JUMP, "beard", 1.5], [21.3, "whoosh", 0.8], [GRAB, "yank", 1.4], [GRAB + 0.1, "creakrope", 0.8],
];
