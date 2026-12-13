import { useMemo } from "react";
import * as THREE from "three";
import { Flat, rng } from "../hop/materials";
import { Cloud, PhysicalSky, Tree, foliageGeo, rep } from "../hop/props";
import { asphaltTex, grassTex, pavingTex, woodTex } from "../hop/textures";

export type V3 = [number, number, number];

/* ---------- canvas texture helper ---------- */
const cache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return cache.get(key)!;
};
const SANS = "Inter, Arial, sans-serif";
const SERIF = "'DM Serif Display', Georgia, serif";

/* =================================================================== */
/*                         THE HONEST STREET                           */
/* =================================================================== */
const SHOPS: { name: string; sub: string; c: string; sign: string }[] = [
  { name: "PIZZA", sub: "it's okay", c: "#ff9a8a", sign: "#5a1414" },
  { name: "GYM", sub: "you'll stop coming in March", c: "#8fe3cf", sign: "#174d3f" },
  { name: "CAFÉ", sub: "fine coffee", c: "#ffd166", sign: "#3b2a07" },
  { name: "PHONES", sub: "new one is basically the same", c: "#7cc6ff", sign: "#0d2a4a" },
  { name: "SALON", sub: "we can't fix that", c: "#ffb8d9", sign: "#5a1440" },
  { name: "BAKERY", sub: "yesterday's bread", c: "#ffffff", sign: "#5a2a0a" },
];
const shopSign = (i: number) =>
  canvasTex(`hshop${i % SHOPS.length}`, 1024, 256, (g) => {
    const s = SHOPS[i % SHOPS.length];
    g.fillStyle = s.sign;
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = `800 124px ${SANS}`;
    g.fillText(s.name, 512, 140);
    g.font = `italic 600 ${s.sub.length > 20 ? 40 : 52}px Georgia, serif`;
    g.fillStyle = "#ffd23f";
    g.fillText(s.sub, 512, 215);
  });
const glass = new THREE.MeshPhysicalMaterial({ color: "#26394f", roughness: 0.06, metalness: 0.3, clearcoat: 1 });
const Shop: React.FC<{ x: number; i: number; h: number }> = ({ x, i, h }) => {
  const s = SHOPS[i % SHOPS.length];
  return (
    <group position={[x, 0, -15]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, h, 5]} />
        <Flat color={s.c} roughness={0.85} />
      </mesh>
      <mesh material={glass} position={[0, 1.4, 2.52]}>
        <boxGeometry args={[5.4, 2.4, 0.05]} />
      </mesh>
      <mesh position={[0, 3.1, 2.56]}>
        <planeGeometry args={[5.8, 1.45]} />
        <meshStandardMaterial map={shopSign(i)} roughness={0.5} emissiveMap={shopSign(i)} emissive="#ffffff" emissiveIntensity={0.2} />
      </mesh>
      {[-2, 0, 2].map((wx) =>
        h > 6 ? (
          <mesh key={wx} material={glass} position={[wx, 5.0, 2.52]}>
            <boxGeometry args={[1.2, 1.4, 0.05]} />
          </mesh>
        ) : null,
      )}
      <mesh position={[0, h + 0.15, 0]}>
        <boxGeometry args={[7.1, 0.3, 5.1]} />
        <meshStandardMaterial color="#e9e4d8" roughness={0.8} />
      </mesh>
    </group>
  );
};

