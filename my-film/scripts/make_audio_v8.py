"""v8 SFX (original, synthesised): shatter, rewind, suck, thud, coin, stamp. Usage: python make_audio_v8.py <project>"""
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, lfilter
SR = 48000; rng = np.random.default_rng(8); P = sys.argv[1] + "/public/"
T = lambda s: np.arange(int(SR * s)) / SR
def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)
def save(n, x, pk=0.8):
    x = x * np.minimum(1, np.arange(len(x)) / 60) * np.minimum(1, np.arange(len(x))[::-1] / 600)
    sf.write(P + n, (x / np.abs(x).max() * pk).astype(np.float32), SR, subtype="PCM_16")
t = T(0.7); x = bp(rng.standard_normal(len(t)), 1500, 9000) * np.exp(-t * 26)
for _ in range(26):
    at = rng.uniform(0, 0.28); f = rng.uniform(2200, 7800); m = t > at
    x[m] += 0.22 * np.sin(2 * np.pi * f * (t[m] - at)) * np.exp(-(t[m] - at) * rng.uniform(18, 45))
x += 1.1 * np.sin(2 * np.pi * (70 * t + 60 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 14); save("shatter.wav", x)
t = T(0.55); f = 180 * (9 ** (t / 0.55)); ph = 2 * np.pi * np.cumsum(f) / SR
x = (np.sin(ph) * 0.4 + bp(rng.standard_normal(len(t)), 600, 5000) * 0.8) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 26 * t))) * (t / 0.55) ** 1.3
save("rewind.wav", lfilter([0.3], [1, -0.7], x))
t = T(0.22); f = 900 * np.exp(-t * 9) + 120; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.22) ** 1.5 + 0.25 * bp(rng.standard_normal(len(t)), 700, 4000) * np.sin(np.pi * t / 0.22) ** 2
save("suck.wav", x)
t = T(0.35); x = np.sin(2 * np.pi * (55 * t + 45 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 16) + 0.3 * bp(rng.standard_normal(len(t)), 200, 1400) * np.exp(-t * 60); save("thud.wav", x)
t = T(0.6); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in [(2093, 1, 9), (3136, 0.7, 8), (5274, 0.35, 14), (6271, 0.2, 18)]); save("coin.wav", x)
