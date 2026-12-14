import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { GROUND, Lifter, SceneFrame, Spotlight, Stage } from "../primitives";
import { Sfx, Voice } from "../shell";
import type { TimelineData } from "../timeline";
import { big, clamp, Flash, shake } from "../kit";
import { Badge, Battery, Bubble, chunkStarts, Guy, Invert, RED, WordCaptions, wordAt, YELLOW } from "../kit2";
import tl from "../timelines/tired.json";

/** "Too tired to train?" Fake sympathy, then the twist: your body isn't tired, you're bored. One shot. */
export const DATA = tl as TimelineData;
const W = (li: number, p?: string) => wordAt(DATA, li, p);
const F = { x0: 690, x1: 1230, y0: 400, y1: 880 };
const p01 = (frame: number, at: number, dur: number) => interpolate(frame, [at, at + dur], [0, 1], clamp);

const T_TWIST = W(4);
const T_RUN = W(5, "run");
const T_LIFT = W(5, "lift");
const T_SAT = W(5, "sat");
const T_BODY = W(6, "body");
const T_TIRED = W(6, "tired");
const T_BORED = W(7, "bored");
const T_WARM = W(8);
const T_GONE = W(9, "gone");
const T_TOSS = W(10, "battery");
const T_SHOW = W(11);

const Desk: React.FC = () => (
  <g filter="url(#softglow)">
    {/* chair */}
    <rect x={840} y={752} width={120} height={12} rx={6} fill="#fff" opacity={0.7} />
    <rect x={846} y={764} width={8} height={56} fill="#fff" opacity={0.6} />
    <rect x={946} y={764} width={8} height={56} fill="#fff" opacity={0.6} />
    {/* desk */}
    <rect x={990} y={700} width={230} height={12} rx={6} fill="#fff" />
    <rect x={1000} y={712} width={9} height={108} fill="#fff" opacity={0.8} />
    <rect x={1201} y={712} width={9} height={108} fill="#fff" opacity={0.8} />
    {/* laptop */}
    <path d="M 1040 698 L 1052 630 L 1150 630 L 1140 698 Z" fill="rgba(0,0,0,0.8)" stroke="#fff" strokeWidth={5} />
    <rect x={1030} y={694} width={130} height={7} rx={3} fill="#fff" />
  </g>
);

const Clock: React.FC<{ turns: number }> = ({ turns }) => {
  const x = 1100;
  const y = 470;
  const r = 44;
  return (
    <g filter="url(#softglow)">
      <circle cx={x} cy={y} r={r} fill="rgba(0,0,0,0.6)" stroke="#fff" strokeWidth={5} />
      <rect x={x - 3} y={y - r + 10} width={6} height={r - 10} rx={3} fill="#fff" transform={`rotate(${turns * 360} ${x} ${y})`} />
      <rect x={x - 4} y={y - r + 20} width={8} height={r - 20} rx={4} fill="#fff" transform={`rotate(${turns * 30} ${x} ${y})`} />
      <circle cx={x} cy={y} r={6} fill="#fff" />
    </g>
  );
};

