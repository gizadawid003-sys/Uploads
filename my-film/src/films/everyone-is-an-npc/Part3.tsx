import React from "react";
import { useCurrentFrame } from "remotion";
import { Character } from "../../characters/Character";
import { BO, DUMPLING, GUS, PELL, PIP, TOWNIE_A, TOWNIE_B } from "../../characters/cast";
import { Bubble, Flash, Sfx, SpeedLines } from "../../components/Overlays";
import { Scene } from "../../components/Scene";
import { ease, impact, lin, pop, talk } from "../../lib/anim";
import { Rooftop } from "../../sets/Interiors";
import { Bike, ClockTower, Fountain, SwingSet } from "../../sets/Props";
import { TownBG, Tree } from "../../sets/Town";
import { P } from "../../style/palettes";
import { FreezeTint, GlitchBars, W, phase, wave } from "./kit";
import { GUS_X, LAMP_X, Street } from "./Part1";

const FOUNTAIN_X = 1250;

const Park: React.FC<{ f: number; camX?: number; dusk?: number; children?: React.ReactNode }> = ({ f, camX = 0, dusk = 0, children }) => (
  <>
    <TownBG frame={f} camX={camX} ground="park" density={0.6} dusk={dusk} />
    <W camX={camX}>
      <Tree x={250} base={880} s={1.1} />
      <Tree x={1780} base={870} s={1.2} />
      <Fountain x={FOUNTAIN_X} base={930} />
      {children}
    </W>
  </>
);

const Stars: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const a = f * 0.15 + (i * Math.PI * 2) / 3;
      const sx = x + Math.cos(a) * 90;
      const sy = y + Math.sin(a) * 26;
      return <polygon key={i} transform={`translate(${sx},${sy}) scale(1.4)`} points="0,-14 4,-4 14,-4 6,3 9,14 0,7 -9,14 -6,3 -14,-4 -4,-4" fill={P.accent2} stroke={P.ink} strokeWidth={3} strokeLinejoin="round" />;
    })}
  </g>
);

// 25 (120f): Bo struts into the park in sunglasses.
export const S25: React.FC = () => {
  const f = useCurrentFrame();
  const bx = ease(f, [0, 70], [150, 720], (t) => t);
  const strut = f < 70;
  return (
    <Scene
      frame={f}
      world={
        <Park f={f}>
          <Character spec={BO} x={bx} y={975} scale={1.2} frame={f} pose={{ walk: strut ? phase(f, 0.22) : undefined, lean: -6, sunglasses: true, mouth: 0.9, mouthSkew: 8, armL: strut ? 20 : 150, armR: strut ? 20 : 30, browY: 6 }} />
        </Park>
      }
      html={<Bubble frame={f} text="Main character. Coming through." x={740} y={600} from={50} to={118} dx={40} />}
    />
  );
};

// 26 (30f): cannonball into frozen water. BONK.
export const S26: React.FC = () => {
  const f = useCurrentFrame();
  const hit = 13;
  let x: number;
  let y: number;
  let rot = 0;
  if (f < hit) {
    const t = f / hit;
    x = lin(t, [0, 1], [760, FOUNTAIN_X - 60]);
    y = 975 - Math.sin(t * Math.PI * 0.62) * 560;
    rot = t * 200;
  } else {
    const t = (f - hit) / 17;
    x = lin(t, [0, 1], [FOUNTAIN_X - 60, 520]);
    y = lin(t, [0, 1], [470, 975]) - Math.sin(t * Math.PI) * 160;
    rot = 200 + t * 300;
  }
  return (
    <Scene
      frame={f}
      hits={[hit]}
      world={
        <Park f={f}>
          <Character
            spec={BO}
            x={x}
            y={y}
            scale={1.2}
            rot={rot}
            frame={f}
            shadow={false}
            pose={{ squash: f >= hit ? impact(f, hit, 0.4) : 1.12, armL: 160, armR: 160, legL: -60, legR: -60, eyes: f >= hit ? "closed" : "wide", mouthOpen: 0.6, sunglasses: f < hit }}
          />
        </Park>
      }
    >
      <SpeedLines frame={f} from={hit} to={hit + 10} cx={FOUNTAIN_X - 60} cy={480} />
      <Flash frame={f} at={hit} dur={2} />
      <Sfx frame={f} text="BONK" x={1250} y={250} at={hit} size={200} dur={17} />
    </Scene>
  );
};

