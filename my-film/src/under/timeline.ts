/* "Something grabs Pip's foot every night." - swarm v11, video 1. vo.json comes from scripts/make_under_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const GRAB = wordAt(VO, "hook", /^grabs/); // the tug
export const TUG2 = wordAt(VO, "hook", /^every/);
export const TRAP = st("trap") - 0.14;
export const SNAP = en("trap") + 0.36;
export const BOW = st("bow") - 0.16; // morning
export const RIBBON = wordAt(VO, "bow", /^With/) - 0.04;
export const TORCH = st("torch") - 0.14;
export const FOUND = en("torch") + 0.12; // the beam lands on the eyes
export const AWAY = wordAt(VO, "away", /^looks/) + 0.02;
export const TAPE = st("tape") - 0.14;
export const HELP = st("still") - 0.42; // the finger comes up
export const CAMERA = st("cam") - 0.14;
export const TAPEON = en("cam") + 0.18; // the footage starts
export const NEVER = st("never") - 0.1;
export const NG = (st("cold") - 0.34 - NEVER) / 3; // three nights
export const COLD = NEVER + 3 * NG;
export const PAY = en("cold") + 0.45; // tonight
export const LOWER = PAY + 0.5;
export const HANG = PAY + 1.7;
export const CLOSE = PAY + 2.55; // the wow shot
export const TOUCH = CLOSE + 0.72;
export const WIDE = CLOSE + 2.2;
export const OFF = DUR - 0.36; // the lamp clicks off
export const CUTS = [TRAP, BOW, TORCH, TAPE, CAMERA, TAPEON, NEVER, NEVER + NG, NEVER + 2 * NG, COLD, PAY, CLOSE, WIDE];
