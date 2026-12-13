"""Fits the default background sound to the video timeline and ducks it under the narrator.

Usage: python make_bed.py <project dir> <video> [sound.wav]   ->  public/bed/<video>.wav
Default sound: public/sound/default-sound.wav (see CLAUDE.md).
"""
import json, os, sys, wave
import numpy as np

PROJECT = sys.argv[1]
VIDEO = sys.argv[2] if len(sys.argv) > 2 else "part1"
SRC = sys.argv[3] if len(sys.argv) > 3 else os.path.join(PROJECT, "public", "sound", "default-sound.wav")
DUCK = 0.32          # music level while the narrator speaks (~ -10 dB)
ATTACK, RELEASE = 0.04, 0.25

tl = json.load(open(os.path.join(PROJECT, "src", "glow", "timelines", f"{VIDEO}.json")))
fps = tl["fps"]
total = tl["totalFrames"] / fps

w = wave.open(SRC); sr = w.getframerate(); ch = w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64).reshape(-1, ch) / 32768
if ch == 1: x = np.repeat(x, 2, axis=1)
n = int(total * sr)
if len(x) < n:  # loop if the video outruns the sound
    x = np.concatenate([x] * int(np.ceil(n / len(x))))
x = x[:n]

starts = tl["sceneStarts"]
duck = np.ones(n)
for l in tl["lines"]:
    a = (starts[l["scene"]] + l["from"]) / fps
    b = a + l["durationInFrames"] / fps
    duck[int(a * sr): int(b * sr)] = DUCK
att, rel = 1 - np.exp(-1 / (ATTACK * sr)), 1 - np.exp(-1 / (RELEASE * sr))
env = np.empty(n); e = 1.0
for i in range(n):
    tgt = duck[i]; e += (att if tgt < e else rel) * (tgt - e); env[i] = e
t = np.arange(n) / sr
fade = np.clip((total - t) / 0.6, 0, 1)
y = x * (env * fade)[:, None]
os.makedirs(os.path.join(PROJECT, "public", "bed"), exist_ok=True)
with wave.open(os.path.join(PROJECT, "public", "bed", f"{VIDEO}.wav"), "wb") as o:
    o.setnchannels(2); o.setsampwidth(2); o.setframerate(sr)
    o.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print(f"bed/{VIDEO}.wav {total:.1f}s from {os.path.basename(SRC)}")
