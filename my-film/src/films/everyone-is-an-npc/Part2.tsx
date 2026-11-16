import React from "react";
import { useCurrentFrame } from "remotion";
import { Character } from "../../characters/Character";
import { BO, DUMPLING, PIP } from "../../characters/cast";
import { Bubble, Flash, Sfx, SpeedLines } from "../../components/Overlays";
import { Scene } from "../../components/Scene";
import { ease, impact, jitter, lin, pop, talk } from "../../lib/anim";
import { BakeryCounter, BakeryWall } from "../../sets/Interiors";
import { Bakery, Bike, BreadStack, BrickWall, Loaf } from "../../sets/Props";
import { TownBG } from "../../sets/Town";
import { GlitchBars, W, phase } from "./kit";

const BAKERY_X = 700;
const DOOR_X = BAKERY_X + 575;

const Outside: React.FC<{ f: number; camX: number; children?: React.ReactNode }> = ({ f, camX, children }) => (
  <>
    <TownBG frame={f} camX={camX} />
    <W camX={camX}>
      <Bakery x={BAKERY_X} frame={f} />
      {children}
    </W>
  </>
);

const Inside: React.FC<{ f: number; dumpling: React.ReactNode; front?: React.ReactNode; loafOnCounter?: boolean }> = ({ f, dumpling, front, loafOnCounter = true }) => (
  <>
    <BakeryWall camX={0} frame={f} />
    {dumpling}
    <BakeryCounter camX={0} />
    {loafOnCounter ? (
      <>
        <Loaf x={720} y={722} />
        <Loaf x={840} y={722} rot={6} />
      </>
    ) : null}
    {front}
  </>
);

const Dumpling: React.FC<{ f: number; talkFrom?: number; talkTo?: number }> = ({ f, talkFrom = 0, talkTo = 0 }) => (
  <Character spec={DUMPLING} x={1150} y={810} scale={1.15} frame={f} facing={-1} pose={{ eyes: "happy", mouth: 1.1, mouthOpen: talk(f, talkFrom, talkTo), armL: 30, armR: 30 }} />
);

// 12 (120f): Bo walks to the bakery; background scrolls.
export const S12: React.FC = () => {
  const f = useCurrentFrame();
  const camX = ease(f, [0, 90], [-1100, 0], (t) => t);
  const bx = f < 90 ? camX + 640 : ease(f, [90, 120], [640, 900]);
  return (
    <Scene frame={f} world={<Outside f={f} camX={camX}><Character spec={BO} x={bx} y={965} scale={1.15} frame={f} pose={{ walk: phase(f), lookY: -4, mouth: 0.6 }} /></Outside>} />
  );
};

// 13 (150f): Mrs. Dumpling's welcome.
export const S13: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene
      frame={f}
      world={<Inside f={f} dumpling={<Dumpling f={f} talkFrom={6} talkTo={50} />} front={<Character spec={BO} x={420} y={1010} scale={1.2} frame={f} pose={{ lookX: 10, mouthOpen: talk(f, 80, 110) * 0.6, browY: 4 }} />} />}
      html={
        <>
          <Bubble frame={f} text="Welcome! Today's special: bread!" x={1120} y={480} from={4} to={72} dx={60} />
          <Bubble frame={f} text="What else do you have?" x={460} y={600} from={78} to={148} dx={40} />
        </>
      }
    />
  );
};

// 14 (90f): Same line, same pose. Brow twitch.
export const S14: React.FC = () => {
  const f = useCurrentFrame();
  const twitch = f > 52 ? jitter(f, "tw", 8) : 0;
  return (
    <Scene
      frame={f}
      zoom={1.25}
      center={[820, 640]}
      world={<Inside f={f} dumpling={<Dumpling f={f} talkFrom={4} talkTo={48} />} front={<Character spec={BO} x={420} y={1010} scale={1.2} frame={f} pose={{ lookX: 10, browTilt: -6 + twitch, browY: twitch, mouth: -0.4, eyes: "flat" }} />} />}
      html={<Bubble frame={f} text="Welcome! Today's special: bread!" x={1120} y={480} from={2} to={60} dx={60} />}
    />
  );
};

