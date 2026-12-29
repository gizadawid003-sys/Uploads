/* "The ground just stopped working." No friction. Beats in seconds; the voice is placed by scripts/make_slip_audio.py */
import type { VoTrack } from "../kit/v2";
import { V3 } from "../kit";
import { landY, laneX } from "../list/outside";
import raw from "./vo.json";
export const VO = raw as unknown as VoTrack;
export const DUR = 21.5;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
export const PZ = -1.58; // he is level with the gateway
export const FRIC = 1.4, FLOP = 2.5, LACE = 3.0, CHAIR = 4.0, TRUCK = 4.75, RUN = 6.5, CRAWL = 7.28, HOW = 8.3, THROW = 10.1, SHOE1 = 11.0, SHOE2 = 11.55;
export const LIGHT = 12.7, LEMON = 14.6, SORRY = 15.45, FLING = 15.9, PASS = 16.35, GARDEN = 16.85, BONK = 18.1, STOP = 18.55, LOOP = 19.95;
export const CUTS = [FRIC, LACE, TRUCK, RUN, HOW, THROW, LIGHT, LEMON, SORRY, GARDEN, STOP, LOOP];
const pw = (t: number, K: [number, number][]) => { // straight pieces with rounded corners
  if (t <= K[0][0]) return K[0][1] + ((K[1][1] - K[0][1]) / (K[1][0] - K[0][0])) * (t - K[0][0]); let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; return K[i - 1][1] + ((K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0])) * (t - K[i - 1][0]);
};
/** the truck comes down the hill: where its middle is */
export const truckZ = (t: number) => pw(t, [[TRUCK, -60], [6.5, -50], [8.3, -40], [10.1, -31], [12.7, -19], [14.6, -11], [SORRY, -8.2], [FLING, -5.4], [PASS, PZ], [17.1, 6.5]]);
export const metres = (t: number) => Math.max(0, PZ - truckZ(t) - 1.2);
/** the cottage. One run every time round: lt = seconds from frame 0 */
export const loopT = (t: number) => (t > DUR / 2 ? t - DUR : t);
export const houseZ = (lt: number) => -6.4 + 8.6 * lt;
export const onLane = (x: number, z: number): V3 => [laneX(z) + x, landY(laneX(z), z), z];
export const slope = (z: number) => Math.atan2(landY(laneX(z - 0.6), z - 0.6) - landY(laneX(z + 0.6), z + 0.6), 1.2);
