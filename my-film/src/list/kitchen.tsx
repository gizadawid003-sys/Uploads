/* Nan's kitchen, her fridge board, and the bathroom. Everything is a pure function of its props.
 * The board's writing is real pen strokes: the centre lines of the letters of Nan's hand (the HAND font), drawn as ink ribbons once,
 * then written, faded, wiped and inked over by the GPU, so nothing is redrawn while she writes. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { wobble } from "../kit/motion";
import { ROW_Y, Row } from "./board";

const PI = Math.PI, TAU = PI * 2;
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v === undefined ? (v = f()) : v); };
const C = (c: string) => new THREE.Color(c);
const fr = (x: number) => x - Math.floor(x);
type X2 = CanvasRenderingContext2D;
const canvas = (w: number, h: number, f: (x: X2, w: number, h: number) => void, o: { srgb?: boolean; repeat?: boolean; aniso?: number } = {}) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 4; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

/* ------------------------------------------------------------------ shared geometry */
export const BOARD: V3 = [0, 1.16, 0.035];
const BW = 0.7, BH = 0.92, H = 2.6, BACK = -0.35, X0 = -2.9, X1 = 2.4, FRONT = 4.2;
const WINC: V3 = [1.35, 1.35, BACK], WW = 1.15, WH = 1.0;
export const HOLE: V3 = [0.45, H, 1.45];
export const DRAWING: V3 = [-1.75, 1.05, -0.3];
export const KETTLE: V3 = [0.75, 0.82, -0.04];

/* ------------------------------------------------------------------ handwriting: [advance, left, right] of each letter in font units, cap height 660; strokes in % of the letter's box, y down.
 * "/" = the pen lifts, "|" = a corner without lifting, "!" = a piece that Pip's fingertip smears away */
const ADV: Record<string, [number, number, number]> = { A: [488, 24, 469], C: [548, 42, 502], D: [475, 36, 468], E: [442, 41, 427], F: [375, -2, 395], G: [480, 44, 474], H: [468, 55, 433], I: [235, 76, 164], K: [523, 47, 504], L: [372, 27, 344], M: [595, 51, 549], N: [532, 41, 498], O: [556, 42, 521], P: [481, 50, 425], R: [454, 37, 426], S: [459, 34, 440], T: [468, 1, 478], U: [550, 35, 510], W: [616, 29, 604], Y: [442, 20, 430], " ": [230, 0, 0], "+": [420, 40, 380] };
const SK: Record<string, string> = {
  A: "9,97 30,42 50,6|50,6 72,42 90,97/26,53 50,54 77,56", C: "93,9 66,6 40,10 17,28 9,50 13,72 28,90 48,94 70,89 93,81", D: "10,5 12,50 16,96/10,5 40,13 72,30 90,50 90,70 72,83 40,87 8,85",
  E: "12,6 13,50 13,94/12,7 50,7 92,6/10,44 45,45 78,44/13,94 50,95 85,94", F: "20,8 20,50 20,94/8,6 50,6 93,7/20,46 50,47 80,46", G: "90,12 72,6 50,9 25,24 10,50 14,74 30,90 50,93 70,88 84,75 84,60 75,50 55,51/86,60 87,95",
  H: "11,8 12,50 13,95/88,6 88,50 87,95/12,47 50,49 88,49", I: "50,5 48,50 50,95", K: "9,5 11,50 14,95/88,6 55,40 15,57|45,44 72,70 92,94", L: "18,6 13,50 13,92|13,92 50,94 90,92",
  M: "9,95 8,50 8,7|8,7 13,30 28,45 50,46 72,36 90,6|90,6 91,50 92,95", N: "8,95 10,50 11,12|11,12 45,50 85,93|85,93 90,50 90,6", O: "55,6 30,10 12,30 8,50 15,75 35,92 55,93 75,86 90,62 90,42 82,17 65,7 48,6",
  P: "10,8 11,50 11,95/10,9 30,6 55,6 80,12 90,25 85,42 65,50 40,50 12,47", R: "10,8 11,50 11,95/10,9 35,6 65,8 88,22 78,40 50,51 20,56|20,56 45,66 70,80 88,95", S: "88,12 68,6 40,7 15,18 13,30 35,42 70,52 90,67 82,85 60,93 35,91 8,83",
  T: "8,6 50,6 93,5/50,7 49,50 49,95", U: "11,7 9,35 14,70 35,91 55,93 75,85 91,55 91,30 88,6", W: "7,6 13,50 20,94|20,94 35,70 50,45|50,45 63,70 76,94|76,94 85,55 93,6", Y: "7,5 30,28 48,48/93,5 65,30 48,48 48,95", "+": "50,25 50,75/20,50 80,50",
};
const KIDSK: Record<string, string> = { ...SK, M: "7,95 9,50 11,8|11,8 28,48 44,90|44,90 52,48 60,6|!60,6 78,50 95,94", P: "14,4 11,50 9,97/8,12 40,2 78,10 88,28 66,46 14,54" };
type Rib = { p: [number, number][]; extra: boolean; letter: number; w: number };
type Ink = { ribs: Rib[]; tl: { t: number; x: number; y: number; z: number }[]; w: number; cap: number; ends: number[] };
type InkO = { cap: number; sx?: number; seed?: number; kid?: boolean };
const inkCache = new Map<string, Ink>();
/** letters laid out from x = 0, baseline y = 0, in metres */
const writeOut = (text: string, o: InkO): Ink => {
  const key = `${text}|${o.cap}|${o.sx}|${o.seed}|${o.kid}`, hit = inkCache.get(key); if (hit) return hit;
  const { cap, sx = 1, seed = 1, kid = false } = o, u = cap / 660, ribs: Rib[] = [], tl: Ink["tl"] = [], ends: number[] = [];
  let x = 0, T = 0, last: [number, number] | null = null, firstL = true;
  [...text].forEach((ch, i) => {
    const m = ADV[ch] ?? ADV[" "], r = (n: number) => hash(seed * 13.7 + i * 7.31 + n) - 0.5, W = kid ? 1.9 : 1;
    if (SK[ch]) {
      const sc = 1 + r(1) * (kid ? 0.3 : 0.07), ro = r(2) * (kid ? 0.2 : 0.06), dy = r(3) * cap * (kid ? 0.16 : 0.05), sh = (kid ? 0.05 : 0.03) + r(4) * 0.06, cx = (m[1] + m[2]) / 2 * u * sx;
      let sk = (kid ? KIDSK : SK)[ch]; if (kid && ch === "L" && firstL) { sk = "18,6 13,50 13,92|!13,92 50,94 90,90"; firstL = false; }
      sk.split("/").forEach((st) => st.split("|").forEach((sg) => {
        const extra = sg[0] === "!", raw = sg.replace("!", "").split(" ").map((q) => q.split(",").map(Number) as [number, number]);
        const P = raw.map(([a, b], j) => {
          const lx = (m[1] + (a / 100) * (m[2] - m[1])) * u * sx - cx + r(10 + j + a) * cap * 0.028 * W, ly = (1 - b / 100 - 0.5) * cap * sc + r(30 + j + b) * cap * 0.022 * W;
          return new THREE.Vector3(x + cx + lx * Math.cos(ro) - ly * Math.sin(ro) + ly * sh, cap / 2 + dy + lx * Math.sin(ro) + ly * Math.cos(ro), 0);
        });
        const cv = new THREE.CatmullRomCurve3(P, false, "centripetal"), len = cv.getLength(), n = Math.max(6, Math.round(len / (cap / 26))), pts = cv.getSpacedPoints(n).map((q) => [q.x, q.y] as [number, number]);
        if (last) { const d = Math.hypot(pts[0][0] - last[0], pts[0][1] - last[1]); if (d > cap * 0.03) { const D = d * 0.5 + cap * 0.12, l = last; for (let q = 1; q < 6; q++) { const k = q / 6; tl.push({ t: T + D * k, x: lerp(l[0], pts[0][0], smooth(k)), y: lerp(l[1], pts[0][1], smooth(k)), z: Math.sin(k * PI) }); } T += D; } }
        pts.forEach((q, j) => { if (j) T += len / n; tl.push({ t: T, x: q[0], y: q[1], z: 0 }); }); last = pts[pts.length - 1];
        ribs.push({ p: pts, extra, letter: i, w: 1 + r(5) * 0.16 * W });
      }));
    }
    x += (m[0] + (kid ? 0 : 15)) * u * sx * (kid && ch === " " ? 0.8 : 1); ends.push(T);
  });
  tl.forEach((q) => (q.t /= T));
  const out = { ribs, tl, w: x, cap, ends: ends.map((e) => e / T) }; inkCache.set(key, out); return out;
};
/** a ribbon of ink with round ends, as one path (no seams), widening where the pen rests */
const ribPath = (P: Path2D, r: Rib, half: number, px: (x: number) => number, py: (y: number) => number, k: number, seed: number) => {
  const p = r.p, n = p.length, L: [number, number][] = [], R: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    const w = half * r.w * (1 + 0.05 * wobble(i * 0.13, 1, seed) + 0.03 * wobble(i * 0.9, 1, seed + 5) + 0.12 * Math.exp(-(i ** 2) / 5) + 0.09 * Math.exp(-((n - 1 - i) ** 2) / 4));
    L.push([px(p[i][0] + nx * w), py(p[i][1] + ny * w)]); R.push([px(p[i][0] - nx * w), py(p[i][1] - ny * w)]);
  }
  P.moveTo(...L[0]); for (let i = 1; i < n; i++) P.lineTo(...L[i]); for (let i = n - 1; i >= 0; i--) P.lineTo(...R[i]); P.closePath();
  for (const [i, e] of [[0, 1.12], [n - 1, 1.09]] as const) { const q = half * r.w * e * k; P.moveTo(px(p[i][0]) + q, py(p[i][1])); P.arc(px(p[i][0]), py(p[i][1]), q, 0, TAU); P.closePath(); }
};
/** simple handwriting on any canvas (labels, the big drawing) */
const scrawl = (x: X2, text: string, cx: number, cy: number, cap: number, color: string, thick = 0.14, seed = 3, kid = false) => {
  const I = writeOut(text, { cap: 1, seed, kid }), P = new Path2D(); I.ribs.forEach((r, i) => ribPath(P, r, thick / 2, (a) => cx + (a - I.w / 2) * cap, (b) => cy - (b - 0.5) * cap, cap, i + seed)); x.fillStyle = color; x.fill(P);
};

/* ------------------------------------------------------------------ the rows on the board */
type Look2 = { cap: number; sx: number; x: number; h: number; half: number; seed: number };
const STY: Record<Row["id"], Look2> = {
  someone: { cap: 0.047, sx: 0.885, x: -0.317, h: 0.1, half: 0.0036, seed: 21 }, shoes: { cap: 0.083, sx: 1, x: -0.312, h: 0.136, half: 0.0064, seed: 4 }, defrost: { cap: 0.083, sx: 1, x: -0.308, h: 0.136, half: 0.0064, seed: 9 },
  cat: { cap: 0.081, sx: 0.985, x: -0.313, h: 0.136, half: 0.0063, seed: 14 }, grow: { cap: 0.083, sx: 0.93, x: -0.31, h: 0.136, half: 0.0066, seed: 31 }, snail: { cap: 0.122, sx: 0.76, x: -0.318, h: 0.196, half: 0.0082, seed: 44 },
};
export const TEXTS: Record<Row["id"], string> = { someone: "SOMEONE TO LOOK AFTER", shoes: "NO SHOES", defrost: "DEFROST", cat: "FEED THE CAT", grow: "GROW UP", snail: "PIP IS SMALL" };
const TAIL = { cap: 0.056, sx: 0.93, h: 0.092, half: 0.0052, seed: 52, gap: 0.03 };
const rowInk = (id: Row["id"], text = TEXTS[id]) => { const s = STY[id], kid = id === "snail"; return writeOut(kid ? text.replace("SNAIL", "SMALL") : text, { cap: s.cap, sx: s.sx, seed: s.seed, kid }); };
/** the added words shrink to whatever room is left beside their row */
const tailInk = (id: Row["id"], text = "NOT YET") => { const free = 0.324 - (STY[id].x + rowInk(id).w + TAIL.gap), w = writeOut(text, { cap: TAIL.cap, sx: TAIL.sx, seed: TAIL.seed }).w, k = Math.min(1, free / w); return writeOut(text, { cap: Math.round(TAIL.cap * Math.sqrt(k) * 1e4) / 1e4, sx: Math.round(TAIL.sx * Math.sqrt(k) * 1e3) / 1e3, seed: TAIL.seed }); };
/** ends of a row's writing in board metres: [left, right, middle y, cap height] */
export const rowBox = (id: Row["id"], text?: string): [number, number, number, number] => { const s = STY[id]; return [s.x, s.x + rowInk(id, text).w, ROW_Y[id], s.cap]; };
/** world position of the middle of a row's words */
export const rowAt = (id: Row["id"]): V3 => { const b = rowBox(id); return [BOARD[0] + (b[0] + b[1]) / 2, BOARD[1] + b[2], BOARD[2]]; };
/** world position of the pen tip while row `id` is `k` written. part "tail" = the words added after it */
export const penAt = (id: Row["id"], k: number, part: "row" | "tail" = "row", text?: string): V3 => {
  const s = STY[id], r = rowInk(id), I = part === "row" ? rowInk(id, text) : tailInk(id, text), ox = part === "row" ? s.x : s.x + r.w + TAIL.gap, oy = ROW_Y[id] - I.cap / 2 + (part === "tail" ? 0.006 : 0);
  const q = clamp01(k), tl = I.tl; let i = tl.findIndex((a) => a.t >= q); if (i < 0) i = tl.length - 1; const b = tl[i], a = tl[Math.max(0, i - 1)], f = b.t > a.t ? (q - a.t) / (b.t - a.t) : 1;
  return [BOARD[0] + ox + lerp(a.x, b.x, f), BOARD[1] + oy + lerp(a.y, b.y, f), BOARD[2] + 0.001 + 0.014 * lerp(a.z, b.z, f)];
};
/** left and right of a row's wiped part. The snail row rubs out only the last word up to wipe 1, the rest from 1 to 2 */
const wiped = (id: Row["id"], w: number, text?: string): [number, number] => {
  const b = rowBox(id, text), a = b[0] - 0.03, z = b[1] + 0.05; if (id !== "snail") return [a - 1, lerp(a, z, w)];
  const I = rowInk(id, text), r = I.ribs.find((q) => q.letter === 7)!, s0 = STY[id].x + Math.min(...r.p.map((q) => q[0])) - 0.02; return [lerp(s0, a, clamp01(w - 1)), lerp(s0, z, clamp01(w))];
};
/** where the middle of the cloth has to be (on the glass) so that it hides the edge of a row that is `w` wiped */
export const clothAt = (id: Row["id"], w: number): V3 => [BOARD[0] + wiped(id, w)[1], BOARD[1] + ROW_Y[id], BOARD[2]];