export const CURB_Z = -2.2;
export const ROAD_Z = -5.7;
export const Street: React.FC<{ sun?: V3; dusk?: boolean }> = ({ sun = [10, 12, 9], dusk = false }) => {
  const trees = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 16 }).map((_, i) => ({ p: [-20 + i * 9 + r() * 2, 0, -24 - r() * 10] as V3, s: 1.1 + r() * 0.8 }));
  }, []);
  return (
    <>
      <PhysicalSky sun={sun} turbidity={dusk ? 6 : 2} rayleigh={dusk ? 3 : 2.4} />
      <fogExp2 attach="fog" args={[dusk ? "#e8c2a0" : "#d6e6f2", 0.012]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.01, -30]} receiveShadow>
        <planeGeometry args={[400, 200]} />
        <meshStandardMaterial map={rep(grassTex(), 80, 40)} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.0, 6]} receiveShadow>
        <planeGeometry args={[200, 16.4]} />
        <meshStandardMaterial map={rep(pavingTex(), 100, 8)} roughness={0.85} />
      </mesh>
      <mesh position={[30, -0.06, CURB_Z]} receiveShadow castShadow>
        <boxGeometry args={[200, 0.12, 0.25]} />
        <meshStandardMaterial color="#b9b6ae" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.12, ROAD_Z]} receiveShadow>
        <planeGeometry args={[200, 7]} />
        <meshStandardMaterial map={rep(asphaltTex(), 50, 2)} roughness={0.9} />
      </mesh>
      {Array.from({ length: 40 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-60 + i * 5, -0.115, ROAD_Z]}>
          <planeGeometry args={[2.2, 0.14]} />
          <meshStandardMaterial color="#f2f2ee" roughness={0.6} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.0, -11]} receiveShadow>
        <planeGeometry args={[200, 4.6]} />
        <meshStandardMaterial map={rep(pavingTex(), 100, 2)} roughness={0.85} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => (
        <Shop key={i} x={-28.6 + i * 7.2} i={i} h={i % 3 === 1 ? 6 : 7.5} />
      ))}
      {trees.map((t, i) => (
        <Tree key={i} position={t.p} s={t.s} />
      ))}
      {[-7, 21, 37, 53, 69].map((x) => (
        <group key={x} position={[x, 0, -1.4]}>
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.6, 0.7]} />
            <meshStandardMaterial color="#8a8f98" roughness={0.8} />
          </mesh>
          <mesh geometry={foliageGeo} position={[0, 0.8, 0]} scale={[0.6, 0.4, 0.35]} castShadow>
            <Flat color="#3f9a3a" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Cloud position={[-80, 70, -260]} s={16} seed={1} />
      <Cloud position={[60, 90, -300]} s={18} seed={2} />
      <Cloud position={[150, 60, -280]} s={14} seed={3} />
    </>
  );
};

/* ---------- a terrible haircut: a lopsided electric-blue bowl cut ---------- */
const hairMat = new THREE.MeshStandardMaterial({ color: "#2fa8ff", roughness: 0.55 });
export const Haircut: React.FC<{ position: V3; s: number }> = ({ position, s }) => (
  <group position={position} scale={s} rotation={[0.05, 0.3, 0.32]}>
    <mesh material={hairMat} scale={[0.53, 0.36, 0.52]} position={[0, 0.06, -0.02]}>
      <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
    {/* jagged fringe */}
    {Array.from({ length: 9 }).map((_, i) => {
      const a = -1.1 + i * 0.27;
      const len = 0.09 + ((i * 37) % 5) * 0.03;
      return (
        <mesh key={i} material={hairMat} position={[Math.sin(a) * 0.5, 0.04 - len / 2, Math.cos(a) * 0.48]} rotation={[0.25, 0, Math.PI]} scale={[0.07, len, 0.05]}>
          <coneGeometry args={[1, 1, 6]} />
        </mesh>
      );
    })}
    {/* one rogue tuft */}
    <mesh material={hairMat} position={[0.18, 0.44, -0.05]} rotation={[0, 0, -0.5]} scale={[0.06, 0.24, 0.06]}>
      <coneGeometry args={[1, 1, 6]} />
    </mesh>
  </group>
);

/* ---------- gift box and the sweater inside ---------- */
const sweaterTex = () =>
  canvasTex("sweater", 256, 256, (g) => {
    g.fillStyle = "#8a2f9e";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = y % 64 ? "#c7f03a" : "#ff6a2a";
      for (let x = 0; x < 256; x += 32) {
        g.beginPath();
        g.moveTo(x, y + 24);
        g.lineTo(x + 16, y + 6);
        g.lineTo(x + 32, y + 24);
        g.fill();
      }
    }
  });