// 15 (120f): Sneaky reach for a loaf.
export const S15: React.FC = () => {
  const f = useCurrentFrame();
  const bx = ease(f, [0, 60], [420, 640]);
  const reach = ease(f, [60, 95], [6, 100]);
  const grabbed = f >= 100;
  return (
    <Scene
      frame={f}
      world={
        <Inside
          f={f}
          loafOnCounter={!grabbed}
          dumpling={<Dumpling f={f} />}
          front={
            <>
              {grabbed ? <Loaf x={840} y={722} rot={6} /> : null}
              <Character
                spec={BO}
                x={bx}
                y={1010}
                scale={1.2}
                frame={f}
                pose={{ walk: f < 60 ? phase(f, 0.18) : undefined, lean: 8, armR: grabbed ? ease(f, [100, 115], [100, 40]) : reach, lookX: Math.sin(f * 0.15) * 12, browTilt: -8, mouth: 0.5, mouthSkew: 6 }}
                holdR={grabbed ? <Loaf x={0} y={0} s={0.7} /> : undefined}
              />
            </>
          }
        />
      }
      html={<Bubble frame={f} text="What if I just... take one?" x={470} y={580} from={4} to={70} dx={40} />}
    />
  );
};

// 16 (90f): "Thank you, come again!" Bo is stunned.
export const S16: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene
      frame={f}
      zoom={1.2}
      center={[900, 620]}
      world={
        <Inside
          f={f}
          loafOnCounter={false}
          dumpling={<Dumpling f={f} talkFrom={6} talkTo={40} />}
          front={
            <>
              <Loaf x={840} y={722} rot={6} />
              <Character spec={BO} x={640} y={1010} scale={1.2} frame={f} pose={{ armR: 40, eyes: f > 30 ? "wide" : "open", browY: f > 30 ? 20 : 4, headSquash: f > 30 ? impact(f, 30, 0.15) : 1, mouthOpen: f > 30 ? 0.4 : 0, lookX: 8 }} holdR={<Loaf x={0} y={0} s={0.7} />} />
            </>
          }
        />
      }
      html={<Bubble frame={f} text="Thank you, come again!" x={1120} y={480} from={4} to={86} dx={60} />}
    />
  );
};

// 17 (30f): YOINK.
export const S17: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.min(7, 1 + Math.floor(f / 3));
  return (
    <Scene
      frame={f}
      zoom={1.7}
      center={[700, 620]}
      hits={[2]}
      shakeAmp={14}
      world={
        <Inside
          f={f}
          loafOnCounter={false}
          dumpling={<Dumpling f={f} />}
          front={
            <>
              <Character spec={BO} x={680} y={1010} scale={1.2} frame={f} pose={{ armR: 165, armL: 165, squash: impact(f, 2, 0.2), eyes: "happy", mouth: 1.2, mouthW: 1.3 }} />
              <g transform="translate(680,640)">
                <BreadStack n={n} wobble={Math.sin(f * 0.6) * 0.6} />
              </g>
            </>
          }
        />
      }
    >
      <SpeedLines frame={f} from={0} to={14} cx={700} cy={500} />
      <Sfx frame={f} text="YOINK" x={1200} y={300} at={2} dur={28} rot={-6} />
    </Scene>
  );
};

