"""Generates the soundtrack + sound effects for the Pip video (no external assets needed).

Run: python3 scripts/make_audio.py   -> writes public/audio/*.wav
"""
import os
import wave

import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(4)


def write(name, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89
    data = (x * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def note(n):  # midi -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)


# ---------------- instruments ----------------
def kick(dur=0.4):
    t = t_(dur)
    f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) + 0.3 * rs.standard_normal(len(t)) * np.exp(-t * 300)


def clap(dur=0.25):
    t = t_(dur)
    n = bp(rs.standard_normal(len(t)), 900, 4000)
    env = np.exp(-t * 18)
    for d in (0.0, 0.012, 0.024):
        env += np.where(t > d, np.exp(-(t - d) * 90), 0) * 0.6
    return n * env * 0.8


def hat(dur=0.06, open_=False):
    t = t_(0.25 if open_ else dur)
    return hp(rs.standard_normal(len(t)), 7000) * np.exp(-t * (14 if open_ else 70)) * 0.35


def pluck(freq, dur=0.5, bright=1.0):
    t = t_(dur)
    x = np.zeros_like(t)
    for k, a in ((1, 1.0), (2, 0.45 * bright), (3, 0.2 * bright), (4, 0.1 * bright)):
        x += a * np.sin(2 * np.pi * freq * k * t) * np.exp(-t * (6 + 5 * k))
    return x * (1 - np.exp(-t * 400))


def marimba(freq, dur=0.6):
    t = t_(dur)
    x = np.sin(2 * np.pi * freq * t) * np.exp(-t * 7) + 0.35 * np.sin(2 * np.pi * freq * 4 * t) * np.exp(-t * 30)
    return x * (1 - np.exp(-t * 600))


def bass(freq, dur):
    t = t_(dur)
    x = np.zeros_like(t)
    for k in range(1, 8):
        x += np.sin(2 * np.pi * freq * k * t) / k
    x = lp(x, 900)
    env = np.minimum(1, t * 200) * np.exp(-t * 2.2)
    return x * env * 0.8


def pad(freqs, dur):
    t = t_(dur)
    x = np.zeros_like(t)
    for f in freqs:
        for det in (-0.12, 0, 0.12):
            ff = f * 2 ** (det / 12)
            for k in range(1, 6):
                x += np.sin(2 * np.pi * ff * k * t + k) / (k * 1.5)
    x = lp(x, 1800)
    env = np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 1.5)
    return x * env / (len(freqs) * 3)


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(x))
    buf[i:j] += x[: j - i] * gain


# ---------------- music ----------------
DUR = 55.0
BEAT = 0.5  # 120 bpm
music = np.zeros(int(DUR * SR))
chords = [  # C, G, Am, F  (midi roots + triads)
    (48, [60, 64, 67]),
    (43, [59, 62, 67]),
    (45, [60, 64, 69]),
    (41, [60, 65, 69]),
]
DROP = 45.33  # cut to the Moon surface
LAND = 46.27

# Intro marimba (garden)
intro_mel = [72, 76, 79, 76, 74, 77, 81, 79]
for i, n in enumerate(intro_mel):
    place(music, marimba(note(n)), 0.3 + i * 0.45, 0.5)