export const GiftBox: React.FC<{ open: number }> = ({ open }) => (
  <group>
    <mesh position={[0, 0.09, 0]} castShadow>
      <boxGeometry args={[0.26, 0.18, 0.22]} />
      <meshStandardMaterial color="#e23d5a" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.09, 0]}>
      <boxGeometry args={[0.04, 0.185, 0.225]} />
      <meshStandardMaterial color="#ffd23f" roughness={0.4} />
    </mesh>
    <group position={[0, 0.19 + open * 0.25, -open * 0.15]} rotation={[-open * 1.2, 0, open * 0.4]}>
      <mesh castShadow>
        <boxGeometry args={[0.28, 0.05, 0.24]} />
        <meshStandardMaterial color="#e23d5a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.04, 0]} scale={[0.07, 0.05, 0.07]}>
        <torusKnotGeometry args={[0.6, 0.25, 32, 6]} />
        <meshStandardMaterial color="#ffd23f" roughness={0.4} />
      </mesh>
    </group>
    {open > 0.3 && (
      <mesh position={[0, 0.18 + 0.12 * open, 0]} scale={[0.22 * open, 0.14 * open, 0.18]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={sweaterTex()} roughness={0.95} />
      </mesh>
    )}
  </group>
);

/* ---------- billboards that rewrite themselves ---------- */
const drawBurger = (g: CanvasRenderingContext2D, cx: number, cy: number, w: number, sad: boolean) => {
  const h = sad ? 0.35 : 1;
  const layer = (y: number, hh: number, c: string, ww = w, r = 30) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(cx - ww / 2, y, ww, hh, r);
    g.fill();
  };
  let y = cy - 260 * h;
  // top bun
  g.fillStyle = sad ? "#b08850" : "#e8a33c";
  g.beginPath();
  g.ellipse(cx, y + 120 * h, w / 2, 120 * h, 0, Math.PI, 0);
  g.fill();
  if (!sad)
    for (let i = 0; i < 14; i++) {
      g.fillStyle = "#fff3d0";
      g.beginPath();
      g.ellipse(cx - w * 0.35 + ((i * 53) % (w * 0.7)), y + 30 + ((i * 29) % 70), 9, 5, 0.5, 0, Math.PI * 2);
      g.fill();
    }
  y += 120 * h;
  if (!sad) {
    layer(y, 34, "#3fb54a", w * 1.06, 18);
    y += 26;
    layer(y, 30, "#e2362d", w * 0.98, 12);
    y += 26;
    layer(y, 30, "#ffc928", w * 1.04, 8);
    y += 22;
  } else {
    layer(y, 10, "#6f8a3a", w * 0.7, 6);
    y += 8;
  }
  layer(y, 80 * h + 6, sad ? "#4a3226" : "#6b3a1e", w * (sad ? 0.85 : 1.02), 24);
  y += 80 * h + 4;
  layer(y, 60 * h + 6, sad ? "#b08850" : "#d9932f", w, 26);
};
const adTex = (key: string, truth: boolean, kind: "burger" | "gym") =>
  canvasTex(`ad-${key}`, 720, 1000, (g) => {
    if (kind === "burger") {
      g.fillStyle = truth ? "#e9e4d8" : "#d6262f";
      g.fillRect(0, 0, 720, 1000);
      g.textAlign = "center";
      if (!truth) {
        g.fillStyle = "#ffd23f";
        g.font = `900 104px ${SANS}`;
        g.fillText("BEST", 360, 140);
        g.fillText("BURGER", 360, 250);
        g.font = `800 64px ${SANS}`;
        g.fillStyle = "#ffffff";
        g.fillText("IN TOWN!", 360, 330);
        drawBurger(g, 360, 640, 460, false);
        g.font = `800 46px ${SANS}`;
        g.fillText("ONLY £4.99", 360, 930);
      } else {
        g.fillStyle = "#1c1c1c";
        g.font = `900 72px ${SANS}`;
        g.fillText("IT LOOKS", 360, 130);
        g.fillText("NOTHING", 360, 215);
        g.fillText("LIKE THIS", 360, 300);
        drawBurger(g, 360, 660, 380, true);
        g.font = `italic 600 50px Georgia, serif`;
        g.fillStyle = "#555";
        g.fillText("(it's fine)", 360, 860);
        g.font = `800 46px ${SANS}`;
        g.fillStyle = "#1c1c1c";
        g.fillText("£4.99 + £3 FOR FRIES", 360, 945);
      }
    } else {
      g.fillStyle = truth ? "#e9e4d8" : "#111827";
      g.fillRect(0, 0, 720, 1000);
      g.textAlign = "center";
      // a stick-figure lifter
      const fig = (cx: number, cy: number, strong: boolean) => {
        g.strokeStyle = strong ? "#ffd23f" : "#1c1c1c";
        g.lineWidth = strong ? 34 : 14;
        g.lineCap = "round";
        g.beginPath();
        g.arc(cx, cy - 170, 50, 0, Math.PI * 2);
        g.moveTo(cx, cy - 120);
        g.lineTo(cx, cy + 60);
        g.moveTo(cx, cy - 70);
        g.lineTo(cx - 110, strong ? cy - 160 : cy);
        g.moveTo(cx, cy - 70);
        g.lineTo(cx + 110, strong ? cy - 160 : cy);
        g.moveTo(cx, cy + 60);
        g.lineTo(cx - 70, cy + 200);
        g.moveTo(cx, cy + 60);
        g.lineTo(cx + 70, cy + 200);
        g.stroke();
        if (strong) {
          g.fillStyle = "#ffd23f";
          g.fillRect(cx - 190, cy - 190, 380, 22);
          g.fillRect(cx - 215, cy - 230, 40, 100);
          g.fillRect(cx + 175, cy - 230, 40, 100);
        }
      };
      if (!truth) {
        g.fillStyle = "#ffd23f";
        g.font = `900 92px ${SANS}`;
        g.fillText("SUMMER", 360, 130);
        g.fillText("BODY", 360, 230);
        g.fillStyle = "#ffffff";
        g.font = `800 64px ${SANS}`;
        g.fillText("IN 30 DAYS!", 360, 310);
        fig(360, 650, true);
      } else {
        g.fillStyle = "#1c1c1c";
        g.font = `900 70px ${SANS}`;
        g.fillText("YOU'LL QUIT", 360, 130);
        g.fillText("IN 2 WEEKS", 360, 215);
        fig(360, 640, false);
        g.font = `italic 600 46px Georgia, serif`;
        g.fillStyle = "#555";
        g.fillText("(most people do)", 360, 920);
      }
    }
  });
