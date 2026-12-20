import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { p01, wordAt } from "../kit3";
import { ease, Vignette } from "../kit5";
import { Backdrop7, Big7, Cap7, Card7, Defs7, End7, Glyph, Label7, lerp7, VH7, VW7 } from "../kit7";
import tl from "../timelines/fail7.json";

/** "Go fail in public": planning forever builds nothing; every rich person's failures became their stairs. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string, n = 0) => wordAt(DATA, li, p, n);

const T_PEOPLE = W(0, "people");
const T_PLAN = W(1, "plan");
const T_RESEARCH = W(1, "research");
const T_WAIT = W(1, "wait");
const T_YEAR = W(2);
const T_NOTHING1 = W(2, "nothing");
const T_BUILT = W(3);
const T_EVERY = W(4);
const T_PILE = W(4, "pile");
const T_BECAME = W(5);
const T_STEP = W(5, "step");
const T_CLIMB = W(6, "climb");
const T_NEVER = W(6, "never");
const T_STAY = W(6, "stay");
const T_SO = W(7);
const T_FAIL = W(7, "fail");
const T_FAST = W(7, "fast");
const T_PUBLIC = W(7, "public");
const T_ANY = W(8, "anyway");

const FL = 1340; // floor
const GR = 46; // glyph size
const BH = 64;
const BW = 150;
const stand = (surface: number, r = GR) => surface - 0.62 * r;
const pileX = 790;
const stairX = (j: number) => 470 + j * 112;
const blockY = (j: number) => FL - BH / 2 - j * BH;

const Block: React.FC<{ x: number; y: number; n: number; a: number }> = ({ x, y, n, a }) =>
  a <= 0.001 ? null : (
    <g opacity={a} transform={`translate(${x} ${y})`}>
      <rect x={-BW / 2} y={-BH / 2 + 3} width={BW} height={BH - 6} rx={8} fill="#000" stroke="#fff" strokeWidth={3} filter="url(#g7)" />
      <text x={-BW / 2 + 16} y={8} fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={20} letterSpacing="0.12em">
        FAIL #{n}
      </text>
      <path d={`M ${BW / 2 - 40} -12 L ${BW / 2 - 18} 10 M ${BW / 2 - 18} -12 L ${BW / 2 - 40} 10`} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
    </g>
  );

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const twist = frame >= T_EVERY;

  /* ---------- the five failures: pile -> stairs ---------- */
  const blocks = [0, 1, 2, 3, 4].map((j) => {
    const a = p01(frame, T_PILE - 8 + j * 6, 6);
    const toStair = ease(frame, T_BECAME + j * 5, 14);
    return { x: lerp7(pileX, stairX(j), toStair), y: blockY(j), a };
  });
  const pileTop = blocks.filter((b) => b.a > 0.5).length;
  const themIn = p01(frame, T_EVERY + 2, 8) * (1 - p01(frame, T_SO, 10));
  const themOnStair = ease(frame, T_BECAME + 20, 16);
  const themX = lerp7(pileX, stairX(4), themOnStair);
  const themSurface = FL - Math.max(0, pileTop) * BH;
  const sun = p01(frame, T_STEP - 4, 10);

  /* ---------- you ---------- */
  let youX = 250;
  let youSurf = FL;
  const climb = [T_FAIL, T_FAST, T_PUBLIC];
  climb.forEach((t, j) => {
    const u = ease(frame, t - 2, 8);
    if (u > 0) {
      youX = lerp7(youX, stairX(j), u);
      youSurf = lerp7(youSurf, FL - (j + 1) * BH, u) - Math.sin(u * Math.PI) * 40;
    }
  });
  const youDim = twist && frame < T_SO ? 0.5 : 1;

  /* ---------- the watchers ---------- */
  const watchA = p01(frame, T_PEOPLE - 4, 8) * (1 - p01(frame, T_PLAN - 4, 8));
  const watchB = p01(frame, T_PUBLIC - 6, 8);

  /* ---------- plan / research / wait, the loop, built nothing ---------- */
  const cardsOut = p01(frame, T_YEAR, 8);
  const loopA = p01(frame, T_YEAR + 2, 8) * (1 - p01(frame, T_BUILT, 8));
  const loopDot = ease(frame, T_YEAR + 2, T_NOTHING1 + 10 - T_YEAR) * Math.PI * 2 - Math.PI / 2;
  const builtA = p01(frame, T_BUILT + 4, 8) * (1 - p01(frame, T_EVERY - 2, 6));
  const ghost = 0.16 * (1 - p01(frame, T_PLAN - 4, 8));

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop7 cy={1100} />
        <svg viewBox={`0 0 ${VW7} ${VH7}`} width={VW7} height={VH7} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Defs7 />
          <rect x={90} y={FL - 1.5} width={900} height={3} fill="#fff" fillOpacity={0.75} />

          {/* ghost stairs in the hook: where this is going */}
          {ghost > 0.001 ? (
            <g opacity={ghost} stroke="#fff" strokeWidth={3} fill="none">
              <path d={`M ${stairX(0) - BW / 2} ${FL} ${[0, 1, 2, 3, 4].map((j) => `L ${stairX(j) - BW / 2} ${FL - (j + 1) * BH} L ${stairX(j) + BW / 2 - 38} ${FL - (j + 1) * BH}`).join(" ")}`} />
              <circle cx={stairX(4) + 40} cy={FL - 5 * BH - 90} r={14} fill="#fff" />
            </g>
          ) : null}

          {/* plan / research / wait */}
          <Card7 x={250} y={980} head="FIRST YOU" text="PLAN" a={p01(frame, T_PLAN - 4, 8) * (1 - cardsOut)} />
          <Card7 x={540} y={980} head="THEN YOU" text="RESEARCH" w={250} a={p01(frame, T_RESEARCH - 4, 8) * (1 - cardsOut)} />
          <Card7 x={830} y={980} head="THEN YOU" text="WAIT" a={p01(frame, T_WAIT - 4, 8) * (1 - cardsOut)} glow={p01(frame, T_WAIT, 6)} />

          {/* the loop: a whole year of the same plan */}
          {loopA > 0.001 ? (
            <g opacity={loopA}>
              <circle cx={540} cy={960} r={170} fill="none" stroke="#fff" strokeWidth={3} filter="url(#g7)" />
              {["JAN", "APR", "JUL", "OCT"].map((m, i) => {
                const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
                return <Label7 key={m} x={540 + Math.cos(a) * 215} y={960 + Math.sin(a) * 215 + 7} text={m} size={17} />;
              })}
              <circle cx={540 + Math.cos(loopDot) * 170} cy={960 + Math.sin(loopDot) * 170} r={11} fill="#fff" filter="url(#g7)" />
              <text x={540} y={958} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={34} letterSpacing="0.06em">
                SAME PLAN
              </text>
              <Label7 x={540} y={998} text={`FAILURES: 0`} size={18} />
            </g>
          ) : null}

          {/* the failures */}
          {blocks.map((b, j) => (
            <Block key={j} x={b.x} y={b.y} n={j + 1} a={b.a * (frame >= T_SO ? 1 - 0.4 * p01(frame, T_SO, 8) : 1)} />
          ))}
          {sun > 0.001 ? (
            <g opacity={sun * (1 - p01(frame, T_SO, 10))}>
              <circle cx={stairX(4) + 30} cy={FL - 5 * BH - 150} r={60} fill="url(#halo7)" />
              <circle cx={stairX(4) + 30} cy={FL - 5 * BH - 150} r={14} fill="#fff" filter="url(#g7)" />
            </g>
          ) : null}
          {themIn > 0.001 ? (
            <g opacity={themIn}>
              <Glyph x={themX} y={stand(themSurface)} r={GR} />
              <Label7 x={themX} y={stand(themSurface) - 62} text="THEM" size={18} />
            </g>
          ) : null}
          {/* climb arrow */}
          {frame >= T_CLIMB - 4 && frame < T_SO ? (
            <g opacity={p01(frame, T_CLIMB - 4, 8)}>
              <path d={`M ${stairX(0) - 40} ${FL - 110} L ${stairX(3) - 20} ${FL - 4 * BH - 70}`} stroke="#fff" strokeWidth={4} strokeDasharray="10 10" filter="url(#g7)" />
              <path d={`M ${stairX(3) - 48} ${FL - 4 * BH - 64} L ${stairX(3) - 20} ${FL - 4 * BH - 70} L ${stairX(3) - 30} ${FL - 4 * BH - 42}`} stroke="#fff" strokeWidth={4} fill="none" />
              <Label7 x={stairX(1) - 40} y={FL - 2 * BH - 150} text="GO UP" size={20} />
            </g>
          ) : null}

          {/* watchers */}
          {[0, 1, 2, 3].map((i) => (
            <Glyph key={`w${i}`} x={640 + i * 85} y={stand(FL, 30)} r={30} opacity={0.55 * watchA} />
          ))}
          <Label7 x={767} y={FL - 80} text="WATCHING YOU" a={watchA} size={17} />
          {[0, 1, 2].map((i) => (
            <Glyph key={`v${i}`} x={150 + i * 75} y={stand(FL, 28)} r={28} opacity={0.4 * watchB} />
          ))}
          <Label7 x={225} y={FL - 74} text="WATCHING" a={watchB * 0.7} size={16} />

          {/* you */}
          <Glyph x={youX} y={stand(youSurf)} r={GR} opacity={youDim * (frame >= T_PUBLIC - 6 ? 1 : 1)} />
          <Label7 x={youX} y={FL + 46} text={frame < T_STAY - 2 ? "YOU" : "STAY HERE"} a={frame < T_FAIL - 2 ? 1 : 1 - p01(frame, T_FAIL - 2, 6)} size={frame >= T_STAY - 2 ? 22 : 18} />
        </svg>

        <Big7 x={540} y={1010} value="£0" label="BUILT IN 12 MONTHS" a={builtA} size={170} pulse={frame >= T_BUILT + 4 ? Math.exp(-(frame - T_BUILT - 4) / 5) : 0} />
        <Cap7 data={DATA} y={330} />
        <End7 at={T_ANY + 2} text="FOLLOW IF YOU'RE GOING UP" y={1480} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={T_PEOPLE - 4} src="whoosh.wav" volume={0.12} />
      {[T_PLAN - 4, T_RESEARCH - 4, T_WAIT - 4].map((f) => (
        <Sfx key={`c${f}`} at={f} src="click.wav" volume={0.22} />
      ))}
      <Sfx at={T_YEAR} src="swish.wav" volume={0.12} />
      {Array.from({ length: 12 }, (_, i) => (
        <Sfx key={`t${i}`} at={T_YEAR + 4 + i * 4} src="tick.wav" volume={0.12} />
      ))}
      <Sfx at={T_BUILT + 4} src="drop.wav" volume={0.2} />
      <Sfx at={T_BUILT + 14} src="heartbeat.wav" volume={0.2} />
      <Sfx at={T_EVERY - 28} src="riser.wav" volume={0.12} />
      <Sfx at={T_EVERY - 2} src="sub.wav" volume={0.3} />
      {[0, 1, 2, 3, 4].map((j) => (
        <Sfx key={`b${j}`} at={T_PILE - 8 + j * 6} src="impact.wav" volume={0.12} />
      ))}
      <Sfx at={T_BECAME} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_STEP - 4} src="pop.wav" volume={0.18} />
      <Sfx at={T_CLIMB - 4} src="click.wav" volume={0.2} />
      <Sfx at={T_NEVER} src="swish.wav" volume={0.1} />
      <Sfx at={T_STAY - 2} src="click.wav" volume={0.22} />
      {[T_FAIL, T_FAST, T_PUBLIC].map((f) => (
        <Sfx key={`u${f}`} at={f - 2} src="pop.wav" volume={0.17} />
      ))}
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.26} />
    </VideoShell>
  );
};

export const Fail7Video: React.FC = () => <Main />;
export const FAIL7_DURATION = DATA.totalFrames;
