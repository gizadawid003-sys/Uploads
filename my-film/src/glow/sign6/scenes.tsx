import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Cap5, Defs5, ease, Fig, FloorLine, P5, Pill, rig5, VH5, VW5, Vignette, walk5 } from "../kit5";
import { Bed6, Bubble6, Counter6, FLOOR6, Follow6, HookTitle, S6 } from "../kit6";
import tl from "../timelines/sign6.json";

/** "This is your sign": 1 a.m., scrolling other people's rich lives; they all started in the same bed. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_WATCH = W(1);
const T_CAR = W(1, "car");
const T_QUIT = W(2);
const T_TRAVEL = W(3);
const T_AND = W(4);
const T_WHY = W(4, "why");
const T_HERE = W(5);
const T_EVERY = W(6);
const T_EXACT = W(6, "exactly");
const T_BROKE = W(7);
const T_LOST = W(7, "lost");
const T_NOPLAN = W(7, "no");
const T_ONLY = W(8);
const T_STOP = W(8, "stopped");
const T_START = W(8, "started");
const T_SO = W(9);
const T_PHONE = W(9, "phone");
const T_SIGN = W(9, "sign");
const T_SHOW = W(10);
const T_ANY = W(10, "anyway");
const END = DATA.totalFrames;

const F = FLOOR6;
const LIE: Pose = { ...P5.stand, n: -4, ls: 80, le: 72, rs: 96, re: 56, lh: -3, lk: 0, rh: 3, rk: 0 };
const PROUD: Pose = { ...P5.stand, t: -2, n: -6 };

/** A figure lying on its back (head left), holding a glowing phone above its face; `up` 0→1 stands it up. */
const Lying: React.FC<{ hx: number; hy: number; s: number; pose?: Pose; phone?: number; up?: number; standY?: number; opacity?: number; pool?: number }> = ({
  hx,
  hy,
  s,
  pose = LIE,
  phone = 1,
  up = 0,
  standY = F,
  opacity = 1,
  pool = 0,
}) => {
  const legLen = (94 + 90) * s;
  const py = hy + (standY - legLen - hy) * up;
  const ang = -90 * (1 - up);
  const r = rig5(hx, py + legLen, s, pose);
  const rot = (q: { x: number; y: number }) => {
    const a = (ang * Math.PI) / 180;
    const dx = q.x - hx;
    const dy = q.y - py;
    return { x: hx + dx * Math.cos(a) - dy * Math.sin(a), y: py + dx * Math.sin(a) + dy * Math.cos(a) };
  };
  const ph = rot({ x: (r.lhand.x + r.rhand.x) / 2, y: (r.lhand.y + r.rhand.y) / 2 });
  const head = rot(r.head);
  return (
    <g opacity={opacity}>
      {phone > 0.01 ? (
        <>
          <path d={`M ${ph.x - 16 * s} ${ph.y + 4 * s} L ${ph.x + 16 * s} ${ph.y + 4 * s} L ${head.x + 40 * s} ${head.y} L ${head.x - 40 * s} ${head.y} Z`} fill="#fff" opacity={0.13 * phone} />
          <ellipse cx={head.x} cy={head.y} rx={60 * s} ry={50 * s} fill="url(#pool5)" opacity={0.8 * phone} />
          <rect x={ph.x - 18 * s} y={ph.y - 3.5 * s} width={36 * s} height={7 * s} rx={3} fill="#fff" opacity={phone} filter="url(#glow5)" />
        </>
      ) : null}
      <g transform={`rotate(${ang} ${hx} ${py})`}>
        <Fig x={hx} y={py + legLen} s={s} pose={pose} pool={pool} />
      </g>
    </g>
  );
};

