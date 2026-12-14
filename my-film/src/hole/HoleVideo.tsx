import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmLook, Sounds, Stage, popsAndWhooshes, type Sfx } from "../kit";
import { HoleOverlay } from "./Overlay";
import { PipScene, World, faceCam, teleCam, teleFull, wideCam } from "./scene";
import { COUNT_AT, CRASH_AT, CROSS_AT, CUTS, END_AT, FREEZE_AT, JUMP, LINES, LOOP_AT, MERGE_AT, NOODLE, PHOTON_AT, SELF_AT, SING_AT, SPAG_AT, SPLIT_AT, TELE_AT, TRIP_END, isSplit } from "./timeline";

const s = (n: string) => `hole/${n}.wav`;
const SFX: Sfx[] = [
  ...popsAndWhooshes([...LINES.map((l) => l.a), NOODLE.a], CUTS),
  { at: JUMP, src: s("push"), vol: 0.5 },
  { at: SPLIT_AT, src: s("split"), vol: 0.55 },
  { at: 9.0, src: s("tick"), vol: 0.4 },
  { at: PHOTON_AT, src: s("shimmer"), vol: 0.5 },
  { at: SELF_AT, src: s("sting"), vol: 0.45 },
  { at: 13.4, src: s("slowmo"), vol: 0.45 },
  { at: FREEZE_AT, src: s("freeze"), vol: 0.5 },
  { at: CROSS_AT, src: s("cross"), vol: 0.5 },
  { at: SPAG_AT + 0.8, src: s("stretch"), vol: 0.45 },
  { at: NOODLE.a, src: s("boing"), vol: 0.45 },
  { at: SING_AT, src: s("suck"), vol: 0.6 },
  { at: CRASH_AT, src: s("error"), vol: 0.55 },
  { at: CRASH_AT + 0.35, src: s("error"), vol: 0.45 },
  { at: CRASH_AT + 0.7, src: s("error"), vol: 0.4 },
  { at: TRIP_END, src: s("cut"), vol: 0.6 },
  { at: 41.5, src: s("thud"), vol: 0.5 },
  { at: MERGE_AT, src: s("whoosh"), vol: 0.45 },
  { at: TELE_AT, src: s("zoom"), vol: 0.45 },
  { at: COUNT_AT, src: s("reveal"), vol: 0.5 },
  { at: END_AT, src: s("ding"), vol: 0.45 },
];

export const HoleVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const st = t >= LOOP_AT ? 0 : t;
  const split = isSplit(st);
  const glitch = st >= SING_AT && st < TRIP_END ? Math.min(1, (st - SING_AT) / (CRASH_AT - SING_AT)) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {!split ? (
        <Stage filter="contrast(1.06) saturate(1.15)">
          <World t={st} c={st >= TELE_AT && st < COUNT_AT ? teleFull(st) : wideCam(st)} view={st >= TELE_AT && st < COUNT_AT ? "tele" : "wide"} />
        </Stage>
      ) : (
        <>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 960, overflow: "hidden" }}>
            <Stage w={1080} h={960} filter="contrast(1.06) saturate(1.15)">
              <World t={st} c={teleCam(st)} view="tele" />
            </Stage>
          </div>
          <div style={{ position: "absolute", left: 0, top: 960, width: 1080, height: 960, overflow: "hidden", transform: glitch ? `translate(${Math.sin(st * 97) * 18 * glitch}px, ${Math.cos(st * 71) * 8 * glitch}px)` : undefined }}>
            {st < TRIP_END && (
              <Stage w={1080} h={960} filter={glitch ? `contrast(${1.06 + glitch * 0.6}) saturate(${1.15 + glitch}) hue-rotate(${Math.round(Math.sin(st * 40) * 60 * glitch)}deg)` : "contrast(1.06) saturate(1.15)"}>
                <PipScene t={st} />
              </Stage>
            )}
          </div>
          <div style={{ position: "absolute", right: 36, top: 560, width: 300, height: 300, borderRadius: "50%", overflow: "hidden" }}>
            <Stage w={300} h={300} filter="contrast(1.05) saturate(1.1)">
              <World t={st} c={faceCam(st)} view="face" />
            </Stage>
          </div>
        </>
      )}
      <FilmLook vignette={0.4} />
      <HoleOverlay t={t >= LOOP_AT ? 0 : t} />
      <Sounds music="hole/music.wav" musicVol={0.42} sfx={SFX.map((x) => ({ ...x, vol: x.vol * 0.7 }))} />
    </AbsoluteFill>
  );
};