const DAYS = ["M", "T", "W", "T", "F"];

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const twist = frame >= T_TWIST;
  const sh = shake(frame, T_TWIST, 26);
  const shB = shake(frame, T_BORED, 16);
  const shS = shake(frame, T_SHOW, 18);

  /* act 1: at the desk */
  const deskOut = frame >= T_TWIST;
  const head = interpolate(frame, [W(2, "battery"), W(2, "five")], [0.4, 0.05], { ...clamp, easing: Easing.in(Easing.quad) });
  const xs = [W(3, "skip"), W(3, "again"), W(3, "again") + 7, W(3, "again") + 12];

  /* act 2 */
  const listOut = p01(frame, T_BODY - 4, 5);
  const warm = frame >= T_WARM;
  const bounce = warm && frame < T_TOSS ? Math.abs(Math.sin((frame - T_WARM) / 3.2)) * 26 : 0;
  const charge = interpolate(frame, [T_WARM + 8, T_GONE + 2], [0.05, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const toss = interpolate(frame, [T_TOSS, T_TOSS + 12], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const timer = Math.round(interpolate(frame, [T_WARM, T_GONE], [0, 600], clamp));
  const lift = frame >= T_SHOW;
  const press = lift ? interpolate(frame, [T_SHOW, T_SHOW + 8], [0.1, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) }) : 0.1;
  const mood2 = frame < T_TWIST + 20 ? "shock" : frame < T_BORED ? "neutral" : frame < T_WARM ? "smug" : "determined";

  return (
    <SceneFrame
      focus={F}
      header={
        <>
          <WordCaptions data={DATA} y={600} />
          <Flash frame={frame} at={T_TWIST} peak={0.6} />
          <Flash frame={frame} at={T_SHOW} peak={0.5} />
        </>
      }
    >
      <Invert at={T_TWIST} dur={6}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            translate: `${sh.x + shB.x + shS.x}px ${sh.y + shB.y + shS.y}px`,
          }}
        >
          {/* ---------------- act 1 ---------------- */}
          {!deskOut ? (
            <>
              <Stage>
                <Desk />
                <Guy x={900} y={752} size={1.2} slump={0.9} mood={frame < W(0, "tired") ? "tired" : frame < W(1) ? "yawn" : "tired"} look={1} />
                {frame >= W(1, "desk") && frame < W(3) ? <Clock turns={(frame - W(1, "desk")) / 9} /> : null}
              </Stage>
              <Bubble text="i'm cooked" x={960} y={585} at={W(0, "tired")} until={W(1, "all") - 4} />
              <Badge text="ALL DAY" x={1100} y={545} at={W(1, "all")} until={W(3)} size={20} />
              <Battery x={890} y={480} level={head} appear={p01(frame, W(2, "battery"), 6) * (1 - p01(frame, W(3), 5))} w={120} />
              {/* week of skipped sessions */}
              <div style={{ position: "absolute", inset: 0, opacity: p01(frame, W(3), 5) }}>
                {DAYS.map((d, i) => {
                  const x = 820 + i * 72;
                  const xOn = i < xs.length ? p01(frame, xs[i], 4) : 0;
                  return (
                    <div key={i}>
                      <div
                        style={{
                          position: "absolute",
                          left: x,
                          top: 470,
                          translate: "-50% -50%",
                          width: 58,
                          height: 66,
                          border: "4px solid #fff",
                          borderRadius: 10,
                          background: "rgba(0,0,0,0.7)",
                          boxShadow: "0 0 12px rgba(255,255,255,0.35)",
                        }}
                      />
                      <div style={{ ...big, left: x, top: 452, fontSize: 18, opacity: 0.8 }}>{d}</div>
                      <div style={{ ...big, left: x, top: 484, fontSize: 34, color: RED, textShadow: `0 0 10px ${RED}`, scale: String(0.4 + 0.6 * xOn), opacity: xOn }}>
                        X
                      </div>
                    </div>
                  );
                })}
              </div>
              <Bubble text="tomorrow fr" x={990} y={585} at={W(3, "again") + 10} />
            </>
          ) : null}

          {/* ---------------- act 2 ---------------- */}
          {twist && !lift ? (
            <>
              <Stage>
                <g transform={`translate(0 ${-bounce})`}>
                  <Guy x={840} y={GROUND} size={1.3} mood={mood2} look={0.8} />
                </g>
              </Stage>
              {/* what you actually did today */}
              <div style={{ position: "absolute", inset: 0, opacity: 1 - listOut }}>
                <Badge text="RAN? NO" x={1100} y={500} at={T_RUN - 2} size={21} color={RED} />
                <Badge text="LIFTED? NO" x={1100} y={575} at={T_LIFT - 2} size={21} color={RED} />
                <Badge text="SAT? ALL DAY" x={1100} y={650} at={T_SAT - 2} size={21} color={YELLOW} solid />
              </div>
              {/* body battery is full; the feeling is boredom */}
              {frame < T_WARM ? (
                <>
                  <div style={{ ...big, left: 1110, top: 430, fontSize: 22, letterSpacing: "0.2em", opacity: p01(frame, T_BODY, 5) }}>BODY</div>
                  <Battery x={1110} y={505} level={1} appear={p01(frame, T_BODY, 6)} w={130} />
                  <Badge text="TIRED" x={1100} y={640} at={T_TIRED} strikeAt={T_BORED - 3} size={24} />
                  <Badge text="BORED" x={1100} y={715} at={T_BORED} solid size={28} color={YELLOW} />
                </>
              ) : (
                <>
                  <div style={{ ...big, left: 1100, top: 450, fontSize: 64, fontVariantNumeric: "tabular-nums" }}>
                    {`${Math.floor(timer / 60)}:${String(timer % 60).padStart(2, "0")}`}
                  </div>
                  <div style={{ ...big, left: 1100, top: 505, fontSize: 18, letterSpacing: "0.2em", opacity: 0.8 }}>WARM UP</div>
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      translate: `${toss * 420}px ${-toss * 260}px`,
                      rotate: `${toss * 70}deg`,
                      transformOrigin: "1100px 640px",
                      opacity: 1 - toss,
                    }}
                  >
                    <Battery x={1100} y={640} level={charge} w={140} />
                  </div>
                  <Bubble text="wait... i'm fine?" x={870} y={560} at={T_GONE} until={T_TOSS} />
                </>
              )}
            </>
          ) : null}

          {/* ---------------- finale ---------------- */}
          {lift ? (
            <Stage>
              <Spotlight x={960} intensity={1} width={210} />
              <Lifter x={960} size={1.35} press={press} />
            </Stage>
          ) : null}
        </div>
      </Invert>

      <Voice data={DATA} scene="main" />
      {chunkStarts(DATA).map((f, i) => (
        <Sfx key={`c${i}`} at={Math.max(0, f)} src="tick.wav" volume={0.12} />
      ))}
      <Sfx at={W(0, "tired")} src="pop.wav" volume={0.45} />
      <Sfx at={W(1, "desk")} src="whoosh.wav" volume={0.3} />
      <Sfx at={W(1, "all")} src="pop.wav" volume={0.45} />
      <Sfx at={W(2, "battery")} src="pop.wav" volume={0.4} />
      {[0, 8, 16].map((d) => (
        <Sfx key={`b${d}`} at={W(2, "five") + d} src="tick.wav" volume={0.5} />
      ))}
      {xs.map((f, i) => (
        <Sfx key={`x${i}`} at={f} src="pop.wav" volume={0.4} />
      ))}
      <Sfx at={W(3, "again") + 10} src="pop.wav" volume={0.35} />
      <Sfx at={T_TWIST - 46} src="riser.wav" volume={0.3} />
      <Sfx at={T_TWIST} src="slam.wav" volume={0.42} />
      <Sfx at={T_TWIST} src="impact.wav" volume={0.2} />
      {[T_RUN, T_LIFT].map((f) => (
        <Sfx key={f} at={f - 2} src="drop.wav" volume={0.3} />
      ))}
      <Sfx at={T_SAT - 2} src="impact.wav" volume={0.3} />
      <Sfx at={T_BODY} src="pop.wav" volume={0.45} />
      <Sfx at={T_TIRED} src="pop.wav" volume={0.4} />
      <Sfx at={T_BORED - 3} src="whoosh.wav" volume={0.3} />
      <Sfx at={T_BORED} src="slam.wav" volume={0.32} />
      {[0, 10, 20, 30, 40, 50, 60, 70].map((d) => (
        <Sfx key={`w${d}`} at={T_WARM + d} src="tick.wav" volume={0.22} />
      ))}
      <Sfx at={T_GONE + 2} src="impact.wav" volume={0.35} />
      <Sfx at={T_TOSS} src="whoosh.wav" volume={0.4} />
      <Sfx at={T_SHOW} src="slam.wav" volume={0.4} />
      <Sfx at={T_SHOW} src="impact.wav" volume={0.25} />
    </SceneFrame>
  );
};

export const SCENES = { main: Main };
