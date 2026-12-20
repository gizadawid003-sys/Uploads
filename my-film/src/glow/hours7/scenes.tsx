import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { p01, wordAt } from "../kit3";
import { ease, Vignette } from "../kit5";
import { money } from "../kit6";
import { Backdrop7, Big7, Cap7, Chart7, Defs7, End7, Label7, lerp7, Node7, Person7, Tag7, VH7, VW7 } from "../kit7";
import tl from "../timelines/hours7.json";

/** "The time ceiling": trading hours for money caps you at 24; things that sell while you sleep do not. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string, n = 0) => wordAt(DATA, li, p, n);

const T_SLOW = W(0, "slowest");
const T_EIGHT = W(1, "eight");
const T_PAID = W(1, "paid");
const T_WANT = W(2);
const T_MORE2 = W(2, "more", 1);
const T_BUT = W(3);
const T_TWENTY = W(3, "twenty");
const T_ALL = W(3, "all");
const T_THAT = W(4);
const T_CEIL = W(4, "ceiling");
const T_RICH = W(5);
const T_BUILD = W(5, "build");
const T_SLEEP = W(5, "sleep");
const T_WRITE = W(6);
const T_ONCE = W(6, "once");
const T_SELL = W(6, "sell");
const T_THOUS = W(6, "thousand");
const T_SAME = W(7);
const T_NO = W(7, "no");
const T_SO = W(8);
const T_TONIGHT = W(8, "tonight");
const T_TOMORROW = W(8, "tomorrow");
const T_ANY = W(9, "anyway");

/* group geometry (designed around centre 540,1020) */
const PX = 300;
const PY = 1020;
const R = 125;
const CX = 470;
const CY = 1120;
const CW = 470;
const CH = 260;
const SOLO: [number, number][] = [
  [0, 0.04], [0.08, 0.1], [0.13, 0.07], [0.22, 0.19], [0.28, 0.16], [0.38, 0.3], [0.45, 0.27], [0.55, 0.42], [0.63, 0.47], [0.7, 0.5], [1, 0.5],
];
const STEEP: [number, number][] = [
  [0, 0.03], [0.2, 0.06], [0.35, 0.12], [0.5, 0.22], [0.62, 0.36], [0.72, 0.56], [0.8, 0.8], [0.88, 1.1], [0.94, 1.4], [1, 1.75],
];
const grp = (cx: number, cy: number, s: number) => `translate(${cx} ${cy}) scale(${s}) translate(-540 -1020)`;

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const twist = frame >= T_RICH && frame < T_SO;
  const end = frame >= T_SO;

  /* ---------- group A: you ---------- */
  const shrink = ease(frame, T_RICH - 2, 14) * (1 - ease(frame, T_SO, 16));
  const aX = 560;
  const aY = lerp7(1060, 800, shrink);
  const aS = lerp7(1.12, 0.7, shrink);
  let litA = 8 / 24;
  if (frame >= T_MORE2 - 4) litA = lerp7(8, 12, ease(frame, T_MORE2 - 4, 10)) / 24;
  if (frame >= T_TWENTY) litA = lerp7(12, 24, ease(frame, T_TWENTY, T_ALL - T_TWENTY)) / 24;
  const hoursLeft = frame < T_TWENTY ? 24 : Math.round(24 - 24 * ease(frame, T_TWENTY + 4, T_ALL + 8 - T_TWENTY));
  const bigOn = p01(frame, T_BUT + 10, 8) * (1 - p01(frame, T_THAT + 4, 8));
  let progA = 0.3 + 0.15 * ease(frame, 0, 90);
  if (frame >= T_WANT) progA = lerp7(0.45, 0.68, ease(frame, T_MORE2 - 6, 18));
  if (frame >= T_THAT) progA = lerp7(0.68, 1, ease(frame, T_THAT, 30));
  const payA = frame < T_WANT ? 900 + 900 * ease(frame, 0, 90) : lerp7(1800, 2600, ease(frame, T_MORE2 - 6, 18));
  const chartAOn = (1 - bigOn) * (end ? 1 - p01(frame, T_SO, 8) : 1);
  const ceilA = p01(frame, T_CEIL - 6, 10);
  const ringLabels = (frame >= T_TWENTY + 8 ? 1 : 0) * (1 - p01(frame, T_RICH - 4, 6));

  /* ---------- group B: the one who builds ---------- */
  const bIn = twist ? ease(frame, T_RICH + 4, 14) : end ? 1 - p01(frame, T_SO, 10) : 0;
  const progB = ease(frame, T_SLEEP - 6, T_NO + 16 - (T_SLEEP - 6));
  const sales = frame < T_SELL ? 0 : Math.round(1 + 999 * ease(frame, T_SELL, T_THOUS + 20 - T_SELL));
  const spin = frame * 0.6;

  /* ---------- end: one thing, tonight ---------- */
  const endNode = end ? p01(frame, T_TONIGHT - 4, 8) : 0;
  const endChart = end ? p01(frame, T_TOMORROW - 4, 8) : 0;

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop7 cy={1050} />
        <svg viewBox={`0 0 ${VW7} ${VH7}`} width={VW7} height={VH7} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Defs7 />
          {/* group A */}
          <g transform={grp(aX, aY, aS)}>
            <Person7 x={PX} y={PY} r={R} lit={litA} dot={frame * 0.05} />
            <Label7 x={PX} y={PY + R + 46} text={frame < T_MORE2 - 4 ? "8 HOURS WORKED" : frame < T_TWENTY ? "12 HOURS WORKED" : "24 HOURS USED"} a={p01(frame, T_EIGHT - 2, 8) * (1 - shrink)} />
            <Label7 x={PX + 128} y={PY - 128} text="WORK" a={ringLabels} anchor="start" />
            <Label7 x={PX + 128} y={PY + 145} text="SLEEP" a={ringLabels * p01(frame, T_TWENTY + 14, 6)} anchor="start" />
            <Label7 x={PX - 128} y={PY + 145} text="TRAVEL" a={ringLabels * p01(frame, T_TWENTY + 20, 6)} anchor="end" />
            <Label7 x={PX - 128} y={PY - 128} text="EAT" a={ringLabels * p01(frame, T_TWENTY + 26, 6)} anchor="end" />
            <Chart7
              x={CX}
              y={CY}
              w={CW}
              h={CH}
              pts={SOLO}
              prog={progA}
              tag={money(payA) + (shrink > 0.5 ? "" : " / MO")}
              tagPulse={frame >= T_PAID ? Math.exp(-(frame - T_PAID) / 5) : 0}
              opacity={chartAOn}
              ceiling={{ at: 0.5, label: "TIME CEILING", a: ceilA }}
            />
            <Label7 x={PX} y={PY - R - 40} text="YOU" a={shrink} size={26} />
          </g>

          {/* group B */}
          {bIn > 0.001 ? (
            <g transform={grp(560, 1320, 0.92)} opacity={bIn}>
              <Person7 x={PX} y={PY} r={R} lit={1} dot={-frame * 0.07} />
              <Node7 x={PX + Math.cos(-2.4) * 220} y={PY + Math.sin(-2.4) * 220} label="PLAN" a={p01(frame, T_BUILD - 2, 8)} spin={spin} />
              <Node7 x={PX + Math.cos(3.14) * 225} y={PY + Math.sin(3.14) * 225} label="COURSE" a={p01(frame, T_BUILD + 6, 8)} spin={-spin} />
              <Node7 x={PX + Math.cos(2.4) * 220} y={PY + Math.sin(2.4) * 220} label="PAGE" a={p01(frame, T_BUILD + 14, 8)} spin={spin} />
              <Label7 x={PX + 70} y={PY - R - 40} text={frame < T_SLEEP ? "THEM" : "EARNING WHILE ASLEEP"} a={p01(frame, T_RICH + 6, 8)} size={22} />
              <Chart7 x={CX} y={CY} w={CW} h={CH} pts={STEEP} prog={progB} tag={money(29 * sales)} tagPulse={frame >= T_THOUS ? Math.exp(-(frame - T_THOUS) / 6) : 0} />
              <Label7 x={CX + CW / 2} y={CY + 110} text={sales > 0 ? `WRITTEN ONCE · ${sales.toLocaleString("en-GB")} SALES` : ""} a={p01(frame, T_ONCE, 6)} size={18} />
              <Tag7 x={CX + CW - 10} y={CY - CH * 1.75 - 40} text="NO CEILING" a={p01(frame, T_NO, 6)} pulse={frame >= T_NO ? Math.exp(-(frame - T_NO) / 5) : 0} />
            </g>
          ) : null}

          {/* end: one thing tonight */}
          {end ? (
            <g transform={grp(aX, aY, aS)}>
              <Node7 x={PX + 160} y={PY - 160} r={40} label="ONE THING" a={endNode} spin={spin} />
              <Chart7 x={CX + 40} y={CY + 60} w={440} h={200} pts={STEEP.slice(0, 5)} prog={ease(frame, T_TOMORROW - 4, 20)} tag="+£29" opacity={endChart} />
            </g>
          ) : null}
        </svg>

        <Big7 x={790} y={1010} value={String(hoursLeft)} label="HOURS LEFT" a={bigOn} pulse={frame >= T_ALL + 6 ? Math.exp(-(frame - T_ALL - 6) / 5) : 0} />
        <Cap7 data={DATA} y={330} />
        <End7 at={T_ANY + 2} text="FOLLOW IF YOU'RE BUILDING" y={1480} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={T_SLOW} src="click.wav" volume={0.2} />
      <Sfx at={T_EIGHT - 2} src="click.wav" volume={0.18} />
      <Sfx at={T_PAID} src="pop.wav" volume={0.16} />
      {[0, 3, 6, 9].map((d) => (
        <Sfx key={`m${d}`} at={T_MORE2 - 4 + d} src="tick.wav" volume={0.14} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <Sfx key={`h${i}`} at={T_TWENTY + 4 + Math.round((i * (T_ALL + 4 - T_TWENTY)) / 12)} src="tick.wav" volume={0.13} />
      ))}
      <Sfx at={T_ALL + 6} src="drop.wav" volume={0.2} />
      <Sfx at={T_THAT + 1} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_CEIL - 4} src="click.wav" volume={0.24} />
      <Sfx at={T_CEIL + 8} src="heartbeat.wav" volume={0.2} />
      <Sfx at={T_RICH - 28} src="riser.wav" volume={0.12} />
      <Sfx at={T_RICH - 2} src="sub.wav" volume={0.3} />
      <Sfx at={T_RICH} src="whoosh.wav" volume={0.14} />
      {[T_BUILD - 2, T_BUILD + 6, T_BUILD + 14].map((f) => (
        <Sfx key={`n${f}`} at={f} src="pop.wav" volume={0.15} />
      ))}
      <Sfx at={T_ONCE} src="click.wav" volume={0.18} />
      {Array.from({ length: 10 }, (_, i) => (
        <Sfx key={`s${i}`} at={T_SELL + i * 4} src="tick.wav" volume={0.12} />
      ))}
      <Sfx at={T_THOUS} src="impact.wav" volume={0.18} />
      <Sfx at={T_WRITE} src="swish.wav" volume={0.1} />
      <Sfx at={T_SAME} src="whoosh.wav" volume={0.1} />
      <Sfx at={T_NO} src="sub.wav" volume={0.26} />
      <Sfx at={T_SO} src="swish.wav" volume={0.12} />
      <Sfx at={T_TONIGHT - 4} src="pop.wav" volume={0.16} />
      <Sfx at={T_TOMORROW} src="click.wav" volume={0.18} />
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.26} />
    </VideoShell>
  );
};

export const Hours7Video: React.FC = () => <Main />;
export const HOURS7_DURATION = DATA.totalFrames;
