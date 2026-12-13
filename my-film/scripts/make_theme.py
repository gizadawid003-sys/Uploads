"""Builds the cinematic theme (piano + strings pad + heartbeat pulse) to fit the
timeline in src/glow/voiceover.json, with the music ducked under the narrator.

Usage: python make_theme.py <project dir> [video]   ->  public/theme.wav
"""
import json, os, sys, wave
import numpy as np

PROJECT = sys.argv[1]
VIDEO = sys.argv[2] if len(sys.argv) > 2 else "part1"
SR = 44100
rng = np.random.default_rng(11)
tl = json.load(open(os.path.join(PROJECT, "src", "glow", "timelines", f"{VIDEO}.json")))
FPS = tl["fps"]
TOTAL = tl["totalFrames"] / FPS
starts = {k: v / FPS for k, v in tl["sceneStarts"].items()}
lines = tl["lines"]
abs_line = lambda l: (starts[l["scene"]] + l["from"] / FPS, starts[l["scene"]] + (l["from"] + l["durationInFrames"]) / FPS)
outro_lines = [l for l in lines if l["scene"] == "outro"]
DROP = abs_line(outro_lines[1])[0]          # "Show up anyway." starts here
SILENCE_FROM = DROP - 0.9                     # music cuts just before it

N = int(SR * (TOTAL + 0.5))
L = np.zeros(N); R = np.zeros(N)

def add(buf, start_s, sig):
    i = int(start_s * SR)
    if i >= N: return
    j = min(N, i + len(sig))
    buf[i:j] += sig[: j - i]

def midi(m): return 440.0 * 2 ** ((m - 69) / 12)

def piano(freq, vel, dur=3.2):
    t = np.arange(int(SR * dur)) / SR
    out = np.zeros_like(t)
    B = 0.00035
    for n in range(1, 11):
        fn = freq * n * np.sqrt(1 + B * n * n)
        if fn > SR / 2.2: break
        amp = (1 / n ** 1.25) * (1.0 if n < 3 else 0.7)
        out += amp * np.sin(2 * np.pi * fn * t + rng.uniform(0, 6.28)) * np.exp(-t * (0.75 + 0.5 * n))
    out *= 1 - np.exp(-t * 400)                       # soft hammer attack
    hammer = rng.standard_normal(len(t)) * np.exp(-t * 120) * 0.02
    sig = (out + hammer) * vel
    fade = np.ones_like(t); fade[-2000:] = np.linspace(1, 0, 2000)
    return sig * fade

BPM = 72
BEAT = 60 / BPM
BAR = 4 * BEAT
# A minor: Am, F, C, E  (root midi, chord tones as midi)
CHORDS = [
    (45, [57, 60, 64, 69]),   # Am
    (41, [57, 60, 65, 69]),   # F
    (48, [55, 60, 64, 67]),   # C
    (40, [56, 59, 64, 68]),   # E
]

# Intensity timeline
graph_t, maths_t, prio_t, cal_t = starts["graph"], starts["maths"], starts["priority"], starts["calendar"]

bar = 0
t0 = 0.0
while t0 < TOTAL:
    root, tones = CHORDS[bar % 4]
    in_silence = SILENCE_FROM <= t0 < DROP + 0.2
    if not in_silence:
        # left hand: low octave root on beat 1
        lh = piano(midi(root), 0.55) + piano(midi(root + 12), 0.3)
        add(L, t0, lh * 0.9); add(R, t0, lh * 0.7)
        # right hand arpeggio, denser as the video builds
        pattern = [0, 2, 1, 3] if t0 < maths_t else [0, 2, 1, 3, 2, 1, 3, 2]
        step = BAR / len(pattern)
        for k, idx in enumerate(pattern):
            ts = t0 + k * step + rng.uniform(-0.012, 0.012)
            if SILENCE_FROM <= ts < DROP + 0.2: continue
            vel = (0.32 if k % 2 == 0 else 0.24) * rng.uniform(0.85, 1.1)
            note = piano(midi(tones[idx] + (12 if t0 >= cal_t and k % 4 == 3 else 0)), vel, 2.6)
            pan = 0.35 + 0.3 * (idx / 3)
            add(L, ts, note * (1 - pan) * 1.4); add(R, ts, note * pan * 1.4)
    t0 += BAR; bar += 1

