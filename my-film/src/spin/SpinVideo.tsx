import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sfx, Sounds, Stage, popsAndWhooshes } from "../kit";
import { SpinOverlay } from "./Overlay";
import { SpinScene } from "./scene";
import { CUTS, DAWN_AT, DROP_AT, DUSK_AT, END_AT, LINES, LOOP_AT, NIGHT_AT, PICK_AT, PLAN_B, RECEDE_FROM, SETS, STOP_AT, YEAR_AT } from "./timeline";

const s = (n: string) => `spin/${n}.wav`;
const SFX: Sfx[] = [
  { at: 0, src: s("waves"), vol: 0.45 },
  { at: STOP_AT - 0.05, src: s("screech"), vol: 0.7 },
  { at: STOP_AT, src: s("boom"), vol: 0.7 },
  { at: STOP_AT + 0.1, src: s("wind"), vol: 0.75 },
  { at: STOP_AT + 0.2, src: s("whoosh"), vol: 0.5 },
  { at: 2.6, src: s("rumble"), vol: 0.55 },
  { at: 7.9, src: s("stamp"), vol: 0.55 },
  { at: PLAN_B - 0.05, src: s("swipe"), vol: 0.55 },
  { at: PLAN_B + 0.5, src: s("calm"), vol: 0.45 },
  { at: RECEDE_FROM, src: s("drain"), vol: 0.55 },
  { at: 18.0, src: s("flop"), vol: 0.35 },
  { at: 19.1, src: s("flop"), vol: 0.3 },
  { at: 21.0, src: s("stamp"), vol: 0.45 },
  { at: YEAR_AT, src: s("clock"), vol: 0.4 },
  { at: 29.0, src: s("sizzle"), vol: 0.4 },
  { at: DUSK_AT, src: s("dusk"), vol: 0.55 },
  { at: NIGHT_AT, src: s("cold"), vol: 0.5 },
  { at: 33.4, src: s("chatter"), vol: 0.45 },
  { at: DAWN_AT, src: s("dawn"), vol: 0.5 },
  { at: DROP_AT, src: s("thunk"), vol: 0.4 },
  ...SETS.map((x) => ({ at: x.from, src: s("whoosh"), vol: 0.35 })),
  { at: PICK_AT, src: s("thunk"), vol: 0.35 },
  { at: END_AT, src: s("ding"), vol: 0.45 },
  ...popsAndWhooshes(LINES.map((l) => l.a), CUTS),
];

export const SpinVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const st = t >= LOOP_AT ? 0 : t;
  const night = st >= DUSK_AT && st < DAWN_AT + 1 ? 1 : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage filter={night ? "contrast(1.08) saturate(1.05) brightness(1.02)" : "contrast(1.07) saturate(1.22) brightness(1.03)"}>
        <SpinScene t={st} />
      </Stage>
      <FilmLook vignette={0.45} />
      <SpinOverlay t={t} />
      <Sounds music="spin/music.wav" musicVol={0.42} sfx={SFX.map((s) => ({ ...s, vol: s.vol * 0.7 }))} />
    </AbsoluteFill>
  );
};
