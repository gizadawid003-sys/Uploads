import React from "react";
import * as P1 from "./Part1";
import * as P2 from "./Part2";
import * as P3 from "./Part3";

export type Shot = { dur: number; part: number; C: React.FC };

// One entry per numbered shot in films/everyone-is-an-npc/script.md
export const SHOTS: Shot[] = [
  { dur: 90, part: 1, C: P1.S01 },
  { dur: 30, part: 1, C: P1.S02 },
  { dur: 60, part: 1, C: P1.S03 },
  { dur: 120, part: 1, C: P1.S04 },
  { dur: 90, part: 1, C: P1.S05 },
  { dur: 30, part: 1, C: P1.S06 },
  { dur: 150, part: 1, C: P1.S07 },
  { dur: 90, part: 1, C: P1.S08 },
  { dur: 120, part: 1, C: P1.S09 },
  { dur: 30, part: 1, C: P1.S10 },
  { dur: 120, part: 1, C: P1.S11 },
  { dur: 120, part: 2, C: P2.S12 },
  { dur: 150, part: 2, C: P2.S13 },
  { dur: 90, part: 2, C: P2.S14 },
  { dur: 120, part: 2, C: P2.S15 },
  { dur: 90, part: 2, C: P2.S16 },
  { dur: 30, part: 2, C: P2.S17 },
  { dur: 120, part: 2, C: P2.S18 },
  { dur: 150, part: 2, C: P2.S19 },
  { dur: 30, part: 2, C: P2.S20 },
  { dur: 120, part: 2, C: P2.S21 },
  { dur: 30, part: 2, C: P2.S22 },
  { dur: 150, part: 2, C: P2.S23 },
  { dur: 90, part: 2, C: P2.S24 },
  { dur: 120, part: 3, C: P3.S25 },
  { dur: 30, part: 3, C: P3.S26 },
  { dur: 90, part: 3, C: P3.S27 },
  { dur: 30, part: 3, C: P3.S28 },
  { dur: 120, part: 3, C: P3.S29 },
  { dur: 90, part: 3, C: P3.S30 },
  { dur: 150, part: 3, C: P3.S31 },
  { dur: 120, part: 3, C: P3.S32 },
  { dur: 30, part: 3, C: P3.S33 },
  { dur: 120, part: 3, C: P3.S34 },
  { dur: 90, part: 3, C: P3.S35 },
  { dur: 150, part: 3, C: P3.S36 },
];
