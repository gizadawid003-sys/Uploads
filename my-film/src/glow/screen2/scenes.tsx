import type React from "react";
import { Easing, interpolate, random, useCurrentFrame } from "remotion";
import { GROUND, Lifter, SceneFrame, Spotlight, Stage } from "../primitives";
import { Sfx, Voice } from "../shell";
import type { TimelineData } from "../timeline";
import { big, clamp, Flash, scaleAt, shake } from "../kit";
import { Badge, Battery, Bubble, chunkStarts, Guy, Invert, RED, WordCaptions, wordAt, YELLOW } from "../kit2";
import tl from "../timelines/screen2.json";

/** v2 remake of "Check your screen time": fake sympathy, then the twist. One continuous shot. */
export const DATA = tl as TimelineData;
const W = (li: number, p?: string) => wordAt(DATA, li, p);
const F = { x0: 690, x1: 1230, y0: 400, y1: 880 };

/* key moments */
const T_TWIST = W(3); // "Now open your screen time"
const T_FOUR = W(4, "four");
const T_TWELVE = W(4, "twelve");
const T_FEED = W(5);
const T_BAR = W(6);
const T_45 = W(6, "forty");
const T_HAD = W(7, "time");
const T_GAVE = W(8, "phone");
const T_PUT = W(9);
const T_SHOW = W(10);

const Couch: React.FC = () => (
  <g filter="url(#softglow)" opacity={0.85}>
    <rect x={800} y={672} width={320} height={80} rx={22} fill="none" stroke="#fff" strokeWidth={6} />
    <rect x={790} y={748} width={340} height={56} rx={16} fill="rgba(255,255,255,0.08)" stroke="#fff" strokeWidth={6} />
    <rect x={770} y={712} width={46} height={92} rx={16} fill="#050505" stroke="#fff" strokeWidth={6} />
    <rect x={1104} y={712} width={46} height={92} rx={16} fill="#050505" stroke="#fff" strokeWidth={6} />
    <rect x={810} y={804} width={10} height={16} fill="#fff" />
    <rect x={1100} y={804} width={10} height={16} fill="#fff" />
  </g>
);

