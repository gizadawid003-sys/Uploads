import { BOUNCE, CHOO, DOWN, DROP, GULP, LEAVE, POP1, SPACE, THUD } from "./timeline";
/* start, file, level (0..2) */
const every = (a: number, step: number, n: number, name: string, v: number): [number, string, number][] => Array.from({ length: n }, (_, i) => [a + i * step, name, v]);
export const SFX_LIST: [number, string, number][] = [
  [0, "loopin", 2], [0, "birds", 0.5], [0, "wind", 0.35], [2.0, "wavey", 0.5], [4.62, "wavey", 0.35], [5.3, "rubber", 0.6],
  [POP1, "pop1", 1.5], [5.86, "creaky", 0.35],
  ...every(7.02, 0.263, 9, "tip", 0.8), [8.05, "rubber", 0.3], [8.9, "rubber", 0.35],
  ...every(9.62, 0.192, 9, "corkin", 0.7), [11.1, "wavey", 0.4],
  [CHOO, "sneeze", 1.7], [CHOO + 0.14, "popstorm", 1.7], [14.5, "corkrain", 0.8], [14.6, "drop", 1.0], [15.0, "creaky", 0.8],
  [15.75, "slidey", 0.9], [15.9, "corkrain", 0.5], [15.8, "creaky", 0.6],
  [LEAVE + 0.05, "wind", 0.7], [18.0, "wind", 0.4],
  ...every(18.65, 0.30, 6, "blow1", 1.0), ...every(20.4, 0.16, 5, "blow2", 1.0), ...every(20.45, 0.24, 4, "pump", 0.5),
  ...every(21.32, 0.10, 11, "blow2", 0.6), [21.0, "rise", 0.75],
  [GULP + 0.1, "wind", 0.3], [23.3, "crackice", 0.8], [SPACE, "space", 0.8], [SPACE + 0.02, "crackice", 0.7], [24.05, "teeth", 0.8], [25.55, "tip", 0.8], [27.3, "space", 0.4],
  [27.5, "popin", 1.2], [27.7, "creaky", 0.2], [28.36, "bristle", 1.1],
  [BOUNCE, "wavey", 0.8], [BOUNCE + 0.42, "poptune", 1.7], [30.35, "wind", 0.7], [31.4, "cloud", 1.1], [DOWN + 0.2, "drop", 0.6],
  [THUD, "land", 1.9], [33.3, "birds", 0.6], [34.15, "grass", 0.8], [34.7, "grass", 1.0],
  [35.95, "hugsqueak", 0.8], [36.1, "yay", 0.7], [36.7, "rubber", 0.6],
  [37.4, "birds", 0.4], [38.3, "dig", 1.4], [38.75, "wavey", 0.4],
  [DROP + 0.12, "ground", 1.8], [40.68, "ground", 1.3], [41.18, "ground", 1.4],
];
