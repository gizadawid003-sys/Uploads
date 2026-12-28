/* "Every time you blink, you skip an hour" - PLAYBOOK v9, weird rule 1. vo.json comes from scripts/make_blink_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const B1 = wordAt(VO, "hook", /^blink/) + 0.16; // breakfast -> an hour later
export const B2 = st("two") - 0.42; // -> the party
export const B3 = wordAt(VO, "two", /^birthday/) + 0.12; // -> the wreck of the party
export const RATE = st("rate") - 0.08;
export const RATE1 = en("rate");
export const FINE = st("fine") - 0.12;
export const DAY = st("day") - 0.12;
export const SIX = wordAt(VO, "day", /^six/) - 0.05;
export const PEP = st("pep") - 0.14;
export const NOSE = en("pep") + 0.05;
export const CHOO = NOSE + 0.78;
export const WAKE = CHOO + 0.56;
export const LATE = st("late") - 0.08;
export const YOU = st("you") - 0.12;
export const FIVE = wordAt(VO, "you", /^five/) - 0.05;
export const LIDS: [number, number][] = [[B1, 0.05], [B2, 0.05], [B3, 0.05], [CHOO + 0.22, 0.3], [DUR + 0.02, 0.2]]; // [middle, held shut]
export const N = 15;
export const nthBlink = (t: number) => RATE + 0.12 + (t * (RATE1 - RATE - 0.35)) / N;
export const CUTS = [FINE, DAY, PEP, YOU];
