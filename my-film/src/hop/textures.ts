import * as THREE from "three";

/* Procedural, deterministic textures (no downloads): everything is generated
   from seeded noise, so every render of a frame is identical. */

// ---------- noise ----------
const perm = (() => {
  const p = new Uint8Array(512);
  let s = 1337;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  return p;
})();
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const grad3 = (h: number, x: number, y: number, z: number) => {
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
};
export const noise3 = (x: number, y: number, z: number) => {
  const X = Math.floor(x) & 255,
    Y = Math.floor(y) & 255,
    Z = Math.floor(z) & 255;
  x -= Math.floor(x);
  y -= Math.floor(y);
  z -= Math.floor(z);
  const u = fade(x),
    v = fade(y),
    w = fade(z);
  const A = perm[X] + Y,
    AA = perm[A] + Z,
    AB = perm[A + 1] + Z,
    B = perm[X + 1] + Y,
    BA = perm[B] + Z,
    BB = perm[B + 1] + Z;
  return lerp(
    lerp(lerp(grad3(perm[AA] & 15, x, y, z), grad3(perm[BA] & 15, x - 1, y, z), u), lerp(grad3(perm[AB] & 15, x, y - 1, z), grad3(perm[BB] & 15, x - 1, y - 1, z), u), v),
    lerp(
      lerp(grad3(perm[AA + 1] & 15, x, y, z - 1), grad3(perm[BA + 1] & 15, x - 1, y, z - 1), u),
      lerp(grad3(perm[AB + 1] & 15, x, y - 1, z - 1), grad3(perm[BB + 1] & 15, x - 1, y - 1, z - 1), u),
      v,
    ),
    w,
  );
};
export const fbm3 = (x: number, y: number, z: number, oct = 5) => {
  let a = 0.5,
    f = 1,
    s = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x * f, y * f, z * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
};
// tileable 2D noise: sample a torus in 4D-ish by using 3D on a cylinder in x, wrap y via offsets
const tile2 = (u: number, v: number, scale: number, oct = 5, seed = 0) => {
  const a = u * Math.PI * 2;
  const r = scale / (Math.PI * 2);
  return fbm3(Math.cos(a) * r + seed, Math.sin(a) * r + seed * 0.7, v * scale, oct) * (1 - v) +
    fbm3(Math.cos(a) * r + seed, Math.sin(a) * r + seed * 0.7, (v - 1) * scale, oct) * v;
};

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

const fromPixels = (w: number, h: number, fn: (u: number, v: number, x: number, y: number) => [number, number, number, number?], srgb = true) => {
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a = 255] = fn(x / w, y / h, x, y);
      const i = (y * w + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const mix = (a: number[], b: number[], t: number) => a.map((x, i) => x + (b[i] - x) * Math.min(1, Math.max(0, t)));
const cache = new Map<string, THREE.Texture>();
const memo = <T extends THREE.Texture>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
};

// ---------- ground / buildings ----------
export const grassTex = () =>
  memo("grass", () =>
    fromPixels(512, 512, (u, v) => {
      const n = tile2(u, v, 8, 5, 1);
      const fine = tile2(u, v, 64, 2, 9);
      const c = mix([78, 128, 52], [124, 168, 70], n * 1.4 + 0.5 + fine * 0.5);
      const dry = mix(c, [160, 160, 90], Math.max(0, tile2(u, v, 3, 3, 4)) * 0.8);
      return dry as [number, number, number];
    }),
  );

export const asphaltTex = () =>
  memo("asphalt", () =>
    fromPixels(256, 256, (u, v) => {
      const n = tile2(u, v, 40, 3, 2) * 0.5 + tile2(u, v, 6, 3, 5) * 0.5;
      const g = 72 + n * 40;
      return [g, g, g + 4];
    }),
  );

export const pavingTex = () =>
  memo("paving", () =>
    fromPixels(256, 256, (u, v, x, y) => {
      const n = tile2(u, v, 30, 3, 3);
      const joint = x % 64 < 2 || y % 64 < 2;
      const g = joint ? 120 : 190 + n * 30;
      return [g, g - 3, g - 8];
    }),
  );