/* phone: 300 x 470 centred at (960, 640) */
const PX = 960;
const PY = 640;
const PW = 300;
const PH = 470;
const BigPhone: React.FC<{ feed: number; frame: number }> = ({ feed, frame }) => {
  const off = ((frame % 14) / 14) * 3;
  const snap = Easing.inOut(Easing.cubic)(Math.min(1, off));
  return (
    <g>
      <defs>
        <clipPath id="bigphone">
          <rect x={PX - PW / 2 + 16} y={PY - PH / 2 + 46} width={PW - 32} height={PH - 92} rx={16} />
        </clipPath>
      </defs>
      <rect x={PX - PW / 2} y={PY - PH / 2} width={PW} height={PH} rx={44} fill="rgba(0,0,0,0.9)" stroke="#fff" strokeWidth={7} filter="url(#softglow)" />
      <rect x={PX - 34} y={PY - PH / 2 + 18} width={68} height={10} rx={5} fill="#fff" opacity={0.75} />
      <rect x={PX - PW / 2 + 16} y={PY - PH / 2 + 46} width={PW - 32} height={PH - 92} rx={16} fill="#fff" opacity={0.07 + 0.08 * feed} />
      {feed > 0 ? (
        <g clipPath="url(#bigphone)" opacity={feed}>
          <g transform={`translate(0 ${-snap * 400})`}>
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(0 ${i * 400})`}>
                <Lifter x={PX} y={PY + 150} size={0.75} press={0.5 - 0.5 * Math.cos(frame / 3.5 + i * 2)} />
              </g>
            ))}
          </g>
        </g>
      ) : null}
    </g>
  );
};

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const twist = frame >= T_TWIST;
  const sh = shake(frame, T_TWIST, 26);
  const sh2 = shake(frame, T_SHOW, 18);

  /* act 1: couch */
  const slump = interpolate(frame, [0, 120], [0.45, 0.85], clamp);
  const mood = frame >= W(2, "exhausted") ? (frame < W(2, "totally") ? "yawn" : "tired") : "neutral";

  /* act 2: phone */
  const phoneIn = interpolate(frame, [T_TWIST, T_TWIST + 8], [0.4, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const toSide = interpolate(frame, [T_BAR, T_BAR + 10], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const phoneX = interpolate(toSide, [0, 1], [0, -170]);
  const phoneS = interpolate(toSide, [0, 1], [1, 0.62]) * phoneIn;
  const fall = interpolate(frame, [T_PUT, T_PUT + 12], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const gulp = frame >= T_GAVE ? 1 + 0.12 * Math.exp(-(frame - T_GAVE) / 5) : 1;
  const digits =
    frame < T_FOUR
      ? `${Math.floor(random(Math.floor(frame / 3)) * 9)}H ${Math.floor(random(Math.floor(frame / 3) + 0.5) * 59)}M`
      : frame < T_TWELVE
        ? "4H --M"
        : "4H 12M";
  const numPop = frame >= T_TWELVE ? 1 + 0.3 * Math.exp(-(frame - T_TWELVE) / 4) : frame >= T_FOUR ? 1 + 0.3 * Math.exp(-(frame - T_FOUR) / 4) : 1;
  const feed = prog01(frame, T_FEED, 6) * (1 - prog01(frame, T_BAR, 6));

  /* bar: 4h12m, the bottom 45 minutes highlighted, then sucked into the phone */
  const barIn = prog01(frame, T_BAR + 4, 8);
  const BX = 1110;
  const BT = 480;
  const BB = 820;
  const sliceH = ((BB - BT) * 45) / 252;
  const slice = prog01(frame, T_45, 6);
  const fly = interpolate(frame, [T_GAVE - 6, T_GAVE], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });

  /* act 3 */
  const stand = prog01(frame, T_PUT + 6, 8);
  const lift = frame >= T_SHOW;
  const press = lift ? interpolate(frame, [T_SHOW, T_SHOW + 8], [0.1, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) }) : 0.1;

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
        <div style={{ position: "absolute", inset: 0, translate: `${sh.x + sh2.x}px ${sh.y + sh2.y}px` }}>
          {/* ---------------- act 1 ---------------- */}
          {!twist ? (
            <>
              <Stage>
                <Couch />
                <Guy x={960} y={752} size={1.25} slump={slump} mood={mood} phone={1} look={0.6} />
              </Stage>
              <Bubble text="literally no time" x={1040} y={560} at={W(0, "time")} until={W(1)} />
              <Badge text="SCHOOL" x={820} y={470} at={W(1, "school")} until={W(2)} />
              <Badge text="HOMEWORK" x={1095} y={470} at={W(1, "homework")} until={W(2)} />
              <Battery x={960} y={455} level={0.05} appear={prog01(frame, W(2, "exhausted"), 6)} w={120} />
              <Bubble text="fair enough" x={1060} y={575} at={W(2, "totally")} tail="left" />
            </>
          ) : null}

          {/* ---------------- act 2 ---------------- */}
          {twist && frame < T_PUT + 14 ? (
            <div style={{ position: "absolute", inset: 0, translate: `0 ${fall * 420}px`, rotate: `${fall * 14}deg`, transformOrigin: "960px 640px" }}>
              <Stage>
                <g transform={`translate(${phoneX} 0) ${scaleAt(PX, PY, phoneS * gulp)}`}>
                  <BigPhone feed={feed} frame={frame} />
                </g>
                {barIn > 0 ? (
                  <g opacity={barIn}>
                    <rect x={BX - 45} y={BT} width={90} height={BB - BT} rx={16} fill="rgba(255,255,255,0.1)" stroke="#fff" strokeWidth={5} />
                    <rect
                      x={BX - 39}
                      y={BB - sliceH - 4}
                      width={78}
                      height={sliceH - 2}
                      rx={12}
                      fill={YELLOW}
                      opacity={slice * (1 - fly)}
                      filter="url(#softglow)"
                    />
                  </g>
                ) : null}
                {fly > 0 && fly < 1 ? (
                  <rect
                    x={interpolate(fly, [0, 1], [BX - 39, PX - 170 - 20])}
                    y={interpolate(fly, [0, 1], [BB - sliceH - 4, PY - 20])}
                    width={interpolate(fly, [0, 1], [78, 40])}
                    height={interpolate(fly, [0, 1], [sliceH, 40])}
                    rx={10}
                    fill={YELLOW}
                  />
                ) : null}
              </Stage>
              {/* phone screen text (only while the phone is centred) */}
              <div style={{ position: "absolute", inset: 0, opacity: (1 - toSide) * (1 - feed) }}>
                <div style={{ ...big, left: PX, top: PY - 150, fontSize: 26, letterSpacing: "0.2em" }}>SCREEN TIME</div>
                <div style={{ ...big, left: PX, top: PY - 112, fontSize: 17, letterSpacing: "0.2em", opacity: 0.65 }}>DAILY AVERAGE</div>
                <div style={{ ...big, left: PX, top: PY - 10, fontSize: 72, scale: String(numPop), color: frame >= T_FOUR ? RED : "#fff", textShadow: frame >= T_FOUR ? `0 0 18px ${RED}` : undefined }}>
                  {digits}
                </div>
              </div>
              <Badge text="FOR YOU" x={PX} y={PY - 190} at={T_FEED + 2} until={T_BAR} size={18} />
              <Bubble text="bro is so locked in" x={960} y={402} at={W(5, "people")} until={T_BAR} />
              <Badge text="4H 12M" x={BX} y={BT - 34} at={T_BAR + 6} size={20} color={RED} />
              <div style={{ ...big, left: BX, top: BB - sliceH / 2 - 4, fontSize: 18, color: "#000", textShadow: "none", opacity: slice * (1 - fly) }}>45 MIN</div>
              <Badge text="YOU HAD TIME" x={870} y={440} at={T_HAD} solid size={20} color={YELLOW} />
              <Badge text="-45 MIN" x={PX - 170} y={812} at={T_GAVE} size={18} color={RED} />
            </div>
          ) : null}

          {/* ---------------- act 3 ---------------- */}
          {frame >= T_PUT ? (
            <Stage>
              <Spotlight x={960} intensity={lift ? 1 : 0.3 * stand} width={210} />
              {!lift ? (
                <g transform={scaleAt(960, GROUND, stand)}>
                  <Guy x={960} y={GROUND} size={1.3} mood="determined" />
                  <g opacity={stand}>
                    <rect x={1050} y={GROUND - 12} width={180} height={8} rx={4} fill="#fff" />
                    <rect x={1062} y={GROUND - 52} width={16} height={52} rx={5} fill="#fff" />
                    <rect x={1202} y={GROUND - 52} width={16} height={52} rx={5} fill="#fff" />
                  </g>
                </g>
              ) : (
                <Lifter x={960} size={1.35} press={press} />
              )}
            </Stage>
          ) : null}
        </div>
      </Invert>

      <Voice data={DATA} scene="main" />
      {chunkStarts(DATA).map((f, i) => (
        <Sfx key={`c${i}`} at={Math.max(0, f)} src="tick.wav" volume={0.12} />
      ))}
      <Sfx at={W(0, "time")} src="pop.wav" volume={0.45} />
      <Sfx at={W(1, "school")} src="pop.wav" volume={0.45} />
      <Sfx at={W(1, "homework")} src="pop.wav" volume={0.45} />
      <Sfx at={W(2, "exhausted")} src="drop.wav" volume={0.3} />
      <Sfx at={W(2, "totally")} src="pop.wav" volume={0.4} />
      <Sfx at={T_TWIST - 46} src="riser.wav" volume={0.3} />
      <Sfx at={T_TWIST} src="slam.wav" volume={0.42} />
      <Sfx at={T_TWIST} src="impact.wav" volume={0.2} />
      <Sfx at={T_FOUR} src="impact.wav" volume={0.3} />
      <Sfx at={T_TWELVE} src="impact.wav" volume={0.35} />
      {[0, 14, 28, 42].map((d) => (
        <Sfx key={`s${d}`} at={T_FEED + d} src="whoosh.wav" volume={0.16} />
      ))}
      <Sfx at={T_BAR + 4} src="whoosh.wav" volume={0.3} />
      <Sfx at={T_45} src="pop.wav" volume={0.5} />
      <Sfx at={T_HAD} src="impact.wav" volume={0.35} />
      <Sfx at={T_GAVE} src="drop.wav" volume={0.45} />
      <Sfx at={T_PUT} src="whoosh.wav" volume={0.4} />
      <Sfx at={T_PUT + 10} src="drop.wav" volume={0.35} />
      <Sfx at={T_SHOW} src="slam.wav" volume={0.4} />
      <Sfx at={T_SHOW} src="impact.wav" volume={0.25} />
    </SceneFrame>
  );
};

function prog01(frame: number, at: number, dur: number) {
  return interpolate(frame, [at, at + dur], [0, 1], clamp);
}

export const SCENES = { main: Main };