const PXM = 3600, INKC = "#0f2a86", OLDC = "#7f8fb4";
type Strip = { ink: THREE.Texture; ord: THREE.Texture };
const strips = new Map<string, Strip>();
/** ink R = the row, G = the same in thick fresh ink (or, for Pip's scrawl, the pieces that get smeared), B = how dark the ink pooled (or the smudge) */
const strip = (key: string, I: Ink, ox: number, w: number, h: number, half: number, kid: boolean): Strip => {
  const old = strips.get(key); if (old) return old;
  const W = Math.round(w * PXM), HH = Math.round(h * PXM), oy = (h - I.cap) / 2, px = (x: number) => (x + ox) * PXM, py = (y: number) => HH - (y + oy) * PXM;
  const ink = canvas(W, HH, (x) => {
    x.fillStyle = "#000"; x.fillRect(0, 0, W, HH); x.globalCompositeOperation = "lighter";
    const main = new Path2D(), two = new Path2D(); I.ribs.forEach((r, i) => { if (!kid || !r.extra) ribPath(main, r, half, px, py, PXM, i); if (!kid) ribPath(two, r, half * 1.46, px, py, PXM, i); else if (r.extra) ribPath(two, r, half, px, py, PXM, i); });
    x.fillStyle = "#f00"; x.fill(main); x.fillStyle = "#0f0"; x.fill(two);
    if (!kid) {
      for (const [r, i] of I.ribs.map((r, i) => [r, i] as const)) {
        const one = new Path2D(); ribPath(one, r, half * 1.6, px, py, PXM, i); x.save(); x.clip(one); x.fillStyle = "rgb(0,0,26)"; x.fill(one);
        x.filter = `blur(${0.0005 * PXM}px)`; x.lineWidth = half * 0.36 * PXM; x.strokeStyle = "rgb(0,0,20)"; const e = new Path2D(); ribPath(e, r, half * 0.98, px, py, PXM, i); x.stroke(e); x.strokeStyle = "rgb(0,0,26)"; x.stroke(one); x.filter = "none";
        for (let q = 0; q < 6; q++) { const off = (hash(i * 3 + q) - 0.5) * half * 1.7; x.lineWidth = half * PXM * (0.05 + 0.16 * hash(q + i)); x.strokeStyle = `rgb(0,0,${Math.round(16 + 34 * hash(i + q * 5))})`; x.beginPath(); r.p.forEach((p, j) => { const a = r.p[Math.max(0, j - 1)], b = r.p[Math.min(r.p.length - 1, j + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, X = px(p[0] - ((b[1] - a[1]) / d) * off), Y = py(p[1] + ((b[0] - a[0]) / d) * off); if (j) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke(); }
        for (const p of [r.p[0], r.p[r.p.length - 1]]) { const R = half * 2 * PXM, g = x.createRadialGradient(px(p[0]), py(p[1]), 0, px(p[0]), py(p[1]), R); g.addColorStop(0, "rgb(0,0,44)"); g.addColorStop(0.5, "rgb(0,0,24)"); g.addColorStop(1, "rgb(0,0,0)"); x.fillStyle = g; x.fillRect(px(p[0]) - R, py(p[1]) - R, R * 2, R * 2); }
        x.restore();
      }
    } else { // what a fingertip the size of a bus leaves behind: the lost strokes dragged down and to the right
      x.filter = `blur(${0.0016 * PXM}px)`;
      for (let q = 0; q < 26; q++) { const f = q / 25, dx = f * 0.034 * PXM + (hash(q) - 0.5) * 5, dy = f * 0.012 * PXM + 4 * Math.sin(q); x.save(); x.translate(dx, dy); x.fillStyle = `rgba(0,0,255,${0.085 * (1 - f) + 0.02})`; x.fill(two); x.restore(); }
      x.filter = "none"; x.fillStyle = "rgba(0,0,255,0.05)"; x.fill(main);
    }
  }, { srgb: false, aniso: 8 });
  const Q = 6, ow = Math.ceil(W / Q), oh = Math.ceil(HH / Q), A = new Float32Array(ow * oh).fill(9), u = PXM / Q;
  for (const [R, only] of [[half * (kid ? 1.35 : 1.75), 0], [half * 3.4, 1]] as const) {
    const cp = only ? A.slice() : A; for (const q of I.tl) { if (q.z > 0.01) continue; const cx = (q.x + ox) * u, cy = (q.y + oy) * u, rr = R * u, y0 = Math.max(0, Math.floor(cy - rr)), y1 = Math.min(oh - 1, Math.ceil(cy + rr)), x0 = Math.max(0, Math.floor(cx - rr)), x1 = Math.min(ow - 1, Math.ceil(cx + rr)); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const at = j * ow + i; if (cp[at] === 9 && A[at] === 9 && (i - cx) ** 2 + (j - cy) ** 2 < rr * rr) A[at] = q.t; } }
  }
  const half16 = new Uint16Array(A.length); for (let i = 0; i < A.length; i++) half16[i] = THREE.DataUtils.toHalfFloat(Math.min(2, A[i]));
  const ord = new THREE.DataTexture(half16, ow, oh, THREE.RedFormat, THREE.HalfFloatType); ord.minFilter = ord.magFilter = THREE.LinearFilter; ord.needsUpdate = true;
  const s = { ink, ord }; strips.set(key, s); return s;
};
/** light from the room itself, for the paints that do not look at the reflections */
const AMB = { value: new THREE.Vector3(0.27, 0.235, 0.18) };
const PLANE = new THREE.PlaneGeometry(1, 1);
const InkStrip: React.FC<{ s: Strip; at: V3; w: number; h: number; k: number; fade?: number; wipe?: [number, number]; bold?: number; strike?: [number, number, number]; smear?: number; kid?: boolean; gap?: [number, number, number, number]; rz?: number }> = ({ s, at, w, h, k, fade = 0, wipe, bold = 0, strike, smear = 0, kid = false, gap, rz = 0 }) => {
  const [m, u] = useMemo(() => {
    const u = { tInk: { value: null as THREE.Texture | null }, tOrd: { value: null as THREE.Texture | null }, uSz: { value: new THREE.Vector2() }, uO: { value: new THREE.Vector2() }, uK: { value: 0 }, uFade: { value: 0 }, uW: { value: new THREE.Vector2(-9, -9) }, uB: { value: 0 }, uSt: { value: new THREE.Vector3(0, 0, 0) }, uSm: { value: 0 }, uKid: { value: 0 }, uGp: { value: new THREE.Vector4(9, 0, 9, 0) }, uC: { value: C(INKC) }, uOld: { value: C(OLDC) }, uAmb: AMB };
    const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    m.onBeforeCompile = (q) => {
      Object.assign(q.uniforms, u);
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=uv;");
      q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>
        varying vec2 vB; uniform sampler2D tInk,tOrd; uniform vec2 uSz,uO,uW; uniform vec4 uGp; uniform float uK,uFade,uB,uSm,uKid; uniform vec3 uC,uOld,uSt,uAmb;
        float hh(float n){ return fract(sin(n*91.7)*4373.3); } float nn(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(hh(i),hh(i+1.),f); }`)
        .replace("#include <color_fragment>", `
        vec2 P=uO+vB*uSz, vQ=vB; if(P.x>uGp.x) vQ.x+=uGp.y/uSz.x; if(P.x>uGp.z) vQ.x+=uGp.w/uSz.x; vec3 I=texture2D(tInk,vQ).rgb; float od=texture2D(tOrd,vQ).r, e=0.004;
        float on=smoothstep(od-e,od+e,uK*(1.+2.*e)-e), ink=I.r*on, dens=I.b, top=0.;
        if(uKid>.5){ ink=max(ink, I.g*on*(1.-uSm)); ink=max(ink, I.b*0.5*uSm*(1.-I.r)*on); dens=0.35+0.3*nn(P.x*160.+P.y*60.); }
        else top=I.g*smoothstep(od-e,od+e,uB*(1.+2.*e)-e);
        if(uSt.z>0.){ float y=(P.y-uO.y-uSz.y*.5)-0.004*sin(P.x*21.)-0.0025; float s=smoothstep(.0052,.0045,abs(y))*step(uSt.x,P.x)*step(P.x,mix(uSt.x,uSt.y,uSt.z)); ink=max(ink,s); }
        if(uW.y>-8.){ float fx=uW.y-0.05*abs(P.y-uO.y-uSz.y*.5)/uSz.y+0.006*nn(P.y*150.), w=smoothstep(fx+.003,fx-.008,P.x)*smoothstep(uW.x-.004,uW.x+.01,P.x);
          if(w>0.){ float sm=0.,v=0.,st=nn(P.y*420.)*.6+nn(P.y*1300.)*.4; for(int i=1;i<9;i++){ float d=float(i)*.0085; vec2 c=vQ-vec2(d,0.0012*sin(d*90.))/uSz; float a=1.-float(i)/10.; vec3 q=texture2D(tInk,c).rgb; sm+=max(q.r,q.g*step(.01,uB+uKid))*a*step(0.,c.x); v+=a; } sm=sm/v*smoothstep(.35,.95,st)*(.10+.5*exp(-(fx-P.x)/.07));
            ink=mix(ink, ink*.05+sm*.55, w); } }
        float a1=ink*mix(.94+.06*dens, .37, uFade); vec3 c1=mix(uC*(1.1-1.0*dens), uOld, uFade); float a2=top*(.93+.07*dens); vec3 c2=uC*(1.08-1.1*dens);
        float A=a2+a1*(1.-a2); if(A<.004) discard; diffuseColor=vec4((c2*a2+c1*a1*(1.-a2))/A, A);`);
      q.fragmentShader = q.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*uAmb;");
    };
    m.customProgramCacheKey = () => "k-ink"; return [m, u] as const;
  }, []);
  useEffect(() => () => m.dispose(), [m]);
  useLayoutEffect(() => { u.tInk.value = s.ink; u.tOrd.value = s.ord; u.uSz.value.set(w, h); u.uO.value.set(at[0] - w / 2, at[1] - h / 2); u.uK.value = k; u.uFade.value = fade; u.uW.value.set(...(wipe ?? [-9, -9])); u.uB.value = bold; u.uSt.value.set(...(strike ?? [0, 0, 0])); u.uSm.value = smear; u.uKid.value = kid ? 1 : 0; u.uGp.value.set(...(gap ?? [9, 0, 9, 0] as [number, number, number, number])); });
  return <mesh geometry={PLANE} material={m} position={at} rotation={[0, 0, rz]} scale={[w, h, 1]} renderOrder={3} />;
};
/** once the M and the L have lost a leg the A and the last L move up, so that it reads SNAIL at a glance */
const snailGap = (I: Ink, sm: number): [number, number, number, number] => {
  const xs = (l: number, ex: boolean) => I.ribs.filter((q) => q.letter === l && (ex || !q.extra)).flatMap((q) => q.p.map((v) => v[0])), k = smooth((sm - 0.52) / 0.2), N = Math.max(...xs(8, false)), A = Math.min(...xs(9, true)), L1 = Math.max(...xs(10, false)), L2 = Math.min(...xs(11, true));
  const d = Math.max(0, A - N - 0.026) * k; return [STY.snail.x + N + 0.0125, d, STY.snail.x + L1 - d + 0.0125, Math.max(0, L2 - L1 - 0.030) * k];
};
const RowInk: React.FC<{ r: Row; smear?: number }> = ({ r, smear }) => {
  const s = STY[r.id], kid = r.id === "snail", I = rowInk(r.id, r.text), w = 0.692, x0 = -w / 2, wp = r.wipe && r.wipe > 0 ? wiped(r.id, r.wipe, r.text) : undefined;
  const st = strip(`${r.id}|${kid ? "" : r.text}`, I, s.x - x0, w, s.h, s.half, kid), tl = r.tail, J = tl && tl.k > 0 ? tailInk(r.id, tl.text) : null, tw = J ? J.w + 0.03 : 0;
  return (
    <>
      {(r.k > 0 || (r.bold ?? 0) > 0) && <InkStrip s={st} at={[0, ROW_Y[r.id], 0.0006]} w={w} h={s.h} k={r.k} fade={r.fade} wipe={wp} bold={r.bold} strike={r.strike ? [s.x - 0.012, s.x + I.w + 0.004, r.strike] : undefined} smear={smear ?? (r.text.endsWith("SNAIL") ? 1 : 0)} kid={kid} gap={kid ? snailGap(I, smear ?? (r.text.endsWith("SNAIL") ? 1 : 0)) : undefined} />}
      {J && <InkStrip s={strip(`tail|${r.id}|${tl!.text}`, J, 0.015, tw, TAIL.h, TAIL.half, false)} at={[s.x + I.w + TAIL.gap - 0.015 + tw / 2, ROW_Y[r.id] + 0.006, 0.0008]} w={tw} h={TAIL.h} k={tl!.k} wipe={wp} />}
    </>
  );
};

/* ------------------------------------------------------------------ baked paint: one mesh, colour + roughness + metal per corner */
type P = { at?: V3; rot?: V3; s?: V3 | number; r?: number; m?: number; ao?: number };
const O = new THREE.Object3D();
class Bake {
  list: THREE.BufferGeometry[] = [];
  add(g0: THREE.BufferGeometry, col: string | ((p: THREE.Vector3) => THREE.Color), { at = [0, 0, 0], rot = [0, 0, 0], s = 1, r = 0.6, m = 0, ao = 0.22 }: P = {}) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()), n = g.attributes.position.count, c = new Float32Array(n * 3), rm = new Float32Array(n * 2), v = new THREE.Vector3(), base = typeof col === "string" ? C(col) : null;
    g.computeBoundingBox(); const b = g.boundingBox!, hh = Math.max(1e-4, b.max.y - b.min.y), pos = g.attributes.position;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); const k = 1 - ao * (1 - smooth((v.y - b.min.y) / hh / 0.45)), q = base ?? (col as (p: THREE.Vector3) => THREE.Color)(v); c[i * 3] = q.r * k; c[i * 3 + 1] = q.g * k; c[i * 3 + 2] = q.b * k; rm[i * 2] = r; rm[i * 2 + 1] = m; }
    for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("rm", new THREE.BufferAttribute(rm, 2));
    O.position.set(...at); O.rotation.set(...rot); if (typeof s === "number") O.scale.setScalar(s); else O.scale.set(...s); O.updateMatrix(); g.applyMatrix4(O.matrix); const N = g.attributes.normal; for (let i = 0; i < n; i++) { const l = Math.hypot(N.getX(i), N.getY(i), N.getZ(i)); if (!(l > 0.01)) N.setXYZ(i, 0, 1, 0); } this.list.push(g); return this;
  }
  box(w: number, h: number, d: number, c: string, at: V3, o: P & { e?: number } = {}) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(o.e ?? 0.012, w / 2.01, h / 2.01, d / 2.01)), c, { ...o, at }); }
  cyl(r0: number, r1: number, h: number, c: string, at: V3, o: P & { n?: number } = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.n ?? 20), c, { ...o, at }); }
  ball(r: number | V3, c: string | ((p: THREE.Vector3) => THREE.Color), at: V3, o: P = {}) { return this.add(new THREE.SphereGeometry(1, 18, 12), c, { ...o, at, s: r }); }
  lathe(pts: [number, number][], c: string | ((p: THREE.Vector3) => THREE.Color), at: V3, o: P & { n?: number } = {}) { return this.add(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), o.n ?? 26), c, { ...o, at }); }
  tube(pts: V3[], r: number, c: string, o: P & { n?: number; k?: number } = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), o.n ?? Math.max(6, pts.length * 5), r, o.k ?? 7), c, { ao: 0, ...o }); }
  done() { const g = mergeGeometries(this.list)!; this.list = []; return g; }
}
/** cloth and leaves with a texture position */
const plate = (w: number, h: number, u0: number, v0: number, u1: number, v1: number, at: V3, rot: V3 = [0, 0, 0]) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i))); O.position.set(...at); O.rotation.set(...rot); O.scale.setScalar(1); O.updateMatrix(); g.applyMatrix4(O.matrix); return g; };

/* ------------------------------------------------------------------ room paint: sun through the window as a moving patch of light, a hole in the roof, and the hush at the end */
const RU = { uT: { value: 0 }, uQ: { value: 0 }, uHole: { value: 0 }, uSun: { value: new THREE.Vector3(0.35, 0.75, -0.8) }, uSunC: { value: new THREE.Color() }, uFoc: { value: new THREE.Vector3(-0.1, 1.15, 0.3) }, uAmb: AMB };
const ROOMV = "varying vec3 vWP,vWN;", ROOMF = `varying vec3 vWP,vWN; uniform float uT,uQ,uHole; uniform vec3 uSun,uSunC,uFoc,uAmb;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec3 sunAt(vec3 p, vec3 n){ vec3 c=vec3(0.); float s=(p.z+0.35)/(-uSun.z), nd=dot(n,normalize(uSun));
  if(s>.02&&nd>0.){ vec2 q=p.xy+uSun.xy*s-vec2(${WINC[0]},${WINC[1]}); float e=.008+.018*s; float a=smoothstep(.505+e,.505-e,abs(q.x))*smoothstep(-.47-e,-.47+e,q.y)*smoothstep(.36+e,.36-e,q.y);
    if(a>0.){ a*=1.-.85*smoothstep(.022+e,.022-e*.4,abs(q.x))*.9; a*=1.-.8*smoothstep(.02+e,.02-e*.4,abs(q.y-.06)); a*=.55+.45*smoothstep(.25,.6,n2(q*7.+vec2(.25*sin(uT*.7),.2*sin(uT*.9)))+smoothstep(-.32,-.05,q.y)); c+=uSunC*a*nd; } }
  if(uHole>.01){ vec2 q=p.xz+vec2(.10,.06)*(2.6-p.y)-vec2(${HOLE[0]},${HOLE[2]}); c+=vec3(1.5,1.4,1.2)*uHole*smoothstep(.72,.42,length(q))*max(n.y,0.)*step(p.y,2.55); }
  if(uQ>.01&&n.z>.3&&p.z<.3){ vec2 q=vec2(p.x+.30*(p.y-1.2)-.03+.004*sin(uT*.6),p.y-1.2-.12*p.x); float a=smoothstep(.41,.35,abs(q.x))*smoothstep(.60,.53,abs(q.y)); a*=1.-.5*smoothstep(.032,.008,abs(q.x))-.0; a*=1.-.45*smoothstep(.032,.008,abs(q.y-.08)); a*=.72+.28*smoothstep(.3,.65,n2(q*6.+vec2(.2*sin(uT*.6),.15*sin(uT*.8)))); c+=vec3(1.0,.60,.24)*.46*uQ*a; }
  return c; }
vec3 dimAt(vec3 p){ if(uQ<.001) return vec3(1.); float d=distance(p*vec3(1.,.9,.8),uFoc*vec3(1.,.9,.8)); float k=exp(-d*d/1.15); return mix(vec3(1.), mix(vec3(.34,.27,.33),vec3(1.12,1.0,.84),k), uQ); }`;
type Paint = { key: string; rm?: boolean; color?: string; head?: string; rough?: string; vert?: string; vhead?: string; alpha?: boolean };
const room = (m: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial, o: Paint) => {
  m.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, RU);
    q.vertexShader = q.vertexShader.replace("#include <common>", `#include <common>\n${ROOMV}\nuniform float uT;\n${o.rm ? "attribute vec2 rm; varying vec2 vRM;" : ""}${o.vhead ?? ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${o.vert ?? ""}\n${o.rm ? "vRM=rm;" : ""}`)
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);");
    q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\n${ROOMF}\n${o.rm ? "varying vec2 vRM;" : ""}${o.head ?? ""}`).replace("#include <color_fragment>", `#include <color_fragment>\n${o.color ?? ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${o.rm ? "roughnessFactor=vRM.x;" : ""}${o.rough ?? ""}`).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${o.rm ? "metalnessFactor=vRM.y;" : ""}`)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*sunAt(vWP,normalize(vWN)*(gl_FrontFacing?1.:-1.));" + (m instanceof THREE.MeshLambertMaterial ? "\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*uAmb;" : ""))
      .replace("#include <opaque_fragment>", "outgoingLight*=dimAt(vWP); if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<1e3)) outgoingLight=vec3(.1);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `k-${o.key}`; return m;
};
const bakedM = lazy(() => room(new THREE.MeshStandardMaterial({ vertexColors: true }), { key: "baked", rm: true }));

/* ------------------------------------------------------------------ soft puffs: steam, plaster dust, bubbles of light */
type Puff = { p: V3; s: number; o: number; c?: string; r?: number };
const puffT = lazy(() => canvas(128, 128, (x) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 30 * Math.sqrt(hash(i)), r = 18 + 16 * hash(i + 9), X = 64 + d * Math.cos(a), Y = 64 + d * Math.sin(a), g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, "rgba(255,255,255,0.22)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } }, { srgb: false }));
const puffM = (add: boolean) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { m: { value: puffT() } }, vertexShader: "attribute vec4 aC; varying vec4 vC; varying vec2 q; void main(){ vC=aC; vec4 w=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); vec2 a=instanceMatrix[0].xy,b=instanceMatrix[1].xy; q=uv; w.xy+=a*position.x+b*position.y; gl_Position=projectionMatrix*w; }", fragmentShader: "uniform sampler2D m; varying vec4 vC; varying vec2 q; void main(){ float a=texture2D(m,q).a*vC.a; if(a<.003) discard; gl_FragColor=vec4(vC.rgb,a); }" });
const PUFFN = lazy(() => puffM(false)), PUFFA = lazy(() => puffM(true));
export const Puffs: React.FC<{ list: Puff[]; glow?: boolean; max?: number }> = ({ list, glow, max = 48 }) => {
  const ref = useRef<THREE.InstancedMesh>(null), g = useMemo(() => { const q = new THREE.PlaneGeometry(1, 1); q.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); return q; }, [max]);
  useLayoutEffect(() => { const m = ref.current; if (!m) return; const a = g.attributes.aC as THREE.InstancedBufferAttribute, c = new THREE.Color(); let n = 0; for (const q of list) { if (n >= max || q.o < 0.004) continue; O.position.set(...q.p); O.rotation.set(0, 0, q.r ?? 0); O.scale.setScalar(q.s); O.updateMatrix(); m.setMatrixAt(n, O.matrix); c.set(q.c ?? "#fff"); a.setXYZW(n++, c.r, c.g, c.b, q.o); } m.count = n; m.instanceMatrix.needsUpdate = true; a.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[g, glow ? PUFFA() : PUFFN(), max]} frustumCulled={false} renderOrder={8} />;
};
const Many: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; n: number; f: (i: number, o: THREE.Object3D) => string | void; cast?: boolean }> = ({ g, m, n, f, cast }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { const q = ref.current; if (!q) return; const c = new THREE.Color(); for (let i = 0; i < n; i++) { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.setScalar(1); const k = f(i, O); O.updateMatrix(); q.setMatrixAt(i, O.matrix); if (k) q.setColorAt(i, c.set(k)); } q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[g, m, n]} frustumCulled={false} castShadow={cast} receiveShadow />;
};
/** dust that hangs in the air and lights up where the sun crosses it */
const MOTES = lazy(() => { const g = new THREE.BufferGeometry(), n = 260, a = new Float32Array(n * 3), b = new Float32Array(n); for (let i = 0; i < n; i++) { a[i * 3] = hash(i * 3); a[i * 3 + 1] = hash(i * 5 + 1); a[i * 3 + 2] = hash(i * 7 + 2); b[i] = hash(i * 11); } g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("aS", new THREE.BufferAttribute(b, 1)); return g; });
const motesM = lazy(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...RU, uH: { value: 960 }, uK: { value: 1 } }, vertexShader: `uniform float uT,uH,uQ,uHole; uniform vec3 uSun; attribute float aS; varying float vA; void main(){ vec3 p=position; p+=vec3(.021*uT*(aS-.4)+.03*sin(uT*.6+aS*40.), -.012*uT*(.4+aS)+.02*sin(uT*.8+aS*70.), .03*sin(uT*.5+aS*90.)); p=fract(p); p=vec3(-1.7,.05,-.25)+p*vec3(3.6,2.4,3.4); float s=(p.z+.35)/(-uSun.z); vec2 q=p.xy+uSun.xy*s-vec2(${WINC[0]},${WINC[1]}); float a=smoothstep(.62,.4,abs(q.x))*smoothstep(.55,.35,abs(q.y)); float h=uHole*smoothstep(.75,.4,length(p.xz-vec2(${HOLE[0]},${HOLE[2]}))); vA=(.10+.8*a+.8*h+.25*uQ)*(.4+.6*abs(sin(uT*(.7+aS)+aS*50.))); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(26.,max(1.2,(.0035+.006*aS*aS)*uH*projectionMatrix[1][1]/-m.z)); }`, fragmentShader: "varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.88,.62,smoothstep(.5,.05,d)*vA*.8); }" }));
const Motes: React.FC<{ k?: number }> = ({ k = 1 }) => { const { size, viewport } = useThree(); useLayoutEffect(() => { motesM().uniforms.uH.value = size.height * viewport.dpr * 0.5; motesM().uniforms.uK.value = k; }); return <points geometry={MOTES()} material={motesM()} frustumCulled={false} renderOrder={9} />; };

/* ------------------------------------------------------------------ pen, string, cloth */
const penG = lazy(() => { const B = new Bake(); B.lathe([[0.0012, 0], [0.0024, 0.001], [0.0028, 0.006], [0.005, 0.011]], INKC, [0, 0, 0], { r: 0.5, ao: 0, n: 16 }); B.lathe([[0.005, 0.011], [0.0074, 0.0125], [0.0078, 0.022], [0.0098, 0.027], [0.0102, 0.034]], "#24243a", [0, 0, 0], { r: 0.35, ao: 0, n: 20 }); B.lathe([[0.0102, 0.034], [0.0108, 0.036], [0.0108, 0.128], [0.0104, 0.131]], (p) => (p.y > 0.044 && p.y < 0.052 ? C(INKC) : p.y > 0.06 && p.y < 0.105 ? C("#d8452f") : C("#e9e3d6")), [0, 0, 0], { r: 0.28, ao: 0, n: 22 }); B.lathe([[0.0104, 0.131], [0.009, 0.133], [0, 0.133]], "#e9e3d6", [0, 0, 0], { ao: 0, n: 20 }); B.cyl(0.0109, 0.0109, 0.0028, "#e9e3d6", [0, 0.071, 0], { r: 0.3, ao: 0 }); B.cyl(0.0109, 0.0109, 0.0014, "#e9e3d6", [0, 0.098, 0], { r: 0.3, ao: 0 }); return B.done(); });
const capG = lazy(() => { const B = new Bake(); B.lathe([[0.0116, 0], [0.0122, 0.001], [0.012, 0.03], [0.0105, 0.04], [0.006, 0.0425], [0, 0.043]], "#d2301f", [0, 0, 0], { r: 0.22, ao: 0.1, n: 22 }); for (let i = 0; i < 9; i++) B.box(0.0016, 0.022, 0.0016, "#b82415", [0.0119 * Math.cos((i / 9) * TAU), 0.017, 0.0119 * Math.sin((i / 9) * TAU)], { e: 0.0007 }); B.box(0.004, 0.03, 0.003, "#e23a26", [0, 0.02, 0.0135], { e: 0.0014, r: 0.25 }); return B.done(); });
/** marker: the tip is at `at`, the barrel runs along its own +y. k: 1 = cap off, posted on the end, 0 = cap on */
export const Pen: React.FC<{ at: V3; rot?: V3; k?: number; s?: number }> = ({ at, rot = [0.95, 0, -0.55], k = 1, s = 1 }) => {
  const q = clamp01(k); return <group position={at} rotation={new THREE.Euler(...rot, "ZXY")} scale={s}><mesh geometry={penG()} material={bakedM()} castShadow /><mesh geometry={capG()} material={bakedM()} position={[0, q > 0.5 ? 0.112 : 0.032, 0]} rotation={[q > 0.5 ? 0 : PI, 0.5, 0]} castShadow /></group>;
};
const PENROT: V3 = [0.95, 0, -0.55];
/** other end of the pen, where the string is tied */
const penEnd = (at: V3, rot: V3, s = 1): V3 => { const v = new THREE.Vector3(0, 0.153 * s, 0).applyEuler(new THREE.Euler(...rot, "ZXY")); return [at[0] + v.x, at[1] + v.y, at[2] + v.z]; };
const stringM = lazy(() => new THREE.MeshStandardMaterial({ color: "#cfc3a6", roughness: 0.9 }));
const Cord: React.FC<{ a: V3; b: V3; len: number; t: number; r?: number }> = ({ a, b, len, t, r = 0.0016 }) => {
  const g = useMemo(() => { const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), sag = Math.sqrt(Math.max(0.0004, (len * len - d * d) * 0.19)), pts = Array.from({ length: 12 }, (_, i) => { const k = i / 11, s = 4 * k * (1 - k); return new THREE.Vector3(lerp(a[0], b[0], k) + 0.004 * s * Math.sin(t * 1.7), Math.max(lerp(a[1], b[1], k) - sag * s, -9), lerp(a[2], b[2], k) + 0.012 * s + 0.004 * s * Math.sin(t * 1.3 + 1)); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, r, 5); }, [a, b, len, t, r]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={stringM()} castShadow />;
};
const dusterT = lazy(() => canvas(1024, 1024, (x, W) => {
  x.fillStyle = "#eeb52c"; x.fillRect(0, 0, W, W); for (let i = 0; i < 46; i++) { const X = hash(i) * W, Y = hash(i + 50) * W, r = 60 + 120 * hash(i + 9), g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, i % 2 ? "rgba(255,214,90,0.20)" : "rgba(196,128,18,0.14)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
  for (let j = 0; j < 171; j++) for (let i = 0; i < 171; i++) { const u = (i + j) & 1; x.fillStyle = u ? `rgba(255,232,150,${0.2 + 0.2 * hash(i * 171 + j)})` : `rgba(140,84,10,${0.14 + 0.16 * hash(i * 7 + j * 131)})`; x.fillRect(i * 6 + 0.6, j * 6 + 0.6, 4.8, 4.8); }
  for (let i = 0; i < 500; i++) { x.strokeStyle = `rgba(255,240,180,${0.1 + 0.2 * hash(i)})`; x.lineWidth = 1; x.beginPath(); const X = hash(i * 3) * W, Y = hash(i * 5) * W, a = hash(i * 7) * TAU; x.moveTo(X, Y); x.quadraticCurveTo(X + 9 * Math.cos(a), Y + 9 * Math.sin(a), X + 14 * Math.cos(a + 0.8), Y + 14 * Math.sin(a + 0.8)); x.stroke(); }
  for (let s = 0; s < 4; s++) { x.save(); x.translate(W / 2, W / 2); x.rotate((s * PI) / 2); x.translate(-W / 2, -W / 2); const g = x.createLinearGradient(0, 0, 0, 74); g.addColorStop(0, "rgba(255,216,96,0.55)"); g.addColorStop(0.8, "rgba(255,216,96,0.12)"); g.addColorStop(0.9, "rgba(110,60,0,0.45)"); g.addColorStop(1, "rgba(110,60,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, 74); x.lineCap = "round"; for (let i = 0; i < 36; i++) { const X = (i + 0.5) * (W / 36), j = (hash(i + s * 40) - 0.5) * 6; for (const [c, w, o] of [["rgba(90,10,0,0.4)", 11, 2], ["#cf2b1d", 8, 0], ["rgba(255,150,120,0.55)", 2.2, -1.5]] as const) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(X + o, 3); x.lineTo(X + j + o, 50); x.lineTo(X + W / 36 + o, 50 + (hash(i) - 0.5) * 4); x.stroke(); } } x.restore(); }
}));
const dusterM = lazy(() => new THREE.MeshStandardMaterial({ map: dusterT(), bumpMap: dusterT(), bumpScale: 1.6, roughness: 0.95, side: THREE.DoubleSide }));
const PROF: [number, number][] = [[-0.115, 0.004], [-0.085, 0.009], [-0.05, 0.026], [-0.015, 0.052], [0.022, 0.07], [0.058, 0.071], [0.084, 0.053], [0.09, 0.029], [0.086, 0.011], [0.104, 0.003]];
const prof = (v: number): [number, number] => { const x = clamp01(v) * (PROF.length - 1), i = Math.min(PROF.length - 2, Math.floor(x)), f = x - i, p = (j: number) => PROF[Math.max(0, Math.min(PROF.length - 1, j))], h = (k: 0 | 1) => { const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }; return [h(0), h(1)]; };
/** how far above the glass a hand on the duster sits (s = 1) */
export const CLOTH_GRIP: V3 = [0, 0.005, 0.066];
/** yellow duster. `at` = the middle of it on the glass, its own +z points off the glass, its curling front edge faces its own +y (turn it with rz: -PI/2 = wiping to the right). About 0.26 x 0.22 m */
export const Cloth: React.FC<{ t: number; at: V3; ry?: number; rz?: number; rx?: number; squash?: number; s?: number }> = ({ t, at, ry = 0, rz = 0, rx = 0, squash = 0, s = 1 }) => {
  const NU = 60, NV = 46, g = useMemo(() => { const q = new THREE.PlaneGeometry(1, 1, NU, NV); return q; }, []);
  useEffect(() => () => g.dispose(), [g]);
  useLayoutEffect(() => {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const n = j * (NU + 1) + i, u = (i / NU) * 2 - 1, v = j / NV, [y0, z0] = prof(v), [y1, z1] = prof(Math.min(1, v + 0.01)), [y2, z2] = prof(Math.max(0, v - 0.01)), dl = Math.hypot(y1 - y2, z1 - z2) || 1, ny = -(z1 - z2) / dl, nz = (y1 - y2) / dl;
      const env = smooth(v / 0.25) * (0.5 + 0.8 * smooth((v - 0.35) / 0.4)), side = Math.abs(u) ** 3.2, f = env * (0.0085 * Math.sin(u * 8.5 + 1.4 * Math.sin(v * 4.2 + t * 1.1) + 0.6) + 0.0048 * Math.sin(u * 19 - v * 7 + t * 1.9) + 0.0022 * Math.sin(u * 37 + v * 11 - t * 2.6)), front = smooth((v - 0.72) / 0.28);
      const fall = 1 - 0.62 * smooth(side), hem = front * 0.012 * Math.sin(u * 11 + t * 1.6 + 0.8 * Math.sin(u * 4)), back = (1 - smooth(v / 0.3)) * 0.01 * Math.sin(u * 9 + 2 + t * 0.8);
      const x = u * 0.13 * (1 - 0.1 * Math.sin(v * PI) + 0.05 * Math.sin(v * 9 + u * 3)) + 0.006 * Math.sin(v * 12 + u * 5 + t), y = y0 + ny * f + hem + back - 0.02 * side * smooth((v - 0.4) / 0.4), z = (z0 + nz * f * 0.9) * fall;
      p.setXYZ(n, x * (1 + 0.14 * squash), y * (1 + 0.12 * squash), Math.max(0.0012 + 0.0016 * Math.abs(Math.sin(u * 14 + v * 5)), z * (1 - 0.5 * squash))); uv.setXY(n, i / NU, v);
    }
    p.needsUpdate = true; uv.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  });
  return <mesh geometry={g} material={dusterM()} position={at} rotation={[rx, ry, rz]} scale={s} castShadow receiveShadow />;
};

/* ------------------------------------------------------------------ the board */
const boardT = lazy(() => canvas(1400, 1840, (x, W, HH) => {
  const s = 2000, g = x.createLinearGradient(0, 0, W, HH); g.addColorStop(0, "#e9e8e1"); g.addColorStop(0.5, "#ece9e1"); g.addColorStop(1, "#e2e0da"); x.fillStyle = g; x.fillRect(0, 0, W, HH);
  const old = (tx: string, cx: number, cy: number, cap: number, ro: number, a: number) => { x.save(); x.translate(cx * s + W / 2, HH / 2 - cy * s); x.rotate(ro); for (let i = 0; i < 12; i++) { x.globalAlpha = a / 7; x.filter = `blur(${3 + i * 0.7}px)`; scrawl(x, tx, i * 5 - 20, 2 * Math.sin(i), cap * s, "#54679c", 0.17, 8); } x.restore(); x.filter = "none"; x.globalAlpha = 1; };
  old("TEA", 0.2, 0.2, 0.075, 0.06, 0.075); old("MILK", 0.12, -0.33, 0.085, -0.03, 0.06); old("PLUM CAKE", 0.02, 0.03, 0.06, 0.04, 0.05); old("HAIR CUT", -0.1, -0.23, 0.05, -0.05, 0.055);
  for (let i = 0; i < 46; i++) { const X = hash(i) * W, Y = hash(i + 7) * HH, L = 180 + 420 * hash(i + 3), w = 14 + 60 * hash(i + 5), a = (hash(i + 11) - 0.5) * 0.9; x.save(); x.translate(X, Y); x.rotate(a); x.filter = "blur(7px)"; x.fillStyle = i % 3 ? "rgba(110,122,160,0.028)" : "rgba(255,255,255,0.16)"; x.beginPath(); x.ellipse(0, 0, L / 2, w / 2, 0, 0, TAU); x.fill(); x.restore(); } x.filter = "none";
  for (let i = 0; i < 150; i++) { x.strokeStyle = i % 2 ? "rgba(70,74,92,0.075)" : "rgba(255,255,255,0.35)"; x.lineWidth = 0.7 + hash(i) * 0.8; const X = hash(i * 3) * W, Y = hash(i * 5) * HH, a = (hash(i * 7) - 0.5) * 1.4, L = 20 + 150 * hash(i * 9) ** 2; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + L * 0.5 * Math.cos(a), Y + L * 0.5 * Math.sin(a) + 5, X + L * Math.cos(a), Y + L * Math.sin(a)); x.stroke(); }
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(60,62,84,${0.05 + 0.13 * hash(i)})`; x.beginPath(); x.arc(hash(i * 2.3) * W, hash(i * 4.1) * HH, 0.6 + 1.5 * hash(i + 1) ** 3, 0, TAU); x.fill(); }
  const e = (x0: number, y0: number, x1: number, y1: number, r: [number, number, number, number]) => { const q = x.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, "rgba(60,54,70,0.30)"); q.addColorStop(1, "rgba(60,54,70,0)"); x.fillStyle = q; x.fillRect(...r); }; e(0, 0, 0, 44, [0, 0, W, 44]); e(0, 0, 22, 0, [0, 0, 22, HH]); e(W, 0, W - 26, 0, [W - 26, 0, 26, HH]); e(0, HH, 0, HH - 18, [0, HH - 18, W, 18]);
}));
const boardM = lazy(() => room(new THREE.MeshStandardMaterial({ map: boardT(), roughness: 0.3, envMapIntensity: 0.55 }), { key: "board" }));
const frameG = lazy(() => {
  const B = new Bake(), wood = (p: THREE.Vector3) => C("#c98a45").lerp(C("#9a5f2a"), clamp01(0.35 + 0.5 * Math.sin(p.y * 60 + 6 * Math.sin(p.x * 9) + p.x * 17) * 0.6)), w = 0.026, hw = BW / 2 + w / 2 - 0.002, hh = BH / 2 + w / 2 - 0.002;
  for (const s of [-1, 1]) { B.add(new RoundedBoxGeometry(w, BH + 2 * w, 0.03, 3, 0.008), wood, { at: [s * hw, 0, -0.002], r: 0.45, ao: 0 }); B.add(new THREE.CapsuleGeometry(w / 2, BW + 0.004, 4, 12), wood, { at: [0, s * hh, -0.003], rot: [0, 0, PI / 2], s: [1, 1, 1.05], r: 0.45, ao: 0 }); }
  B.box(BW + 0.03, BH + 0.03, 0.02, "#7a5230", [0, 0, -0.0215], { ao: 0 });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.ball([0.0062, 0.0062, 0.0045], "#d9b25a", [a * hw, b * hh, 0.0135], { r: 0.25, m: 0.9, ao: 0 });
  B.box(0.34, 0.012, 0.042, "#b87a3a", [0.1, -BH / 2 - w - 0.002, 0.012], { e: 0.005, r: 0.5 }); B.box(0.34, 0.016, 0.006, "#c98a45", [0.1, -BH / 2 - w + 0.004, 0.031], { e: 0.0028, r: 0.5 });
  B.add(new THREE.TorusGeometry(0.008, 0.0022, 8, 16), "#d9b25a", { at: [0.363, 0.466, 0.017], r: 0.25, m: 0.9, ao: 0 });
  B.ball([0.021, 0.0185, 0.011], (p) => (Math.abs(p.x) < 0.09 || Math.hypot(p.x - 0.45, p.y - 0.3) < 0.26 || Math.hypot(p.x + 0.45, p.y - 0.3) < 0.26 || Math.hypot(p.x - 0.5, p.y + 0.45) < 0.2 || Math.hypot(p.x + 0.5, p.y + 0.45) < 0.2 ? C("#2a1c22") : C("#d8322a")), [-0.349, 0.462, 0.016], { r: 0.2, ao: 0.1 }); B.ball([0.011, 0.009, 0.009], "#2a1c22", [-0.349, 0.482, 0.017], { r: 0.25 });
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + PI / 2, r = i % 2 ? 0.011 : 0.022; if (i) star.lineTo(r * Math.cos(a), r * Math.sin(a)); else star.moveTo(r * Math.cos(a), r * Math.sin(a)); } B.add(new THREE.ExtrudeGeometry(star, { depth: 0.004, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3 }), "#eeb52c", { at: [-0.36, -0.44, 0.014], r: 0.3, ao: 0 });
  return B.done();
});
const ANCH: V3 = [0.363, 0.46, 0.02];
export type BoardProps = { rows: Row[]; t: number; pen?: { row: Row["id"]; k: number; part?: "row" | "tail" } | null; smear?: number };
/** the board, centred on its own origin with the glass at z = 0 (Kitchen puts it at BOARD). pen undefined = it hangs on its string, null = somebody else has it */
export const Board: React.FC<BoardProps> = ({ rows, t, pen, smear }) => {
  const sw = 0.05 * Math.sin(t * 1.9) + 0.02 * Math.sin(t * 3.1), rot: V3 = pen ? PENROT : [0.06, 0, sw], w = pen ? penAt(pen.row, pen.k, pen.part) : null, tip: V3 = w ? [w[0] - BOARD[0], w[1] - BOARD[1], w[2] - BOARD[2]] : [0.383 + 0.28 * Math.sin(sw), 0.11, 0.02], end = penEnd(tip, rot);
  return (
    <group>
      <mesh geometry={PLANE} material={boardM()} scale={[BW, BH, 1]} receiveShadow renderOrder={-5} />
      <mesh geometry={frameG()} material={bakedM()} castShadow receiveShadow renderOrder={-4} />
      {rows.map((r) => <RowInk key={r.id} r={r} smear={r.id === "snail" ? smear : undefined} />)}
      {pen !== null && <><Pen at={tip} rot={rot} k={1} /><Cord a={ANCH} b={end} len={pen ? Math.max(0.2, Math.hypot(ANCH[0] - end[0], ANCH[1] - end[1], ANCH[2] - end[2]) * 1.035) : 0.2} t={t} /></>}
    </group>
  );
};

/* ------------------------------------------------------------------ paper things: calendar, photos, labels, clock face. One picture, 4 x 4 cells */
const CELL = 512;
const paperT = lazy(() => canvas(CELL * 4, CELL * 4, (x) => {
  const cell = (i: number, f: () => void) => { x.save(); x.beginPath(); x.rect((i % 4) * CELL, Math.floor(i / 4) * CELL, CELL, CELL); x.clip(); x.translate((i % 4) * CELL, Math.floor(i / 4) * CELL); f(); x.restore(); };
  const fill = (c: string) => { x.fillStyle = c; x.fillRect(0, 0, CELL, CELL); }, disc = (X: number, Y: number, a: number, b: number, c: string, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, a, b, r, 0, TAU); x.fill(); };
  const face = (X: number, Y: number, R: number, nan: boolean) => { if (nan) { disc(X, Y - R * 1.02, R * 0.4, R * 0.34, "#b9bcc8"); disc(X, Y - R * 0.3, R * 1.06, R * 0.82, "#c9ccd6"); } disc(X, Y, R, R * 0.92, nan ? "#e8842a" : "#f59a2c"); if (!nan) { disc(X + R * 0.2, Y - R * 1.02, R * 0.34, R * 0.15, "#5aa04a", -0.5); } for (const s of [-1, 1]) { disc(X + s * R * 0.34, Y - R * 0.08, R * 0.15, R * 0.19, "#2a1a1c"); disc(X + s * R * 0.3, Y - R * 0.15, R * 0.05, R * 0.06, "#fff"); if (nan) { x.strokeStyle = "#c9912e"; x.lineWidth = R * 0.06; x.beginPath(); x.arc(X + s * R * 0.34, Y - R * 0.06, R * 0.27, 0, TAU); x.stroke(); } } x.strokeStyle = "#7a2a14"; x.lineWidth = R * 0.07; x.lineCap = "round"; x.beginPath(); x.arc(X, Y + R * 0.14, R * 0.34, 0.25, PI - 0.25); x.stroke(); };
  cell(0, () => { fill("#efe6d2"); const g = x.createLinearGradient(0, 0, 0, 230); g.addColorStop(0, "#7fc4e4"); g.addColorStop(1, "#cfe6e0"); x.fillStyle = g; x.fillRect(18, 18, 476, 214); disc(400, 80, 36, 36, "#f7d060"); disc(140, 262, 210, 92, "#79b25e"); disc(400, 276, 220, 86, "#5f9f52"); x.fillStyle = "#efe6d2"; x.fillRect(0, 232, 512, 280); for (let i = 0; i < 4; i++) disc(150 + i * 62, 196 - (i % 2) * 14, 17, 12, "#e9e4d8"); scrawl(x, "AUGUST", 256, 268, 44, "#c0392b", 0.17); for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const n = r * 7 + c; x.fillStyle = n < 24 ? "#8d8574" : "#c4bba6"; x.fillRect(44 + c * 62, 312 + r * 38, 22, 5); x.strokeStyle = "#d8cdb4"; x.lineWidth = 2; x.strokeRect(38 + c * 62, 302 + r * 38, 50, 32); if (n < 16) { x.strokeStyle = "#c0392b"; x.lineWidth = 5; x.beginPath(); x.moveTo(44 + c * 62, 308 + r * 38); x.lineTo(80 + c * 62, 328 + r * 38); x.stroke(); } } });
  cell(1, () => { fill("#efe9dc"); x.fillStyle = "#a9d3dc"; x.fillRect(34, 34, 444, 380); disc(256, 440, 330, 80, "#8cbf6a"); x.fillStyle = "#efe9dc"; x.fillRect(0, 414, 512, 98); face(180, 270, 92, true); face(330, 290, 84, false); });
  cell(2, () => { fill("#f0e7d4"); x.fillStyle = "#5fb3d4"; x.fillRect(26, 26, 460, 300); disc(256, 340, 360, 70, "#ecd08a"); disc(110, 100, 40, 40, "#f9e08a"); x.fillStyle = "#d8452f"; x.beginPath(); x.moveTo(300, 280); x.lineTo(300, 110); x.lineTo(400, 240); x.fill(); x.fillStyle = "#e9e4d8"; x.beginPath(); x.moveTo(290, 280); x.lineTo(290, 140); x.lineTo(220, 250); x.fill(); disc(300, 292, 90, 18, "#7a4a2c"); x.fillStyle = "#f0e7d4"; x.fillRect(0, 326, 512, 186); scrawl(x, "WISH YOU HERE", 256, 420, 50, "#2f6f9c", 0.16); });
  cell(3, () => { x.clearRect(0, 0, 512, 512); fill("#f1e8d4"); disc(256, 256, 250, 250, "#f3ecdc"); for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, l = i % 5 ? 8 : 30; x.strokeStyle = i % 5 ? "#9a917e" : "#2d2a30"; x.lineWidth = i % 5 ? 4 : 13; x.lineCap = "round"; x.beginPath(); x.moveTo(256 + 226 * Math.sin(a), 256 - 226 * Math.cos(a)); x.lineTo(256 + (226 - l) * Math.sin(a), 256 - (226 - l) * Math.cos(a)); x.stroke(); } disc(256, 330, 34, 24, "#e2574a"); disc(236, 320, 15, 11, "#e2574a"); });
  cell(4, () => { fill("#dfe8d6"); disc(256, 470, 300, 110, "#7fae62"); face(256, 270, 130, false); });
  cell(5, () => { fill("#f3ead6"); for (let i = 0; i < 9; i++) { x.fillStyle = "rgba(90,130,170,0.35)"; x.fillRect(30, 130 + i * 40, 452, 3); x.fillStyle = "rgba(60,58,80,0.55)"; x.fillRect(40, 112 + i * 40, 200 + 200 * hash(i), 9); } scrawl(x, "SCONES", 256, 66, 60, "#b8352c", 0.17); });
  cell(6, () => { fill("#f1ebdf"); x.lineCap = "round"; x.lineWidth = 14; x.strokeStyle = "#3f78c4"; x.strokeRect(150, 230, 210, 190); x.strokeStyle = "#d8452f"; x.beginPath(); x.moveTo(120, 240); x.lineTo(256, 110); x.lineTo(392, 240); x.stroke(); x.strokeStyle = "#5a9a48"; x.beginPath(); for (let i = 0; i < 25; i++) x.lineTo(20 + i * 20, 440 + (i % 2) * 24); x.stroke(); x.strokeStyle = "#eeb52c"; x.beginPath(); x.arc(420, 90, 44, 0, TAU); x.stroke(); });
  cell(7, () => { fill("#f1ebdf"); face(256, 300, 150, true); x.strokeStyle = "#d86aa6"; x.lineWidth = 26; x.beginPath(); x.arc(256, 330, 190, 0.4, PI - 0.4); x.stroke(); });
  [["TEA", "#2f8f86"], ["SUGAR", "#c0392b"], ["FLOUR", "#3f6fa8"], ["RICE", "#b8752c"], ["CAKE", "#efe4cc"], ["GOOD SCONES", "#2f8f86"], ["PLUMS", "#7a3f86"], ["PEAS", "#4f8f48"]].forEach(([w, c], i) => cell(8 + i, () => { fill(i === 4 ? "#c0392b" : "#f2e9d4"); x.strokeStyle = c; x.lineWidth = 16; x.strokeRect(30, 130, 452, 252); scrawl(x, w, 256, 256, Math.min(150, 700 / w.length), c, 0.18); }));
}));
const card = (i: number, w: number, h: number, at: V3, rot: V3 = [0, 0, 0], crop: [number, number, number, number] = [0, 0, 1, 1]) => { const c = i % 4, r = Math.floor(i / 4), e = 0.004; return plate(w, h, (c + lerp(e, 1 - e, crop[0])) / 4, 1 - (r + lerp(e, 1 - e, crop[3])) / 4, (c + lerp(e, 1 - e, crop[2])) / 4, 1 - (r + lerp(e, 1 - e, crop[1])) / 4, at, rot); };
const LAB: [number, number, number, number] = [0.04, 0.24, 0.96, 0.76];
const papersG = lazy(() => mergeGeometries([
  card(0, 0.24, 0.3, [-0.71, 1.4, -0.335], [0, 0, 0.012]), card(1, 0.15, 0.15, [-0.29, 0.5, 0.004], [0, 0, 0.06]), card(2, 0.17, 0.17, [0.03, 0.45, 0.004], [0, 0, -0.05]), card(6, 0.17, 0.17, [0.3, 0.52, 0.004], [0, 0, 0.05]), card(5, 0.13, 0.15, [-0.06, 0.24, 0.004], [0, 0, 0.08]), card(7, 0.13, 0.13, [0.24, 0.27, 0.004], [0, 0, -0.07]),
  card(4, 0.17, 0.2, [-1.2, 2.115, -0.196], [-0.12, 0, 0]), card(1, 0.2, 0.17, [-2.42, 2.1, -0.196], [-0.12, 0.1, 0]),
  card(8, 0.11, 0.06, [0.74, 2.13, -0.098], [0, 0, 0], LAB), card(9, 0.11, 0.06, [0.94, 2.115, -0.098], [0, 0, 0], LAB), card(10, 0.11, 0.06, [1.14, 2.13, -0.098], [0, 0, 0], LAB), card(11, 0.09, 0.05, [1.33, 2.11, -0.108], [0, 0, 0], LAB), card(14, 0.08, 0.045, [1.5, 2.1, -0.113], [0, 0, 0], LAB), card(15, 0.08, 0.045, [1.66, 2.1, -0.113], [0, 0, 0], LAB),
  card(12, 0.17, 0.09, [-0.2, 1.955, -0.027], [0, 0, 0], LAB),
])!);
const papersM = lazy(() => room(new THREE.MeshLambertMaterial({ map: paperT() }), { key: "paper" }));

/* gingham: curtains, tea towels, table cloth. aS = how much it sways */
const ginghamT = lazy(() => canvas(128, 128, (x) => { x.fillStyle = "#efe4d0"; x.fillRect(0, 0, 128, 128); x.fillStyle = "rgba(200,48,38,0.55)"; x.fillRect(0, 0, 64, 128); x.fillRect(0, 0, 128, 64); x.fillStyle = "rgba(255,255,255,0.06)"; for (let i = 0; i < 128; i += 4) { x.fillRect(i, 0, 1.5, 128); x.fillRect(0, i, 128, 1.5); } }, { repeat: true }));
const drape = (w: number, h: number, folds: number, depth: number, at: V3, o: { ry?: number; sway?: number; scallop?: boolean; tie?: number; n?: number; half?: boolean } = {}) => {
  const nu = o.n ?? 28, nv = 10, g = new THREE.PlaneGeometry(w, h, nu, nv), p = g.attributes.position, uv = g.attributes.uv, s = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = 1 - uv.getY(i), nip = 1 - (o.tie ?? 0) * Math.exp(-(((v - 0.62) / 0.16) ** 2)); let y = p.getY(i); if (o.scallop) y += v * 0.02 * Math.abs(Math.sin(u * PI * folds)); p.setXYZ(i, p.getX(i) * nip, y, depth * (0.45 + 0.55 * v) * Math.sin(u * TAU * folds + 0.8 * Math.sin(v * 3)) + 0.012 * v); s[i] = (o.sway ?? 0.01) * v * v; uv.setXY(i, u * w * 9 * 1.25, v * h * 9); }
  g.setAttribute("aS", new THREE.BufferAttribute(s, 1)); O.position.set(...at); O.rotation.set(0, o.ry ?? 0, 0); O.scale.setScalar(1); O.updateMatrix(); g.applyMatrix4(O.matrix); g.computeVertexNormals(); return g;
};
const clothsG = lazy(() => {
  const tab = new THREE.CylinderGeometry(0.47, 0.5, 0.2, 72, 5, true), tp = tab.attributes.position, tu = tab.attributes.uv, ts = new Float32Array(tp.count); for (let i = 0; i < tp.count; i++) { const v = 1 - tu.getY(i), a = tu.getX(i) * TAU, k = 1 + 0.1 * v * Math.sin(a * 11 + Math.sin(a * 3)); tp.setXYZ(i, tp.getX(i) * k + 1.92, tp.getY(i) + 0.53, tp.getZ(i) * k + 2.15); tu.setXY(i, tu.getX(i) * 26, v * 1.8); ts[i] = 0.003 * v; } tab.setAttribute("aS", new THREE.BufferAttribute(ts, 1)); tab.computeVertexNormals();
  const top = new THREE.CircleGeometry(0.47, 40); top.rotateX(-PI / 2); top.translate(1.92, 0.631, 2.15); const q = top.attributes; for (let i = 0; i < q.position.count; i++) q.uv.setXY(i, q.position.getX(i) * 9, q.position.getZ(i) * 9); top.setAttribute("aS", new THREE.BufferAttribute(new Float32Array(q.position.count), 1));
  return mergeGeometries([drape(1.36, 0.2, 9, 0.016, [1.35, 1.83, -0.27], { scallop: true, sway: 0.006, n: 110 }), drape(0.22, 0.98, 3.5, 0.022, [0.79, 1.36, -0.285], { tie: 0.45, sway: 0.022, n: 36 }), drape(0.22, 0.98, 3.5, 0.022, [1.91, 1.36, -0.285], { tie: 0.45, sway: 0.022, n: 36 }),
    drape(0.2, 0.3, 1.2, 0.012, [0.99, 0.5, 0.252], { sway: 0.004 }), drape(0.24, 0.42, 1.5, 0.02, [-1.25, 2.1, 1.05], { sway: 0.03, ry: 0.1 }), drape(0.2, 0.34, 1.5, 0.02, [-2.1, 2.14, 1.05], { sway: 0.03 }), tab, top])!;
});
const clothsM = lazy(() => room(new THREE.MeshLambertMaterial({ map: ginghamT(), side: THREE.DoubleSide }), { key: "gingham", vhead: "attribute float aS;", vert: "transformed+=vec3(.5*sin(uT*1.1+position.x*3.),0.,sin(uT*1.5+position.x*5.+position.y*2.))*aS;" }));

/* leaves and petals: little bent blades, one mesh, they stir */
const leafG = lazy(() => {
  const P: number[] = [], K: number[] = [], S: number[] = [], N: number[] = [];
  const blade = (at: V3, dir: V3, len: number, w: number, c: THREE.Color, sway: number, curl = 0.35) => {
    const d = new THREE.Vector3(...dir).normalize(), up = new THREE.Vector3(0, 1, 0), sd = new THREE.Vector3().crossVectors(d, up); if (sd.lengthSq() < 0.01) sd.set(1, 0, 0); sd.normalize(); const n = new THREE.Vector3().crossVectors(sd, d).normalize(), A = new THREE.Vector3(...at);
    const p = (k: number, s: number) => A.clone().addScaledVector(d, len * k).addScaledVector(sd, s * w).addScaledVector(n, -curl * len * k * k + Math.abs(s) * w * 0.35), pts = [p(0, 0), p(0.35, -1), p(0.35, 0), p(0.35, 1), p(0.75, -0.72), p(0.75, 0), p(0.75, 0.72), p(1, 0)];
    for (const [a, b, q] of [[0, 1, 2], [0, 2, 3], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [4, 7, 5], [5, 7, 6]]) for (const i of [a, b, q]) { const v = pts[i]; P.push(v.x, v.y, v.z); const e = i === 2 || i === 5 ? 1.12 : i === 0 ? 0.6 : 0.94; K.push(c.r * e, c.g * e, c.b * e); S.push(sway * (0.3 + 0.7 * (i / 7))); const nn = n.clone().addScaledVector(sd, i === 1 || i === 4 ? -0.5 : i === 3 || i === 6 ? 0.5 : 0).normalize(); N.push(nn.x, Math.abs(nn.y) + 0.25, nn.z); }
  };
  const G = ["#4f9a45", "#6cb255", "#3b8242", "#86c063"].map(C);
  const pot = (x: number, y: number, z: number, r: number, n: number, fl: string | null, seed: number) => {
    for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, e = hash(i + seed * 9), q = r * 0.4 * Math.sqrt(hash(i * 3 + seed)); blade([x + q * Math.cos(a), y + r * (0.2 + 0.9 * e), z + q * Math.sin(a)], [Math.cos(a), 0.25 + 0.9 * e, Math.sin(a)], r * (0.7 + 0.5 * hash(i * 7)), r * 0.24, G[i % 4], 0.006); }
    if (fl) for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed + 1, q = r * 0.75 * Math.sqrt(hash(i * 5 + seed)), c: V3 = [x + q * Math.cos(a), y + r * (1.35 + 0.65 * hash(i * 9 + seed)), z + q * Math.sin(a)]; for (let j = 0; j < 5; j++) { const b = (j / 5) * TAU + i; blade(c, [Math.cos(b), 0.35 + Math.sin(b) * 0.7, 0.7], r * 0.27, r * 0.13, C(fl).multiplyScalar(0.85 + 0.3 * hash(j + i)), 0.01, 0.1); } }
  };
  pot(0.93, 0.98, -0.24, 0.13, 42, "#e2453a", 1); pot(1.62, 0.97, -0.24, 0.12, 40, "#ef8fb4", 2); pot(1.79, 0.95, -0.25, 0.09, 30, null, 3); pot(1.98, 2.16, -0.2, 0.12, 36, null, 4); pot(-1.72, 2.12, -0.2, 0.09, 30, "#f0b43c", 5);
  // the trailing plant on top of the fridge, spilling down its right shoulder
  pot(0.33, 2.02, -0.16, 0.13, 44, null, 6); for (let v = 0; v < 5; v++) for (let i = 0; i < 15; i++) { const k = i / 15, L = 0.45 + 0.42 * hash(v), x = 0.38 + 0.14 * Math.min(1, k * 5) + 0.02 * Math.sin(i + v), y = 2.04 + 0.05 * Math.sin(k * 6) - L * Math.max(0, k - 0.1), z = -0.22 + v * 0.05 + 0.012 * Math.sin(i * 2); const s = i % 2 ? 1 : -1; blade([x, y, z], [0.55 + 0.3 * hash(i), -0.5, s * 0.7 + 0.2], 0.062 * (1 - 0.35 * k), 0.02, G[(i + v) % 4], 0.012 * k + 0.002, 0.3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setAttribute("aS", new THREE.Float32BufferAttribute(S, 1)); return g;
});
const leafM = lazy(() => room(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: "leaf", vhead: "attribute float aS;", vert: "transformed+=vec3(sin(uT*1.3+position.y*9.),.3*sin(uT*1.9+position.x*7.),cos(uT*1.1+position.x*8.))*aS;" }));

/* ------------------------------------------------------------------ everything solid */
const MINT = "#6fbcab", CREAM = "#e9dcc0", BLUE = "#5d8fa6", WOODC = "#a8693a", CHROME = "#cfd3d6", BRASS = "#d9a441";
const mug = (B: Bake, at: V3, c: string, s = 1, ry = 0) => { B.lathe([[0, 0], [0.036, 0], [0.04, 0.006], [0.04, 0.082], [0.037, 0.085], [0.034, 0.08], [0.034, 0.02], [0, 0.018]], c, at, { s, r: 0.25 }); B.add(new THREE.TorusGeometry(0.024, 0.0065, 8, 14, PI * 1.2), c, { at: [at[0] + 0.039 * s * Math.cos(ry), at[1] + 0.044 * s, at[2] - 0.039 * s * Math.sin(ry)], rot: [0, ry, -PI * 0.6], s, r: 0.25, ao: 0 }); };
const pot = (B: Bake, at: V3, r: number, c = "#c2643a") => B.lathe([[0, 0], [r * 0.7, 0], [r * 0.95, r * 1.25], [r * 1.1, r * 1.25], [r * 1.12, r * 1.6], [r * 0.95, r * 1.62], [r * 0.9, r * 1.4], [0, r * 1.4]], c, at, { r: 0.8 });
const jar = (B: Bake, at: V3, r: number, h: number, fillC: string, lid: string, lvl = 0.75) => { const f = C(fillC), a = C("#cfdcd6"); B.lathe([[0, 0], [r * 0.92, 0], [r, h * 0.05], [r, h * lvl], [r, h * lvl + 0.001], [r, h * 0.82], [r * 0.82, h * 0.9], [r * 0.82, h * 0.93]], (p) => (p.y <= h * lvl + 0.0004 ? f.clone().multiplyScalar(0.85 + 0.35 * hash(Math.floor(p.y * 300) + Math.floor(p.x * 200))) : a), at, { r: 0.12 }); B.cyl(r * 0.92, r * 0.92, h * 0.12, lid, [at[0], at[1] + h * 0.97, at[2]], { r: 0.35 }); };
const plateUp = (B: Bake, at: V3, r: number, c: string, rim: string, lean = -0.16) => B.lathe([[0, 0], [r * 0.6, 0.001], [r * 0.68, 0.006], [r, 0.018], [r * 0.99, 0.023], [r * 0.66, 0.012], [0, 0.008]], (p) => (Math.hypot(p.x, p.z) > r * 0.82 ? C(rim) : C(c)), at, { rot: [PI / 2 + lean, 0, 0], r: 0.2, ao: 0 });
const kitchenG = lazy(() => {
  const B = new Bake();
  /* the fridge */
  const F = new THREE.Shape(), w = 0.47, h0 = 0.07, h1 = 1.82, R = 0.2; F.moveTo(-w + 0.04, h0); F.lineTo(w - 0.04, h0); F.quadraticCurveTo(w, h0, w, h0 + 0.04); F.lineTo(w, h1 - R); F.bezierCurveTo(w, h1 - R * 0.42, w - R * 0.42, h1, w - R, h1); F.lineTo(-w + R, h1); F.bezierCurveTo(-w + R * 0.42, h1, -w, h1 - R * 0.42, -w, h1 - R); F.lineTo(-w, h0 + 0.04); F.quadraticCurveTo(-w, h0, -w + 0.04, h0);
  const ext = (d: number, bv: number) => new THREE.ExtrudeGeometry(F, { depth: d, bevelSize: bv, bevelThickness: bv, bevelSegments: 5, curveSegments: 14 }), smoothN = (g: THREE.BufferGeometry) => g;
  B.add(smoothN(ext(0.2, 0.03)), MINT, { at: [0, 0, -0.32], r: 0.22, ao: 0.3 }); B.add(ext(0.012, 0.001), "#2d4a48", { at: [0, 0, -0.09], ao: 0 }); B.add(smoothN(ext(0.018, 0.03)), (p) => C(MINT).lerp(C("#a5dccb"), clamp01((p.y - 1.3) * 0.7)), { at: [0, 0, -0.048], r: 0.18, ao: 0.16 });
  for (const s of [-1, 1]) B.cyl(0.03, 0.036, 0.06, "#3a3436", [s * 0.36, 0.03, -0.08], { r: 0.5 }); B.box(0.82, 0.05, 0.02, CHROME, [0, 0.1, 0.004], { r: 0.18, m: 1, e: 0.008, ao: 0 });
  B.tube([[-0.428, 0.96, 0.0], [-0.428, 0.98, 0.04], [-0.428, 1.1, 0.054], [-0.428, 1.24, 0.04], [-0.428, 1.26, 0.0]], 0.0125, CHROME, { r: 0.15, m: 1, n: 22, k: 10 }); for (const y of [0.955, 1.265]) B.ball([0.026, 0.026, 0.012], CHROME, [-0.428, y, 0.002], { r: 0.15, m: 1, ao: 0 });
  B.add(new THREE.CapsuleGeometry(0.014, 0.15, 4, 12), CHROME, { at: [0, 1.725, 0.003], rot: [0, 0, PI / 2], r: 0.15, m: 1, ao: 0 }); B.ball([0.03, 0.03, 0.012], "#d8452f", [0, 1.725, 0.008], { r: 0.2, ao: 0 });
  for (const [x, y, c] of [[-0.29, 0.57, "#d8322a"], [0.03, 0.53, "#eeb52c"], [0.3, 0.6, "#3f78c4"], [-0.06, 0.31, "#e07fb8"], [0.24, 0.33, "#d8322a"]] as [number, number, string][]) B.ball([0.014, 0.014, 0.01], c, [x, y, 0.01], { r: 0.2, ao: 0 });
  /* on top of it: tins, eggs, the wireless */
  const tar = (p: THREE.Vector3) => { const a = Math.floor(fr(Math.atan2(p.x, p.z) / TAU * 9) * 3), y = Math.floor(p.y * 26) % 3; return C(a === 0 && y === 0 ? "#efe0bc" : a === 0 || y === 0 ? "#d9573f" : "#a92a22"); };
  B.lathe([[0, 0], [0.128, 0], [0.132, 0.006], ...Array.from({ length: 7 }, (_, i) => [0.132, 0.006 + i * 0.019] as [number, number]), [0.137, 0.12], [0.137, 0.148], [0.13, 0.156], [0, 0.16]], tar, [-0.2, 1.85, -0.16], { n: 54, r: 0.25 }); B.ball(0.016, BRASS, [-0.2, 2.018, -0.16], { r: 0.2, m: 0.9 });
  B.cyl(0.11, 0.11, 0.09, "#e8b9c4", [-0.2, 2.07, -0.16], { r: 0.3, n: 30 }); B.cyl(0.114, 0.114, 0.022, "#efe4cc", [-0.2, 2.12, -0.16], { r: 0.3, n: 30 }); pot(B, [0.33, 1.85, -0.16], 0.105, "#3f78a4");
  B.box(0.2, 0.13, 0.1, "#d8452f", [0.07, 1.915, -0.17], { e: 0.03, r: 0.25 }); B.box(0.105, 0.085, 0.01, "#e9d7ae", [0.04, 1.915, -0.119], { e: 0.004, ao: 0 }); for (let i = 0; i < 6; i++) B.box(0.095, 0.004, 0.004, "#8f6a3c", [0.04, 1.885 + i * 0.012, -0.113], { e: 0.0015, ao: 0 }); B.cyl(0.023, 0.023, 0.012, BRASS, [0.13, 1.935, -0.116], { rot: [PI / 2, 0, 0], r: 0.25, m: 0.8, ao: 0 }); B.cyl(0.013, 0.013, 0.012, "#efe4cc", [0.13, 1.888, -0.116], { rot: [PI / 2, 0, 0], ao: 0 }); B.tube([[0.14, 1.97, -0.19], [0.19, 2.12, -0.2]], 0.0025, CHROME, { r: 0.2, m: 1 });
  /* the cooker */
  B.box(0.58, 0.74, 0.52, CREAM, [0.86, 0.42, -0.06], { e: 0.03, r: 0.22, ao: 0.3 }); B.box(0.6, 0.03, 0.56, "#3a3a44", [0.86, 0.805, -0.06], { e: 0.012, r: 0.3 }); B.box(0.54, 0.05, 0.4, "#2b2a31", [0.86, 0.03, -0.08], { ao: 0 });
  for (const [x, z] of [[0.75, -0.04], [1.02, -0.04]]) { B.cyl(0.115, 0.115, 0.012, "#24232a", [x, 0.822, z], { r: 0.35, n: 28 }); B.add(new THREE.TorusGeometry(0.115, 0.006, 6, 28), CHROME, { at: [x, 0.827, z], rot: [PI / 2, 0, 0], r: 0.2, m: 1, ao: 0 }); }
  for (const [x, wd] of [[0.735, 0.26], [1.005, 0.24]]) { B.box(wd, 0.36, 0.024, "#f0e5cb", [x, 0.44, 0.205], { e: 0.02, r: 0.2 }); B.box(wd * 0.62, 0.16, 0.008, "#33303a", [x, 0.48, 0.217], { e: 0.02, r: 0.12, ao: 0 }); } B.tube([[0.6, 0.655, 0.21], [0.6, 0.655, 0.245], [0.86, 0.655, 0.25], [1.12, 0.655, 0.245], [1.12, 0.655, 0.21]], 0.0085, CHROME, { r: 0.16, m: 1, n: 30, k: 8 });
  for (let i = 0; i < 5; i++) { B.cyl(0.021, 0.021, 0.024, "#c0392b", [0.66 + i * 0.1, 0.725, 0.212], { rot: [PI / 2, 0, 0], r: 0.25, ao: 0 }); B.box(0.005, 0.03, 0.01, "#efe4cc", [0.66 + i * 0.1, 0.727, 0.224], { rot: [0, 0, (hash(i) - 0.5) * 2], e: 0.002, ao: 0 }); }
  /* kettle and pan */
  B.lathe([[0, 0], [0.1, 0], [0.112, 0.012], [0.113, 0.045], [0.098, 0.1], [0.066, 0.138], [0.044, 0.146]], (p) => (p.y > 0.03 && p.y < 0.046 ? C("#efe4cc") : C("#c9302a")), KETTLE, { r: 0.16, n: 34 }); B.lathe([[0.046, 0.143], [0.044, 0.152], [0.02, 0.162], [0, 0.164]], "#c9302a", KETTLE, { r: 0.18 }); B.ball(0.013, "#24232a", [KETTLE[0], KETTLE[1] + 0.174, KETTLE[2]], { r: 0.3 });
  B.tube([[0.83, 0.87, -0.02], [0.875, 0.91, -0.01], [0.895, 0.955, -0.004]], 0.0165, "#c9302a", { r: 0.18, k: 10 }); B.tube([[0.68, 0.93, -0.06], [0.68, 1.02, -0.06], [0.75, 1.055, -0.04], [0.82, 1.02, -0.02], [0.82, 0.93, -0.02]], 0.0095, "#24232a", { r: 0.4, k: 8, n: 26 });
  B.lathe([[0, 0], [0.085, 0], [0.092, 0.01], [0.092, 0.085], [0.098, 0.09]], "#c87f4a", [1.03, 0.828, -0.05], { r: 0.25, m: 0.75 }); B.lathe([[0.096, 0.09], [0.06, 0.104], [0, 0.11]], "#c87f4a", [1.03, 0.828, -0.05], { r: 0.25, m: 0.75 }); B.ball(0.012, "#24232a", [1.03, 0.948, -0.05]); B.tube([[1.09, 0.9, 0.02], [1.15, 0.92, 0.1]], 0.009, "#24232a");
  /* cupboards, sink, tap, dishes */
  B.box(1.26, 0.7, 0.5, BLUE, [1.79, 0.43, -0.08], { e: 0.01, r: 0.55, ao: 0.32 }); B.box(1.26, 0.09, 0.44, "#2f3a44", [1.79, 0.045, -0.1], { ao: 0 }); B.box(1.28, 0.042, 0.56, WOODC, [1.79, 0.801, -0.06], { e: 0.012, r: 0.45 });
  for (let i = 0; i < 3; i++) { const x = 1.375 + i * 0.41; B.box(0.385, 0.58, 0.018, "#6b9fb5", [x, 0.42, 0.176], { e: 0.006, r: 0.5 }); B.box(0.29, 0.47, 0.008, "#557f94", [x, 0.42, 0.184], { e: 0.003, r: 0.55, ao: 0 }); B.box(0.27, 0.45, 0.01, "#6b9fb5", [x, 0.42, 0.185], { e: 0.004, r: 0.5, ao: 0 }); B.ball(0.015, BRASS, [x + 0.15, 0.56, 0.2], { r: 0.22, m: 0.9, ao: 0 }); }
  B.box(0.44, 0.17, 0.12, "#e9e2d2", [1.42, 0.765, 0.17], { e: 0.03, r: 0.18 }); B.box(0.36, 0.012, 0.3, "#c9c4b8", [1.42, 0.826, 0.0], { e: 0.005, r: 0.2, ao: 0 }); B.tube([[1.42, 0.82, -0.24], [1.42, 1.02, -0.24], [1.42, 1.08, -0.2], [1.42, 1.08, -0.13], [1.42, 1.02, -0.1]], 0.0115, BRASS, { r: 0.2, m: 0.95, n: 26, k: 9 }); for (const s of [-1, 1]) { B.cyl(0.013, 0.013, 0.05, BRASS, [1.42 + s * 0.07, 0.85, -0.24], { r: 0.2, m: 0.95 }); B.box(0.05, 0.01, 0.01, BRASS, [1.42 + s * 0.07, 0.882, -0.24], { rot: [0, s * 0.6, 0], r: 0.2, m: 0.95, e: 0.004, ao: 0 }); }
  for (let i = 0; i < 5; i++) plateUp(B, [1.82 + i * 0.035, 0.93, -0.06], 0.1, i % 2 ? "#e9e2d2" : "#a9cbd2", i % 2 ? "#3f78a4" : "#e9e2d2", 0); B.box(0.26, 0.02, 0.2, "#c98a45", [1.89, 0.835, -0.06], { e: 0.006 }); mug(B, [2.12, 0.822, 0.02], "#e2574a", 1.1, 0.4); mug(B, [2.22, 0.822, -0.1], "#eeb52c", 1.1, -0.5); B.lathe([[0, 0], [0.03, 0], [0.034, 0.02], [0.03, 0.11], [0.014, 0.14], [0.014, 0.16]], "#7cc05a", [1.72, 0.822, -0.02], { r: 0.2 }); B.cyl(0.012, 0.008, 0.02, "#d8322a", [1.72, 0.992, -0.02]);
  /* window: frame, bars, sill, pots */
  const [wx, wy, wz] = WINC, WF = "#efe6d4"; for (const s of [-1, 1]) { B.box(0.055, WH + 0.1, 0.09, WF, [wx + s * (WW / 2 + 0.012), wy, wz + 0.02], { r: 0.4, ao: 0 }); B.box(WW + 0.12, 0.055, 0.09, WF, [wx, wy + s * (WH / 2 + 0.012), wz + 0.02], { r: 0.4, ao: 0 }); } B.box(0.034, WH, 0.04, WF, [wx, wy, wz], { r: 0.4, ao: 0 }); B.box(WW, 0.03, 0.036, WF, [wx, wy + 0.06, wz], { r: 0.4, ao: 0 }); B.box(WW + 0.22, 0.032, 0.21, WF, [wx, wy - WH / 2 - 0.014, wz + 0.1], { r: 0.38, ao: 0 });
  pot(B, [0.93, 0.852, -0.24], 0.066); pot(B, [1.62, 0.852, -0.24], 0.06, "#d99a4a"); pot(B, [1.79, 0.852, -0.25], 0.045); B.tube([[0.66, 1.915, -0.255], [1.35, 1.922, -0.255], [2.04, 1.915, -0.255]], 0.009, BRASS, { r: 0.22, m: 0.9 }); for (const x of [0.65, 2.05]) B.ball(0.02, BRASS, [x, 1.915, -0.255], { r: 0.22, m: 0.9 });
  /* shelf of jars over the window */
  B.box(1.75, 0.03, 0.2, WOODC, [1.5, 2.035, -0.24], { e: 0.008, r: 0.5 }); for (const x of [0.72, 1.4, 2.25]) B.tube([[x, 2.02, -0.15], [x, 1.97, -0.24], [x, 1.93, -0.335]], 0.008, "#5a4a44"); 
  jar(B, [0.74, 2.05, -0.17], 0.068, 0.2, "#3a2a22", "#c98a45", 0.8); jar(B, [0.94, 2.05, -0.17], 0.068, 0.17, "#e6dcc8", "#c98a45", 0.7); jar(B, [1.14, 2.05, -0.17], 0.068, 0.2, "#e9dfca", "#c98a45", 0.62); jar(B, [1.33, 2.05, -0.17], 0.058, 0.16, "#e3d2a4", "#c0392b", 0.75); jar(B, [1.5, 2.05, -0.17], 0.053, 0.13, "#6c2f6a", "#d8452f", 0.82); jar(B, [1.66, 2.05, -0.17], 0.053, 0.13, "#7fa83e", "#d8452f", 0.82); B.lathe([[0, 0], [0.05, 0], [0.066, 0.05], [0.05, 0.11], [0.04, 0.13], [0.052, 0.155]], (p) => (p.y > 0.06 && p.y < 0.085 ? C("#3f78a4") : C("#ebe3d2")), [1.82, 2.05, -0.18], { r: 0.2 }); pot(B, [1.98, 2.05, -0.2], 0.058, "#e0d5bd"); B.ball([0.08, 0.05, 0.05], "#d99a4a", [2.2, 2.09, -0.18]);
  /* rail between fridge and window: ladle, slice, oven glove */
  B.tube([[0.52, 1.6, -0.31], [0.71, 1.6, -0.31]], 0.006, BRASS, { r: 0.25, m: 0.9 }); B.tube([[0.555, 1.6, -0.3], [0.553, 1.36, -0.3]], 0.0055, CHROME, { r: 0.2, m: 1 }); B.ball([0.036, 0.03, 0.03], CHROME, [0.553, 1.335, -0.285], { r: 0.2, m: 1 }); B.tube([[0.61, 1.6, -0.3], [0.612, 1.4, -0.3]], 0.006, "#c98a45"); B.box(0.05, 0.075, 0.01, "#c98a45", [0.612, 1.365, -0.3], { e: 0.004 }); B.box(0.085, 0.14, 0.03, "#e2574a", [0.68, 1.5, -0.305], { e: 0.014, r: 0.9 }); B.ball([0.022, 0.04, 0.016], "#e2574a", [0.725, 1.505, -0.305], { rot: [0, 0, -0.5], r: 0.9 }); B.box(0.088, 0.03, 0.033, "#efe4cc", [0.68, 1.565, -0.305], { e: 0.01, r: 0.9, ao: 0 });
  for (let i = 0; i < 2; i++) { const x = 2.12 + i * 0.16, y = 1.62 - i * 0.04, r = 0.075 - 0.012 * i; B.lathe([[0, 0], [r * 0.9, 0], [r, 0.01], [r * 1.04, 0.05]], "#c87f4a", [x, y, -0.33], { rot: [PI / 2, 0, 0], r: 0.24, m: 0.85, ao: 0 }); B.tube([[x, y + r, -0.3], [x, y + r + 0.16, -0.3]], 0.007, "#5a4a44"); }
  /* shelf over the drawing: plates, teapot, books, photographs */
  B.box(1.8, 0.03, 0.19, WOODC, [-1.78, 1.985, -0.25], { e: 0.008, r: 0.5 }); for (const x of [-2.55, -1.78, -1.0]) B.tube([[x, 1.97, -0.17], [x, 1.92, -0.25], [x, 1.88, -0.335]], 0.008, "#5a4a44");
  B.box(0.2, 0.23, 0.02, BRASS, [-1.2, 2.115, -0.21], { rot: [-0.12, 0, 0], e: 0.008, r: 0.3, m: 0.6, ao: 0 }); B.box(0.23, 0.2, 0.02, "#7a4a2c", [-2.42, 2.1, -0.21], { rot: [-0.12, 0.1, 0], e: 0.008, r: 0.5, ao: 0 });
  B.lathe([[0, 0], [0.05, 0], [0.085, 0.04], [0.088, 0.075], [0.06, 0.12], [0.036, 0.13], [0, 0.145]], (p) => (Math.hypot(fr(p.x * 22) - 0.5, fr(p.y * 22) - 0.5) < 0.3 ? C("#efe4cc") : C("#3f78a4")), [-1.44, 2.0, -0.23], { r: 0.2, n: 40 }); B.ball(0.012, "#3f78a4", [-1.44, 2.152, -0.23]); B.tube([[-1.52, 2.05, -0.23], [-1.56, 2.09, -0.23], [-1.575, 2.13, -0.23]], 0.011, "#3f78a4", { r: 0.2 }); B.tube([[-1.365, 2.1, -0.23], [-1.32, 2.1, -0.23], [-1.32, 2.045, -0.23], [-1.36, 2.035, -0.23]], 0.008, "#3f78a4", { r: 0.2, n: 18 });
  pot(B, [-1.72, 2.0, -0.2], 0.05, "#d8765a"); ["#c0392b", "#3f7f78", "#e0b04a", "#6a4a8a", "#4f7fae", "#d98a3a"].forEach((c, i) => B.box(0.032, 0.17 + 0.03 * hash(i), 0.12, c, [-1.9 - i * 0.036, 2.0 + (0.17 + 0.03 * hash(i)) / 2, -0.24], { rot: [0, 0, i === 5 ? -0.16 : 0], e: 0.004, r: 0.6 })); plateUp(B, [-2.22, 2.1, -0.29], 0.09, "#e9e2d2", "#c0392b"); 
  /* step stool */
  const RED = "#c9442f"; B.box(0.46, 0.035, 0.32, RED, [-0.62, 0.2825, 0.42], { e: 0.012, r: 0.35 }); B.box(0.38, 0.008, 0.24, "#efe0c0", [-0.62, 0.297, 0.42], { e: 0.003, ao: 0, r: 0.7 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.tube([[-0.62 + sx * 0.18, 0.27, 0.42 + sz * 0.11], [-0.62 + sx * 0.215, 0.01, 0.42 + sz * 0.145]], 0.018, "#e6d7b8", { r: 0.4, k: 8 }); for (const sx of [-1, 1]) B.tube([[-0.62 + sx * 0.2, 0.12, 0.29], [-0.62 + sx * 0.2, 0.12, 0.55]], 0.011, RED);
  /* basket of wool under the drawing */
  B.lathe([[0, 0], [0.14, 0], [0.17, 0.05], [0.18, 0.15], [0.19, 0.155], [0.165, 0.15], [0.15, 0.09]], (p) => (Math.floor(p.y * 60) % 2 ? C("#c99a5c") : C("#a87a42")), [-2.4, 0, 0.0], { n: 24, r: 0.9 }); [["#d86aa6", -2.45, 0.17, 0.02], ["#4f9aa8", -2.33, 0.165, -0.03], ["#e6b13f", -2.41, 0.18, -0.09]].forEach(([c, x, y, z]) => B.ball(0.075, c as string, [x as number, y as number, z as number], { r: 0.95 })); B.tube([[-2.44, 0.15, 0.02], [-2.3, 0.42, 0.1]], 0.005, "#d9a441"); B.tube([[-2.35, 0.15, 0.02], [-2.5, 0.4, 0.12]], 0.005, "#d9a441");
  /* skirting, picture rail, beams, airer with its ropes, lamp */
  B.box(2.3, 0.13, 0.025, "#efe6d4", [-1.72, 0.065, -0.337], { e: 0.006, r: 0.45 }); B.box(5.3, 0.03, 0.03, "#efe6d4", [-0.25, 2.38, -0.335], { e: 0.01, r: 0.45, ao: 0 }); B.box(5.3, 0.07, 0.06, "#efe6d4", [-0.25, 2.57, -0.325], { e: 0.02, r: 0.5, ao: 0 });
  for (const y of [2.31]) for (const z of [0.95, 1.05, 1.15]) B.tube([[-2.6, y, z], [-0.85, y, z]], 0.011, "#d3a468", { r: 0.6 }); for (const x of [-2.4, -1.05]) { B.box(0.02, 0.06, 0.28, "#3a3436", [x, 2.315, 1.05], { e: 0.006 }); B.tube([[x, 2.34, 1.05], [x, 2.6, 1.05]], 0.004, "#d8cba8"); }
  [["#d8452f", -1.62], ["#efe4cc", -1.75], ["#3f7f78", -1.0]].forEach(([c, x], i) => { const X = x as number; B.box(0.07, 0.16, 0.016, c as string, [X, 2.225, 1.05], { e: 0.007, r: 0.95, ao: 0 }); B.box(0.1, 0.06, 0.016, c as string, [X + 0.018, 2.14, 1.05], { e: 0.007, r: 0.95, ao: 0 }); B.box(0.073, 0.026, 0.02, i === 1 ? "#d8452f" : "#efe4cc", [X, 2.27, 1.05], { e: 0.006, r: 0.95, ao: 0 }); });
  /* bunting */
  ["#d8452f", "#eeb52c", "#4f9aa8", "#ebe0c8", "#7cab5a"].forEach((c, k) => { for (let i = k; i < 21; i += 5) { const u = i / 20, x = lerp(-2.8, 2.3, u), y = 2.36 - 0.1 * Math.sin(fr(u * 3 + 0.0001) * PI), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.075, 0, 0, 0, -0.15, 0.012, 0.075, 0, 0, 0.075, 0, -0.001, 0, -0.15, 0.011, -0.075, 0, -0.001], 3)); g.computeVertexNormals(); B.add(g, c, { at: [x, y, -0.3], r: 0.9, ao: 0 }); } });
  B.tube(Array.from({ length: 40 }, (_, i) => [lerp(-2.85, 2.35, i / 39), 2.362 - 0.1 * Math.sin(fr((i / 39) * 3 * 0.9999) * PI), -0.301] as V3), 0.004, "#efe6d4", { n: 90, k: 4 });
  /* right wall: dresser. table for tea */
  B.box(0.42, 0.8, 1.1, "#c99a5c", [2.2, 0.4, 0.95], { e: 0.015, r: 0.5 }); B.box(0.24, 1.15, 1.08, "#b9864a", [2.3, 1.4, 0.95], { e: 0.012, r: 0.5 }); for (let j = 0; j < 3; j++) { B.box(0.1, 0.02, 1.04, "#dcb072", [2.16, 1.0 + j * 0.34, 0.95], { e: 0.006, ao: 0 }); for (let i = 0; i < 4; i++) B.lathe([[0, 0], [0.075, 0.004], [0.12, 0.018], [0.118, 0.022], [0.07, 0.01], [0, 0.006]], (p) => (Math.hypot(p.x, p.z) > 0.09 || Math.hypot(p.x, p.z) < 0.03 ? C("#3f78a4") : C("#e9e2d2")), [2.165, 1.13 + j * 0.34, 0.58 + i * 0.25], { rot: [0, 0, PI / 2 + 0.12], r: 0.2, ao: 0, n: 20 }); }
  B.cyl(0.04, 0.05, 0.6, "#8a5a34", [1.92, 0.31, 2.15]); B.cyl(0.24, 0.26, 0.04, "#8a5a34", [1.92, 0.02, 2.15]); mug(B, [1.72, 0.633, 2.02], "#4f9aa8", 1.1, 2.4); mug(B, [2.05, 0.633, 2.36], "#d86aa6", 1.1, 0.4);
  B.lathe([[0, 0], [0.09, 0], [0.098, 0.01], [0.098, 0.03], [0.094, 0.036], [0.098, 0.042], [0.098, 0.075], [0.09, 0.085], [0, 0.088]], (p) => (p.y > 0.03 && p.y < 0.043 ? C("#c0392b") : p.y > 0.083 ? C("#efe6d4") : C("#d99a4a")), [1.98, 0.66, 2.12], { n: 30, r: 0.8 }); B.cyl(0.13, 0.13, 0.008, "#e9e2d2", [1.98, 0.654, 2.12], { r: 0.2, n: 30 }); B.cyl(0.03, 0.045, 0.024, "#e9e2d2", [1.98, 0.642, 2.12]);
  /* back door on the left wall, with the cat flap. hall end of the room, seen when we look at Nan from the board */
  const DR = "#4f8f7a"; B.box(0.05, 2.0, 0.92, DR, [-2.88, 1.0, 1.5], { e: 0.01, r: 0.4 }); for (const s of [-1, 1]) B.box(0.07, 2.08, 0.08, "#efe6d4", [-2.88, 1.04, 1.5 + s * 0.5], { r: 0.45 }); B.box(0.07, 0.08, 1.08, "#efe6d4", [-2.88, 2.08, 1.5], { r: 0.45 }); B.box(0.03, 0.72, 0.62, "#cfe4ea", [-2.85, 1.42, 1.5], { r: 0.15, ao: 0 }); B.box(0.036, 0.72, 0.03, DR, [-2.845, 1.42, 1.5], { ao: 0 }); B.box(0.036, 0.03, 0.62, DR, [-2.845, 1.42, 1.5], { ao: 0 }); B.box(0.03, 0.3, 0.32, "#efe6d4", [-2.845, 0.26, 1.5], { e: 0.03, r: 0.3 }); B.box(0.02, 0.22, 0.24, "#7aa6b0", [-2.828, 0.25, 1.5], { e: 0.02, r: 0.12 }); B.ball(0.03, BRASS, [-2.8, 0.98, 1.86], { r: 0.2, m: 0.9 });
  B.box(0.98, 2.05, 0.08, "#efe6d4", [-0.5, 1.02, FRONT - 0.02], { r: 0.45 }); B.box(0.84, 1.95, 0.06, "#c9442f", [-0.5, 0.98, FRONT - 0.06], { e: 0.01, r: 0.35 }); for (const y of [0.5, 1.4]) for (const s of [-1, 1]) B.box(0.3, 0.6, 0.02, "#b2392a", [-0.5 + s * 0.19, y, FRONT - 0.095], { r: 0.4, ao: 0 }); B.ball(0.032, BRASS, [-0.15, 0.98, FRONT - 0.13], { r: 0.2, m: 0.9 });
  B.box(1.3, 0.75, 0.4, "#c99a5c", [0.95, 0.375, FRONT - 0.2], { e: 0.015, r: 0.5 }); B.box(1.3, 0.03, 0.2, "#b9864a", [0.95, 1.35, FRONT - 0.1], { r: 0.5 }); for (let i = 0; i < 5; i++) plateUp(B, [0.45 + i * 0.25, 1.49, FRONT - 0.09], 0.105, "#e9e2d2", i % 2 ? "#c0392b" : "#3f78a4", PI + 0.16); jar(B, [0.6, 0.76, FRONT - 0.2], 0.09, 0.26, "#c98a45", "#d8452f"); mug(B, [0.95, 0.76, FRONT - 0.22], "#eeb52c", 1.5); B.lathe([[0, 0], [0.06, 0], [0.1, 0.07], [0.06, 0.2], [0.08, 0.27]], "#4f9aa8", [1.3, 0.76, FRONT - 0.2], { r: 0.25 }); for (let i = 0; i < 4; i++) { B.lathe([[0.03, 0.66], [0.06, 0.63], [0.105, 0.56], [0.12, 0.4], [0.135, 0.2], [0.16, 0], [0.13, 0.01]], (p) => C(["#4f7fae", "#d9a441", "#a94a5e", "#6b8f5a"][i]).multiplyScalar(0.8 + 0.28 * Math.sin(Math.atan2(p.z, p.x) * 7 + p.y * 3)), [-2.0 + i * 0.27, 0.93 - 0.12 * (i % 2), FRONT - 0.09], { s: [1, 1 + 0.18 * (i % 2), 0.5], r: 0.95 }); B.ball([0.09, 0.05, 0.05], ["#c0392b", "#3f7f78", "#efe0c0", "#7a4a8c"][i], [-2.0 + i * 0.27, 1.62, FRONT - 0.1], { r: 0.95 }); B.ball(0.02, BRASS, [-2.0 + i * 0.26, 1.6, FRONT - 0.08], { r: 0.2, m: 0.9 }); } B.box(1.15, 0.08, 0.03, WOODC, [-1.6, 1.6, FRONT - 0.03]);
  /* rag rug */ B.ball([0.1, 0.022, 0.075], "#e0a83e", [0.36, 0.004, 1.5], { r: 0.95, ao: 0 });
  ["#c9543f", "#eadab6", "#5f98a0", "#eadab6", "#e0a83e", "#c9543f", "#eadab6"].forEach((c, i) => { const r = 0.1 + i * 0.075; B.add(new THREE.TorusGeometry(1, 0.044 / r, 6, 44), c, { at: [0.36, 0.0, 1.5], rot: [PI / 2, 0, 0], s: [r * 1.35, r, r * 0.4], r: 0.95, ao: 0 }); });
  return B.done();
});

/* ------------------------------------------------------------------ walls, floor, ceiling */
const paperTile = lazy(() => canvas(512, 512, (x) => { x.fillStyle = "#ecd9ac"; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { x.fillStyle = "rgba(255,246,220,0.35)"; x.fillRect(i * 128 + 8, 0, 48, 512); }
  const sprig = (X: number, Y: number, s: number, f: string) => { x.save(); x.translate(X, Y); x.scale(s, s); x.strokeStyle = "#8fa676"; x.lineWidth = 4; x.lineCap = "round"; x.beginPath(); x.moveTo(0, 34); x.quadraticCurveTo(6, 10, 0, -6); x.stroke(); x.fillStyle = "#94ad7c"; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(k * 13, 16 - k * 4, 13, 5.5, -k * 0.6, 0, TAU); x.fill(); } x.fillStyle = f; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; x.beginPath(); x.arc(9 * Math.cos(a), -12 + 9 * Math.sin(a), 7.5, 0, TAU); x.fill(); } x.fillStyle = "#f3d27a"; x.beginPath(); x.arc(0, -12, 5, 0, TAU); x.fill(); x.restore(); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) sprig(i * 128 + 96, j * 128 + 64 + (i % 2) * 64 - ((i % 2) * 64 + j * 128 + 64 > 470 ? 512 : 0), 0.86, (i + j) % 2 ? "#dd8a72" : "#8fb4bd"); for (const i of [1, 3]) sprig(i * 128 + 96, 512, 0.86, i === 1 ? "#dd8a72" : "#8fb4bd"); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { x.fillStyle = "rgba(200,150,90,0.35)"; x.beginPath(); x.arc(i * 128 + 32, j * 64 + 32, 4, 0, TAU); x.fill(); }
}, { repeat: true }));
const wallG = lazy(() => {
  const s = new THREE.Shape([[X0, 0], [X1, 0], [X1, H], [X0, H]].map(([a, b]) => new THREE.Vector2(a, b))), [wx, wy] = WINC; s.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(wx + (a * WW) / 2, wy + (b * WH) / 2)))); const g = new THREE.ShapeGeometry(s); g.translate(0, 0, BACK);
  const side = (w: number, at: V3, ry: number) => { const q = new THREE.PlaneGeometry(w, H); const uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * H); O.position.set(...at); O.rotation.set(0, ry, 0); O.scale.setScalar(1); O.updateMatrix(); q.applyMatrix4(O.matrix); return q; }, D = FRONT - BACK, zc = (FRONT + BACK) / 2;
  return mergeGeometries([g, side(D, [X0, H / 2, zc], PI / 2), side(D, [X1, H / 2, zc], -PI / 2), side(X1 - X0, [(X0 + X1) / 2, H / 2, FRONT], PI)])!;
});
const wallM = lazy(() => { const t = paperTile(); t.repeat.set(2.2, 2.2); return room(new THREE.MeshLambertMaterial({ map: t }), { key: "wall", color: `float bx=max(abs(vWP.x)-.5,0.); float near=step(vWP.z,-.3); diffuseColor.rgb*=1.-near*.42*exp(-bx*9.)*smoothstep(2.05,1.7,vWP.y); diffuseColor.rgb*=1.-near*.35*exp(-max(vWP.y-.82,0.)*9.)*step(.5,vWP.x)*step(vWP.y,2.); diffuseColor.rgb*=.78+.22*smoothstep(0.,.5,vWP.y); diffuseColor.rgb*=1.-.3*smoothstep(2.2,2.6,vWP.y); float sh=smoothstep(.16,.0,${"abs(vWP.y-1.9)"})*near*step(vWP.x,-.88)*step(-2.7,vWP.x); diffuseColor.rgb*=1.-.3*sh; diffuseColor.rgb*=1.-.35*exp(-(vWP.x+2.9)*6.); diffuseColor.rgb*=.95+.08*n2(vWP.xy*2.3);` }); });
const floorM = lazy(() => room(new THREE.MeshStandardMaterial({ roughness: 0.4 }), {
  key: "floor", color: `vec2 F=vWP.xz/.3+vec2(.5,.1); vec2 fi=floor(F), ff=fract(F); float ck=mod(fi.x+fi.y,2.); float vein=smoothstep(.09,.0,abs(n2(vWP.xz*9.+n2(vWP.xz*21.)*1.6+fi*7.)-.5)); vec3 ca=vec3(.80,.70,.50)*(.94+.1*h2(fi)), cb=vec3(.155,.33,.31)*(.85+.3*h2(fi)); ca=mix(ca,ca*vec3(.86,.8,.72),vein*.6); cb=mix(cb,cb*1.45,vein*.55); vec3 fc=mix(ca,cb,ck);
  vec2 fw=fwidth(F)+.001; vec2 gr=smoothstep(vec2(.012)+fw,vec2(.004),min(ff,1.-ff)); fc*=1.-.4*max(gr.x,gr.y); fc*=.93+.14*n2(vWP.xz*1.7);
  float ao=1.; vec2 fd=max(abs(vWP.xz-vec2(0.,-.18))-vec2(.47,.17),0.); ao*=1.-.62*exp(-length(fd)*9.); vec2 cd=max(abs(vWP.xz-vec2(1.5,-.1))-vec2(.92,.26),0.); ao*=1.-.62*exp(-length(cd)*9.); ao*=1.-.5*exp(-(vWP.x+2.9)*5.)-.5*exp(-(vWP.z+.35)*8.)*step(vWP.x,-.5); float rg=length((vWP.xz-vec2(.36,1.5))/vec2(1.35,1.)); ao*=1.-.45*smoothstep(.68,.58,rg); vec2 tb=vWP.xz-vec2(1.92,2.15); ao*=1.-.5*smoothstep(.6,.2,length(tb)); float st=length(max(abs(vWP.xz-vec2(-.62,.42))-vec2(.16,.1),0.)); ao*=1.-.35*exp(-st*11.); diffuseColor.rgb=fc*ao;`,
  rough: "roughnessFactor=.32+.25*n2(vWP.xz*6.);",
}));
const floorG = lazy(() => { const g = new THREE.PlaneGeometry(X1 - X0, FRONT - BACK); g.rotateX(-PI / 2); g.translate((X0 + X1) / 2, 0, (FRONT + BACK) / 2); return g; });
/** Pip's outline as a hole: distance to his edge, negative inside. Body 0.5 across the middle, arms out, legs, leaf */
const PIPSD = `float cap(vec2 p,vec2 a,vec2 b,float r){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float pipSd(vec2 p){ float d=length(p*vec2(1.,1.03))-.50; d=min(d,cap(vec2(abs(p.x),p.y),vec2(.44,.05),vec2(.68,.30),.075)); d=min(d,length(vec2(abs(p.x),p.y)-vec2(.70,.34))-.105); d=min(d,cap(vec2(abs(p.x),p.y),vec2(.17,-.4),vec2(.2,-.68),.085)); d=min(d,length((vec2(abs(p.x),p.y)-vec2(.25,-.72))*vec2(.8,1.2))-.10); d=min(d,cap(p,vec2(.02,.45),vec2(.05,.62),.045)); d=min(d,length((mat2(.88,.47,-.47,.88)*(p-vec2(.19,.68)))*vec2(.55,1.2))-.10); return d; }`;
const holeHead = `uniform float uH; ${PIPSD} float rag(vec2 p){ return pipSd(p)+.055*(n2(p*9.)-.5)+.03*(n2(p*27.)-.5); }`;
const ceilM = lazy(() => room(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: "#c9b48c", emissiveIntensity: 0.26 }), { key: "ceil", head: holeHead.replace("uniform float uH;", ""), color: `vec2 q=vec2(vWP.x-${HOLE[0]},vWP.z-${HOLE[2]}); vec3 cc=vec3(.80,.74,.62)*(.94+.08*n2(vWP.xz*2.)); if(uHole>.004){ float sc=max(uHole,.02); float d=rag(q/sc)*sc; float li=floor(vWP.z/.05), lf=fract(vWP.z/.05); float len=.01+.075*h2(vec2(li,sign(q.x)))*uHole; float lath=step(.16,lf)*step(lf,.84); if(d<0. && !(lath>.5 && d>-len)) discard; float pl=d-.028-.04*n2(q*13.); if(pl<0.) cc=lath>.5?vec3(.56,.36,.19)*(.7+.6*n2(vec2(vWP.x*9.,li*3.))):vec3(.05,.03,.03); else { float ang=atan(q.y,q.x); float cr=smoothstep(.010,.0,abs(n2(vec2(ang*3.2,1.+li*0.))-.5+.10*(n2(q*6.)-.5)))*exp(-pl*4.); cc*=1.-.6*cr*uHole; cc*=mix(.72,1.,smoothstep(0.,.05,pl)); } }
  diffuseColor.rgb=cc;` }));
const ceilG = lazy(() => { const g = floorG().clone(); g.translate(0, H, 0); const ix = g.index!; const a = ix.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setY(i, -1); return g; });
const roofM = lazy(() => room(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { key: "roof", head: holeHead.replace("uniform float uH;", ""), color: `vec2 q=vec2(vWP.x-${HOLE[0]},vWP.z-${HOLE[2]}+.22); float d=(length(q*vec2(1.,.85))-1.02+.12*(n2(q*5.)-.5))+.05*step(.5,fract(vWP.x/.16))-.03; if(uHole>.004 && d<0.) discard; float bt=step(.2,fract(vWP.z/.17)); diffuseColor.rgb=mix(vec3(.55,.20,.11),vec3(.24,.14,.08)*(.7+.5*n2(vec2(vWP.x*11.,floor(vWP.z/.17)))),bt)*(.8+.4*n2(vWP.xz*5.));` }));
const atticG = lazy(() => { const B = new Bake(); for (const x of [-1.12, 1.12]) B.box(0.07, 0.12, 4.4, "#a87a4c", [HOLE[0] + x, 2.88, 1.9], { ao: 0 }); for (const x of [-0.95, 1.85]) B.box(0.05, 0.4, 4.4, "#9a6e46", [x, 2.8, 1.9], { ao: 0 }); for (const z of [0.1, 3.4]) B.box(3, 0.4, 0.05, "#9a6e46", [0.45, 2.8, z], { ao: 0 }); return B.done(); });
/* splintered laths hanging round the edge of the hole */
const lathG = lazy(() => { const g = new RoundedBoxGeometry(1, 0.012, 0.034, 1, 0.003); g.translate(0.5, 0, 0); return g; });
const lathM = lazy(() => room(new THREE.MeshLambertMaterial({ color: "#a06a3c" }), { key: "lath" }));

/* ------------------------------------------------------------------ the giant drawing: Nan and Pip hugging, in crayon, straight on the wallpaper */
const drawT = lazy(() => canvas(1530, 1350, (x, W, HH) => {
  let sd = 1; const line = (pts: [number, number][], c: string, w = 15, wob = 1) => { const cv = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0))), n = Math.max(8, Math.round(cv.getLength() / 14)), q = cv.getSpacedPoints(n); x.lineCap = x.lineJoin = "round"; for (let p = 0; p < 3; p++) { sd++; x.strokeStyle = c; x.globalAlpha = p ? 0.55 : 0.85; x.lineWidth = w * (p ? 0.55 : 0.85); x.beginPath(); q.forEach((v, i) => { const X = v.x + wob * 5 * wobble(i * 0.16, 1, sd) + (p - 1) * w * 0.16, Y = v.y + wob * 5 * wobble(i * 0.16, 1, sd + 40); if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke(); } x.globalAlpha = 1; };
  const oval = (cx: number, cy: number, a: number, b: number, c: string, w = 15) => line(Array.from({ length: 15 }, (_, i) => { const t = -1.4 + (i / 14) * (TAU + 0.28), k = 1 + 0.025 * Math.sin(i * 2.1 + cx); return [cx + a * k * Math.cos(t), cy + b * k * Math.sin(t)] as [number, number]; }), c, w);
  const scrib = (cx: number, cy: number, a: number, b: number, c: string, gap = 21, w = 15, ang = -0.6) => { const p: [number, number][] = [], n = Math.floor((2 * a) / gap); for (let i = 0; i <= n; i++) { const u = -a + i * gap, h = b * Math.sqrt(Math.max(0, 1 - (u / a) ** 2)) * (0.86 + 0.16 * hash(i + cx)), s = i % 2 ? 1 : -1; for (const k of [0, 1]) { const X = u + k * gap * 0.3, Y = (k ? s : s * 0.96) * h; p.push([cx + X * Math.cos(ang) - Y * Math.sin(ang), cy + X * Math.sin(ang) + Y * Math.cos(ang)]); } } x.save(); x.globalAlpha = 0.9; line(p, c, w, 0.7); x.restore(); };
  const eye = (cx: number, cy: number) => line([[cx - 30, cy + 8], [cx - 14, cy - 14], [cx + 12, cy - 15], [cx + 30, cy + 6]], "#3a2a3a", 13, 0.6);
  // sun, cloud, grass, flowers
  oval(1340, 170, 78, 76, "#f0b022", 16); scrib(1340, 170, 66, 64, "#f3bd3a", 19, 24); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.2; line([[1340 + 108 * Math.cos(a), 170 + 106 * Math.sin(a)], [1340 + (150 + 20 * (i % 2)) * Math.cos(a), 170 + (150 + 20 * (i % 2)) * Math.sin(a)]], "#f0a022", 15); }
  line(Array.from({ length: 46 }, (_, i) => [30 + i * 33, 1245 - (i % 2) * (46 + 30 * hash(i))] as [number, number]), "#4f9a3e", 15); line(Array.from({ length: 38 }, (_, i) => [40 + i * 40, 1290 - (i % 2) * 40] as [number, number]), "#6cb04c", 15);
  for (const [X, Y, c] of [[110, 1080, "#d6409a"], [1420, 1070, "#d8382c"], [1290, 1130, "#7a4fc0"]] as [number, number, string][]) { line([[X, 1240], [X + 6, 1160], [X, Y + 20]], "#4f9a3e", 13); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; oval(X + 32 * Math.cos(a), Y + 32 * Math.sin(a), 19, 19, c, 11); } oval(X, Y, 11, 11, "#f0b022", 14); }
  // legs first, then Pip, then Nan with her arm round him
  for (const [X, c] of [[430, "#c55fa0"], [560, "#c55fa0"], [900, "#e8842a"], [1030, "#e8842a"]] as [number, string][]) { line([[X, 1000], [X + 4, 1100], [X, 1178]], c === "#c55fa0" ? "#e07a24" : c, 24); oval(X + (X > 700 ? 22 : -22), 1194, 46, 24, c === "#c55fa0" ? "#c55fa0" : "#c0392b", 14); }
  scrib(975, 775, 252, 246, "#f79a22", 21, 27); scrib(975, 775, 240, 236, "#ee8312", 34, 20, 0.7); oval(975, 775, 266, 256, "#e2690f", 18); line([[1000, 520], [1012, 480], [1004, 446]], "#6a4a2a", 18); line([[1012, 478], [1060, 420], [1130, 420], [1090, 480], [1016, 480]], "#4f9a3e", 16); line([[1020, 478], [1070, 448], [1118, 428]], "#4f9a3e", 12);
  scrib(495, 760, 268, 238, "#ea7d22", 21, 27); scrib(495, 760, 250, 222, "#d96a14", 38, 17, 0.7); oval(495, 760, 280, 248, "#cc5a10", 18); // Nan
  scrib(495, 470, 88, 74, "#9298ac", 17, 22); oval(495, 470, 92, 78, "#7f869a", 14); line([[245, 660], [300, 560], [400, 508], [500, 520], [600, 508], [690, 560], [742, 655]], "#8a90a4", 34); line([[270, 650], [340, 570], [430, 546], [500, 560], [580, 545], [660, 575], [716, 650]], "#a4a9ba", 26); line([[420, 420], [580, 520]], "#d8382c", 13); line([[575, 415], [418, 520]], "#3f78c4", 13);
  line([[252, 860], [370, 925], [500, 945], [640, 915], [745, 850]], "#d060a4", 38); line([[262, 905], [380, 966], [500, 986], [630, 960], [735, 900]], "#e585bd", 30); for (let i = 0; i < 9; i++) line([[290 + i * 52, 950 + 34 * Math.sin((i / 8) * PI)], [286 + i * 53, 1000 + 34 * Math.sin((i / 8) * PI)]], "#d060a4", 11);
  // faces: eyes shut, big smiles, cheeks
  for (const X of [405, 590]) { eye(X, 730); oval(X, 726, 62, 58, "#b8862a", 13); } line([[467, 716], [497, 704], [528, 716]], "#b8862a", 12); line([[415, 830], [450, 868], [500, 880], [552, 864], [584, 826]], "#a02c20", 17); for (const X of [330, 668]) scrib(X, 815, 38, 28, "#ea5a4a", 15, 11);
  eye(890, 735); eye(1055, 735); line([[862, 812], [905, 872], [975, 896], [1045, 868], [1084, 808]], "#a02c20", 18); line([[862, 812], [970, 822], [1084, 808]], "#a02c20", 14); scrib(972, 850, 66, 24, "#d8483a", 14, 12, 0); for (const X of [806, 1140]) scrib(X, 806, 38, 28, "#ea5a4a", 15, 11);
  // the hug: long wrong arms
  line([[330, 900], [520, 1015], [760, 1010], [960, 985], [1150, 900]], "#e07a24", 40); line([[330, 900], [520, 1015], [760, 1010], [960, 985], [1150, 900]], "#c95a12", 9); scrib(1168, 880, 46, 42, "#ddd6c8", 15, 14); oval(1168, 880, 50, 46, "#8d8796", 11);
  line([[1130, 660], [960, 610], [760, 600], [560, 625], [372, 640]].map(([a, b]) => [a, b + 330]) as [number, number][], "#f6a02e", 34); line([[1130, 990], [960, 940], [760, 930], [560, 955], [372, 970]], "#d2660f", 9); scrib(348, 970, 44, 40, "#ddd6c8", 15, 14); oval(348, 970, 48, 44, "#8d8796", 11);
  const heart = (X: number, Y: number, s: number) => { line([[X, Y + 46 * s], [X - 50 * s, Y - 4 * s], [X - 34 * s, Y - 44 * s], [X, Y - 16 * s], [X + 34 * s, Y - 44 * s], [X + 50 * s, Y - 4 * s], [X, Y + 46 * s]], "#d8382c", 15); scrib(X, Y - 6 * s, 30 * s, 24 * s, "#e2483c", 14, 12, 0.5); }; heart(735, 420, 1.35); heart(820, 300, 0.75); heart(640, 290, 0.6);
  scrawl(x, "NAN", 330, 230, 120, "#3f78c4", 0.17, 5, true); scrawl(x, "+", 560, 180, 90, "#7a4fc0", 0.2, 5, true); scrawl(x, "ME", 1030, 270, 130, "#4f9a3e", 0.17, 6, true);
  // wax skips over the paper's bumps
  const nz = document.createElement("canvas"); nz.width = nz.height = 256; const y = nz.getContext("2d")!; for (let i = 0; i < 9000; i++) { y.fillStyle = `rgba(0,0,0,${0.1 + 0.42 * hash(i)})`; const r = 0.6 + 1.7 * hash(i + 3); y.fillRect(hash(i * 1.7) * 256, hash(i * 2.9) * 256, r, r); } x.globalCompositeOperation = "destination-out"; x.fillStyle = x.createPattern(nz, "repeat")!; x.fillRect(0, 0, W, HH);
}));
const drawM = lazy(() => room(new THREE.MeshLambertMaterial({ map: drawT(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { key: "draw" }));

/* ------------------------------------------------------------------ out of the window, light, steam */
const viewT = lazy(() => canvas(1024, 768, (x, W, HH) => { const g = x.createLinearGradient(0, 0, 0, HH * 0.66); g.addColorStop(0, "#5fa9dc"); g.addColorStop(1, "#d3e8e2"); x.fillStyle = g; x.fillRect(0, 0, W, HH); const e = (X: number, Y: number, a: number, b: number, c: string) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, a, b, 0, 0, TAU); x.fill(); };
  for (const [X, Y, s] of [[230, 150, 1], [700, 90, 1.2], [900, 230, 0.7]]) for (let i = 0; i < 6; i++) e(X + (i - 2.5) * 34 * s, Y - 16 * s * Math.sin((i / 5) * PI), 40 * s, 24 * s, "rgba(240,238,228,0.85)"); e(200, 640, 520, 190, "#8fbf72"); e(860, 660, 520, 210, "#79b062"); e(520, 760, 700, 200, "#64a052");
  for (let i = 0; i < 7; i++) { const X = 90 + i * 140, Y = 560 + 20 * Math.sin(i * 2), w = 88, c = ["#ecd2a0", "#e8b892", "#d9e0cc", "#e3a78f"][i % 4]; x.fillStyle = c; x.fillRect(X, Y, w, 70); x.fillStyle = ["#c8603a", "#a8472f", "#b9573a"][i % 3]; x.beginPath(); x.moveTo(X - 12, Y + 4); x.lineTo(X + w / 2, Y - 46); x.lineTo(X + w + 12, Y + 4); x.fill(); x.fillStyle = "#7fa6b8"; x.fillRect(X + 16, Y + 20, 18, 20); x.fillRect(X + 54, Y + 20, 18, 20); } for (let i = 0; i < 16; i++) { const X = hash(i) * W, Y = 610 + 90 * hash(i + 4); e(X, Y, 42, 36, i % 2 ? "#5a964a" : "#6dab56"); e(X - 10, Y - 10, 24, 20, "#8cc06c"); } x.fillStyle = "#e9e2d2"; for (let i = 0; i < 40; i++) x.fillRect(i * 26, 690, 14, 78); x.fillRect(0, 712, W, 10); }));
const viewM = lazy(() => new THREE.MeshBasicMaterial({ map: viewT(), fog: false }));
const rayM = lazy(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...RU, uI: { value: 0.1 } }, vertexShader: "varying vec2 q; varying vec3 w; void main(){ q=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }", fragmentShader: "varying vec2 q; varying vec3 w; uniform float uT,uI; uniform vec3 uSunC; void main(){ float e=smoothstep(0.,.16,q.x)*smoothstep(1.,.84,q.x), l=pow(max(0.,1.-q.y),1.3)*smoothstep(0.,.05,q.y); float s=.62+.38*sin(q.x*23.+sin(uT*.35))*sin(q.x*9.+uT*.21); float bar=1.-.55*smoothstep(.035,.0,abs(q.x-.5)); float a=e*l*s*bar*uI; gl_FragColor=vec4(uSunC*a,1.); }" }));
const Rays: React.FC<{ I: number; dir: V3 }> = ({ I, dir }) => {
  const g = useMemo(() => { const L = 2.5, P: number[] = [], U: number[] = [], n = new THREE.Vector3(...dir).normalize(); for (let i = 0; i < 4; i++) { const y = WINC[1] - 0.4 + i * 0.25, a = [WINC[0] - 0.54, y, BACK + 0.05], b = [WINC[0] + 0.54, y, BACK + 0.05], c = a.map((v, k) => v - n.getComponent(k) * L), d = b.map((v, k) => v - n.getComponent(k) * L); P.push(...a, ...b, ...c, ...b, ...d, ...c); U.push(0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1); } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); return q; }, [dir[0], dir[1], dir[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => g.dispose(), [g]); useLayoutEffect(() => { rayM().uniforms.uI.value = I; });
  return <mesh geometry={g} material={rayM()} frustumCulled={false} renderOrder={7} />;
};
const shaftM = lazy(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...RU }, vertexShader: "varying vec3 n,v; varying vec2 q; void main(){ q=uv; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }", fragmentShader: "varying vec3 n,v; varying vec2 q; uniform float uT,uHole; void main(){ float f=pow(abs(dot(normalize(n),normalize(v))),1.6); float s=.7+.3*sin(q.x*44.+sin(uT*.4)*2.)*sin(q.x*17.-uT*.3); gl_FragColor=vec4(vec3(1.,.93,.76)*.085*f*s*uHole*pow(max(q.y,0.),.8)*smoothstep(1.,.94,q.y),1.); }" }));
const shaftG = lazy(() => new THREE.CylinderGeometry(0.62, 0.86, 2.6, 40, 1, true));
const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
/** what the shiny things see: warm room, bright window, a lamp */
const Env: React.FC<{ k: number }> = ({ k }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    let x = envs.get(gl);
    if (!x) {
      const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying vec3 v; void main(){ float e=normalize(v).y; vec3 m=vec3(.72,.60,.42); gl_FragColor=vec4(e>0.?mix(m,vec3(.86,.84,.80),pow(e,.6)):mix(m,vec3(.30,.22,.16),pow(-e,.5)),1.); }" })));
      const pan = (p: V3, w: number, h: number, c: string, i: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: THREE.DoubleSide })); q.position.set(...p); q.lookAt(0, 0, 0); s.add(q); };
      pan([9, 8, 9], 6, 7, "#fff1da", 5); pan([-10, 5, 7], 3, 7, "#e6efff", 2.6); pan([7, 3, -10], 6, 5, "#fff6e2", 4); const pm = new THREE.PMREMGenerator(gl); x = pm.fromScene(s, 0.02).texture; pm.dispose(); envs.set(gl, x);
    }
    scene.environment = x; scene.environmentIntensity = k; return () => { scene.environment = null; };
  }, [gl, scene, k]);
  return null;
};
const Key: React.FC<{ dir: V3; col: string; I: number; size: number; at: V3 }> = ({ dir, col, I, size, at }) => {
  const l = useMemo(() => { const q = new THREE.DirectionalLight(); q.castShadow = true; q.shadow.mapSize.set(2048, 2048); return q; }, []); useEffect(() => () => l.dispose(), [l]);
  useLayoutEffect(() => { const d = new THREE.Vector3(...dir).normalize().multiplyScalar(8); l.color.set(col); l.intensity = I; l.position.set(at[0] + d.x, at[1] + d.y, at[2] + d.z); l.target.position.set(...at); l.target.updateMatrixWorld(); const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = 16; c.updateProjectionMatrix(); l.shadow.bias = -0.0004; l.shadow.normalBias = Math.min(0.02, size * 0.008); l.shadow.radius = 3.5; });
  return <><primitive object={l} /><primitive object={l.target} /></>;
};
const handM = lazy(() => std("#2a262c")), secM = lazy(() => std("#d2301f"));
function std(c: string, r = 0.5) { return new THREE.MeshStandardMaterial({ color: c, roughness: r }); }
const HANDG = lazy(() => { const g = new RoundedBoxGeometry(1, 1, 1, 1, 0.2); g.translate(0, 0.42, 0); return g; });
const Clock: React.FC<{ t: number; h?: number }> = ({ t, h = 9.2 }) => { const s = Math.floor(t) + 1 - Math.exp(-fr(t) * 16) * Math.cos(fr(t) * 40), m = h * 60 + t / 60; return <group position={[-0.72, 1.98, -0.32]}><mesh geometry={clockG()} material={bakedM()} castShadow /><mesh geometry={clockF()} material={papersM()} position={[0, 0, 0.026]} />{([[m / 720, 0.07, 0.011, 0], [m / 60, 0.102, 0.008, 0], [s / 60, 0.11, 0.0035, 1]] as const).map(([u, l, w, c], i) => <mesh key={i} geometry={HANDG()} material={c ? secM() : handM()} position={[0, 0, 0.032 + i * 0.004]} rotation={[0, 0, -u * TAU]} scale={[w, l, 0.003]} />)}</group>; };
const clockG = lazy(() => { const B = new Bake(); B.add(new THREE.TorusGeometry(0.142, 0.017, 10, 40), "#c9442f", { r: 0.25, ao: 0.1, at: [0, 0, 0.018] }); B.cyl(0.14, 0.14, 0.03, "#c9442f", [0, 0, 0.006], { rot: [PI / 2, 0, 0], n: 32 }); B.ball(0.009, "#d9b25a", [0, 0, 0.046], { r: 0.25, m: 0.8 }); return B.done(); });
const clockF = lazy(() => { const g = new THREE.CircleGeometry(0.135, 40), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.75 + (0.01 + 0.98 * u.getX(i)) / 4, 0.75 + (0.01 + 0.98 * u.getY(i)) / 4); return g; });

/* ------------------------------------------------------------------ plaster, laths and tiles coming down. a = seconds since the burst */
const chunkG = lazy(() => { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.75 + 0.5 * hash(Math.round(x * 9) * 3.1 + Math.round(y * 9) * 7.7 + Math.round(z * 9) * 13.3); p.setXYZ(i, x * k, y * k * 0.55, z * k); } g.computeVertexNormals(); return g; });
const tileG = lazy(() => { const g = new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10, 1, true, -0.9, 1.8); g.translate(0, 0, -0.07); return g; });
const chunkM = lazy(() => room(new THREE.MeshLambertMaterial({ color: "#e6dcc6", flatShading: true }), { key: "lath" })), tileM = lazy(() => room(new THREE.MeshLambertMaterial({ color: "#c8603a", side: THREE.DoubleSide }), { key: "lath" }));
/** height of something thrown up at `v` from `h`, with two dying bounces; also how far it has slid sideways (seconds) and whether it lies still */
const fall = (a: number, h: number, v: number, e = 0.28): [number, number, number] => { let y0 = h, u = v, x = 0, T = a; for (let b = 0; b < 3; b++) { const tf = (u + Math.sqrt(Math.max(0, u * u + 19.6 * y0))) / 9.8; if (T < tf) return [y0 + u * T - 4.9 * T * T, x + T * [1, 0.45, 0.2][b], b]; T -= tf; x += tf * [1, 0.45, 0.2][b]; u = e * Math.abs(u - 9.8 * tf); y0 = 0; } return [0, x, 3]; };
export const Debris: React.FC<{ a: number; at?: V3; n?: number }> = ({ a, at = HOLE, n = 90 }) => {
  if (a <= 0) return null;
  const go = (i: number, r: number, delay: number, out: number, up: number, size: number, o: THREE.Object3D) => { const q = a - delay, an = i * 2.4 + hash(i) * 1.2, d = r * Math.sqrt(0.2 + 0.8 * hash(i * 3.3)); if (q <= 0) { o.scale.setScalar(0.0001); return 0; } const [y, s] = fall(q, at[1] - 0.05 - size * 0.4, up * (hash(i * 5.1) - 0.35)), v = out * (0.3 + hash(i * 7.7)); o.position.set(at[0] + Math.cos(an) * (d + v * s), Math.max(size * 0.32, y + size * 0.32), at[2] + Math.sin(an) * (d + v * s)); const w = Math.max(0, 1 - q / (1.35 + 0.4 * hash(i))) ** 1.5, e = (k: number) => (hash(i + k) - 0.5); o.rotation.set((i >= 300 ? PI / 2 : 0) + 0.2 * e(0) + w * 14 * e(1), 6 * e(2) + w * 9 * e(3), 0.2 * e(5) + w * 12 * e(4)); return 1; };
  const dust: Puff[] = []; for (let i = 0; i < 26; i++) { const q = a - 0.02 * i * (i < 14 ? 0.3 : 1.4), an = i * 2.4, lo = i >= 14; if (q <= 0) continue; const k = 1 - Math.exp(-q * 2.4), life = clamp01(q / (lo ? 3 : 2.2)); dust.push({ p: [at[0] + Math.cos(an) * (0.35 + (lo ? 1.1 : 0.45) * k), lo ? 0.16 + 0.25 * k * hash(i) : at[1] - 0.15 - 0.95 * k * (0.3 + hash(i)), at[2] + Math.sin(an) * (0.35 + (lo ? 0.9 : 0.35) * k)], s: 0.4 + 0.9 * k, o: 0.3 * Math.min(1, q * 9) * (1 - life) ** 1.5, c: "#e2d6bc", r: i + q * 0.3 }); }
  return (
    <group>
      <Many g={chunkG()} m={chunkM()} n={n} cast f={(i, o) => { const z = 0.016 + 0.06 * hash(i * 9.1) ** 3; if (go(i, 0.75, i < n * 0.6 ? 0.012 * (i % 9) : 0.2 + 0.9 * hash(i * 1.9), 0.9, 2.2, z, o)) o.scale.setScalar(z); }} />
      <Many g={lathG()} m={lathM()} n={22} cast f={(i, o) => { const L = 0.1 + 0.2 * hash(i * 2.3); if (go(i + 200, 0.62, 0.03 * (i % 7), 0.7, 1.6, 0.05, o)) o.scale.set(L, 1, 1); }} />
      <Many g={tileG()} m={tileM()} n={12} cast f={(i, o) => { if (go(i + 300, 0.55, 0.18 + 0.75 * hash(i * 4.7), 0.6, 1.2, 0.1, o)) o.scale.setScalar(0.95); }} />
      <Puffs list={dust} max={26} />
    </group>
  );
};

/* ------------------------------------------------------------------ the kitchen */
export type KitchenProps = { t: number; hole?: number; light?: number; outside?: React.ReactNode; rows: Row[]; pen?: BoardProps["pen"]; magnets?: React.ReactNode; smear?: number; drawing?: number; steam?: number; shadowAt?: V3; shadowSize?: number; children?: React.ReactNode };
export const Kitchen: React.FC<KitchenProps> = ({ t, hole = 0, light = 0, outside, rows, pen, magnets, smear, drawing = 1, steam = 1, shadowAt = [-0.1, 0.95, 1.0], shadowSize = 2.5, children }) => {
  const q = smooth(light), sun: V3 = [lerp(0.35, 0.5, q), lerp(0.75, 0.47, q), -0.8];
  useLayoutEffect(() => { RU.uT.value = t; RU.uQ.value = q; RU.uHole.value = clamp01(hole); AMB.value.set(0.64, 0.56, 0.43).multiplyScalar(lerp(0.42, 0.24, q)); RU.uSun.value.set(...sun); RU.uSunC.value.set("#ffe0a6").lerp(C("#ffab52"), q).multiplyScalar(lerp(1.0, 1.7, q)); viewM().color.set("#ffffff").lerp(C("#ffc98a"), q).multiplyScalar(lerp(0.92, 1.05, q)); });
  const st: Puff[] = Array.from({ length: 11 }, (_, i) => { const u = fr(t * 0.42 + i / 11), y = u * 0.95; return { p: [0.9 + 0.12 * u + 0.05 * u * Math.sin(t * 1.3 + i * 2 + u * 5), 0.965 + y, 0.0 + 0.05 * Math.sin(i * 3 + t)], s: 0.06 + 0.34 * u, o: 0.5 * steam * Math.min(1, u * 7) * (1 - u) ** 1.3 * (0.8 + 0.4 * hash(i)), c: q > 0.4 ? "#ffdcae" : "#f3efe6", r: i + t * 0.4 }; });
  return (
    <>
      <color attach="background" args={["#241a18"]} />
      <Env k={lerp(0.42, 0.24, q)} />
      <hemisphereLight args={[q > 0.5 ? "#ffd9b0" : "#fff2dc", q > 0.5 ? "#5a3a34" : "#a8835c", lerp(1.05, 0.5, q)]} />
      <Key dir={[0.55, 1.2, 0.95]} col={q > 0.5 ? "#ffd0a0" : "#fff0d8"} I={lerp(2.35, 1.5, q)} size={shadowSize} at={shadowAt} />
      <directionalLight position={[2.4, lerp(3.2, 2.0, q), -4.2]} color={q > 0.5 ? "#ffae5e" : "#ffe6b8"} intensity={lerp(1.0, 2.7, q)} />
      {/* near things first, walls last: hidden paint is never worked out */}
      <mesh geometry={wallG()} material={wallM()} receiveShadow renderOrder={3} />
      <mesh geometry={floorG()} material={floorM()} receiveShadow renderOrder={2} />
      <mesh geometry={ceilG()} material={ceilM()} renderOrder={2} />
      <mesh geometry={kitchenG()} material={bakedM()} castShadow receiveShadow renderOrder={1} />
      <mesh geometry={papersG()} material={papersM()} receiveShadow />
      <mesh geometry={clothsG()} material={clothsM()} castShadow receiveShadow />
      <mesh geometry={leafG()} material={leafM()} castShadow receiveShadow />
      {drawing > 0.01 && <mesh geometry={PLANE} material={drawM()} position={[DRAWING[0], DRAWING[1], BACK + 0.004]} scale={[1.7, 1.5, 1]} receiveShadow renderOrder={1} />}
      <Clock t={t} />
      <mesh geometry={PLANE} material={viewM()} position={[1.9, 1.75, -7]} scale={[9, 6.75, 1]} renderOrder={4} />
      {outside}
      {hole > 0.01 && <Hole hole={clamp01(hole)} t={t} />}
      <Rays I={lerp(0.10, 0.34, q)} dir={sun} />
      <Puffs list={st} max={12} />
      <Motes />
      <group position={BOARD}><Board rows={rows} t={t} pen={pen} smear={smear} />{magnets}</group>
      {children}
    </>
  );
};
const roofG = lazy(() => { const g = new THREE.PlaneGeometry(3, 3.6); g.rotateX(PI / 2); g.translate(0.45, 2.96, 1.75); return g; });
const Hole: React.FC<{ hole: number; t: number }> = ({ hole, t }) => (
  <group>
    <mesh geometry={atticG()} material={bakedM()} /><mesh geometry={roofG()} material={roofM()} />
    <mesh position={[HOLE[0], 2.75, HOLE[2]]}><sphereGeometry args={[60, 24, 10, 0, TAU, 0, PI / 2]} /><meshBasicMaterial color="#86c2ea" side={THREE.BackSide} fog={false} /></mesh>
    <Puffs max={8} list={Array.from({ length: 8 }, (_, i) => ({ p: [HOLE[0] + (i - 3.5) * 2.6 + 0.1 * t, 20, HOLE[2] + 3 * Math.sin(i * 2.2) - (i > 5 ? 26 : 0)] as V3, s: 6 + (i > 5 ? 4 : 0), o: 0.9, c: "#eee9dc", r: i }))} />
    <Many g={lathG()} m={lathM()} n={17} f={(i, o) => { const a = (i / 17) * TAU + 0.2 * hash(i), r = 0.62 + 0.06 * hash(i * 3), L = (0.07 + 0.13 * hash(i * 5)) * hole; o.position.set(HOLE[0] + Math.cos(a) * r * hole, H - 0.015, HOLE[2] + Math.sin(a) * r * hole); o.rotation.order = "YZX"; o.rotation.set(0.4 * (hash(i) - 0.5), PI - a, -0.5 - 0.7 * hash(i * 7) - 0.04 * Math.sin(t * 1.6 + i)); o.scale.set(L, 1, 1); }} />
    <mesh geometry={shaftG()} material={shaftM()} position={[HOLE[0] - 0.05, 1.3, HOLE[2]]} renderOrder={7} />
  </group>
);

/* ------------------------------------------------------------------ the bathroom */
export const CLIVE_SEAT: V3 = [-0.08, 0.3, 0.02];
const bathG = lazy(() => {
  const B = new Bake(), tub = (pts: [number, number, number][], col: string, r: number) => { const N = 56, M = pts.length, P: number[] = [], I: number[] = []; for (let j = 0; j < M; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, [k, d, y] = pts[j], c = Math.cos(a), s = Math.sin(a), lift = Math.max(0, c) ** 3 * 0.07 * smooth((y - 0.3) / 0.28); P.push(Math.sign(c) * Math.abs(c) ** 0.8 * k, y + lift, Math.sign(s) * Math.abs(s) ** 0.8 * d); if (i < N && j < M - 1) { const q = j * (N + 1) + i; I.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); B.add(g, col, { r, ao: 0.25 }); };
  tub([[0.4, 0.16, 0.12], [0.56, 0.24, 0.15], [0.66, 0.3, 0.25], [0.72, 0.335, 0.4], [0.75, 0.35, 0.55]], "#4f9aa0", 0.25); tub([[0.75, 0.35, 0.55], [0.785, 0.385, 0.565], [0.79, 0.39, 0.585], [0.77, 0.37, 0.6], [0.74, 0.34, 0.592], [0.72, 0.32, 0.56], [0.66, 0.28, 0.3], [0.4, 0.15, 0.18]], "#ebe5d8", 0.14);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { B.tube([[x * 0.5, 0.2, z * 0.2], [x * 0.56, 0.13, z * 0.27], [x * 0.54, 0.05, z * 0.25], [x * 0.58, 0.02, z * 0.29]], 0.027, BRASS, { r: 0.22, m: 0.9 }); B.ball([0.045, 0.025, 0.045], BRASS, [x * 0.59, 0.022, z * 0.3], { r: 0.22, m: 0.9 }); }
  // taps at the right end
  B.tube([[0.92, 0.0, -0.02], [0.92, 0.5, -0.02], [0.92, 0.76, -0.02], [0.88, 0.82, -0.02], [0.78, 0.82, -0.02], [0.7, 0.8, -0.02], [0.68, 0.755, -0.02]], 0.02, BRASS, { r: 0.18, m: 0.95, n: 44, k: 10 }); B.cyl(0.027, 0.027, 0.025, BRASS, [0.68, 0.745, -0.02], { r: 0.18, m: 0.95 }); for (const z of [-0.14, 0.1]) { B.tube([[0.92, 0.68, -0.02], [0.92, 0.7, z]], 0.014, BRASS, { r: 0.18, m: 0.95 }); B.cyl(0.018, 0.022, 0.06, BRASS, [0.92, 0.73, z], { r: 0.18, m: 0.95 }); for (const r of [0, PI / 2]) B.tube([[0.92 - 0.045 * Math.cos(r), 0.775, z - 0.045 * Math.sin(r)], [0.92 + 0.045 * Math.cos(r), 0.775, z + 0.045 * Math.sin(r)]], 0.0085, "#e9e2d2", { r: 0.2 }); B.ball(0.011, z < 0 ? "#d8452f" : "#3f78c4", [0.92, 0.785, z], { r: 0.25 }); }
  // shelf, mirror, window frame, little table, stool with candle, mat, loo rolls
  B.box(0.9, 0.028, 0.14, WOODC, [-0.45, 1.28, -0.6], { r: 0.5 }); [["#e07fb8", 0.034, 0.13], ["#7cc05a", 0.03, 0.17], ["#eeb52c", 0.036, 0.11], ["#4f7fae", 0.028, 0.16]].forEach(([c, r, h], i) => { const x = -0.8 + i * 0.12; B.lathe([[0, 0], [r as number, 0], [(r as number) * 1.05, 0.02], [r as number, (h as number) * 0.8], [(r as number) * 0.4, h as number], [(r as number) * 0.4, (h as number) + 0.02]], c as string, [x, 1.294, -0.6], { r: 0.2 }); B.cyl(0.015, 0.013, 0.022, "#efe4cc", [x, 1.294 + (h as number) + 0.03, -0.6]); }); for (let i = 0; i < 3; i++) B.cyl(0.055, 0.055, 0.1, "#ebe4d6", [-0.2 + (i === 2 ? 0.06 : i * 0.12), 1.345 + (i === 2 ? 0.1 : 0), -0.6], { r: 0.95, n: 22 });
  B.add(new THREE.TorusGeometry(0.2, 0.022, 10, 40), BRASS, { at: [-0.42, 1.78, -0.67], s: [1, 1.25, 1], r: 0.22, m: 0.85, ao: 0 }); B.add(new THREE.CircleGeometry(0.2, 36), (p) => C("#a9cdd4").lerp(C("#e6efe8"), smooth((p.y + p.x) * 3 + 0.5)), { at: [-0.42, 1.78, -0.668], s: [1, 1.25, 1], r: 0.08, ao: 0 });
  for (const s of [-1, 1]) { B.box(0.045, 0.78, 0.06, "#efe6d4", [0.62 + s * 0.36, 1.62, -0.67], { ao: 0 }); B.box(0.76, 0.045, 0.06, "#efe6d4", [0.62, 1.62 + s * 0.39, -0.67], { ao: 0 }); } B.box(0.03, 0.76, 0.04, "#efe6d4", [0.62, 1.62, -0.68], { ao: 0 }); B.box(0.84, 0.03, 0.12, "#efe6d4", [0.62, 1.215, -0.64], { ao: 0 }); pot(B, [0.42, 1.23, -0.63], 0.045); 
  B.box(3.4, 0.03, 0.03, "#e9e2d2", [0, 0.985, -0.688], { e: 0.012, r: 0.2, ao: 0 }); B.box(0.8, 0.02, 0.42, "#d98aa8", [-0.05, 0.012, 0.72], { e: 0.01, r: 0.98, ao: 0 }); for (let i = 0; i < 5; i++) B.box(0.8, 0.012, 0.03, "#efe4d8", [-0.05, 0.02, 0.56 + i * 0.08], { e: 0.005, r: 0.98, ao: 0 });
  B.cyl(0.13, 0.13, 0.025, "#c98a45", [-1.0, 0.44, 0.2], { n: 28 }); for (let i = 0; i < 3; i++) B.tube([[-1.0 + 0.07 * Math.cos(i * 2.1), 0.43, 0.2 + 0.07 * Math.sin(i * 2.1)], [-1.0 + 0.13 * Math.cos(i * 2.1), 0.0, 0.2 + 0.13 * Math.sin(i * 2.1)]], 0.015, "#a86c36"); B.box(0.1, 0.05, 0.06, "#e9a7bd", [-1.02, 0.478, 0.2], { e: 0.02, r: 0.4 }); mug(B, [-0.94, 0.453, 0.15], "#4f9aa8", 1);
  B.tube([[-1.5, 2.05, 0.42], [1.5, 2.05, 0.42]], 0.012, BRASS, { r: 0.2, m: 0.9 });
  return B.done();
});
const duckG = lazy(() => { const B = new Bake(), y = "#f2bd2e"; B.ball([0.07, 0.048, 0.055], y, [0, 0.04, 0], { r: 0.25 }); B.ball([0.03, 0.026, 0.03], y, [-0.062, 0.065, 0], { r: 0.25, rot: [0, 0, 0.7] }); B.ball(0.04, y, [0.04, 0.108, 0], { r: 0.25 }); B.ball([0.024, 0.009, 0.019], "#e2702a", [0.082, 0.103, 0], { r: 0.3 }); for (const s of [-1, 1]) { B.ball([0.036, 0.024, 0.012], "#e6a91e", [-0.01, 0.052, s * 0.05], { r: 0.25 }); B.ball(0.0075, "#241a20", [0.066, 0.12, s * 0.024], { r: 0.1 }); } return B.done(); });
const tilesM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.2, map: canvas(512, 512, (x) => { x.fillStyle = "#bfb9ab"; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) for (const k of [0, 1]) { const X = i * 128 + (j % 2) * 64 - k * 512, g = x.createLinearGradient(0, j * 64, 0, j * 64 + 64), d = hash(i * 9 + j * 3) * 12; g.addColorStop(0, `rgb(${188 + d},${218 + d},${212 + d})`); g.addColorStop(1, `rgb(${158 + d},${196 + d},${190 + d})`); x.fillStyle = g; x.beginPath(); x.roundRect(X + 3, j * 64 + 3, 122, 58, 7); x.fill(); x.fillStyle = "rgba(255,255,255,0.35)"; x.fillRect(X + 10, j * 64 + 7, 108, 4); } }, { repeat: true }) }));
const bathFloorM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.35, map: canvas(256, 256, (x) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? "#cfc4ac" : "#53616e"; x.fillRect(i * 128, j * 128, 128, 128); x.strokeStyle = "rgba(30,26,30,0.4)"; x.lineWidth = 3; x.strokeRect(i * 128, j * 128, 128, 128); } }, { repeat: true }) }));
const flat = (w: number, h: number, rx: number, ry: number) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * rx, u.getY(i) * ry); return g; };
const bw2G = lazy(() => flat(4, 1.65, 4, 1.65)), bwG = lazy(() => flat(4, 1, 8, 2)), bfG = lazy(() => flat(4, 3.6, 7, 6.3)), bubG = lazy(() => new THREE.SphereGeometry(1, 12, 8));
const bubM = lazy(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(normalMatrix*mat3(instanceMatrix)*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }", fragmentShader: "varying vec3 n,v; void main(){ vec3 N=normalize(n); float f=pow(1.-abs(dot(N,normalize(v))),2.2); float h=smoothstep(.93,.97,dot(N,normalize(vec3(-.4,.6,.7)))); vec3 c=.75+.25*cos(6.28*(f*1.3+vec3(0.,.33,.67))); gl_FragColor=vec4(mix(c,vec3(1.),h),clamp(.06+.75*f+h,0.,1.)); }" }));
const foamM = lazy(() => { const m = new THREE.MeshStandardMaterial({ color: "#e6e7ea", roughness: 0.25 }); m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace("#include <opaque_fragment>", "float rf=1.-abs(dot(normalize(normal),normalize(vViewPosition))); outgoingLight=mix(outgoingLight*vec3(.88,.93,.98)+vec3(.03,.045,.06),outgoingLight*1.05+vec3(.06),rf*rf)+rf*rf*rf*vec3(.12,.03,.14);\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => "k-foam"; return m; });
const curtM = lazy(() => new THREE.MeshStandardMaterial({ map: ginghamT(), color: "#ffe9d6", roughness: 0.85, side: THREE.DoubleSide }));
const curtG = lazy(() => drape(0.62, 1.95, 5, 0.035, [-1.32, 1.07, 0.42], { n: 80 }));
const paneM = lazy(() => new THREE.MeshBasicMaterial({ map: canvas(256, 256, (x) => { x.fillStyle = "#dcebe6"; x.fillRect(0, 0, 256, 256); x.filter = "blur(14px)"; for (let i = 0; i < 16; i++) { x.fillStyle = i % 3 ? "rgba(120,176,104,0.6)" : "rgba(246,226,170,0.8)"; x.beginPath(); x.arc(hash(i) * 256, 130 + 130 * hash(i + 7), 26 + 24 * hash(i + 3), 0, TAU); x.fill(); } x.filter = "none"; for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,255,255,${0.1 + 0.14 * hash(i)})`; x.beginPath(); x.arc(hash(i * 3) * 256, hash(i * 5) * 256, 2 + 3 * hash(i), 0, TAU); x.fill(); } }) }));
/** small bathroom: roll-top bath along x, taps at the right end, water at y 0.52. Clive sits at CLIVE_SEAT. foam 0..1 */
export const Bath: React.FC<{ t: number; foam?: number; children?: React.ReactNode }> = ({ t, foam = 1, children }) => {
  const N = 330, d = fr(t / 1.15), hang = d < 0.72, dy = hang ? 0 : 0.5 * 9.8 * ((d - 0.72) * 1.15) ** 2, plink = (d + 0.05) * 1.15, bob = 0.006 * Math.sin(t * 1.7);
  return (
    <>
      <color attach="background" args={["#3a4a4e"]} />
      <Env k={0.5} />
      <hemisphereLight args={["#fff4e4", "#8a8a86", 1.05]} />
      <Key dir={[0.7, 1.25, 1.0]} col="#fff0da" I={2.1} size={1.7} at={[0, 0.8, 0.1]} />
      <directionalLight position={[1.6, 3, -3]} color="#dcecff" intensity={1.3} />
      <mesh geometry={bwG()} material={tilesM()} position={[0, 0.5, -0.7]} receiveShadow />
      <mesh position={[0, 1.8, -0.7]} receiveShadow><primitive object={bw2G()} attach="geometry" /><meshStandardMaterial map={paperTile()} color="#f3d6cf" roughness={0.9} /></mesh>
      <mesh geometry={bfG()} material={bathFloorM()} rotation={[-PI / 2, 0, 0]} position={[0, 0, 1.1]} receiveShadow />
      <mesh geometry={PLANE} material={paneM()} position={[0.62, 1.62, -0.69]} scale={[0.72, 0.78, 1]} />
      <mesh geometry={bathG()} material={bakedM()} castShadow receiveShadow />
      <mesh geometry={curtG()} material={curtM()} rotation={[0.012 * Math.sin(t * 0.9), 0, 0]} castShadow receiveShadow />
      <mesh position={[0, 0.5, 0]} rotation={[-PI / 2, 0, 0]} scale={[0.72, 0.32, 1]}><circleGeometry args={[1, 40]} /><meshStandardMaterial color="#9cc9cf" roughness={0.1} /></mesh>
      {foam > 0.01 && <Many g={bubG()} m={foamM()} n={N} f={(i, o) => { const over = i > N * 0.94, a = i * 2.39996, r = Math.sqrt(hash(i * 1.7)) * 0.97, sz = (0.021 + 0.05 * hash(i * 3.1) ** 3) * (0.35 + 0.65 * foam) * (1 + 0.05 * Math.sin(t * 2 + i)); if (over) { const u = hash(i * 7), s = (i % 2 ? -0.42 : 0.2) + 0.13 * (hash(i * 5) - 0.5) * (1 - 0.6 * u), y = 0.61 - 0.14 * u * u; o.position.set(s, y, 0.385); o.scale.setScalar(sz * (1 - 0.45 * u)); return; } const x = Math.cos(a) * r * 0.7, z = Math.sin(a) * r * 0.31, near = Math.exp(-(((x - CLIVE_SEAT[0]) / 0.2) ** 2) - ((z - CLIVE_SEAT[2]) / 0.17) ** 2); if (near > 0.62) { o.scale.setScalar(0.0001); return; } o.position.set(x, 0.515 + bob + 0.11 * foam * hash(i * 2.2) * (1 + 0.7 * Math.sin(x * 5 + 1)), z); o.scale.setScalar(sz); }} />}
      <mesh geometry={duckG()} material={bakedM()} position={[0.4, 0.6 + bob * 2, 0.2]} rotation={[0.06 * Math.sin(t * 1.6), -0.9 + 0.25 * Math.sin(t * 0.5), 0.08 * Math.sin(t * 2.1)]} scale={1.15} castShadow />
      <mesh geometry={bubG()} position={[0.68, 0.728 - dy, -0.02]} scale={hang ? [0.009 * smooth(d / 0.6), 0.012 * smooth(d / 0.6) + 0.002, 0.009 * smooth(d / 0.6)] : dy < 0.18 ? [0.008, 0.013, 0.008] : 0.0001}><meshStandardMaterial color="#cfe8ee" roughness={0.05} /></mesh>
      {plink < 0.5 && <mesh position={[0.66, 0.6, -0.02]} rotation={[-PI / 2, 0, 0]} scale={0.02 + 0.16 * plink}><ringGeometry args={[0.8, 1, 30]} /><meshBasicMaterial color="#f2f6f4" transparent opacity={0.5 * (1 - plink / 0.5)} depthWrite={false} /></mesh>}
      <Many g={bubG()} m={bubM()} n={12} f={(i, o) => { const u = fr(t * (0.13 + 0.06 * hash(i)) + hash(i * 3)); o.position.set(-0.6 + 1.2 * hash(i * 7) + 0.05 * Math.sin(t * 1.4 + i), 0.62 + u * 1.2, 0.1 + 0.4 * hash(i * 9)); o.scale.setScalar((0.012 + 0.018 * hash(i * 2)) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 20)); }} />
      <Puffs max={8} list={Array.from({ length: 7 }, (_, i) => { const u = fr(t * 0.16 + i / 7); return { p: [-0.5 + 1.1 * hash(i * 3) + 0.06 * Math.sin(t + i), 0.7 + u * 0.9, -0.1 + 0.2 * hash(i)] as V3, s: 0.35 + 0.5 * u, o: 0.2 * Math.sin(u * PI), c: "#f2f0ea", r: i + t * 0.2 }; })} />
      {children}
    </>
  );
};