/** A poster billboard on two legs. `truth` 0..1 rewrites it (with a glitchy flicker). */
export const Billboard: React.FC<{ position: V3; kind: "burger" | "gym"; truth: number; t: number }> = ({ position, kind, truth, t }) => {
  const flick = truth > 0.02 && truth < 0.98 ? (Math.sin(t * 90) > 0 ? 1 : 0) : 0;
  const showTruth = truth > 0.5 ? (flick && truth < 0.8 ? 0 : 1) : flick && truth > 0.2 ? 1 : 0;
  const jitter = truth > 0.02 && truth < 0.98 ? Math.sin(t * 137) * 0.03 : 0;
  return (
    <group position={position}>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.5, -0.06]} castShadow>
          <boxGeometry args={[0.1, 1.0, 0.1]} />
          <meshStandardMaterial color="#3a3f48" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 2.25, -0.08]} castShadow receiveShadow>
        <boxGeometry args={[2.05, 2.75, 0.1]} />
        <meshStandardMaterial color="#2b2f36" roughness={0.6} />
      </mesh>
      <mesh position={[jitter, 2.25, -0.02]}>
        <planeGeometry args={[1.85, 2.57]} />
        <meshStandardMaterial map={adTex(`${kind}-${showTruth}`, !!showTruth, kind)} roughness={0.6} emissiveMap={adTex(`${kind}-${showTruth}`, !!showTruth, kind)} emissive="#ffffff" emissiveIntensity={0.18} />
      </mesh>
    </group>
  );
};