// 18 (120f): Wobbling out with a bread tower.
export const S18: React.FC = () => {
  const f = useCurrentFrame();
  const camX = 300;
  const bx = ease(f, [0, 110], [DOOR_X, DOOR_X + 420], (t) => t);
  const wob = Math.sin(f * 0.22) * 1.2;
  return (
    <Scene
      frame={f}
      world={
        <Outside f={f} camX={camX}>
          <Character spec={BO} x={bx} y={965} scale={1.1} frame={f} pose={{ walk: phase(f, 0.25), armL: 165, armR: 165, lean: wob * 4, browTilt: 10, mouth: 0.2, lookY: -6 }} />
          <g transform={`translate(${bx + wob * 10},${965 - 1.1 * 330}) rotate(${wob * 3})`}>
            <BreadStack n={8} wobble={wob} />
          </g>
        </Outside>
      }
      html={<Bubble frame={f} text="Thank you, come again!" x={DOOR_X - camX - 20} y={650} from={30} to={110} dx={-120} size={40} />}
    />
  );
};

/** Pip riding into the wall on loop. Returns x, crash state. */
const WALL_X = 1350;
const pipState = (t: number, startX = 420, hitAt = 40) => {
  if (t < hitAt) return { x: lin(t, [0, hitAt], [startX, WALL_X - 80]), down: 0, t: -1 };
  return { x: WALL_X - 80 - ease(t, [hitAt, hitAt + 12], [0, 60]), down: ease(t, [hitAt, hitAt + 10], [0, 1]), t: t - hitAt };
};

const PipBike: React.FC<{ f: number; x: number; down: number; scale?: number; glitch?: number; pose?: object }> = ({ f, x, down, scale = 1.1, glitch = 0, pose = {} }) => (
  <g transform={`translate(${x},965) rotate(${-down * 70} -40 0) scale(${scale})`}>
    <Bike spin={f * (down ? 0.05 : 0.5)} />
    <Character spec={PIP} x={-10} y={-62} scale={0.95} frame={f} shadow={false} pose={{ legL: -40, legR: -60, armR: 60, armL: 50, mouth: 1, eyes: down > 0.5 ? "closed" : "open", glitch, lean: 6, ...pose }} />
  </g>
);

// 19 (150f): Pip rides into a wall, resets, rides again.
export const S19: React.FC = () => {
  const f = useCurrentFrame();
  const t = f < 90 ? f : f - 90;
  const s = pipState(t);
  const reset = f >= 86 && f < 94;
  return (
    <Scene
      frame={f}
      hits={[40, 130]}
      shakeAmp={14}
      world={
        <>
          <TownBG frame={f} camX={2400} />
          <BrickWall x={WALL_X} base={975} />
          <PipBike f={f} x={reset ? 420 : s.x} down={reset ? 0 : s.down} glitch={reset ? 1 : 0} />
        </>
      }
    >
      <GlitchBars frame={f} from={86} to={94} />
      <Sfx frame={f} text="CRASH" x={1300} y={330} at={40} />
      <Sfx frame={f} text="CRASH" x={1250} y={300} at={130} rot={7} />
    </Scene>
  );
};

// 20 (30f): close-up on the crash.
export const S20: React.FC = () => {
  const f = useCurrentFrame();
  const s = pipState(f + 34);
  return (
    <Scene
      frame={f}
      zoom={2.1}
      center={[1250, 780]}
      hits={[6]}
      world={
        <>
          <TownBG frame={f} camX={2400} />
          <BrickWall x={WALL_X} base={975} />
          <PipBike f={f} x={s.x} down={s.down} />
        </>
      }
    >
      <SpeedLines frame={f} from={6} to={18} cx={960} cy={540} />
      <Flash frame={f} at={6} dur={2} />
      <Sfx frame={f} text="CRASH" x={960} y={260} at={6} size={200} />
    </Scene>
  );
};

// 21 (120f): Bo crouches by Pip.
export const S21: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene
      frame={f}
      zoom={1.35}
      center={[620, 760]}
      world={
        <>
          <TownBG frame={f} camX={2400} />
          <BrickWall x={WALL_X} base={975} />
          <PipBike f={f} x={720} down={0} pose={{ mouthOpen: talk(f, 64, 90), lookX: -10 }} />
          <Character spec={BO} x={460} y={985} scale={1.1} frame={f} pose={{ squash: 0.82, legL: 25, legR: -25, browTilt: 10, lookX: 10, mouth: -0.3, mouthOpen: talk(f, 6, 40) * 0.5 }} />
        </>
      }
      html={
        <>
          <Bubble frame={f} text="Doesn't that hurt?" x={470} y={560} from={4} to={58} dx={-30} />
          <Bubble frame={f} text="Wanna race?" x={720} y={680} from={62} to={118} dx={60} />
        </>
      }
    />
  );
};

