"""Soundtrack + SFX for "What if you woke up and everyone was gone?" (all synthesised, no assets).

Run: python3 scripts/make_alone_audio.py   -> writes public/alone/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "alone")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(9300)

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






Fmaj7 = [53, 57, 60, 64]
Cadd9 = [48, 55, 62, 64]
Am9 = [45, 52, 59, 60]
Gsus = [43, 50, 55, 60]

# ---------- 0-3: a sleepy music-box motif that stops when Pip says "...hello?" ----------
for i, n in enumerate([76, 79, 84, 83, 79, 76]):
    place(music, glock(note(n), 1.0), 0.05 + i * 0.27, 0.32)
place(music, pad([note(n) for n in Cadd9], 1.8), 0.0, 0.5)

# ---------- 3-9: a low drone under the counter, one bright note at "1" ----------
place(music, strings([note(n) for n in [36, 43, 48]], 5.2, 500), 3.0, 0.7)
place(music, pad([note(n) for n in [60, 67, 72, 76]], 1.2), 8.0, 0.5)
place(music, glock(note(88), 1.6), 8.0, 0.45)

# ---------- 9-16: a polite little groove that feels too normal for an empty town ----------
mel = [(0.0, 76, 0.25), (0.5, 79, 0.25), (1.0, 77, 0.25), (1.5, 74, 0.4), (2.5, 72, 0.25), (3.0, 74, 0.4)]
groove(9.0, 16.0, [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]], mel, gain=0.55, kicks=False, swing=0.03)

# ---------- 16-23: dusk pad + pulse, then a tape-stop into silence at the blackout ----------
dusk = np.zeros(int(8 * SR))
place(dusk, pad([note(n) for n in Am9], 4.0), 0.0, 0.9)
place(dusk, pad([note(n) for n in Fmaj7], 4.0), 2.0, 0.6)
for b in range(14):
    place(dusk, bass(note([33, 33, 29, 29][b // 4 % 4]), 0.4), b * 0.25 * 2, 0.45)
    place(dusk, hat(), b * 0.5 + 0.25, 0.18)
cut = int(3.7 * SR)  # 16 + 3.7 = 19.7
tail = dusk[cut: cut + int(1.2 * SR)]
idx = np.cumsum(np.linspace(1.0, 0.05, len(tail)))
idx = idx[idx < len(tail) - 1].astype(int)
stop = tail[idx] * np.linspace(1, 0, len(idx))
dusk[cut:] = 0
dusk[cut: cut + len(stop)] = stop
place(music, dusk, 16.0, 0.8)

# ---------- 23-30: almost nothing: one thin high note ----------
place(music, strings([note(88)], 6.5, 6000), 23.3, 0.12)
place(music, strings([note(n) for n in [45, 52, 57]], 7.6, 700), 22.4, 0.5)
for i in range(7):
    place(music, sub(note(33), 0.8), 23.0 + i * 1.0, 0.35)

# ---------- 30-38: night: wide shimmering pad, swells when the Milky Way appears ----------
place(music, pad([note(n) for n in [41, 53, 57, 60, 64]], 3.6), 30.0, 0.45)
place(music, pad([note(n) for n in [36, 48, 55, 62, 64, 71]], 4.8), 33.3, 0.9)
for i, n in enumerate([84, 88, 91, 86, 84, 79, 83, 86, 88]):
    place(music, glock(note(n), 1.6), 33.5 + i * 0.5, 0.22)
place(music, sub(note(36), 4.5), 33.3, 0.3)

# ---------- 38-44: the pad drains away; a slow heartbeat; rising tension ----------
place(music, pad([note(n) for n in [45, 52, 57, 60]], 3.0), 38.0, 0.35)
for i in range(6):
    place(music, tom(55, 0.5), 41.2 + i * 0.5, 0.35)
    place(music, tom(55, 0.5), 41.2 + i * 0.5 + 0.18, 0.2)
t = t_(3.3)
f = note(62) * 2 ** (t / 3.3 * 1.0)
rise = np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / 3.3) ** 2
place(music, lp(rise, 3000), 41.0, 0.18)

# ---------- 44.3-56: the hit, then a driving pulse that builds and cuts dead ----------
HIT = 44.3
place(music, sub(note(29), 2.5), HIT, 1.0)
place(music, strings([note(n) for n in [41, 48, 53, 56, 60]], 2.0, 4000), HIT, 0.9)
for b in range(int((55.6 - (HIT + 0.9)) / 0.25)):
    at = HIT + 0.9 + b * 0.25
    k = b / 42
    if b % 2 == 0:
        place(music, kick(), at, 0.55 + 0.35 * k)
    place(music, hat(), at, 0.15 + 0.25 * k)
    place(music, bass(note([29, 29, 32, 27][b // 8 % 4]), 0.22), at, 0.35 + 0.2 * k)
    if b % 2 == 1:
        place(music, pluck(note([65, 68, 72, 75, 72, 68][b // 2 % 6] + (12 if k > 0.6 else 0)), 0.25, 0.9), at, 0.22)
place(music, strings([note(n) for n in [53, 56, 60]], 3.0, 2500), 52.5, 0.45)

# ---------- 56-60: the music-box motif again, slower, unresolved ----------
for i, n in enumerate([76, 79, 84, 83, 79, 77]):
    place(music, glock(note(n), 1.4), 56.1 + i * 0.5, 0.3)
place(music, pad([note(n) for n in [41, 53, 56, 60]], 3.8), 56.0, 0.6)


def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


gain(1.7, 3.0, 0.15)  # "...hello?" lands in near silence
gain(55.6, 56.0, 0.0)  # cliffhanger cut
fade = np.ones_like(music)
fi = int(58.8 * SR)
fade[fi:] = np.linspace(1, 0, len(fade) - fi)
music *= fade
music /= np.max(np.abs(music))
music = 0.97 * np.tanh(music * 2.5) / np.tanh(2.5)
write("music.wav", music)

# ---------------- sfx ----------------
# morning with no people: wind + a few birds, no traffic
t = t_(3.2)
amb = lp(noise(3.2), 400) * 0.35 * np.minimum(1, t / 0.4) * np.minimum(1, (3.2 - t) / 0.8)
for at in [0.3, 0.9, 1.15, 2.2]:
    tt = t_(0.14)
    f = rs.uniform(2800, 3800) * (1 + 0.3 * np.sin(np.pi * tt / 0.14))
    place(amb, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.14), at, 0.25)
write("morning.wav", amb)

# yawn: a breathy vowel sliding down
t = t_(1.0)
f = 330 - 140 * t
ph = 2 * np.pi * np.cumsum(f) / SR
v = sum(np.sin(k * ph) / k for k in range(1, 8))
v = bp(v, 300, 1800) * 0.6 + bp(noise(1.0), 400, 2500) * 0.25
write("yawn.wav", v * np.sin(np.pi * np.clip(t / 1.0, 0, 1)) ** 0.7)

t = t_(5.8)
write("drone.wav", lp(noise(5.8), 120) * 1.5 * np.minimum(1, t / 0.6) * np.minimum(1, (5.8 - t) / 0.8))

cd = np.zeros(int(3.6 * SR))
k = 0.0
step = 0.03
while k < 3.4:
    tt = t_(0.01)
    place(cd, np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt * 600), k, 0.5)
    k += step
    step *= 1.05
write("countdown.wav", cd)
write("one.wav", glock(note(93), 2.0) * 0.8 + glock(note(81), 2.0) * 0.4)

# pedestrian-crossing beep
tt = t_(0.12)
write("beep.wav", np.sign(np.sin(2 * np.pi * 2000 * tt)) * 0.35 * np.minimum(1, (0.12 - tt) / 0.02) * np.minimum(1, tt / 0.005))
tt = t_(0.12)
write("step.wav", lp(noise(0.12), 1500) * np.exp(-tt * 45))
# paper bag rustle
pp = np.zeros(int(0.6 * SR))
for at in [0.0, 0.08, 0.2]:
    tt = t_(0.2)
    place(pp, bp(noise(0.2), 1500, 8000) * np.exp(-tt * 16), at, rs.uniform(0.5, 0.9))
write("rustle.wav", pp)

cr = np.zeros(int(4.0 * SR))
for at in np.arange(0, 3.8, 0.4):
    tt = t_(0.12)
    place(cr, np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 60 * tt) > 0) * np.exp(-tt * 20), at + rs.uniform(0, 0.05), 0.35)
write("crickets.wav", cr)

# electrical buzz with flicker
t = t_(0.9)
bz = np.sign(np.sin(2 * np.pi * 100 * t)) * 0.3 + np.sin(2 * np.pi * 50 * t) * 0.3
gate = (np.sin(2 * np.pi * 13 * t + 3 * np.sin(2 * np.pi * 3 * t)) > -0.2)
write("buzz.wav", lp(bz * gate, 2500) * np.minimum(1, (0.9 - t) / 0.2))

# power-down: falling whine + a deep clunk
t = t_(1.6)
f = 900 * np.exp(-t * 2.2) + 40
wh = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.2) * 0.4
cl = lp(noise(1.6), 200) * np.exp(-t * 6) * 1.2 + np.sin(2 * np.pi * 48 * t) * np.exp(-t * 4) * 0.8
write("powerdown.wav", wh + cl)

# UK-style ringback (two rings)
rb = np.zeros(int(1.3 * SR))
for at in [0.0, 0.6]:
    tt = t_(0.4)
    place(rb, (np.sin(2 * np.pi * 400 * tt) + np.sin(2 * np.pi * 450 * tt)) * 0.25 * np.minimum(1, (0.4 - tt) / 0.02), at)
write("ringback.wav", rb)
# call-failed three tones
fl = np.zeros(int(1.2 * SR))
for i, fr in enumerate([950, 1400, 1800]):
    tt = t_(0.3)
    place(fl, np.sin(2 * np.pi * fr * tt) * 0.3 * np.minimum(1, (0.3 - tt) / 0.02), i * 0.33)
write("fail.wav", fl)
tt = t_(0.25)
write("blip.wav", np.sin(2 * np.pi * 520 * tt) * np.exp(-tt * 14) * 0.6)

# night: soft wind + far crickets
t = t_(8.0)
nt = lp(noise(8.0), 300) * 0.4 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t))
for at in np.arange(0.2, 7.6, 0.55):
    tt = t_(0.1)
    place(nt, np.sin(2 * np.pi * 4600 * tt) * (np.sin(2 * np.pi * 55 * tt) > 0) * np.exp(-tt * 25), at + rs.uniform(0, 0.08), 0.12)
write("night.wav", nt * np.minimum(1, t / 0.6) * np.minimum(1, (8.0 - t) / 0.8))

sh = np.zeros(int(3.0 * SR))
for i in range(14):
    place(sh, glock(note(int(rs.choice([84, 86, 88, 91, 93, 96]))), 1.2), i * 0.11, 0.18)
write("shimmer.wav", sh)

# echo: a vowel-ish "ohh" repeated, quieter and darker each time
t = t_(0.5)
ph = 2 * np.pi * np.cumsum(260 - 30 * t) / SR
vow = bp(sum(np.sin(k * ph) / k for k in range(1, 10)), 350, 1400) * np.sin(np.pi * t / 0.5)
ec = np.zeros(int(2.6 * SR))
for i in range(4):
    place(ec, lp(vow, 1400 - i * 300), i * 0.6, 0.6 * 0.55 ** i)
write("echo.wav", ec)

ck = np.zeros(int(3.0 * SR))
for i in range(6):
    tt = t_(0.05)
    place(ck, bp(noise(0.05), 2000, 6000) * np.exp(-tt * 120), i * 0.5, 0.6)
    place(ck, bp(noise(0.05), 1200, 4000) * np.exp(-tt * 120), i * 0.5 + 0.25, 0.4)
write("clock.wav", ck)

# THE moment: dozens of phones buzzing and chiming at once
ba = np.zeros(int(3.0 * SR))
for i in range(40):
    at = rs.uniform(0, 0.12)
    tt = t_(1.4)
    fr = rs.uniform(150, 210)
    buzzv = np.sign(np.sin(2 * np.pi * fr * tt)) * ((tt % 0.5) < 0.35) * np.exp(-tt * 1.1)
    place(ba, lp(buzzv, 900), at, 0.05)
for i in range(24):
    place(ba, glock(note(int(rs.choice([79, 83, 84, 88, 91]))) * rs.uniform(0.99, 1.01), 1.4), rs.uniform(0, 0.2), 0.09)
t = t_(1.5)
place(ba, lp(noise(1.5), 150) * np.exp(-t * 3) * 1.5, 0.0, 1.0)
write("buzzall.wav", ba)

write("notif.wav", glock(note(88), 1.0) * 0.7 + glock(note(84), 1.0) * 0.35)
tt = t_(0.05)
write("tap.wav", bp(noise(0.05), 2000, 7000) * np.exp(-tt * 140))
t = t_(0.45)
f = 600 + 1800 * (t / 0.45)
write("send.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.45) * 0.4 + bp(noise(0.45), 1500, 7000) * np.sin(np.pi * t / 0.45) * 0.15)
ty = np.zeros(int(1.6 * SR))
for i in range(3):
    tt = t_(0.25)
    place(ty, np.sin(2 * np.pi * 1300 * tt) * np.exp(-tt * 18) * 0.25, i * 0.5)
write("typing.wav", ty)

print("wrote", sorted(os.listdir(OUT)))
