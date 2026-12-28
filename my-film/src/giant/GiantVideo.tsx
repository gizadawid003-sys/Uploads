import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage, popsAndWhooshes } from "../kit";
import { GiantOverlay } from "./Overlay";
import { GiantScene, nightAt } from "./scene";
import { ANT_AT, ANT_DOWN, BEASTS, BLACK, CAT_SHIFT, CAT_UP, CAT_WAKE, CUTS, DILATE, ECLIPSE, ELE_AT, ELE_BOOM, END_AT, FLAP_FROM, LINES, LOOP_AT, MOUSE_AT, MOUSE_FLOP, PIGEON_AT, PIGEON_LAND, POOP_AT, POUNCE, WIGGLE } from "./timeline";

const g = (s: string) => `giant/${s}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: g("park"), vol: 0.4 },
  { at: 0, src: g("flyover"), vol: 0.55 },
  { at: 0.9, src: g("stamp"), vol: 0.5 },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ at: ANT_AT + 0.1 + i * 0.17, src: g("skitter"), vol: 0.35 })),
  { at: 5.5, src: g("pat"), vol: 0.45 },
  { at: 6.0, src: g("pat"), vol: 0.4 },
  { at: ANT_DOWN - 0.7, src: g("wheeze"), vol: 0.45 },
  { at: ANT_DOWN + 0.2, src: g("flop"), vol: 0.4 },
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ at: MOUSE_AT + 0.1 + i * 0.34, src: g("thud"), vol: 0.35 + i * 0.05 })),
  { at: 12.0, src: g("sniff"), vol: 0.55 },
  { at: 13.4, src: g("sniff"), vol: 0.5 },
  { at: 14.6, src: g("squeak"), vol: 0.55 },
  { at: MOUSE_FLOP, src: g("crack"), vol: 0.5 },
  { at: MOUSE_FLOP + 0.05, src: g("boom"), vol: 0.55 },
  { at: PIGEON_AT, src: g("landing"), vol: 0.6 },
  { at: PIGEON_LAND, src: g("crunch"), vol: 0.65 },
  { at: PIGEON_LAND + 0.25, src: g("alarm"), vol: 0.22 },
  { at: 20.9, src: g("coo"), vol: 0.6 },
  { at: FLAP_FROM, src: g("gust"), vol: 0.6 },
  { at: POOP_AT - 0.5, src: g("fall"), vol: 0.45 },
  { at: POOP_AT, src: g("splat"), vol: 0.6 },
  { at: ELE_AT + 1.4, src: g("trumpet"), vol: 0.35 },
  { at: ELE_BOOM, src: g("bigboom"), vol: 0.9 },
  { at: CAT_WAKE, src: g("purr"), vol: 0.55 },
  { at: CAT_WAKE + 1.7, src: g("sting"), vol: 0.5 },
  { at: CAT_UP + 0.3, src: g("meow"), vol: 0.6 },
  { at: CAT_SHIFT, src: g("thud"), vol: 0.5 },
  { at: CAT_SHIFT + 0.9, src: g("thud"), vol: 0.5 },
  { at: ECLIPSE - 0.3, src: g("eclipse"), vol: 0.6 },
  ...[0, 1, 2, 3].map((i) => ({ at: ECLIPSE + 0.9 + i * 0.25, src: g("click"), vol: 0.45 })),
  { at: DILATE, src: g("dilate"), vol: 0.55 },
  { at: WIGGLE, src: g("riser"), vol: 0.55 },
  { at: POUNCE, src: g("pounce"), vol: 0.7 },
  { at: BLACK - 0.05, src: g("thump"), vol: 0.75 },
  { at: END_AT, src: g("ding"), vol: 0.45 },
  ...BEASTS.map((b) => ({ at: b.verdictAt, src: g(b.ok ? "yes" : "stamp"), vol: 0.5 })),
  ...BEASTS.map((b) => ({ at: b.from + 0.25, src: g("grow"), vol: 0.35 })),
  ...popsAndWhooshes(LINES.map((l) => l.a), CUTS),
];

export const GiantVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const st = t >= LOOP_AT ? 0 : t;
  const n = nightAt(st);
  const hide = t >= BLACK && t < LOOP_AT;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {!hide && (
        <Stage filter={`contrast(${1.06 + 0.06 * n}) saturate(${1.18 - 0.35 * n}) brightness(${1.03 - 0.12 * n})`}>
          <GiantScene t={st} />
        </Stage>
      )}
      <FilmLook vignette={0.45 + 0.25 * n} />
      <GiantOverlay t={t} />
      <Sounds music="giant/music.wav" musicVol={0.42} sfx={SFX.map((s) => ({ ...s, vol: s.vol * 0.7 }))} />
    </AbsoluteFill>
  );
};