// 22 (30f): Crash again.
export const S22: React.FC = () => {
  const f = useCurrentFrame();
  const s = pipState(f, 760, 12);
  return (
    <Scene
      frame={f}
      hits={[12]}
      world={
        <>
          <TownBG frame={f} camX={2400} />
          <BrickWall x={WALL_X} base={975} />
          <PipBike f={f} x={s.x} down={s.down} />
          <Character spec={BO} x={460} y={985} scale={1.1} frame={f} pose={{ squash: 0.82, legL: 25, legR: -25, browY: f > 12 ? 18 : 4, eyes: f > 12 ? "closed" : "open", mouth: -0.6, lookX: 10 }} />
        </>
      }
    >
      <Flash frame={f} at={12} dur={2} />
      <Sfx frame={f} text="CRASH" x={1250} y={320} at={12} dur={18} />
    </Scene>
  );
};

/** Bo sitting on the curb. */
const Sitting: React.FC<{ f: number; x: number; scale: number; pose?: object; chew?: boolean }> = ({ f, x, scale, pose = {}, chew = false }) => {
  const bite = chew ? (Math.sin(f * 0.08) > 0.6 ? 1 : 0) : 0;
  return (
    <Character
      spec={BO}
      x={x}
      y={1040 - 38 * scale}
      scale={scale}
      frame={f}
      shadow={false}
      pose={{ legL: -80, legR: -75, armR: chew ? 40 + bite * 70 : 20, mouthOpen: chew && bite ? 0.25 + 0.2 * Math.abs(Math.sin(f * 0.8)) : 0, ...pose }}
      holdR={chew ? <Loaf x={0} y={0} s={0.6} /> : undefined}
    />
  );
};

// 23 (150f): Bo on the curb, thinking. Slow push-in.
export const S23: React.FC = () => {
  const f = useCurrentFrame();
  const t = f % 75;
  const s = pipState(t, 900, 40);
  return (
    <Scene
      frame={f}
      zoom={ease(f, [0, 150], [1, 1.2], (x) => x)}
      center={[700, 700]}
      world={
        <>
          <TownBG frame={f} camX={2400} />
          <BrickWall x={WALL_X} base={975} />
          <PipBike f={f} x={s.x} down={s.down} scale={0.9} />
          <Sitting f={f} x={640} scale={1.3} chew pose={{ browTilt: 8, lookX: -4, lookY: -4, mouth: -0.2 }} />
        </>
      }
      html={<Bubble frame={f} text="So they repeat. Forever. Except me." x={640} y={560} from={30} to={146} dx={40} />}
    />
  );
};

// 24 (90f): the grin.
export const S24: React.FC = () => {
  const f = useCurrentFrame();
  const g = ease(f, [10, 40], [-0.2, 1.3]);
  const up = pop(f, 10, 7, 220);
  return (
    <Scene
      frame={f}
      zoom={1.05}
      world={
        <>
          <TownBG frame={f} camX={2200} />
          <Sitting f={f} x={960} scale={3.2} pose={{ eyes: f > 10 && f < 30 ? "wide" : "open", browY: up * 22, browTilt: -10 * up, mouth: g, mouthW: 1 + up * 0.5, mouthSkew: 4, headSquash: f > 10 ? impact(f, 10, -0.12) : 1 }} />
        </>
      }
      html={<Bubble frame={f} text="Wait... I can do ANYTHING." x={1200} y={230} from={24} to={88} dx={60} size={56} shout />}
    />
  );
};
