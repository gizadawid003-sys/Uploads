/* "The Moon just hatched. And it thinks Pip's its mom." vo.json comes from scripts/make_hatch_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const BLINK = 0.5; // the eye in the crack blinks
export const POP = wordAt(VO, "hook", /^And/) - 0.12; // it bursts out of the shell
export const RUN = st("run") - 0.14; // the street
export const PAW = RUN + 0.72; // a paw lands behind him
export const LOCK = st("lock") - 0.18; // his room, he slams the bolt
export const BOLT = LOCK + 0.38;
export const ROOF = en("lock") + 0.16; // the whole roof comes off
export const TELL = st("tell") - 0.16; // he tells it off
export const WOB = en("tell") + 0.02; // its lip goes
export const TEAR = en("bad") - 0.12; // one tear lets go
export const SPLASH = TEAR + 0.5; // it lands in the street
export const SURF = SPLASH + 0.62; // his bed is a boat now
export const HOUR = st("hour") - 0.3; // quiet. It is cold and alone
export const NEAR = en("hour") + 0.3; // face to face
export const OFF = NEAR + 0.75; // he takes his blanket off
export const LAY = OFF + 0.85; // and lays it on its nose
export const CALM = LAY + 0.55;
export const CURL = CALM + 1.05; // high up, back in the shell (the wow shot)
export const CLOSE = CURL + 1.25; // the shell shuts
export const COLD = CLOSE + 0.95; // Pip on his roof, no blanket
export const GIFT = COLD + 1.1; // a giant paw comes down
export const PAT = GIFT + 0.95; // and tucks him in with its own fluff
export const MONTH = st("month") - 0.22; // nights go by
export const OPEN = wordAt(VO, "month", /^wakes/) - 0.05; // the Moon opens
export const CHECK = st("check") - 0.12; // there he is
export const CUTS = [POP, RUN, LOCK, ROOF, TELL, WOB, SPLASH, SURF, HOUR, NEAR, CURL, COLD, MONTH];
