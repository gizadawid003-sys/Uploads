/* "Pip fell through the floor. So did his fish." Every floor breaks on a beat at 128 bpm. */
import { V3, clamp01, lerp, smooth } from "../kit";
import type { VoTrack } from "../kit/v2";
import { lineAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
export const DUR = Math.round(VO.dur * 60) / 60;
export const B = 60 / 128;
const st = (id: string) => lineAt(VO, id).start, en = (id: string) => lineAt(VO, id).end;
export const SLAB = 0.6; // how thick a floor is
export type RoomName = "tea" | "disco" | "jungle" | "ocean" | "candy" | "ice" | "pinball" | "crayon" | "santa" | "monster" | "stone" | "books" | "popcorn" | "moon" | "rain" | "paint" | "farm" | "clocks" | "toys";
/** [room, beats spent in it, height] */
const PLAN: [RoomName, number, number][] = [["tea", 5, 8], ["disco", 4, 7.6], ["jungle", 4, 8.4], ["ocean", 4, 9.5], ["candy", 4, 8.4], ["ice", 3, 7.4], ["pinball", 2, 7.4], ["crayon", 2, 7], ["santa", 1, 6.4], ["monster", 1, 6.4], ["stone", 1, 6.4], ["books", 0.5, 5.4], ["popcorn", 0.5, 5.4], ["moon", 0.5, 5.4], ["rain", 0.5, 5.4]];
export type Room = { name: RoomName; i: number; t0: number; t1: number; top: number; y: number };
export const ROOMS: Room[] = (() => { let t = 0, y = 0; return PLAN.map(([name, b, h], i) => { const r = { name, i, t0: t, t1: t + b * B, top: y - SLAB, y: y - h }; t = r.t1; y = r.y; return r; }); })();
export const SKY = ROOMS[ROOMS.length - 1].t1; // out into the open: 15.47
export const SKYY = ROOMS[ROOMS.length - 1].y - SLAB;
/** his middle. Slow just after a floor, fast just before the next. In the candy room he lands on a jelly first and is thrown back up */
export const pipY = (t: number): number => {
  if (t <= 0) return 0.4;
  const r = ROOMS.find((q) => t < q.t1) ?? ROOMS[ROOMS.length - 1], y0 = r.i ? ROOMS[r.i - 1].y : 0, u = clamp01((t - r.t0) / (r.t1 - r.t0));
  if (t >= SKY) { const a = t - SKY, v = 15; return SKYY + SLAB - v * a; }
  if (r.name === "candy") { const land = r.y + 1.25; if (u < 0.45) { const k = u / 0.45; return lerp(y0 + 0.4, land, 0.4 * k + 0.6 * k * k); } const k = (u - 0.45) / 0.55; return k < 0.12 ? land - 0.55 * Math.sin((k / 0.12) * Math.PI) : lerp(land, r.y + 0.4, (k - 0.12) / 0.88) + 3.6 * 4 * ((k - 0.12) / 0.88) * (1 - (k - 0.12) / 0.88) * 0.8; }
  return lerp(y0, r.y, 0.38 * u + 0.62 * u * u) + 0.4;
};
export const JELLY = ROOMS[4].t0 + 0.45 * (ROOMS[4].t1 - ROOMS[4].t0);
/* the quiet part */
export const GRAB = st("umb") + 0.35;
export const FWOOMP = en("umb") - 0.35;
export const CATCH = FWOOMP + 0.75;
export const RIP = st("one") - 0.25;
export const FACE = en("one") + 0.05; // they look at each other
export const HOOK = FACE + 0.95; // the handle goes over the rim of the bowl
export const LETGO = HOOK + 0.95;
export const AWAY = LETGO + 0.75;
export const SAFE = st("safe") - 0.15;
export const CARE = st("care") - 0.12;
export const SHUT = en("care") - 0.1; // the fish shuts the umbrella
export const DIVE = SHUT + 0.4;
export const MEET = DIVE + 4 * B * 0.92;
export const BED = MEET + 1.05;
export const CREAK = DUR - 0.5;
export const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const k01 = (t: number, a: number, b: number) => smooth(clamp01((t - a) / (b - a)));
