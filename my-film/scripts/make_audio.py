"""Generates the ambient music bed and sound effects used by the video (no licensed audio)."""
import wave, sys, os
import numpy as np

SR = 44100
OUT = sys.argv[1] if len(sys.argv) > 1 else "public"
rng = np.random.default_rng(7)

def save(name, x, stereo_width=0.0):
    x = np.asarray(x, dtype=np.float64)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89
    if x.ndim == 1:
        d = int(SR * 0.012 * stereo_width)
        l = x
        r = np.concatenate([np.zeros(d), x[:len(x) - d]]) if d else x
        x = np.stack([l, r], axis=1)
    pcm = (x * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())

def lowpass(x, alpha):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += alpha * (v - acc); y[i] = acc
    return y

def t_(dur): return np.arange(int(SR * dur)) / SR

# ---------- Music bed: slow minor pad + soft heartbeat pulse ----------
DUR = 42.0
t = t_(DUR)
chords = [  # A minor, F, C, G (Hz), each 5.25s, looped
    [110.0, 164.81, 220.0, 261.63],
    [87.31, 130.81, 174.61, 220.0],
    [65.41, 130.81, 196.0, 261.63],
    [98.0, 146.83, 196.0, 246.94],
]
seg = 5.25
pad = np.zeros_like(t)
for k in range(int(np.ceil(DUR / seg)) + 1):
    start = k * seg
    ch = chords[k % 4]
    idx = (t >= start - 1.5) & (t < start + seg + 1.5)
    tt = t[idx] - start
    env = np.clip((tt + 1.5) / 2.0, 0, 1) * np.clip((seg + 1.5 - tt) / 2.0, 0, 1)
    s = np.zeros_like(tt)
    for f in ch:
        for det in (-0.6, 0.0, 0.7):
            s += np.sin(2 * np.pi * (f + det) * tt + rng.uniform(0, 6.28))
            s += 0.25 * np.sin(2 * np.pi * 2 * (f + det) * tt)
    pad[idx] += s * env
pad *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.11 * t)
air = lowpass(rng.standard_normal(len(t)), 0.02) * 0.6
# heartbeat pulse at 64 BPM, starts after the hook
beat = np.zeros_like(t)
bp = 60 / 64
for bt in np.arange(4.0, DUR - 2.5, bp):
    for off, amp in ((0.0, 1.0), (0.22, 0.6)):
        i0 = int((bt + off) * SR); n = int(0.35 * SR)
        if i0 + n >= len(t): continue
        tk = np.arange(n) / SR
        f = 55 * np.exp(-tk * 6) + 38
        beat[i0:i0 + n] += amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tk * 9)
music = pad / np.max(np.abs(pad)) * 0.55 + air * 0.08 + beat * 0.45
fade = np.clip(t / 2.0, 0, 1) * np.clip((DUR - t) / 3.0, 0, 1)
save("music.wav", music * fade, stereo_width=1.0)

# ---------- Whoosh: swelling filtered noise ----------
d = 0.9; tt = t_(d)
n = rng.standard_normal(len(tt))
env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 2
alpha = 0.02 + 0.25 * env
wh = np.empty_like(n); acc = 0.0
for i, v in enumerate(n):
    acc += alpha[i] * (v - acc); wh[i] = acc
save("whoosh.wav", wh * env, stereo_width=0.6)

# ---------- Pop: short glassy blip ----------
d = 0.18; tt = t_(d)
f = 1400 * np.exp(-tt * 18) + 700
pop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 28)
pop += 0.3 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-tt * 40)
save("pop.wav", pop)

# ---------- Tick: tiny UI click ----------
d = 0.05; tt = t_(d)
tick = (np.sin(2 * np.pi * 3200 * tt) * 0.6 + rng.standard_normal(len(tt)) * 0.4) * np.exp(-tt * 180)
save("tick.wav", tick)

# ---------- Impact: low boom + noise hit ----------
d = 2.2; tt = t_(d)
f = 70 * np.exp(-tt * 3) + 32
boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.2)
hit = lowpass(rng.standard_normal(len(tt)), 0.15) * np.exp(-tt * 14) * 0.9
save("impact.wav", boom + hit, stereo_width=0.8)

# ---------- Drop: soft descending tone for figures disappearing ----------
d = 0.35; tt = t_(d)
f = 520 * np.exp(-tt * 4)
drop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 10)
save("drop.wav", drop)
print("ok")