# Strings pad from the graph scene onwards
t = np.arange(N) / SR
pad = np.zeros(N)
bar_idx = (t // BAR).astype(int) % 4
for ci, (root, tones) in enumerate(CHORDS):
    mask = (bar_idx == ci)
    for m in tones[:3]:
        for det in (-0.25, 0.0, 0.3):
            f = midi(m - 12) + det
            pad += mask * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t))
# smooth chord changes
k = int(0.25 * SR); kernel = np.ones(k) / k
pad = np.convolve(pad, kernel, mode="same")
pad_env = np.clip((t - graph_t) / 4.0, 0, 1) * (0.55 + 0.45 * np.clip((t - prio_t) / 6.0, 0, 1))
pad *= pad_env * 0.06

# Heartbeat pulse from the maths scene, stronger from priority
pulse = np.zeros(N)
bt = maths_t
while bt < TOTAL - 2:
    for off, amp in ((0.0, 1.0), (0.24, 0.55)):
        ts = bt + off
        if SILENCE_FROM <= ts < DROP + 0.2: continue
        n = int(0.4 * SR); tk = np.arange(n) / SR
        f = 60 * np.exp(-tk * 7) + 40
        hit = amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tk * 9)
        strength = 0.5 if bt < prio_t else 0.8
        i = int(ts * SR); j = min(N, i + n); pulse[i:j] += hit[: j - i] * strength
    bt += BEAT * 2

# Riser into the drop
riser = np.zeros(N)
r0 = SILENCE_FROM - 2.6
idx = (t >= r0) & (t < SILENCE_FROM)
noise = rng.standard_normal(idx.sum())
acc = 0.0; out = np.empty_like(noise)
prog = np.linspace(0, 1, len(noise))
for i, v in enumerate(noise):
    acc += (0.01 + 0.3 * prog[i] ** 2) * (v - acc); out[i] = acc
riser[idx] = out * prog ** 2 * 0.5

# Final sustained Am chord after the drop
for m in (45, 57, 60, 64, 69):
    ch = piano(midi(m), 0.35, 5.0)
    add(L, DROP + 1.6, ch); add(R, DROP + 1.6, ch)

dry_L = L + pad + pulse + riser * 0.9
dry_R = R + pad + pulse + riser * 1.1

# Convolution reverb (stereo decaying noise IR)
def reverb(x, seed):
    ir_len = int(2.8 * SR)
    ti = np.arange(ir_len) / SR
    ir = np.random.default_rng(seed).standard_normal(ir_len) * np.exp(-ti * 2.4)
    ir[: int(0.012 * SR)] = 0
    nfft = 1 << int(np.ceil(np.log2(len(x) + ir_len)))
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]
    return y / (np.max(np.abs(y)) + 1e-9)

wet_L = reverb(dry_L, 1); wet_R = reverb(dry_R, 2)
norm = lambda x: x / (np.max(np.abs(x)) + 1e-9)
mix_L = norm(dry_L) * 0.75 + wet_L * 0.35
mix_R = norm(dry_R) * 0.75 + wet_R * 0.35

# Duck under the narrator (smoothed sidechain-style envelope)
duck = np.ones(N)
for l in lines:
    a, b = abs_line(l)
    duck[int(a * SR): int(b * SR)] = 0.42
att, rel = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.35 * SR))
env = np.empty(N); e = 1.0
for i in range(N):
    target = duck[i]
    e += (att if target < e else rel) * (target - e); env[i] = e

fade = np.clip(t / 1.5, 0, 1) * np.clip((TOTAL - t) / 2.5, 0, 1)
mix = np.stack([mix_L * env * fade, mix_R * env * fade], axis=1)
mix = mix / np.max(np.abs(mix)) * 0.89
with wave.open(os.path.join(PROJECT, "public", "theme.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print(f"theme.wav {TOTAL:.1f}s, drop at {DROP:.2f}s")
