import React from "react";
import { useCurrentFrame } from "remotion";
import { Character } from "../../characters/Character";
import { BO, GUS, PELL } from "../../characters/cast";
import { Bubble, Flash, Sfx, SpeedLines } from "../../components/Overlays";
import { Scene } from "../../components/Scene";
import { ease, impact, lin, pop, talk } from "../../lib/anim";
import { BoHouse, Fence, FishMailbox, Lamppost } from "../../sets/Props";
import { TownBG } from "../../sets/Town";
import { GlitchBars, W, phase, wave } from "./kit";

export const GUS_X = 1080;
export const LAMP_X = 2050;

/** Bo's street: house, Gus behind the fence, lamppost, fish mailbox. */
export const Street: React.FC<{
  f: number;
  camX?: number;
  door?: number;
  gus?: React.ReactNode;
  front?: React.ReactNode;
  lampWobble?: number;
  dusk?: number;
}> = ({ f, camX = 0, door = 0, gus, front, lampWobble = 0, dusk = 0 }) => (
  <>
    <TownBG frame={f} camX={camX} dusk={dusk} />
    <W camX={camX}>
      <BoHouse x={-120} doorOpen={door} />
      {gus}
      <Fence x={820} w={660} base={905} />
      <FishMailbox x={640} base={935} />
      <Lamppost x={LAMP_X} base={935} wobble={lampWobble} />
      {front}
    </W>
  </>
);

/** Gus behind the fence, on loop. */
export const GusLoop: React.FC<{ f: number; x?: number; talkFrom?: number; talkTo?: number; armR?: number; glitch?: number; scale?: number; y?: number }> = ({
  f,
  x = GUS_X,
  talkFrom = 0,
  talkTo = 40,
  armR,
  glitch = 0,
  scale = 1.1,
  y = 905,
}) => <Character spec={GUS} x={x} y={y} scale={scale} frame={f} facing={-1} pose={{ armR: armR ?? wave(f), mouth: 1, mouthOpen: talk(f, talkFrom, talkTo), glitch, browY: 4 }} />;

// 1 (90f): Bo steps out, Gus waves. HOOK starts.
export const S01: React.FC = () => {
  const f = useCurrentFrame();
  const door = ease(f, [0, 8], [0, 1]);
  const bx = ease(f, [6, 38], [275, 470]);
  const by = ease(f, [6, 38], [880, 965]);
  const walking = f > 6 && f < 38;
  const stretch = f > 44 ? ease(f, [44, 60, 80, 90], [0, 1, 1, 0.3]) : 0;
  return (
    <Scene
      frame={f}
      world={
        <Street
          f={f}
          door={door}
          gus={<GusLoop f={f} talkFrom={30} talkTo={70} />}
          front={
            <Character
              spec={BO}
              x={bx}
              y={by}
              scale={1.1}
              frame={f}
              pose={{
                walk: walking ? phase(f) : undefined,
                armL: 6 + stretch * 160,
                armR: 6 + stretch * 160,
                squash: 1 + stretch * 0.08,
                eyes: stretch > 0.5 ? "closed" : "auto",
                mouth: 0.8,
                mouthOpen: stretch > 0.5 ? 0.5 : 0,
              }}
            />
          }
        />
      }
      html={<Bubble frame={f} text="Nice weather today!" x={GUS_X - 30} y={560} from={28} to={90} dx={60} />}
    />
  );
};

// 2 & 6 (30f): Gus glitches and snaps back to his start pose.
export const GusGlitch: React.FC<{ close?: boolean }> = ({ close = true }) => {
  const f = useCurrentFrame();
  const g = f < 16 ? 1 : 0;
  const arm = f < 16 ? wave(f * 3) : 6;
  return (
    <Scene
      frame={f}
      zoom={close ? 2.3 : 1.4}
      center={close ? [GUS_X, 640] : [820, 720]}
      world={<Street f={f} gus={<GusLoop f={f} armR={arm} glitch={g} talkTo={0} />} front={close ? null : <Character spec={BO} x={470} y={965} scale={1.1} frame={f} pose={{ browY: 14, lookX: 8 }} />} />}
    >
      <GlitchBars frame={f} from={0} to={16} />
      <Sfx frame={f} text="BZZT" x={close ? 1300 : 1350} y={300} at={1} dur={24} rot={-10} color="#4CC9F0" />
      <Flash frame={f} at={15} dur={1} />
    </Scene>
  );
};
export const S02: React.FC = () => <GusGlitch close />;

