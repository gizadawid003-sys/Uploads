import { CharSpec } from "./Character";

// BO: main character. Medium build, wide head, spiky hair tuft, orange hoodie with a bolt patch.
export const BO: CharSpec = {
  name: "bo",
  headW: 132,
  headH: 114,
  torsoW: 112,
  torsoH: 104,
  legW: 38,
  legH: 48,
  armW: 30,
  armH: 88,
  skin: "#F2BC8D",
  top: "#FF7A1A",
  bottom: "#2B3A67",
  shoe: "#E63946",
  hair: "tuft",
  hairColor: "#5A3825",
  hat: "none",
  extra: "bolt",
  blinkSeed: 1,
};

// GUS: WIDE gardener, straw hat, overalls.
export const GUS: CharSpec = {
  name: "gus",
  headW: 150,
  headH: 112,
  torsoW: 176,
  torsoH: 112,
  torsoR: 26,
  legW: 50,
  legH: 40,
  armW: 40,
  armH: 86,
  skin: "#D99A6C",
  top: "#FFF1C9",
  bottom: "#3F8F58",
  shoe: "#7A4B2A",
  hat: "straw",
  hatColor: "#F2D16B",
  extra: "overalls",
  extraColor: "#4FA66A",
  blinkSeed: 2,
};

// MR. PELL: VERY TALL, thin mailman.
export const PELL: CharSpec = {
  name: "pell",
  headW: 104,
  headH: 104,
  torsoW: 92,
  torsoH: 156,
  legW: 30,
  legH: 116,
  armW: 24,
  armH: 134,
  skin: "#C68B59",
  top: "#3A6EA5",
  bottom: "#2B4A73",
  shoe: "#23233A",
  hat: "cap",
  hatColor: "#2B4A73",
  extra: "satchel",
  blinkSeed: 3,
};

// MRS. DUMPLING: ROUND baker.
export const DUMPLING: CharSpec = {
  name: "dumpling",
  headW: 140,
  headH: 120,
  torsoW: 210,
  torsoH: 136,
  torsoR: 70,
  legW: 40,
  legH: 28,
  armW: 38,
  armH: 82,
  skin: "#F7C9A5",
  top: "#F28CA4",
  bottom: "#9C4E6A",
  shoe: "#5A3825",
  hat: "chef",
  extra: "apron",
  blinkSeed: 4,
};

// PIP: TINY kid with a yellow helmet.
export const PIP: CharSpec = {
  name: "pip",
  headW: 96,
  headH: 86,
  torsoW: 70,
  torsoH: 58,
  legW: 22,
  legH: 28,
  armW: 18,
  armH: 50,
  skin: "#8D5A3B",
  top: "#4CC9F0",
  bottom: "#3A3A6A",
  shoe: "#FF6F61",
  hat: "helmet",
  hatColor: "#FFD23F",
  blinkSeed: 5,
};

// MIRA: the Stranger. Pointy purple hood, long raincoat.
export const MIRA: CharSpec = {
  name: "mira",
  headW: 118,
  headH: 108,
  torsoW: 104,
  torsoH: 156,
  torsoR: 24,
  legW: 30,
  legH: 40,
  armW: 28,
  armH: 112,
  skin: "#F5D0B5",
  top: "#7B4FC9",
  bottom: "#2B2D42",
  shoe: "#2B2D42",
  hat: "hood",
  hatColor: "#6A3FB8",
  extra: "raincoat",
  blinkSeed: 6,
};

// Background townsfolk (variants of the silhouettes).
export const TOWNIE_A: CharSpec = { ...PELL, name: "ta", top: "#E57F9B", bottom: "#5B4B8A", hat: "none", hair: "tuft", hairColor: "#2B2D42", extra: "none", blinkSeed: 7, legH: 80, torsoH: 120 };
export const TOWNIE_B: CharSpec = { ...GUS, name: "tb", top: "#A9D6F5", extra: "none", hat: "cap", hatColor: "#FF8C7A", blinkSeed: 8 };
