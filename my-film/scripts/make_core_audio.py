"""Soundtrack + SFX for "What if Earth's core went cold?" (all synthesised, no assets).

Run: python3 scripts/make_core_audio.py   -> writes public/core/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "core")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(5200)

DUR = 60.0
BEAT = 0.5  # 120 bpm
music = np.zeros(int(DUR * SR))


def noise(dur):
    return rs.standard_normal(int(dur * SR))


def env_ad(t, a, d):
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * d)


def glock(freq, dur=1.2):
    t = t_(dur)
    x = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 6) + 0.15 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t * 12)
    return x * np.exp(-t * 3.2) * (1 - np.exp(-t * 900))


def pizz(freq, dur=0.35):
    t = t_(dur)
    x = np.zeros_like(t)
    for k in range(1, 6):
        x += np.sin(2 * np.pi * freq * k * t) / k ** 1.3 * np.exp(-t * (9 + 4 * k))
    return x * (1 - np.exp(-t * 500))


def strings(freqs, dur, bright=1400):
    t = t_(dur)
    x = np.zeros_like(t)
    for f in freqs:
        for det in (-0.08, 0.0, 0.09):
            ff = f * 2 ** (det / 12) * (1 + 0.003 * np.sin(2 * np.pi * 5.2 * t))
            ph = 2 * np.pi * np.cumsum(ff) / SR
            x += sum(np.sin(k * ph) / k for k in range(1, 10))
    x = lp(x, bright)
    return x * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.6) / (len(freqs) * 3)


def sub(freq, dur):
    t = t_(dur)
    return np.sin(2 * np.pi * freq * t) * np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.6)


def tom(freq=90, dur=0.8):
    t = t_(dur)
    f = freq * (1 + 0.6 * np.exp(-t * 20))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) + lp(noise(dur), 400) * np.exp(-t * 25) * 0.3


def ping_tone(freq=1250, dur=1.6):
    t = t_(dur)
    x = np.sin(2 * np.pi * freq * t) * np.exp(-t * 4.5) * (1 - np.exp(-t * 400))
    echo = np.zeros_like(x)
    d = int(0.32 * SR)
    echo[d:] = x[:-d] * 0.35
    return x + echo


def groove(t0, t1, chords, mel=None, gain=1.0, hats=True, kicks=True, bass_on=True, swing=0.0):
    buf = np.zeros(int((t1 - t0 + 2) * SR))
    nb = int(round((t1 - t0) / BEAT))
    for b in range(nb):
        at = b * BEAT
        ch = chords[(b // 4) % len(chords)]
        if kicks and b % 2 == 0:
            place(buf, kick(), at, 0.9)
        if kicks and b % 4 == 2:
            place(buf, clap(), at, 0.55)
        if hats:
            place(buf, hat(), at + BEAT / 2 + swing, 0.5)
            place(buf, hat(), at, 0.25)
        if bass_on:
            n = ch[0] - 12 if b % 4 != 3 else ch[2] - 12
            place(buf, bass(note(n), BEAT * 0.9), at, 0.55)
        if b % 2 == 1:
            for n in ch:
                place(buf, marimba(note(n + 12), 0.35), at, 0.14)
    if mel:
        for at, n, d in mel:
            if at < t1 - t0:
                place(buf, pluck(note(n), d, 0.8), at, 0.32)
    place(music, buf[: int((t1 - t0) * SR)], t0, gain)



Dm = [50, 53, 57]
Bb = [46, 50, 53]
F = [53, 57, 60]
C = [48, 52, 55]
Gm = [55, 58, 62]
A = [57, 61, 64]

# ---------- 0-3: curious pizz, "uh-oh" when the geese turn ----------
for i, n in enumerate([65, 69, 72, 69, 65, 69]):
    place(music, pizz(note(n)), 0.05 + i * 0.25, 0.4)
place(music, pad([note(n) for n in F], 1.4), 0.0, 0.5)
for i, n in enumerate([84, 80, 77, 73]):
    place(music, glock(note(n), 0.8), 1.35 + i * 0.16, 0.3)
place(music, strings([note(49), note(56)], 1.6, 900), 1.4, 0.7)

# ---------- 3-8: the core: deep warm drone building ----------
place(music, sub(note(26), 5.2), 3.0, 0.6)
place(music, strings([note(38), note(45), note(50)], 2.6, 800), 3.0, 0.9)
place(music, strings([note(41), note(48), note(53), note(57)], 2.5, 1300), 5.5, 1.0)
for i in range(10):
    place(music, tom(60, 0.6), 3.0 + i * 0.5, 0.25 + i * 0.03)

# ---------- 8-13: the field: shimmering arpeggio ----------
prog = [Dm, Bb, F, C]
for b in range(40):
    ch = prog[(b // 10) % 4]
    n = ch[b % 3] + 12 + (12 if b % 6 >= 3 else 0)
    place(music, pluck(note(n), 0.3, 0.9), 8.0 + b * 0.125, 0.28)
for i, ch in enumerate(prog):
    place(music, pad([note(n) for n in ch + [ch[0] + 12]], 1.4), 8.0 + i * 1.25, 0.9)
    place(music, bass(note(ch[0] - 12), 1.2), 8.0 + i * 1.25, 0.45)

# ---------- 13-16: fast-forward riser ----------
t = t_(3.0)
f = 200 * 2 ** (t * 1.3)
ph = 2 * np.pi * np.cumsum(f) / SR
place(music, lp(sum(np.sin(k * ph) / k for k in range(1, 6)), 3000) * (t / 3.0) * 0.25, 13.0)
for i in range(24):
    place(music, hat(), 13.0 + i * (0.125 - i * 0.002), 0.4)
place(music, pad([note(n) for n in Dm], 3.0), 13.0, 0.6)

# ---------- 16-19: shield off: tape-stop, then low ominous drone ----------
t = t_(0.6)
f = 300 * np.exp(-t * 5) + 30
place(music, np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - t / 0.6), 16.0, 0.5)
place(music, sub(note(25), 3.0), 16.2, 0.55)
place(music, strings([note(37), note(44)], 2.8, 500), 16.2, 0.9)

# ---------- 19-24: confused compass: wobbly chromatic pizz ----------
conf = [72, 71, 72, 74, 73, 72, 70, 71, 76, 75, 72, 71, 69, 70, 72, 74]
for i, n in enumerate(conf):
    place(music, pizz(note(n)), 19.1 + i * 0.3, 0.42)
place(music, bass(note(36), 2.4), 19.0, 0.4)
place(music, bass(note(37), 2.4), 21.4, 0.4)
for i in range(10):
    place(music, marimba(note([60, 63, 66, 69][i % 4]), 0.4), 19.15 + i * 0.48, 0.14)

# ---------- 24-31: aurora: ethereal pad, glock sparkles ----------
place(music, pad([note(n) for n in [50, 57, 62, 64, 69]], 3.6), 24.0, 1.0)
place(music, pad([note(n) for n in [46, 53, 58, 62, 65]], 3.6), 27.5, 1.0)
r2 = np.random.default_rng(3)
for i in range(16):
    n = [74, 76, 81, 79, 86, 81, 77, 84][i % 8]
    place(music, glock(note(n), 1.6), 24.3 + i * 0.42 + r2.uniform(-0.05, 0.05), 0.2)
place(music, sub(note(26), 7.0), 24.0, 0.3)

# ---------- 31-37: grid: tense pulse until the blackout ----------
for i in range(18):
    at = 31.0 + i * 0.125
    place(music, bass(note(38), 0.11), at, 0.5)
    if i % 4 == 0:
        place(music, kick(0.3), at, 0.6)
place(music, strings([note(50), note(56)], 2.3, 1200), 31.0, 0.8)
# after the blackout: hollow hum
place(music, strings([note(38), note(45)], 3.6, 400), 33.4, 0.7)
place(music, sub(note(26), 3.6), 33.4, 0.4)

# ---------- 37-42: Mars: sparse, wistful ----------
place(music, pad([note(n) for n in [45, 52, 57, 60]], 2.6), 37.0, 0.9)
place(music, pad([note(n) for n in [41, 48, 53, 57]], 2.6), 39.5, 0.9)
for i, n in enumerate([69, 72, 76, 74, 72, 69]):
    place(music, glock(note(n), 1.4), 37.3 + i * 0.75, 0.22)

# ---------- 42-45.2: migration: hopeful ----------
place(music, strings([note(n) for n in [53, 57, 60, 65]], 3.3, 1800), 42.0, 1.0)
for i, n in enumerate([72, 74, 77, 79, 81, 84]):
    place(music, pluck(note(n), 0.4, 0.8), 42.2 + i * 0.5, 0.3)
# ---------- 45.2: chaos stab + off-kilter wobble ----------
place(music, strings([note(n) for n in [49, 55, 58, 64]], 1.0, 2500), 45.2, 1.1)
place(music, tom(55, 0.8), 45.2, 0.7)
for i in range(22):
    n = [65, 66, 63, 68, 61, 67][i % 6] + (12 if i % 5 == 0 else 0)
    place(music, pizz(note(n) * (1 + 0.012 * np.sin(i)), 0.3), 45.2 + 0.4 + i * 0.25, 0.36)
place(music, sub(note(26), 5.6), 45.2, 0.35)

# ---------- 51-56: pigeon: playful groove in F ----------
mel2 = [(0, 77, 0.25), (0.25, 79, 0.25), (0.5, 81, 0.4), (1.0, 84, 0.4), (1.5, 81, 0.3), (2.0, 79, 0.6), (3.0, 77, 0.25), (3.25, 76, 0.25), (3.5, 77, 0.4)]
groove(51.0, 56.0, [F, Dm, Bb, C], mel2 + [(4 + a, n, d) for a, n, d in mel2], gain=0.8, swing=0.04)

# ---------- 56-60: warm sunset outro ----------
place(music, pad([note(n) for n in [53, 57, 60, 64]], 4.0), 56.0, 1.0)
for i, n in enumerate([72, 77, 81, 84, 81, 77, 79, 77]):
    place(music, glock(note(n)), 56.2 + i * 0.42, 0.3)
place(music, bass(note(41), 3.6), 56.0, 0.5)


def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


gain(0, 3, 1.05)
gain(33.1, 33.4, 0.0)  # the blackout
fade = np.ones_like(music)
fi = int(58.8 * SR)
fade[fi:] = np.linspace(1, 0, len(fade) - fi)
music *= fade
music /= np.max(np.abs(music))
music = np.tanh(music * 3) / np.tanh(3)
write("music.wav", music)

# ---------------- sfx ----------------
t = t_(5.0)
write("wind.wav", bp(noise(5.0), 250, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t)) * np.minimum(1, t / 0.6) * np.minimum(1, (5.0 - t) / 1.0))


def honk(f0=330, dur=0.28):
    tt = t_(dur)
    f = f0 * (1 + 0.15 * np.sin(np.pi * tt / dur))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, 12))
    return bp(x, 400, 2600) * np.sin(np.pi * tt / dur) ** 0.6


hk = np.zeros(int(2.0 * SR))
for at, f0 in [(0.0, 340), (0.22, 300), (0.55, 360), (0.8, 320), (1.2, 350), (1.5, 290)]:
    place(hk, honk(f0), at, rs.uniform(0.5, 1.0))
write("honks.wav", hk)

t = t_(5.0)
write("rumble.wav", lp(noise(5.0), 90, 4) * np.minimum(1, t / 0.5) * np.minimum(1, (5.0 - t) / 1.0) * 1.5)

lava = np.zeros(int(5.0 * SR))
for at in np.sort(rs.uniform(0, 4.6, 26)):
    tt = t_(0.18)
    f0 = rs.uniform(80, 220)
    place(lava, np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.2 * tt / 0.18)) / SR) * np.exp(-tt * 18), at, rs.uniform(0.3, 0.8))
write("lava.wav", lp(lava, 900))

t = t_(5.0)
hum = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(110, 1), (220, 0.4), (330, 0.2)]) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.5 * t))
write("hum.wav", hum * np.minimum(1, t / 0.8) * np.minimum(1, (5.0 - t) / 1.0) + bp(noise(5.0), 3000, 9000) * 0.03)

t = t_(3.0)
write("hiss.wav", bp(noise(3.0), 2000, 9000) * (0.5 + 0.5 * np.sin(2 * np.pi * 3 * t) ** 2) * np.sin(np.pi * t / 3.0) * 0.6)

# fast-forward: tape whirr rising
t = t_(2.8)
f = 300 * 2 ** (t * 1.2)
ff = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.2 + bp(noise(2.8), 1500, 6000) * 0.3
write("ffwd.wav", lp(ff, 5000) * np.minimum(1, t / 0.2) * np.minimum(1, (2.8 - t) / 0.3))

# cooldown: long falling hiss + creaks
t = t_(3.0)
cd = lp(noise(3.0), 400) * np.exp(-t * 0.6) * 0.8
for at in rs.uniform(0.3, 2.5, 6):
    tt = t_(0.3)
    place(cd, np.sin(2 * np.pi * np.cumsum(rs.uniform(150, 300) * (1 - 0.5 * tt / 0.3)) / SR) * np.exp(-tt * 12), at, 0.4)
write("cooldown.wav", cd)

# powerdown
t = t_(1.6)
f = 600 * np.exp(-t * 2.5) + 40
pd_ = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 1.2)
write("powerdown.wav", lp(pd_, 2000))

# compass needle spinning (ratchety)
sp = np.zeros(int(3.6 * SR))
k = 0.0
step = 0.05
while k < 3.4:
    tt = t_(0.012)
    place(sp, bp(noise(0.012), 3000, 8000) * np.exp(-tt * 400), k, 0.6)
    k += step * (1 + 0.6 * np.sin(k * 3))
write("spin.wav", sp)

t = t_(7.0)
write("waves.wav", lp(noise(7.0), 700) * (0.4 + 0.6 * np.maximum(0, np.sin(2 * np.pi * 0.18 * t)) ** 2) * np.minimum(1, t / 0.8) * np.minimum(1, (7.0 - t) / 1.0))

t = t_(6.5)
sh = sum(np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * 0.2 * t + f)) for f in [1320, 1760, 1980, 2640]) * 0.08
write("shimmer.wav", hp(sh, 800) * np.minimum(1, t / 1.5) * np.minimum(1, (6.5 - t) / 1.5))

cr = np.zeros(int(6.0 * SR))
for at in np.arange(0, 5.8, 0.42):
    tt = t_(0.12)
    place(cr, np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 60 * tt) > 0) * np.exp(-tt * 20), at + rs.uniform(0, 0.05), 0.4)
write("crickets.wav", cr)

# electric zap
t = t_(0.5)
zp = np.sign(np.sin(2 * np.pi * np.cumsum(80 + 900 * rs.random(len(t))) / SR)) * np.exp(-t * 7)
write("zap.wav", bp(zp + noise(0.5) * 0.4 * np.exp(-t * 10), 300, 6000))

# blackout: big relay clunk + hum dying
t = t_(2.0)
bo = lp(noise(2.0), 300) * np.exp(-t * 14) * 1.2 + np.sin(2 * np.pi * 60 * t) * np.exp(-t * 2) * 0.5 + np.sin(2 * np.pi * 120 * t) * np.exp(-t * 2.5) * 0.25
write("blackout.wav", bo)

fl = np.zeros(int(1.6 * SR))
for at in np.arange(0, 1.4, 0.11):
    tt = t_(0.09)
    place(fl, bp(noise(0.09), 300, 2500) * np.sin(np.pi * tt / 0.09) ** 2, at, rs.uniform(0.6, 1.0))
write("flaps.wav", fl)

t = t_(0.95)
f = np.where(t < 0.35, 420 - 60 * t / 0.35, 350 + 25 * np.sin(np.pi * (t - 0.35) / 0.6))
ph = 2 * np.pi * np.cumsum(f) / SR
coo = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * (0.7 + 0.3 * np.sin(2 * np.pi * 28 * t))
envc = np.where(t < 0.35, np.sin(np.pi * t / 0.35), 0.0) + np.where(t >= 0.4, np.sin(np.pi * np.clip((t - 0.4) / 0.55, 0, 1)), 0.0)
write("coo.wav", lp(coo * envc, 1500))

pp = np.zeros(int(0.8 * SR))
for at in [0.0, 0.12, 0.3]:
    tt = t_(0.2)
    place(pp, bp(noise(0.2), 1500, 7000) * np.exp(-tt * 18), at, 0.8)
write("paper.wav", pp)

print("wrote", sorted(os.listdir(OUT)))
