import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Caption, Ground, GROUND, Headline, Lifter, Pill, prog, SceneFrame, Spotlight, Stage } from "../primitives";
import { Sfx, Voice } from "../shell";
import type { TimelineData } from "../timeline";
import { beatsOf, big, clamp, COMPACT, Flash, makeOutro, scaleAt, shake } from "../kit";
import tl from "../timelines/screen.json";

/** "Check your screen time. Then tell me you don't have 45 minutes." Voice + SFX only. */
export const DATA = tl as TimelineData;
const B = (s: string) => beatsOf(DATA, s);

/* Phone (stage coords) */
const PW = 260;
const PH = 470;
const PY = 400;

const Phone: React.FC<{ x?: number; s?: number; glow?: number; children?: React.ReactNode }> = ({ x = 960, s = 1, glow = 1, children }) => (
  <g transform={scaleAt(x, PY + PH / 2, s)}>
    <defs>
      <clipPath id={`phone-${x}`}>
        <rect x={x - PW / 2 + 14} y={PY + 40} width={PW - 28} height={PH - 80} rx={14} />
      </clipPath>
    </defs>
    <rect x={x - PW / 2} y={PY} width={PW} height={PH} rx={38} fill="rgba(0,0,0,0.85)" stroke="#fff" strokeWidth={6} filter="url(#softglow)" />
    <rect x={x - PW / 2 + 14} y={PY + 40} width={PW - 28} height={PH - 80} rx={14} fill="#fff" opacity={0.08 * glow} />
    <rect x={x - 30} y={PY + 16} width={60} height={9} rx={4.5} fill="#fff" opacity={0.7} />
    <g clipPath={`url(#phone-${x})`}>{children}</g>
  </g>
);

/* 1. HOOK ------------------------------------------------------------- */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("hook");
  const dur = DATA.sceneDurations.hook;
  const s = interpolate(frame, [1, 8], [1.7, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
  const sh = shake(frame, 8, 10);
  const blink = Math.floor(frame / 8) % 2 === 0 ? 1 : 0.35;
  const waitTicks = [];
  for (let f = l1.e; f < dur; f += 8) waitTicks.push(f);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="CHECK YOUR SCREEN TIME" start={l0.s} y={250} size={108} highlight={["SCREEN"]} out={l1.s - 4} stagger={4} />
          <Headline text="GO ON. I'LL WAIT." start={l1.s} y={250} size={128} highlight={["WAIT."]} stagger={5} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Phone s={s} />
        </Stage>
        <div style={{ position: "absolute", inset: 0, opacity: prog(frame, 5, 4) }}>
          <Caption text="SCREEN TIME" x={960} y={PY + 110} opacity={1} size={22} color="#fff" />
          <Caption text="DAILY AVERAGE" x={960} y={PY + 150} opacity={0.7} size={15} />
          <div style={{ ...big, left: 960, top: PY + 240, fontSize: 64, opacity: blink }}>?H ??M</div>
        </div>
      </div>
      <Pill text="I'LL WAIT" x={960} y={PY + PH - 90} appear={prog(frame, l1.s + l1.d * 0.6, 6)} variant="solid" size={20} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={1} src="slam.wav" volume={0.4} />
      <Sfx at={l1.s + l1.d * 0.6} src="pop.wav" volume={0.4} />
      {waitTicks.map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.45} />
      ))}
    </SceneFrame>
  );
};