/** One post in the big phone. */
const Post: React.FC<{ icon: React.ReactNode; title: string; likes: string; y: number; a: number }> = ({ icon, title, likes, y, a }) => (
  <div style={{ position: "absolute", inset: 0, translate: `0 ${y}px`, opacity: a, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
    <svg width={240} height={150} viewBox="0 0 240 150" style={{ overflow: "visible", filter: "drop-shadow(0 0 8px rgba(255,255,255,0.5))" }}>
      <g stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {icon}
      </g>
    </svg>
    <div style={{ fontFamily, fontWeight: 800, fontSize: 40, color: "#fff", textAlign: "center", lineHeight: 1.1, padding: "0 30px" }}>{title}</div>
    <div style={{ fontFamily, fontWeight: 700, fontSize: 24, letterSpacing: "0.12em", color: "rgba(255,255,255,0.6)" }}>♥ {likes}</div>
  </div>
);
const CAR = <path d="M 20 110 L 30 75 Q 40 55 70 52 L 150 50 Q 180 52 200 75 L 222 90 L 222 110 Z M 50 110 m -18 0 a 18 18 0 1 0 36 0 a 18 18 0 1 0 -36 0 M 190 110 m -18 0 a 18 18 0 1 0 36 0 a 18 18 0 1 0 -36 0 M 75 56 L 70 80 L 175 80 L 155 56" />;
const JOB = <path d="M 60 50 L 180 50 L 180 130 L 60 130 Z M 95 50 L 95 32 L 145 32 L 145 50 M 40 20 L 200 145" />;
const PLANE = <path d="M 20 95 L 220 60 Q 235 58 228 70 L 140 100 L 100 140 L 85 140 L 105 104 L 55 112 L 42 128 L 32 128 L 38 106 Z" />;

const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();
  const sceneA = frame < T_EVERY;
  const sceneB = frame >= T_EVERY && frame < T_SO;
  const sceneC = frame >= T_SO;

  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_HERE, x: 540, y: 960, z: 1, d: 0 },
    { f: T_EVERY - 1, x: 470, y: 1180, z: 1.22, d: T_EVERY - 1 - T_HERE },
    { f: T_EVERY, x: 540, y: 960, z: 1.05, d: 0 },
    { f: T_EVERY + 16, x: 540, y: 960, z: 1, d: 16 },
    { f: T_SO, x: 540, y: 960, z: 1, d: 0 },
    { f: END, x: 560, y: 990, z: 1.06, d: END - T_SO },
  ]);

  /* big phone feed */
  const feedA = p01(frame, T_WATCH - 2, 8) * (1 - p01(frame, T_AND + 4, 8));
  const swipe = (at: number) => 1 - ease(frame, at - 3, 7);
  const posts = [
    { at: T_WATCH, icon: CAR, title: "BOUGHT MY DREAM CAR AT 23", likes: "2.4M" },
    { at: T_QUIT, icon: JOB, title: "QUIT MY 9–5 TODAY", likes: "1.1M" },
    { at: T_TRAVEL, icon: PLANE, title: "BALI · MONTH 3", likes: "3.8M" },
  ];

  /* phone glow in hand */
  const glow = sceneA ? 1 - 0.55 * p01(frame, T_HERE, 12) : 1;

  /* scene C: stand up */
  const up = sceneC ? ease(frame, T_PHONE + 2, 14) : 0;
  const walkOut = sceneC ? ease(frame, T_SHOW + 4, END - T_SHOW - 4) : 0;
  const dawn = p01(frame, T_SIGN - 6, 14);
  const phoneDrop = sceneC ? p01(frame, T_PHONE, 10) : 0;

  /* scene B: three beds */
  const BEDS = [190, 540, 890];
  const s2 = 0.8;
  const outA = ease(frame, T_START - 4, 30);

  const screenMin = 372 + Math.floor(Math.min(frame, T_PHONE) / 7);

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1150} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 35% at 50% 80%, rgba(255,255,255,0.16), transparent 70%)", opacity: dawn }} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <FloorLine y={F} />
            {sceneA || sceneC ? (
              <>
                <Bed6 x0={170} x1={770} floor={F} />
                {/* dropped phone on the floor */}
                {phoneDrop > 0 ? <rect x={250} y={1160 + (F - 14 - 1160) * phoneDrop} width={40} height={12} rx={3} fill="#000" stroke="#fff" strokeOpacity={0.6} strokeWidth={3} /> : null}
                {walkOut > 0 && walkOut < 1 ? (
                  <Fig x={440 + 640 * walkOut} y={F} s={S6} pose={walk5(PROUD, (frame - T_SHOW) / 3.2, 1)} pool={1.4} />
                ) : walkOut >= 1 ? null : (
                  <Lying hx={440} hy={1300} s={S6} pose={mixPose(LIE, PROUD, up)} phone={sceneC ? 1 - phoneDrop : glow} up={up} pool={up} />
                )}
              </>
            ) : null}
            {sceneB
              ? BEDS.map((cx, i) => {
                  const you = i === 2;
                  const standing = !you && frame >= T_STOP + i * 4;
                  const bx = cx - 150;
                  return (
                    <g key={i}>
                      <Bed6 x0={bx} x1={cx + 155} floor={F} h={84} />
                      {standing ? (
                        <Fig
                          x={cx - 600 * outA}
                          y={F}
                          s={0.95}
                          pose={outA > 0 && outA < 1 ? walk5(P5.stand, (frame - T_START) / 3.2, 1) : P5.stand}
                          opacity={0.9 * (1 - p01(frame, T_START + 20, 10))}
                          pool={0.6}
                        />
                      ) : (
                        <Lying hx={cx + 5} hy={F - 84 - 14} s={s2} phone={1} opacity={you ? 1 : 0.75} />
                      )}
                    </g>
                  );
                })
              : null}
          </svg>

          {/* scene A labels */}
          <Bubble6 x={330} y={1080} at={T_WHY - 4} until={T_HERE + 6} text="why not me?" />
          <Pill text="YOU" x={440} y={1510} at={-10} until={T_WATCH} />
          {/* scene B labels */}
          {sceneB ? (
            <>
              <Pill text="HER · 2019" x={190} y={1510} at={T_EVERY + 2} until={T_STOP} size={22} dim />
              <Pill text="HIM · 2021" x={540} y={1510} at={T_EVERY + 6} until={T_STOP + 4} size={22} dim />
              <Pill text="YOU · NOW" x={890} y={1510} at={T_EXACT} until={T_START} size={22} solid />
              <Pill text="BROKE" x={190} y={1190} at={T_BROKE} until={T_ONLY} size={28} />
              <Pill text="LOST" x={540} y={1190} at={T_LOST} until={T_ONLY} size={28} />
              <Pill text="NO PLAN" x={890} y={1190} at={T_NOPLAN} until={T_ONLY} size={28} />
              <Pill text="STARTED" x={190 - 600 * outA} y={1510} at={T_STOP} until={T_START + 20} size={22} solid />
              <Pill text="STARTED" x={540 - 600 * outA} y={1510} at={T_STOP + 4} until={T_START + 20} size={22} solid />
              <Pill text="STILL WATCHING" x={890} y={1510} at={T_START} size={22} />
            </>
          ) : null}
          {/* scene C */}
          <Pill text="PHONE DOWN" x={300} y={1510} at={T_PHONE + 6} until={T_SHOW} />
        </World>

        {/* big phone */}
        {feedA > 0.001 ? (
          <div style={{ position: "absolute", left: 540, top: 830, translate: `-50% -50%`, scale: String(0.9 + 0.1 * feedA), opacity: feedA, width: 420, height: 600, borderRadius: 46, border: "4px solid #fff", background: "#000", boxShadow: "0 0 40px rgba(255,255,255,0.3)", overflow: "hidden" }}>
            {posts.map((p, i) => {
              const next = posts[i + 1];
              const inY = i === 0 ? 0 : 600 * swipe(p.at);
              const outY = next ? -600 * (1 - swipe(next.at)) : 0;
              const vis = frame >= (i === 0 ? 0 : p.at - 3) && (!next || frame < next.at + 4);
              return vis ? <Post key={i} icon={p.icon} title={p.title} likes={p.likes} y={inY + outY} a={1} /> : null;
            })}
          </div>
        ) : null}

        {/* clocks */}
        <Counter6 label="" value="1:07 AM" x={540} y={760} size={120} align="center" opacity={frame < T_WATCH - 2 ? 1 - p01(frame, T_WATCH - 6, 4) : 0} />
        <Counter6 label="" value="1:48 AM" x={540} y={720} size={120} align="center" opacity={frame >= T_AND + 6 && frame < T_EVERY ? p01(frame, T_AND + 6, 6) * (1 - 0.6 * p01(frame, T_HERE, 10)) : 0} />
        <Counter6 label="" value={frame < T_SIGN - 4 ? "1:48 AM" : "6:00 AM"} x={540} y={640} size={120} align="center" pulse={frame >= T_SIGN - 4 ? Math.exp(-(frame - T_SIGN + 4) / 5) : 0} opacity={sceneC && frame < T_SHOW ? 1 : 0} />
        {sceneC ? <Follow6 at={T_SIGN - 2} text="THIS IS YOUR SIGN" y={840} /> : null}

        {/* top-left stake */}
        <Counter6 label="SCREEN TIME TODAY" value={`${Math.floor(screenMin / 60)}h ${String(screenMin % 60).padStart(2, "0")}m`} x={70} y={270} size={60} opacity={frame >= T_PHONE ? 1 - 0.6 * p01(frame, T_PHONE, 8) : 1} />

        <HookTitle text="It's 1 AM. You're in bed, wanting a different life." em="different" until={T_WATCH} y={545} />
        {frame < T_WATCH ? null : <Cap5 data={DATA} y={430} size={72} />}
        <Follow6 at={T_ANY + 2} text="FOLLOW IF THIS WAS YOUR SIGN" y={600} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Audio src={staticFile("bed/sign6.wav")} volume={1} /> : null}
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={T_WATCH - 2} src="pop.wav" volume={0.16} />
      {[T_QUIT, T_TRAVEL].map((f) => (
        <Sfx key={`w${f}`} at={f - 3} src="swish.wav" volume={0.16} />
      ))}
      <Sfx at={T_CAR} src="click.wav" volume={0.18} />
      <Sfx at={T_AND + 4} src="whoosh.wav" volume={0.12} />
      <Sfx at={T_WHY - 4} src="pop.wav" volume={0.16} />
      <Sfx at={T_HERE + 6} src="heartbeat.wav" volume={0.2} />
      <Sfx at={T_EVERY - 30} src="riser.wav" volume={0.14} />
      <Sfx at={T_EVERY - 2} src="sub.wav" volume={0.28} />
      {[T_BROKE, T_LOST, T_NOPLAN].map((f) => (
        <Sfx key={`b${f}`} at={f} src="click.wav" volume={0.22} />
      ))}
      <Sfx at={T_STOP} src="pop.wav" volume={0.16} />
      <Sfx at={T_START - 4} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_SO} src="sub.wav" volume={0.2} />
      <Sfx at={T_PHONE + 8} src="drop.wav" volume={0.2} />
      <Sfx at={T_SIGN - 4} src="sub.wav" volume={0.34} />
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.28} />
    </VideoShell>
  );
};

export const Sign6Video: React.FC = () => <Main />;
export const Sign6MusicVideo: React.FC = () => <Main music />;
export const SIGN6_DURATION = DATA.totalFrames;
