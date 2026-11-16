// Genre palettes. Every colour in a film must come from here.

export type Palette = {
  skyTop: string;
  skyBottom: string;
  sun: string;
  cloud: string;
  hillFar: string;
  hillNear: string;
  grass: string;
  grassLight: string;
  sidewalk: string;
  sidewalkLine: string;
  road: string;
  roadLine: string;
  houses: string[];
  roofs: string[];
  window: string;
  wood: string;
  accent: string; // underline, SFX fill
  accent2: string;
  sfx: string;
  ink: string; // outlines, eyes, text strokes
  darkest: string; // end-card fade
  white: string;
  haze: string;
};

export const TOWN: Palette = {
  skyTop: "#7CC8F5",
  skyBottom: "#D6F0FF",
  sun: "#FFE680",
  cloud: "#FFFFFF",
  hillFar: "#BDEBD0",
  hillNear: "#93DDB2",
  grass: "#8FDCA8",
  grassLight: "#A9E8BD",
  sidewalk: "#F7E2CA",
  sidewalkLine: "#E8C9A8",
  road: "#C8C2DA",
  roadLine: "#FFF6D6",
  houses: ["#FFC4A3", "#FFE89A", "#A8E6CF", "#A9D6F5", "#D9C6F2", "#FFB7C5"],
  roofs: ["#FF8C7A", "#F7A072", "#E57F9B", "#8FA8E8"],
  window: "#BDE6FF",
  wood: "#C98B5E",
  accent: "#FF6F61",
  accent2: "#FFD23F",
  sfx: "#FFD23F",
  ink: "#23233A",
  darkest: "#2B2D42",
  white: "#FFFFFF",
  haze: "#F4F0FF",
};

// Future genres (palette per CLAUDE.md)
export const SCARY: Partial<Palette> = {
  skyTop: "#0B1F2A",
  skyBottom: "#1E4D4A",
  accent: "#7CFF6B",
  darkest: "#050B10",
};
export const FANTASY: Partial<Palette> = {
  skyTop: "#5B2A86",
  skyBottom: "#F6B042",
  accent: "#FFD166",
  darkest: "#2A1240",
};
export const FUNNY: Partial<Palette> = {
  skyTop: "#3FA7FF",
  skyBottom: "#BDE3FF",
  accent: "#FF2E4C",
  darkest: "#14213D",
};

export const P = TOWN;

// Lighten (amt > 0) or darken (amt < 0) a hex colour.
export const shade = (hex: string, amt: number): string => {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `rgb(${r},${g},${b})`;
};
