import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import {
  Caption,
  fontFamily,
  GLOW_TEXT,
  Ground,
  GROUND,
  Headline,
  Lifter,
  Pill,
  prog,
  SceneFrame,
  Spotlight,
  Stage,
  W,
} from "./primitives";
import { HANDLE, Sfx, Voice, VideoShell } from "./shell";
import type { TimelineData } from "./timeline";

/** Shared helpers for the voice + SFX explainer videos. */
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Default compact focus: keeps the graphic ~700px wide so it fills the phone. */
export const COMPACT = { x0: 620, x1: 1300, y0: 330, y1: 900 };

export const big: React.CSSProperties = {
  position: "absolute",
  translate: "-50% -50%",
  fontFamily,
  fontWeight: 800,
  color: "#fff",
  textShadow: GLOW_TEXT,
  fontVariantNumeric: "tabular-nums",
  lineHeight: 1,
  whiteSpace: "nowrap",
};

/** Decaying screen shake starting at frame `at`. */
export const shake = (frame: number, at: number, amp: number) => {
  if (frame < at) return { x: 0, y: 0 };
  const t = frame - at;
  const a = amp * Math.exp(-t / 4);
  return { x: a * Math.sin(t * 2.7), y: a * Math.cos(t * 3.3) };
};

/** White flash that decays after frame `at`. */
export const Flash: React.FC<{ frame: number; at: number; peak?: number }> = ({ frame, at, peak = 0.85 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: "#fff",
      opacity: frame >= at ? peak * Math.exp(-(frame - at) / 3) : 0,
      pointerEvents: "none",
    }}
  />
);

/** Full-frame darkness with a faint pool of light (render in the header layer). */
export const Dark: React.FC<{ amount: number; at?: string }> = ({ amount, at = "50% 70%" }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      background: `radial-gradient(circle at ${at}, rgba(0,0,0,${amount * 0.45}) 0px, rgba(0,0,0,${amount * 0.8}) 260px, rgba(0,0,0,${amount}) 620px)`,
    }}
  />
);

/** Scale a group around a ground-anchored point. */
export const scaleAt = (x: number, y: number, s: number) => `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`;

/** Builds a video: VideoShell (voice + SFX only) + fades between the scenes in timeline order. */
export const makeVideo = (data: TimelineData, scenes: Record<string, React.FC>, transition: number) => {
  const Video: React.FC = () => (
    <VideoShell data={data} bed="" withMusic={false}>
      <TransitionSeries>
        {data.sceneOrder.flatMap((id, i) => {
          const Scene = scenes[id];
          const seq = (
            <TransitionSeries.Sequence key={id} name={id} durationInFrames={data.sceneDurations[id]}>
              <Scene />
            </TransitionSeries.Sequence>
          );
          return i === 0
            ? [seq]
            : [
                <TransitionSeries.Transition
                  key={`t-${id}`}
                  presentation={fade()}
                  timing={linearTiming({ durationInFrames: transition })}
                />,
                seq,
              ];
        })}
      </TransitionSeries>
    </VideoShell>
  );
  return Video;
};

/* ------------------------------------------------------------------ */
/* Shared outro: "<command>" then "SHOW UP ANYWAY." with a lockout       */
/* ------------------------------------------------------------------ */
export const makeOutro = (
  data: TimelineData,
  command: string,
  highlight: string[],
  commandSize = 104,
) => {
  const Outro: React.FC = () => {
    const frame = useCurrentFrame();
    const lines = data.lines.filter((l) => l.scene === "outro");
    const l0 = { s: lines[0].from, e: lines[0].from + lines[0].durationInFrames };
    const l1 = { s: lines[1].from, e: lines[1].from + lines[1].durationInFrames };
    const dur = data.sceneDurations.outro;
    const followAt = l1.e + 2;
    const press =
      frame < l1.s
        ? 0.05 + 0.05 * Math.sin(frame / 6)
        : interpolate(frame, [l1.s, l1.s + 8], [0.05, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
    const pulse = frame >= l1.s ? 1 + 0.1 * Math.exp(-(frame - l1.s) / 8) : 1;
    const endFade = 1 - prog(frame, dur - 12, 10, Easing.in(Easing.quad));
    return (
      <SceneFrame
        focus={{ x0: 560, x1: 1360, y0: 470, y1: 1080 }}
        header={
          <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
            <Headline text={command} start={l0.s} y={250} size={commandSize} highlight={highlight} out={l1.s - 4} stagger={4} />
            <Headline text="SHOW UP ANYWAY." start={l1.s} y={250} size={140} highlight={["ANYWAY."]} stagger={6} />
          </div>
        }
      >
        <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
          <Stage>
            <Ground opacity={0.6} />
            <Spotlight x={960} intensity={frame < l1.s ? 0.35 : 1} width={230} />
            <g transform={scaleAt(960, GROUND, pulse)}>
              <Lifter x={960} size={1.25} press={press} />
            </g>
          </Stage>
          <Pill text="FOLLOW FOR MORE" x={W / 2} y={920} appear={prog(frame, followAt, 6)} variant="solid" size={26} />
          <Caption text={HANDLE} x={W / 2} y={990} opacity={prog(frame, followAt + 4, 6)} size={20} />
        </div>
        <Voice data={data} scene="outro" />
        <Sfx at={l1.s} src="impact.wav" volume={0.5} />
        <Sfx at={followAt} src="pop.wav" volume={0.45} />
      </SceneFrame>
    );
  };
  return Outro;
};

/** Start/length/end of each voice line in a scene. */
export const beatsOf = (data: TimelineData, scene: string) =>
  data.lines
    .filter((l) => l.scene === scene)
    .map((l) => ({ s: l.from, d: l.durationInFrames, e: l.from + l.durationInFrames }));