export const brickTex = () =>
  memo("brick", () =>
    fromPixels(512, 512, (u, v, x, y) => {
      const row = Math.floor(y / 32);
      const off = row % 2 ? 32 : 0;
      const bx = (x + off) % 64;
      const by = y % 32;
      const mortar = bx < 4 || by < 4;
      const id = Math.floor((x + off) / 64) * 31 + row * 17;
      const tint = ((Math.sin(id * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const n = tile2(u, v, 50, 2, 7);
      if (mortar) return [196 + n * 20, 190 + n * 20, 178 + n * 20];
      return mix([150, 72, 52], [188, 104, 72], tint + n * 0.6) as [number, number, number];
    }),
  );

export const renderTex = () =>
  memo("render", () =>
    fromPixels(256, 256, (u, v) => {
      const n = tile2(u, v, 20, 4, 11);
      const g = 235 + n * 25;
      return [g, g - 4, g - 12];
    }),
  );

export const roofTex = () =>
  memo("roof", () =>
    fromPixels(512, 512, (u, v, x, y) => {
      const row = Math.floor(y / 24);
      const off = row % 2 ? 20 : 0;
      const tx = (x + off) % 40;
      const ty = y % 24;
      const edge = ty > 20 ? 0.55 : 1 - (ty / 24) * 0.25;
      const gap = tx < 2 ? 0.6 : 1;
      const n = tile2(u, v, 30, 3, 13);
      const base = 90 + n * 25;
      return [base * edge * gap, (base - 10) * edge * gap, (base - 4) * edge * gap];
    }),
  );

export const woodTex = () =>
  memo("wood", () =>
    fromPixels(256, 256, (u, v) => {
      const n = tile2(u, v, 6, 3, 15);
      const grain = Math.sin(u * 60 + n * 8) * 0.5 + 0.5;
      const g = 225 + grain * 18 + n * 10;
      return [g, g - 2, g - 8];
    }),
  );

export const fieldsTex = () =>
  memo("fields", () =>
    fromPixels(1024, 1024, (u, v, x, y) => {
      const cell = 64;
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      const id = cx * 7 + cy * 13;
      const t = ((Math.sin(id * 78.233) * 43758.5453) % 1 + 1) % 1;
      const palette = [
        [110, 150, 70],
        [138, 168, 80],
        [190, 176, 104],
        [96, 134, 62],
        [160, 160, 90],
        [124, 140, 76],
      ];
      const c = palette[Math.floor(t * palette.length)];
      const hedge = x % cell < 2 || y % cell < 2;
      const n = tile2(u, v, 40, 3, 17);
      const rows = Math.sin((t > 0.5 ? x : y) * 0.9) * 6;
      if (hedge) return [60, 84, 44];
      return [c[0] + n * 30 + rows, c[1] + n * 30 + rows, c[2] + n * 20];
    }),
  );

export const facadeTex = () =>
  memo("facade", () =>
    fromPixels(256, 256, (u, v, x, y) => {
      const n = tile2(u, v, 30, 3, 19);
      const wx = x % 64;
      const wy = y % 128;
      const win = wx > 16 && wx < 48 && wy > 30 && wy < 80;
      if (win) return [70 + n * 20, 96 + n * 20, 120 + n * 20];
      const g = 225 + n * 20;
      return [g, g, g];
    }),
  );

// ---------- soft cloud sprite ----------
export const cloudSprite = (seed: number) =>
  memo(`cloud${seed}`, () => {
    const size = 256;
    return fromPixels(size, size, (u, v) => {
      const dx = u - 0.5,
        dy = (v - 0.55) * 1.6;
      const d = Math.sqrt(dx * dx + dy * dy) * 2;
      const n = fbm3(u * 5 + seed, v * 5, seed * 0.37, 5);
      const a = Math.max(0, Math.min(1, (1 - d) * 1.6 + n * 1.3 - 0.15));
      const shade = 225 + (0.5 - v) * 50 + n * 25;
      return [shade, shade + 2, shade + 8, Math.pow(a, 1.4) * 255];
    });
  });

// ---------- planets ----------
let earthCache: { map: THREE.Texture; clouds: THREE.Texture } | null = null;
export const earthTextures = (): { map: THREE.Texture; clouds: THREE.Texture } => {
  if (earthCache) return earthCache;
  earthCache = (() => {
    const W = 1536,
      H = 768;
    const c = canvas(W, H);
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const lat = (0.5 - y / H) * Math.PI;
      for (let x = 0; x < W; x++) {
        const lon = (x / W) * Math.PI * 2;
        const px = Math.cos(lat) * Math.cos(lon),
          py = Math.sin(lat),
          pz = Math.cos(lat) * Math.sin(lon);
        const h = fbm3(px * 1.7 + 3, py * 1.7, pz * 1.7, 6) + 0.04;
        const det = fbm3(px * 8, py * 8, pz * 8, 3);
        const alat = Math.abs(py);
        let col: number[];
        if (h > 0.02) {
          const desert = Math.max(0, 1 - Math.abs(alat - 0.35) * 5) * (fbm3(px * 3, py * 3, pz * 3 + 9, 3) + 0.3);
          col = mix([54, 92, 42], [168, 146, 96], desert * 1.4 + det * 0.4);
          col = mix(col, [120, 110, 92], Math.max(0, h - 0.22) * 3);
        } else {
          col = mix([10, 34, 84], [28, 82, 140], Math.max(0, h + 0.18) * 5);
        }
        if (alat > 0.88 + det * 0.05) col = [236, 242, 248];
        const i = (y * W + x) * 4;
        img.data[i] = col[0];
        img.data[i + 1] = col[1];
        img.data[i + 2] = col[2];
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    const clouds = fromPixels(
      1024,
      512,
      (u, v) => {
        const lat = (0.5 - v) * Math.PI;
        const lon = u * Math.PI * 2;
        const px = Math.cos(lat) * Math.cos(lon),
          py = Math.sin(lat),
          pz = Math.cos(lat) * Math.sin(lon);
        const n = fbm3(px * 3 + 20, py * 3, pz * 3, 6);
        const swirl = fbm3(px * 9, py * 9 + 5, pz * 9, 3) * 0.3;
        const a = Math.max(0, Math.min(1, (n + swirl - 0.02) * 3.2));
        return [255, 255, 255, a * 235];
      },
      true,
    );
    return { map, clouds };
  })();
  return earthCache;
};

export const moonTex = () =>
  memo("moonmap", () =>
    fromPixels(1024, 512, (u, v) => {
      const lat = (0.5 - v) * Math.PI;
      const lon = u * Math.PI * 2;
      const px = Math.cos(lat) * Math.cos(lon),
        py = Math.sin(lat),
        pz = Math.cos(lat) * Math.sin(lon);
      const maria = fbm3(px * 1.6 + 7, py * 1.6, pz * 1.6, 4);
      const det = fbm3(px * 14, py * 14, pz * 14, 4);
      const g = 150 + det * 50 - Math.max(0, maria) * 120;
      return [g, g, g + 4];
    }),
  );

export const regolithTex = () =>
  memo("regolith", () =>
    fromPixels(512, 512, (u, v) => {
      const n = tile2(u, v, 24, 5, 23);
      const g = 150 + n * 70;
      return [g, g - 1, g + 3];
    }),
  );

// Tangerine peel dimples, used as a bump map on Pip.
export const peelBump = () =>
  memo("peel", () =>
    fromPixels(
      512,
      256,
      (u, v) => {
        const n = tile2(u, v, 90, 2, 29);
        const m = tile2(u, v, 12, 3, 31);
        const g = 128 + n * 110 + m * 30;
        return [g, g, g];
      },
      false,
    ),
  );

// Top of a cloud deck seen from above (tileable, with soft self-shadowing).
export const cloudDeckTex = () =>
  memo("deck", () =>
    fromPixels(512, 512, (u, v) => {
      const n = tile2(u, v, 6, 6, 41);
      const n2 = tile2(u + 0.004, v + 0.004, 6, 6, 41);
      const shade = (n - n2) * 900;
      const g = Math.max(150, Math.min(255, 238 + n * 30 + shade));
      return [g - 4, g, g + 6];
    }),
  );