// 27 (90f): dazed on the grass.
export const S27: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene
      frame={f}
      zoom={1.4}
      center={[620, 860]}
      world={
        <Park f={f}>
          <Character spec={BO} x={520} y={960} scale={1.2} rot={-90} frame={f} shadow={false} pose={{ eyes: f < 40 ? "closed" : "flat", mouth: -0.4, mouthOpen: talk(f, 24, 70) * 0.4, browTilt: 6, armL: 40, armR: 30 }} />
          <Stars x={250} y={900} f={f} />
          <rect x={300} y={1000} width={500} height={20} rx={10} fill="#000" opacity={0.08} />
        </Park>
      }
      html={<Bubble frame={f} text="Okay. Water's solid. Noted." x={360} y={770} from={20} to={88} dx={80} />}
    />
  );
};

// 28 (30f): sprint, scrolling background.
export const S28: React.FC = () => {
  const f = useCurrentFrame();
  const camX = 3000 + f * 60;
  return (
    <Scene frame={f} world={<><TownBG frame={f} camX={camX} /><Character spec={BO} x={900} y={975} scale={1.25} frame={f} pose={{ walk: f * 0.9, lean: 14, mouth: 1, eyes: "wide", browY: 6 }} /></>}>
      <SpeedLines frame={f} from={0} to={30} mode="horizontal" />
      <Sfx frame={f} text="ZOOM" x={1450} y={300} at={2} dur={26} rot={-4} />
    </Scene>
  );
};

/** Tiny townsfolk walking loops on the street below the rooftop. */
const Below: React.FC<{ f: number; freeze?: boolean }> = ({ f, freeze }) => {
  const people = [GUS, PELL, TOWNIE_A, TOWNIE_B, PIP];
  return (
    <>
      {people.map((spec, i) => {
        const dir = i % 2 ? 1 : -1;
        const span = 1700;
        const x = ((((freeze ? 0 : f) * 2.2 * dir + i * 380) % span) + span) % span + 110;
        return <Character key={i} spec={spec} x={x} y={660} scale={0.24} facing={dir as 1 | -1} frame={f} pose={{ walk: phase(f, 0.3), armR: spec === GUS ? wave(f) : undefined }} />;
      })}
    </>
  );
};

// 29 (120f): King of Maplewick.
export const S29: React.FC = () => {
  const f = useCurrentFrame();
  const up = pop(f, 6, 8, 200);
  return (
    <Scene
      frame={f}
      world={
        <>
          <Rooftop frame={f} camX={0} />
          <Below f={f} />
          <Character spec={BO} x={1000} y={735} scale={1.2} frame={f} pose={{ armL: 10 + up * 160, armR: 10 + up * 160, squash: 1 + up * 0.06, mouth: 1.2, mouthOpen: talk(f, 10, 100) + 0.3, browY: 16, eyes: "wide", sunglasses: true }} />
        </>
      }
      html={<Bubble frame={f} text="I AM THE KING OF MAPLEWICK!" x={1040} y={330} from={8} to={116} dx={-60} size={58} maxW={760} shout />}
    />
  );
};

// 30 (90f): "Nice weather today!" from below. Bo deflates.
export const S30: React.FC = () => {
  const f = useCurrentFrame();
  const deflate = ease(f, [50, 70], [0, 1]);
  return (
    <Scene
      frame={f}
      zoom={1.15}
      center={[900, 650]}
      world={
        <>
          <Rooftop frame={f} camX={0} />
          <Character spec={GUS} x={560} y={662} scale={0.3} frame={f} pose={{ armR: wave(f), mouth: 1, mouthOpen: talk(f, 6, 40) }} />
          <Character
            spec={BO}
            x={1000}
            y={735}
            scale={1.2}
            frame={f}
            pose={{ armL: 170 - deflate * 165, armR: 170 - deflate * 165, headSquash: 1 - deflate * 0.18, squash: 1 - deflate * 0.08, browTilt: deflate * 14, browY: 12 - deflate * 12, mouth: 1.2 - deflate * 1.8, sunglasses: f < 60, eyes: f < 60 ? "open" : "flat", lookX: -10, lookY: 6 }}
          />
        </>
      }
      html={<Bubble frame={f} text="Nice weather today!" x={560} y={560} from={4} to={56} dx={40} size={40} />}
    />
  );
};

