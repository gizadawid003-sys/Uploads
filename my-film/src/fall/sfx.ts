import { AWAY, B, BED, CARE, CATCH, CREAK, DIVE, FACE, FWOOMP, GRAB, HOOK, JELLY, LETGO, MEET, RIP, ROOMS, SHUT, SKY } from "./path";
const F: Record<string, [string, number]> = { tea: ["ftea", 1.5], disco: ["fdisco", 1.5], jungle: ["fjungle", 1.5], ocean: ["focean", 1.6], candy: ["fcandy", 1.5], ice: ["fice", 1.5], pinball: ["fpin", 1.5], crayon: ["fpaper", 1.4], santa: ["fbox", 1.4], monster: ["fsoft", 1.4], stone: ["fstone", 1.5], books: ["fquick", 1.2], popcorn: ["fquick", 1.2], moon: ["fquick", 1.2], rain: ["fbox", 1.5] };
const PIN = ROOMS[6], at = (n: number) => ROOMS[n].t0, S4 = (MEET - DIVE - 0.3) / 4;
/* [time, name, volume] */
export const SFX_LIST: [number, string, number][] = [
  [0, "fbed", 1.7], [0.02, "rush", 0.5], [0.1, "v_aah", 1.0], [2.1, "splatcake", 1.2], [9.71, "splatcake", 1.0], ...ROOMS.map((r): [number, string, number] => [r.t1, F[r.name][0], F[r.name][1]]),
  [2.4, "v_squeal", 0.7], [3.2, "got", 1.0], [4.36, "lost", 0.9], [5.2, "v_whoa", 0.8], [6.12, "v_aah", 0.7], [6.75, "got", 1.0], [8.03, "lost", 0.9], [JELLY, "jelly", 1.7], [JELLY + 0.12, "v_wee", 1.0], [10.1, "got", 1.0], [11.32, "lost", 0.9],
  ...[0.375, 0.5625, 0.75, 0.9].map((u, i): [number, string, number] => [PIN.t0 + u * 2 * B, `ping${i}`, 1.3]),
  [at(7) + 0.3, "v_bark1", 0.9], [at(7) + 0.5, "v_bark1", 0.9], [at(10) + 0.12, "v_quacks", 0.7], [13.2, "v_whoa", 0.7], [14.6, "v_aah", 0.8],
  [SKY, "air", 0.55], [SKY + 0.1, "v_squeal", 0.6], [GRAB, "got", 0.6], [FWOOMP - 0.02, "fwoomp", 1.8], [FWOOMP + 0.2, "breeze", 0.2], [FWOOMP + 0.28, "v_phew", 0.9], [CATCH, "plunk", 1.5], [CATCH + 0.14, "v_happy", 0.7],
  [RIP, "ribs", 0.8], [RIP - 0.12, "v_uhoh", 0.6], [FACE + 0.1, "v_whimper", 0.5], [HOOK, "clink", 1.2], [LETGO, "away", 0.9], [LETGO + 0.1, "v_aww", 0.6], [AWAY + 0.1, "v_whimper", 0.4],
  [CARE + 0.68, "squeak", 0.7], [SHUT, "shut", 1.6], [SHUT + 0.24, "squeak", 0.9], [DIVE, "divew", 1.0],
  ...[0, 1, 2, 3, 4].map((i): [number, string, number] => [DIVE + 0.3 + i * S4, ["fbox", "fdisco", "fjungle", "fstone", "fcandy"][i], 1.4]),
  [MEET, "got", 1.2], [MEET + 0.1, "v_happy", 1.0], [BED, "bed", 1.8], [BED + 0.3, "v_giggle", 0.8], [CREAK - 0.02, "crk", 1.7], [CREAK + 0.22, "v_uhoh", 1.1],
];