// 3 (60f): exact same wave again.
export const S03: React.FC = () => {
  const f = useCurrentFrame();
  const brow = ease(f, [30, 40], [0, 10]);
  return (
    <Scene
      frame={f}
      world={<Street f={f} door={1} gus={<GusLoop f={f} talkFrom={4} talkTo={40} />} front={<Character spec={BO} x={470} y={965} scale={1.1} frame={f} pose={{ lookX: 8, browY: brow, mouth: 0.2 }} />} />}
      html={<Bubble frame={f} text="Nice weather today!" x={GUS_X - 30} y={560} from={2} to={60} dx={60} />}
    />
  );
};

// 4 (120f): close-up on Bo. Eyebrows shoot up.
export const S04: React.FC = () => {
  const f = useCurrentFrame();
  const up = pop(f, 10, 7, 260);
  const hs = f < 10 ? 1 : 1 - 0.18 * Math.exp(-(f - 10) / 5) * Math.cos((f - 10) * 0.8);
  return (
    <Scene
      frame={f}
      zoom={ease(f, [0, 120], [1, 1.06])}
      world={
        <>
          <TownBG frame={f} camX={-150} />
          <W camX={-150}>
            <BoHouse x={-120} doorOpen={1} />
          </W>
          <Character spec={BO} x={960} y={1430} scale={3.4} frame={f} pose={{ browY: up * 26, headSquash: hs, eyes: f > 10 && f < 40 ? "wide" : "auto", lookX: 10, mouth: -0.2, mouthOpen: talk(f, 40, 80) * 0.7 }} />
        </>
      }
      html={<Bubble frame={f} text="...You just said that." x={1120} y={260} from={36} to={116} dx={140} size={54} />}
    />
  );
};

// 5 (90f): Gus says it a third time. Bo's slow flat blink.
export const S05: React.FC = () => {
  const f = useCurrentFrame();
  const eyes = f < 32 ? "open" : f < 56 ? "flat" : f < 66 ? "closed" : "flat";
  return (
    <Scene
      frame={f}
      zoom={1.3}
      center={[860, 700]}
      world={<Street f={f} door={1} gus={<GusLoop f={f} talkFrom={4} talkTo={40} />} front={<Character spec={BO} x={640} y={965} scale={1.1} frame={f} pose={{ lookX: 8, eyes, mouth: -0.1, browTilt: -4 }} />} />}
      html={<Bubble frame={f} text="Nice weather today!" x={GUS_X - 30} y={560} from={2} to={56} dx={60} />}
    />
  );
};

export const S06: React.FC = () => <GusGlitch close={false} />;

// 7 (150f): Bo walks over and waves a mitten in Gus's face.
export const S07: React.FC = () => {
  const f = useCurrentFrame();
  const camX = 300;
  const bx = ease(f, [0, 50], [700, 960]);
  const walking = f < 50;
  const waving = f > 56;
  return (
    <Scene
      frame={f}
      world={
        <Street
          f={f}
          camX={camX}
          door={1}
          gus={<GusLoop f={f} armR={20} talkTo={0} />}
          front={
            <Character
              spec={BO}
              x={bx}
              y={965}
              scale={1.1}
              frame={f}
              pose={{
                walk: walking ? phase(f) : undefined,
                armR: waving ? 150 + Math.sin(f * 0.9) * 22 : undefined,
                lookX: 10,
                browY: waving ? 12 : 4,
                browTilt: 6,
                mouthOpen: talk(f, 62, 120) * 0.6,
              }}
            />
          }
        />
      }
      html={<Bubble frame={f} text="Hello? Gus? Blink twice?" x={960 - camX} y={590} from={60} to={146} dx={-60} />}
    />
  );
};

// 8 (90f): Gus doesn't blink. Facepalm. SLAP.
export const S08: React.FC = () => {
  const f = useCurrentFrame();
  const camX = 300;
  const palm = f >= 56;
  return (
    <Scene
      frame={f}
      zoom={1.45}
      center={[GUS_X - camX - 60, 700]}
      hits={[56]}
      shakeAmp={10}
      world={
        <Street
          f={f}
          camX={camX}
          door={1}
          gus={<GusLoop f={f} talkFrom={4} talkTo={40} armR={wave(f)} />}
          front={<Character spec={BO} x={960} y={965} scale={1.1} frame={f} pose={{ armR: palm ? 168 : 10, palm, squash: impact(f, 56, 0.12), lookX: 10, mouth: -0.5, browTilt: -6 }} />}
        />
      }
      html={<Bubble frame={f} text="Nice weather today!" x={GUS_X - camX - 40} y={560} from={2} to={52} dx={80} size={40} />}
    >
      <Sfx frame={f} text="SLAP" x={720} y={330} at={56} dur={24} rot={8} size={130} />
    </Scene>
  );
};