beat = 0
t = 0.0
while t < DROP - 0.01:
    bar = int(t // 2.0)
    root, triad = chords[bar % 4]
    pos = beat % 4
    if t >= 4.0:
        place(music, kick(), t, 0.9)
        if t >= 16.0 and pos in (1, 3):
            place(music, clap(), t, 0.55)
        # hats
        place(music, hat(), t + BEAT / 2, 0.5)
        if t >= 26.0:
            place(music, hat(), t + BEAT / 4, 0.25)
            place(music, hat(), t + 3 * BEAT / 4, 0.25)
        # bass: root on beat, octave on offbeat
        place(music, bass(note(root), BEAT * 0.48), t, 0.55)
        place(music, bass(note(root + 12), BEAT * 0.45), t + BEAT / 2, 0.4)
    # arp (16ths) everywhere after the jump
    if t >= 3.7:
        arp = triad + [triad[0] + 12]
        for k in range(4 if t >= 11 else 2):
            n = arp[(beat * 2 + k) % len(arp)] + (12 if t >= 31.0 and k % 2 else 0)
            place(music, pluck(note(n), 0.3, 1.2), t + k * BEAT / (4 if t >= 11 else 2), 0.22)
    beat += 1
    t = beat * BEAT

# Riser into the Moon section
rt = t_(DROP - 41.0)
riser = bp(rs.standard_normal(len(rt)), 500, 6000) * (rt / rt[-1]) ** 2 * 0.35
place(music, riser, 41.0)

# Outro after touchdown: warm pad + slow marimba
place(music, pad([note(60), note(64), note(67)], 4.0), LAND + 0.4, 0.9)
place(music, pad([note(57), note(60), note(65)], 4.5), LAND + 4.4, 0.9)
outro = [79, 76, 72, 74, 76, 79, 84, 79, 76, 77, 79]
for i, n in enumerate(outro):
    place(music, marimba(note(n), 0.9), LAND + 0.6 + i * 0.7, 0.4)
fade = np.ones_like(music)
fi = int((DUR - 1.5) * SR)
fade[fi:] = np.linspace(1, 0, len(music) - fi)
music *= fade
# gentle glue: soft clip
music = np.tanh(music * 1.3) / 1.3
write("music.wav", music)

# ---------------- sfx ----------------
# boing: rising wobble
t = t_(0.6)
f = 180 + 420 * (1 - np.exp(-t * 6)) + 40 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4)
boing = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
write("boing.wav", boing)

# whoosh: noise swell, filtered sweep (peak at ~0.85 s)
t = t_(1.2)
n = rs.standard_normal(len(t))
env = np.exp(-((t - 0.85) ** 2) / (2 * 0.16**2))
lo = bp(n, 300, 1500)
hi = bp(n, 1500, 7000)
mix = t / t[-1]
whoosh = (lo * (1 - mix) + hi * mix) * env
write("whoosh.wav", whoosh)

# pop for the x10 badge
t = t_(0.25)
pop = np.sin(2 * np.pi * (600 + 900 * np.exp(-t * 40)) * t) * np.exp(-t * 22)
pop += 0.4 * np.sin(2 * np.pi * 1760 * t) * np.exp(-t * 30)
write("pop.wav", pop)

# thud (moon landing): low sweep + dust noise
t = t_(1.0)
f = 35 + 80 * np.exp(-t * 12)
thud = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4)
thud += lp(rs.standard_normal(len(t)), 900) * np.exp(-t * 5) * 0.6
write("thud.wav", thud)

# plane flyby: filtered noise + hum with doppler, pans L->R
t = t_(4.0)
pan = t / t[-1]
proximity = np.exp(-((t - 2.0) ** 2) / (2 * 0.8**2))
hum_f = 140 * (1.06 - 0.12 * pan)
hum = np.sin(2 * np.pi * np.cumsum(hum_f) / SR) * 0.3
jet = lp(rs.standard_normal(len(t)), 1200) + 0.3 * bp(rs.standard_normal(len(t)), 2000, 5000)
plane = (jet + hum) * (0.15 + proximity)
write("plane.wav", np.stack([plane * (1 - pan), plane * pan], axis=1))

# ding (flag planted)
t = t_(1.6)
ding = sum(a * np.sin(2 * np.pi * note(n) * t) * np.exp(-t * d) for n, a, d in ((84, 1, 3), (91, 0.5, 4), (96, 0.25, 6)))
write("ding.wav", ding)

# tiny squeak for wave / blink moments
t = t_(0.18)
squeak = np.sin(2 * np.pi * np.cumsum(900 + 700 * t / t[-1]) / SR) * np.sin(np.pi * t / t[-1])
write("squeak.wav", squeak)

print("wrote", sorted(os.listdir(OUT)))