// 31 (150f): alone on the swing. Slow push-in.
export const S31: React.FC = () => {
  const f = useCurrentFrame();
  const a = Math.sin(f * 0.05) * 7;
  return (
    <Scene
      frame={f}
      zoom={ease(f, [0, 150], [1, 1.22], (t) => t)}
      center={[960, 600]}
      world={
        <Park f={f} camX={-200} dusk={1}>
          <SwingSet x={1160} base={940} angle={a}>
            <Character spec={BO} x={0} y={52} scale={1.05} frame={f} shadow={false} pose={{ legL: -70, legR: -65, armL: 160, armR: 160, browTilt: 16, browY: 2, mouth: -0.7, lookY: 6, eyes: "open" }} />
          </SwingSet>
        </Park>
      }
      html={<Bubble frame={f} text="...Being the only real one is lonely." x={980} y={390} from={30} to={146} dx={60} />}
    />
  );
};

// 32 (120f): the clock tower's hands whip to 12. DONG.
export const S32: React.FC = () => {
  const f = useCurrentFrame();
  const spin = ease(f, [15, 60], [0, 1], (t) => t * t);
  const minute = 270 + spin * (360 * 6 - 270);
  const hour = 300 + spin * (360 - 300);
  return (
    <Scene
      frame={f}
      zoom={ease(f, [0, 120], [1, 1.25], (t) => t)}
      center={[960, 330]}
      hits={[62]}
      shakeAmp={14}
      world={
        <>
          <TownBG frame={f} camX={5000} ground="cobble" />
          <ClockTower x={960} base={900} s={0.75} hour={hour} minute={minute} />
        </>
      }
    >
      <Sfx frame={f} text="DONG" x={1380} y={250} at={62} dur={40} rot={8} size={170} />
    </Scene>
  );
};

/** The frozen street used in shots 33-36. NPC frame is fixed when frozen. */
const FROZEN = 37;
const PIP_X = 1640 + 600;
const FrozenStreet: React.FC<{ f: number; frozen: boolean; look?: number; bo: React.ReactNode; talking?: number }> = ({ f, frozen, look = 0, bo, talking = 0 }) => {
  const nf = frozen ? FROZEN : f;
  const camX = 600;
  const birds = [
    [700, 220],
    [780, 260],
    [1400, 180],
  ];
  return (
    <>
      <Street
        f={nf}
        camX={camX}
        door={1}
        gus={<Character spec={GUS} x={GUS_X} y={905} scale={1.1} frame={nf} facing={-1} pose={{ armR: wave(nf), mouth: 1, lookX: look * -14, headTilt: look * -4, mouthOpen: talk(f, 0, talking) }} />}
        front={
          <>
            <Character spec={PELL} x={LAMP_X - 160 + (frozen ? 0 : (f % 60) * 2)} y={955} scale={1.1} frame={nf} facing={look ? -1 : 1} pose={{ walk: frozen ? 1.2 : phase(f, 0.28), mouth: 0.6, lookX: look * 14, mouthOpen: talk(f, 3, talking) }} />
            <Character spec={DUMPLING} x={camX + 1080} y={975} scale={1.0} frame={nf} facing={-1} pose={{ eyes: "happy", mouth: 1.1, armL: 30, armR: 30, lookX: look * 16, headTilt: look * 5, mouthOpen: talk(f, 6, talking) }} />
            <g transform={`translate(${PIP_X},${frozen ? 900 : 965}) rotate(${frozen ? -25 : 0})`}>
              <Bike spin={nf * 0.5} />
              <Character spec={PIP} x={-10} y={-62} scale={0.95} frame={nf} shadow={false} pose={{ legL: -40, legR: -60, armR: 60, armL: 50, mouth: 1, lookX: look * -16, mouthOpen: talk(f, 9, talking) }} />
            </g>
            {bo}
          </>
        }
      />
      {birds.map(([bx, by], i) => {
        const flap = frozen ? 0.6 : Math.sin(f * 0.6 + i);
        const x = frozen ? bx : bx + f * 3;
        return <path key={i} d={`M ${x - 26} ${by - 10 * flap} Q ${x - 12} ${by - 14} ${x} ${by} Q ${x + 12} ${by - 14} ${x + 26} ${by - 10 * flap}`} stroke={P.ink} strokeWidth={6} fill="none" strokeLinecap="round" />;
      })}
    </>
  );
};