/* 2. COUNT: 2h? 3h? more. Watching people train ----------------------- */
const MiniFeed: React.FC<{ frame: number; x?: number }> = ({ frame, x = 960 }) => {
  // vertical feed of lifters scrolling up, one "video" every 16 frames
  const off = (frame % 16) / 16;
  const snap = Easing.inOut(Easing.cubic)(Math.min(1, off * 3));
  return (
    <g transform={`translate(0 ${-snap * 380})`}>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${i * 380})`}>
          <Lifter x={x} y={PY + 330} size={0.62} press={0.5 - 0.5 * Math.cos(frame / 4 + i)} />
        </g>
      ))}
    </g>
  );
};

const Count: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("count");
  const marks = [l0.s + l0.d * 0.05, l0.s + l0.d * 0.42, l0.s + l0.d * 0.72];
  const labels = ["2H", "3H", "4H+"];
  let idx = -1;
  marks.forEach((m, i) => {
    if (frame >= m) idx = i;
  });
  const since = idx < 0 ? 99 : frame - marks[idx];
  const pop = 1 + 0.35 * Math.exp(-since / 3);
  const feed = frame >= l1.s;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="2 HOURS? 3? MAYBE MORE." start={l0.s} y={250} size={104} highlight={["MORE."]} out={l1.s - 4} stagger={4} />
          <Headline text="WATCHING PEOPLE WHO TRAIN" start={l1.s} y={250} size={100} highlight={["TRAIN"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Phone glow={feed ? 1.6 : 1}>{feed ? <MiniFeed frame={frame - l1.s} /> : null}</Phone>
      </Stage>
      {!feed ? (
        <>
          <Caption text="SCREEN TIME" x={960} y={PY + 110} opacity={1} size={22} color="#fff" />
          <div style={{ ...big, left: 960, top: PY + 240, fontSize: 92, scale: pop }}>{idx < 0 ? "?H" : labels[idx]}</div>
        </>
      ) : (
        <Pill text="SCROLLING" x={960} y={PY + 90} appear={prog(frame, l1.s + 2, 6)} size={18} />
      )}
      <Voice data={DATA} scene="count" />
      {marks.map((m, i) => (
        <Sfx key={m} at={m} src={i === 2 ? "impact.wav" : "pop.wav"} volume={i === 2 ? 0.35 : 0.45} />
      ))}
      {[0, 16, 32, 48].map((f) => (
        <Sfx key={f} at={l1.s + f} src="whoosh.wav" volume={0.18} />
      ))}
    </SceneFrame>
  );
};

/* 3. EXCUSE ----------------------------------------------------------- */
const Excuse: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("excuse");
  const slide = interpolate(frame, [0, 10], [960, 800], { ...clamp, easing: Easing.out(Easing.cubic) });
  const items = [
    { text: "TOO BUSY", at: l1.s + 2, y: 500 },
    { text: "TOO TIRED", at: l1.s + l1.d * 0.52, y: 570 },
  ];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text={`"I DON'T HAVE TIME TO TRAIN"`} start={l0.s} y={250} size={96} highlight={["TIME"]} out={l1.s - 4} stagger={4} />
          <Headline text="TOO BUSY. TOO TIRED." start={l1.s} y={250} size={116} highlight={["TIRED."]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Phone x={slide} s={0.72} glow={1.6}>
          <MiniFeed frame={frame} x={slide} />
        </Phone>
        {/* dusty barbell on the floor */}
        <g opacity={0.35}>
          <rect x={1030} y={GROUND - 14} width={220} height={8} rx={4} fill="#fff" />
          <rect x={1046} y={GROUND - 56} width={18} height={56} rx={5} fill="#fff" />
          <rect x={1216} y={GROUND - 56} width={18} height={56} rx={5} fill="#fff" />
        </g>
      </Stage>
      <Caption text="UNTOUCHED" x={1140} y={GROUND + 40} opacity={prog(frame, l0.s + l0.d * 0.6, 6)} size={20} />
      <Pill text="NO TIME?" x={1130} y={420} appear={prog(frame, l0.s + l0.d * 0.55, 6)} variant="solid" size={22} />
      {items.map((it) => (
        <Pill key={it.text} text={it.text} x={1130} y={it.y} appear={prog(frame, it.at, 6)} size={22} />
      ))}
      <Voice data={DATA} scene="excuse" />
      <Sfx at={l0.s + l0.d * 0.55} src="pop.wav" volume={0.45} />
      {items.map((it) => (
        <Sfx key={it.text} at={it.at} src="pop.wav" volume={0.42} />
      ))}
    </SceneFrame>
  );
};

/* 4. PEAK: cut 45 minutes out of 3 hours ------------------------------ */
const BX0 = 680;
const BX1 = 1240;
const BY = 470;
const BH = 70;
const SEG = (BX1 - BX0) / 4; // 45 min of 3h

const Cut: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("cut");
  const segAt = l0.s + l0.d * 0.55;
  const slamAt = Math.round(l1.s + 4);
  const drop = interpolate(frame, [slamAt - 6, slamAt], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const segY = BY + drop * (GROUND - 160 - BY);
  const sh = shake(frame, slamAt, 22);
  const lit = frame >= slamAt;
  const press = lit ? interpolate(frame, [slamAt, slamAt + 8], [0.1, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) }) : 0.1;
  const highlight = prog(frame, segAt, 6);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="A WORKOUT IS 45 MINUTES" start={l0.s} y={250} size={104} highlight={["45"]} out={l1.s - 4} stagger={4} />
          <Headline text="NOT A TIME PROBLEM" start={l1.s} y={250} size={120} highlight={["NOT"]} stagger={5} />
          <Flash frame={frame} at={slamAt} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Ground opacity={0.6} />
          {/* 3h bar split into 4 x 45 min */}
          <rect x={BX0} y={BY} width={BX1 - BX0} height={BH} rx={14} fill="rgba(255,255,255,0.12)" stroke="#fff" strokeWidth={4} />
          {[1, 2, 3].map((i) => (
            <rect key={i} x={BX0 + i * SEG - 2} y={BY} width={4} height={BH} fill="#fff" opacity={prog(frame, 6 + i * 4, 5) * 0.8} />
          ))}
          {/* the 45-minute slice */}
          <rect x={BX0 + 4} y={segY + 4} width={SEG - 8} height={BH - 8} rx={10} fill="#fff" opacity={highlight * (1 - prog(frame, slamAt - 1, 4))} filter="url(#glow)" />
          <rect x={BX0 + 6} y={BY + 6} width={SEG - 12} height={BH - 12} rx={10} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="10 8" opacity={drop} />
          <Spotlight x={BX0 + SEG / 2 + 40} intensity={lit ? 1 : 0} width={150} />
          <Lifter x={BX0 + SEG / 2 + 40} size={0.9} press={press} opacity={lit ? 1 : 0} />
        </Stage>
        <Caption text="IF IT SAYS 3 HOURS..." x={960} y={BY - 34} opacity={prog(frame, 2, 6)} size={22} color="#fff" />
        <Caption text="45 MIN" x={BX0 + SEG / 2} y={segY + BH / 2} opacity={highlight * (1 - drop)} size={18} color="#000" />
        <Pill text="2H 15M STILL LEFT" x={1070} y={BY + BH + 50} appear={prog(frame, slamAt + 8, 6)} variant="solid" size={20} />
      </div>
      <Voice data={DATA} scene="cut" />
      <Sfx at={segAt} src="pop.wav" volume={0.45} />
      <Sfx at={slamAt - 44} src="riser.wav" volume={0.4} />
      <Sfx at={slamAt} src="slam.wav" volume={0.55} />
      <Sfx at={slamAt} src="impact.wav" volume={0.3} />
      <Sfx at={slamAt + 8} src="pop.wav" volume={0.4} />
    </SceneFrame>
  );
};

/* 5. ANSWER: priorities ---------------------------------------------- */
const Answer: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("answer");
  const swap = interpolate(frame, [l0.s + l0.d * 0.5, l0.s + l0.d * 0.5 + 12], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const rows = ["PHONE", "SCHOOL", "TRAINING"];
  const slot = (i: number) => 450 + i * 90;
  // TRAINING moves from slot 2 to slot 0, the rest shift down
  const yOf = (i: number) =>
    i === 2 ? interpolate(swap, [0, 1], [slot(2), slot(0)]) : interpolate(swap, [0, 1], [slot(i), slot(i + 1)]);
  const steal = interpolate(frame, [l1.s + 22, l1.e + 4], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="IT'S A PRIORITIES PROBLEM" start={l0.s} y={250} size={100} highlight={["PRIORITIES"]} out={l1.s - 4} stagger={4} />
          <Headline text="YOUR PHONE IS STEALING YOUR GAINS" start={l1.s} y={250} size={92} highlight={["STEALING"]} stagger={4} />
        </>
      }
    >
      {rows.map((r, i) => (
        <div
          key={r}
          style={{
            ...big,
            left: 720 + (i === 2 ? Math.sin(Math.PI * swap) * 240 : 0),
            top: yOf(i),
            translate: "0 -50%",
            fontSize: 46,
            opacity: (frame >= l1.s && i === 0 ? 0.5 : 1) * (i !== 2 && swap > 0 && swap < 1 ? 0.5 : 1),
          }}
        >
          <span style={{ opacity: 0.6, marginRight: 22 }}>
            {Math.round(interpolate(yOf(i), [slot(0), slot(2)], [1, 3]))}.
          </span>
          {r}
          {i === 2 && swap > 0.95 ? <span style={{ marginLeft: 18, fontSize: 40 }}>✓</span> : null}
        </div>
      ))}
      <Stage>
        <g opacity={prog(frame, l1.s, 6)}>
          <Phone x={1170} s={0.36} />
        </g>
      </Stage>
      <div
        style={{
          position: "absolute",
          left: interpolate(steal, [0, 1], [820, 1170]),
          top: interpolate(steal, [0, 1], [760, 635]),
          scale: String(1 - steal),
          translate: "-50% -50%",
          opacity: prog(frame, l1.s + 2, 6),
        }}
      >
        <Pill text="YOUR GAINS" x={0} y={0} appear={1} variant="solid" size={24} />
      </div>
      <Voice data={DATA} scene="answer" />
      <Sfx at={l0.s + l0.d * 0.5} src="whoosh.wav" volume={0.4} />
      <Sfx at={l0.s + l0.d * 0.5 + 12} src="pop.wav" volume={0.45} />
      <Sfx at={l1.e + 4} src="drop.wav" volume={0.45} />
    </SceneFrame>
  );
};

export const SCENES = {
  hook: Hook,
  count: Count,
  excuse: Excuse,
  cut: Cut,
  answer: Answer,
  outro: makeOutro(DATA, "PUT THE PHONE DOWN. PICK UP THE BAR.", ["BAR."], 92),
};