/* ---------- a fingerpost that disagrees with Lemon ---------- */
const postSign = () =>
  canvasTex("station-sign", 512, 128, (g) => {
    g.fillStyle = "#0f5a3a";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#ffffff";
    g.font = `800 66px ${SANS}`;
    g.textAlign = "center";
    g.fillText("◀ STATION", 256, 88);
  });
export const Signpost: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 1.2, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.06, 2.4, 12]} />
      <meshStandardMaterial color="#20262c" metalness={0.5} roughness={0.5} />
    </mesh>
    <mesh position={[0.45, 2.05, 0.06]} castShadow>
      <boxGeometry args={[1.1, 0.3, 0.04]} />
      <meshStandardMaterial color="#0f5a3a" roughness={0.6} />
    </mesh>
    <mesh position={[0.45, 2.05, 0.085]}>
      <planeGeometry args={[1.06, 0.27]} />
      <meshStandardMaterial map={postSign()} roughness={0.6} />
    </mesh>
  </group>
);

/* =================================================================== */
/*                          THE COURTROOM                              */
/* =================================================================== */
const panelTex = () =>
  canvasTex("panels", 512, 512, (g) => {
    g.fillStyle = "#6b4226";
    g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 128) {
      g.fillStyle = "#5a361d";
      g.fillRect(x + 12, 40, 104, 200);
      g.fillRect(x + 12, 280, 104, 200);
      g.strokeStyle = "#8a5a36";
      g.lineWidth = 6;
      g.strokeRect(x + 12, 40, 104, 200);
      g.strokeRect(x + 12, 280, 104, 200);
    }
  });
const plateTex = (text: string) =>
  canvasTex(`plate-${text}`, 512, 128, (g) => {
    g.fillStyle = "#c9a14a";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#2a1c08";
    g.font = `800 72px ${SANS}`;
    g.textAlign = "center";
    g.fillText(text, 256, 92);
  });
const wood = new THREE.MeshStandardMaterial({ color: "#7a4a28", roughness: 0.55 });
export const Courtroom: React.FC = () => {
  const wall = useMemo(() => {
    const t = panelTex().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  return (
    <>
      <mesh position={[0, 2.5, -3]} receiveShadow>
        <planeGeometry args={[14, 5]} />
        <meshStandardMaterial map={wall} roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial map={rep(woodTex(), 6, 4)} color="#a07a58" roughness={0.6} />
      </mesh>
      {/* the judge's bench on a platform */}
      <mesh material={wood} position={[-0.55, 0.22, -1.9]} receiveShadow castShadow>
        <boxGeometry args={[2.6, 0.44, 1.6]} />
      </mesh>
      <mesh material={wood} position={[-0.55, 0.575, -1.25]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1.15, 0.3]} />
      </mesh>
      <mesh position={[-0.55, 0.9, -1.09]}>
        <planeGeometry args={[0.8, 0.2]} />
        <meshStandardMaterial map={plateTex("JUDGE")} roughness={0.4} metalness={0.4} />
      </mesh>
      {/* the stand */}
      <mesh material={wood} position={[1.25, 0.42, -0.35]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.84, 0.5]} />
      </mesh>
      <mesh position={[1.25, 0.62, -0.095]}>
        <planeGeometry args={[0.7, 0.17]} />
        <meshStandardMaterial map={plateTex("DEFENDANT")} roughness={0.4} metalness={0.4} />
      </mesh>
      {/* a round seal on the wall */}
      <mesh position={[-0.55, 3.0, -2.98]}>
        <circleGeometry args={[0.55, 48]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[-0.55, 3.0, -2.97]}>
        <circleGeometry args={[0.42, 48]} />
        <meshStandardMaterial color="#2a3a5a" roughness={0.5} />
      </mesh>
    </>
  );
};
export const Gavel: React.FC = () => (
  <group rotation={[0, 0, Math.PI / 2]}>
    <mesh material={wood} position={[0, 0.0, 0]}>
      <cylinderGeometry args={[0.02, 0.02, 0.32, 10]} />
    </mesh>
    <mesh material={wood} position={[0, 0.17, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.055, 0.055, 0.2, 16]} />
    </mesh>
  </group>
);

