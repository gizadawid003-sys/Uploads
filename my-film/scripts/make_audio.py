"""Generates the sound effects used by the video (no licensed audio). Music: make_theme.py."""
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