// 33 (30f): white flash into the frozen town.
export const S33: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene frame={f} world={<FrozenStreet f={f} frozen bo={<Character spec={BO} x={600 + 760} y={1010} scale={1.15} frame={f} pose={{ eyes: "wide", browY: 18 }} />} />}>
      <Flash frame={f} at={0} dur={6} />
    </Scene>
  );
};

// 34 (120f): Everything is frozen. Only Bo moves.
export const S34: React.FC = () => {
  const f = useCurrentFrame();
  const bx = ease(f, [10, 70], [600 + 640, 600 + 820]);
  return (
    <Scene
      frame={f}
      world={<FrozenStreet f={f} frozen bo={<Character spec={BO} x={bx} y={1010} scale={1.15} frame={f} pose={{ walk: f > 10 && f < 70 ? phase(f, 0.2) : undefined, lookX: Math.sin(f * 0.07) * 14, browTilt: 12, browY: 6, mouth: -0.4, mouthOpen: talk(f, 24, 70) * 0.5 }} />} />}
      html={<Bubble frame={f} text="Uh... guys?" x={bx - 600} y={640} from={22} to={110} dx={-40} />}
    />
  );
};

// 35 (90f): REVEAL. Every head turns to Bo. Punch zoom + freeze frame. GULP.
export const S35: React.FC = () => {
  const f = useCurrentFrame();
  const look = f < 12 ? 0 : 1;
  const z = f < 22 ? 1 : ease(f, [22, 29], [1, 1.9]);
  const frozenHold = f >= 29 && f < 52;
  return (
    <Scene
      frame={f}
      zoom={z}
      center={[820, 640]}
      desat={frozenHold ? 0.35 : 0}
      hits={[12]}
      shakeAmp={8}
      world={
        <FrozenStreet
          f={f}
          frozen
          look={look}
          bo={<Character spec={BO} x={600 + 820} y={1010} scale={1.15} frame={frozenHold ? 29 : f} pose={{ eyes: f >= 12 ? "wide" : "open", browY: f >= 12 ? 22 : 6, browTilt: 14, headSquash: f >= 12 ? impact(f, 12, 0.15) : 1, mouth: -0.8, mouthW: 0.6, squash: f >= 52 ? impact(f, 52, 0.1) : 1 }} />}
        />
      }
    >
      <FreezeTint on={frozenHold} />
      <Flash frame={f} at={29} dur={1} />
      <Sfx frame={f} text="GULP" x={1240} y={300} at={52} dur={30} rot={6} color="#7FD3FF" />
    </Scene>
  );
};

// 36 (150f): "Nice weather today!" in unison, then it all snaps back. "NOPE."
export const S36: React.FC = () => {
  const f = useCurrentFrame();
  const unfrozen = f >= 76;
  const run = f >= 112;
  const bx = run ? 600 + 820 - (f - 112) * 34 : 600 + 820;
  const bubbles: [number, number, number][] = [
    [480, 560, 4],
    [1080, 600, 9],
    [1290, 500, 14],
    [1640, 640, 19],
  ];
  return (
    <Scene
      frame={f}
      world={
        <FrozenStreet
          f={f}
          frozen={!unfrozen}
          look={unfrozen ? 0 : 1}
          talking={unfrozen ? 0 : 60}
          bo={<Character spec={BO} x={bx} y={1010} scale={1.15} frame={f} facing={run ? -1 : 1} pose={{ walk: run ? f * 0.8 : undefined, lean: run ? 12 : 0, eyes: "wide", browY: 20, browTilt: 12, mouth: -0.8, mouthOpen: talk(f, 86, 108) * 0.8 }} />}
        />
      }
      html={
        <>
          {bubbles.map(([x, y, from], i) => (
            <Bubble key={i} frame={f} text="Nice weather today!" x={x} y={y} from={from} to={74} dx={i % 2 ? -40 : 40} size={38} />
          ))}
          <Bubble frame={f} text="NOPE." x={bx - 600} y={640} from={84} to={124} dx={-30} size={64} shout />
        </>
      }
    >
      <GlitchBars frame={f} from={72} to={80} />
      <Flash frame={f} at={76} dur={1} />
      <SpeedLines frame={f} from={112} to={150} mode="horizontal" />
    </Scene>
  );
};