/* =================================================================== */
/*                         THE CAMPAIGN STAGE                          */
/* =================================================================== */
const bannerTex = () =>
  canvasTex("banner", 1024, 384, (g) => {
    g.fillStyle = "#1a2a6c";
    g.fillRect(0, 0, 1024, 384);
    g.fillStyle = "#e23d3d";
    g.fillRect(0, 300, 1024, 84);
    g.fillStyle = "#ffffff";
    g.font = `900 150px ${SANS}`;
    g.textAlign = "center";
    g.fillText("VOTE PLUM", 512, 200);
    g.font = `700 54px ${SANS}`;
    g.fillText("★  A BETTER TOMORROW (MAYBE)  ★", 512, 358);
  });
const sealTex = () =>
  canvasTex("podium-seal", 256, 256, (g) => {
    g.fillStyle = "#1a2a6c";
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ffd23f";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(128, 128, 104, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#ffd23f";
    g.font = `900 120px ${SANS}`;
    g.textAlign = "center";
    g.fillText("P", 128, 170);
  });
export const Stage: React.FC = () => (
  <>
    <mesh position={[0, 2.5, -3]} receiveShadow>
      <planeGeometry args={[16, 6]} />
      <meshStandardMaterial color="#14193a" roughness={0.9} />
    </mesh>
    <mesh position={[0, 2.75, -2.95]}>
      <planeGeometry args={[2.6, 0.975]} />
      <meshStandardMaterial map={bannerTex()} roughness={0.7} emissiveMap={bannerTex()} emissive="#ffffff" emissiveIntensity={0.25} />
    </mesh>
    {/* the stage platform */}
    <mesh position={[0, 0.25, -1.6]} receiveShadow castShadow>
      <boxGeometry args={[8, 0.5, 3]} />
      <meshStandardMaterial color="#20253f" roughness={0.7} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[16, 12]} />
      <meshStandardMaterial color="#1a1c24" roughness={0.9} />
    </mesh>
    {/* podium */}
    <group position={[0, 0.5, -0.75]}>
      <mesh position={[0, 0.375, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.75, 0.45]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.42, 0.226]}>
        <circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial map={sealTex()} roughness={0.5} />
      </mesh>
      <mesh position={[0.18, 0.87, -0.05]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.3, 8]} />
        <meshStandardMaterial color="#222" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.18, 1.0, -0.12]}>
        <sphereGeometry args={[0.03, 12, 8]} />
        <meshStandardMaterial color="#111" roughness={0.6} />
      </mesh>
    </group>
  </>
);

/* =================================================================== */
/*                         THE MORNING PAPER                           */
/* =================================================================== */
const paperBg = "#f2eee4";
const masthead = (g: CanvasRenderingContext2D, W: number) => {
  g.fillStyle = paperBg;
  g.fillRect(0, 0, W, 1400);
  g.fillStyle = "#151515";
  g.textAlign = "center";
  g.font = `400 112px ${SERIF}`;
  g.fillText("The Daily Truth", W / 2, 130);
  g.fillRect(40, 160, W - 80, 6);
  g.font = `700 28px ${SANS}`;
  g.fillText("SUNDAY  ·  PRICE: FAIR  ·  EVERYTHING IN HERE IS TRUE", W / 2, 200);
  g.fillRect(40, 220, W - 80, 2);
};
export const frontPage = () =>
  canvasTex("front-page", 1024, 1400, (g) => {
    const W = 1024;
    masthead(g, W);
    g.fillStyle = "#151515";
    g.font = `900 104px ${SANS}`;
    g.textAlign = "center";
    g.fillText("WE DON'T", W / 2, 360);
    g.fillText("KNOW YET.", W / 2, 470);
    g.fillRect(40, 510, W - 80, 2);
    // empty columns (no rumours to print)
    g.strokeStyle = "#d4cfc2";
    g.lineWidth = 2;
    for (const x of [365, 690]) {
      g.beginPath();
      g.moveTo(x, 540);
      g.lineTo(x, 1180);
      g.stroke();
    }
    // the only things anyone actually knows
    const box = (x: number, y: number, w: number, h: number, title: string, lines: string[]) => {
      g.strokeStyle = "#151515";
      g.lineWidth = 4;
      g.strokeRect(x, y, w, h);
      g.fillStyle = "#151515";
      g.font = `800 34px ${SANS}`;
      g.textAlign = "left";
      g.fillText(title, x + 22, y + 52);
      g.font = `600 40px Georgia, serif`;
      lines.forEach((l, i) => g.fillText(l, x + 22, y + 108 + i * 50));
    };
    box(60, 1200, 430, 170, "WEATHER", ["Rain later. 14°C."]);
    box(534, 1200, 430, 170, "SCORES", ["Rovers 2 – 1 City"]);
    g.fillStyle = "#9a9486";
    g.font = `italic 600 30px Georgia, serif`;
    g.textAlign = "center";
    g.fillText("Opinion: none today.", 205, 870);
    g.fillText("Rumours: none.", 528, 870);
    g.fillText("Ads: see page 94.", 850, 870);
  });