/** Mr. Pell's lamppost loop: walk in, BONK at `hit`, stagger back. */
const pellX = (f: number, hit: number) => {
  const t = f - hit;
  if (t < 0) return LAMP_X - 80 + t * 7;
  return LAMP_X - 80 - ease(t, [0, 12], [0, 70]);
};

// 9 (120f): Mr. Pell walks into the lamppost. Twice.
export const S09: React.FC = () => {
  const f = useCurrentFrame();
  const camX = 1250;
  const loopF = f < 60 ? f : f - 60;
  const hit = 30;
  const t = loopF - hit;
  const x = pellX(loopF, hit);
  const walking = t < 0;
  const wob = t >= 0 ? 6 * Math.exp(-t / 6) * Math.sin(t * 1.2) : 0;
  return (
    <Scene
      frame={f}
      hits={[30, 90]}
      shakeAmp={12}
      world={
        <>
          <Street
            f={f}
            camX={camX}
            door={1}
            lampWobble={wob}
            front={<Character spec={PELL} x={x} y={965} scale={1.1} frame={f} pose={{ walk: walking ? phase(f, 0.28) : undefined, squash: impact(loopF, hit, 0.25), eyes: t >= 0 && t < 20 ? "closed" : "open", headTilt: t >= 0 && t < 18 ? -10 : 0, mouth: 0.6 }} />}
          />
          <FishMailbox x={1680} base={1180} s={1.7} />
        </>
      }
    >
      <Sfx frame={f} text="BONK" x={900} y={320} at={30} />
      <Sfx frame={f} text="BONK" x={1000} y={300} at={90} rot={6} />
    </Scene>
  );
};

// 10 (30f): close-up on the lamppost hit.
export const S10: React.FC = () => {
  const f = useCurrentFrame();
  const hit = 8;
  const x = f < hit ? lin(f, [0, hit], [640, 880]) : 880 - ease(f, [hit, hit + 14], [0, 60]);
  return (
    <Scene
      frame={f}
      zoom={2.4}
      center={[1000, 560]}
      hits={[hit]}
      world={
        <>
          <TownBG frame={f} camX={1250} />
          <Lamppost x={1080} base={935} />
          <Character spec={PELL} x={x} y={965} scale={1.1} frame={f} pose={{ walk: f < hit ? phase(f, 0.3) : undefined, headSquash: f >= hit ? impact(f, hit, 0.3) : 1, eyes: f >= hit ? "closed" : "open", mouth: f >= hit ? -0.6 : 0.6, headTilt: f >= hit ? -12 : 0 }} />
        </>
      }
    >
      <SpeedLines frame={f} from={hit} to={hit + 12} cx={1080} cy={520} />
      <Flash frame={f} at={hit} dur={2} />
      <Sfx frame={f} text="BONK" x={1250} y={260} at={hit} size={190} />
    </Scene>
  );
};

// 11 (120f): slow push-in on Bo. "Okay. Something is VERY wrong."
export const S11: React.FC = () => {
  const f = useCurrentFrame();
  const camX = 650;
  const loopF = f % 60;
  return (
    <Scene
      frame={f}
      zoom={ease(f, [0, 120], [1.0, 1.18], (t) => t)}
      focusX={760}
      focusY={600}
      world={
        <Street
          f={f}
          camX={camX}
          door={1}
          lampWobble={loopF >= 30 ? 6 * Math.exp(-(loopF - 30) / 6) * Math.sin((loopF - 30) * 1.2) : 0}
          gus={<GusLoop f={f} />}
          front={
            <>
              <Character spec={PELL} x={pellX(loopF, 30)} y={940} scale={0.9} frame={f} pose={{ walk: loopF < 30 ? phase(f, 0.28) : undefined, squash: impact(loopF, 30, 0.2) }} />
              <Character spec={BO} x={camX + 640} y={1240} scale={2.2} frame={f} pose={{ browTilt: 10, browY: 6, mouth: -0.6, lookX: -6, mouthOpen: talk(f, 18, 70) * 0.6 }} />
            </>
          }
        />
      }
      html={<Bubble frame={f} text="Okay. Something is VERY wrong." x={760} y={330} from={16} to={116} dx={60} />}
    />
  );
};