export const horoPage = () =>
  canvasTex("horo-page", 1024, 1400, (g) => {
    const W = 1024;
    masthead(g, W);
    g.fillStyle = "#151515";
    g.font = `900 92px ${SANS}`;
    g.textAlign = "center";
    g.fillText("HOROSCOPES", W / 2, 340);
    const signs = ["ARIES", "TAURUS", "GEMINI", "CANCER", "LEO", "VIRGO", "LIBRA", "SCORPIO", "SAGITTARIUS", "CAPRICORN", "AQUARIUS", "PISCES"];
    signs.forEach((s, i) => {
      const x = 60 + (i % 3) * 308;
      const y = 400 + Math.floor(i / 3) * 230;
      g.strokeStyle = "#cfc9bb";
      g.lineWidth = 3;
      g.strokeRect(x, y, 288, 200);
      g.fillStyle = "#151515";
      g.font = `800 30px ${SANS}`;
      g.textAlign = "left";
      g.fillText(s, x + 18, y + 44);
    });
    g.fillStyle = "#151515";
    g.font = `italic 600 44px Georgia, serif`;
    g.textAlign = "center";
    g.fillText("Nobody ever knew.", W / 2, 1360);
  });
const backTex = () =>
  canvasTex("paper-back", 512, 700, (g) => {
    g.fillStyle = paperBg;
    g.fillRect(0, 0, 512, 700);
    g.fillStyle = "#151515";
    g.font = `900 64px ${SANS}`;
    g.textAlign = "center";
    g.fillText("SPORT", 256, 100);
    g.fillRect(30, 125, 452, 4);
    g.font = `600 34px Georgia, serif`;
    g.fillText("Rovers 2 – 1 City", 256, 200);
    g.fillStyle = "#b3ad9f";
    g.font = `italic 600 26px Georgia, serif`;
    g.fillText("(the rest of this page is blank)", 256, 640);
  });
/** The paper, held from its top edge. Front faces +z (towards the reader). `flip` 0..1 turns the front page. */
export const Newspaper: React.FC<{ w: number; h: number; flip: number }> = ({ w, h, flip }) => (
  <group>
    {/* page under the front page */}
    <mesh position={[0, -h / 2, -0.004]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={horoPage()} roughness={0.9} side={THREE.FrontSide} />
    </mesh>
    {/* back of the paper */}
    <mesh position={[0, -h / 2, -0.008]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={backTex()} roughness={0.9} />
    </mesh>
    {/* the front page, hinged on its left edge */}
    <group position={[-w / 2, 0, 0]} rotation={[0, -flip * Math.PI * 0.96, 0]}>
      <mesh position={[w / 2, -h / 2, 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={frontPage()} roughness={0.9} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[w / 2, -h / 2, 0.0]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={paperBg} roughness={0.9} />
      </mesh>
    </group>
  </group>
);
