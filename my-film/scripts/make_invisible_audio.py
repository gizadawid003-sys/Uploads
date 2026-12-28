"""Soundtrack + SFX for "What if you were invisible?" (all synthesised, no assets).

Run: python3 scripts/make_invisible_audio.py   -> writes public/invisible/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "invisible")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(9400)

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








def sax(freq, dur, vib=5.5):
    t = t_(dur)
    f = freq * (1 + 0.012 * np.sin(2 * np.pi * vib * t) * np.clip(t / 0.25, 0, 1))
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    x = lp(saw, 1700) * 0.7 + lp(bp(noise(dur), 1500, 4000), 4000) * 0.05
    env = np.minimum(1, t / 0.06) * np.minimum(1, (dur - t) / 0.12)
    return x * env


def ep(freqs, dur):
    t = t_(dur)
    x = np.zeros_like(t)
    for f in freqs:
        x += (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)) * np.exp(-t * 1.2)
    trem = 1 + 0.15 * np.sin(2 * np.pi * 4.5 * t)
    return x * trem / len(freqs) * np.minimum(1, t / 0.01)


def sneak(t0, t1, gain=1.0):
    """tiptoe pizzicato: staccato bass line + off-beat plucks"""
    line = [45, 48, 50, 51, 52, 51, 50, 48]
    k = 0
    at = t0
    while at < t1:
        place(music, pizz(note(line[k % 8] - 12)), at, 0.55 * gain)
        if k % 2 == 1:
            place(music, pizz(note(line[k % 8] + 12)), at, 0.3 * gain)
        k += 1
        at += 0.25


def sultry(t0, t1, gain=1.0):
    """lounge: Rhodes chords + a breathy sax line"""
    chords = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 65]]
    for i, at in enumerate(np.arange(t0, t1, 1.2)):
        place(music, ep([note(n) for n in chords[i % 2]], 1.3), at, 0.45 * gain)
        place(music, bass(note(chords[i % 2][0] - 12), 1.0), at, 0.45 * gain)
        place(music, hat(), at + 0.6, 0.12 * gain)
    for at, n, d in [(0.15, 72, 0.5), (0.7, 69, 0.3), (1.05, 67, 0.9), (2.05, 64, 0.35), (2.45, 67, 0.4), (2.9, 72, 0.9)]:
        if t0 + at < t1:
            place(music, sax(note(n), min(d, t1 - t0 - at)), t0 + at, 0.42 * gain)


# ---------- 0-3: bouncy hook ----------
for b in range(6):
    place(music, pizz(note([60, 64, 67, 72, 67, 64][b])), b * 0.25, 0.4)
    place(music, bass(note(36 if b % 2 == 0 else 43), 0.24), b * 0.25, 0.35)
place(music, glock(note(84), 1.2), 0.75, 0.4)
place(music, glock(note(91), 1.2), 0.82, 0.3)
groove(1.5, 3.0, [[48, 52, 55]], [(0.0, 79, 0.2), (0.5, 76, 0.2), (1.0, 84, 0.4)], gain=0.55)

# ---------- 3-8: sneaky tiptoe, scream cuts it, then a panicked run ----------
sneak(3.0, 4.85)
place(music, strings([note(n) for n in [60, 66, 72]], 0.9, 3500), 4.9, 0.6)  # shock chord
for i in range(8):
    place(music, pizz(note(72 - i)), 6.6 + i * 0.12, 0.35)
# ---------- 8-11: "naked" sting + awkward pause ----------
place(music, tom(80, 0.4), 8.0, 0.6)
place(music, tom(60, 0.6), 8.25, 0.7)
place(music, strings([note(n) for n in [48, 54, 60]], 0.8, 2000), 8.25, 0.5)
for i, n in enumerate([67, 66, 65, 64]):
    place(music, pluck(note(n), 0.3, 0.6), 9.2 + i * 0.38, 0.3)
# ---------- 11-13.8: the dirty thought (cut dead by the censor) ----------
sultry(11.0, 13.8)
# ---------- 14.4-16: quietly back ----------
place(music, glock(note(79), 1.0), 14.6, 0.3)
place(music, glock(note(84), 1.0), 15.1, 0.25)
# ---------- 16-23: science pads, then a bouncy walk into the lamppost ----------
place(music, pad([note(n) for n in [57, 60, 64, 69]], 3.5), 16.0, 0.55)
for i, n in enumerate([81, 84, 88, 86, 84, 81]):
    place(music, glock(note(n), 0.8), 16.3 + i * 0.55, 0.2)
groove(19.5, 20.6, [[48, 52, 55]], [(0.0, 76, 0.2), (0.25, 77, 0.2), (0.5, 79, 0.2), (0.75, 81, 0.2)], gain=0.6, kicks=False)
place(music, strings([note(n) for n in [55, 59, 62]], 0.6, 2500), 20.6, 0.45)
groove(21.2, 23.0, [[48, 52, 55], [43, 47, 50]], None, gain=0.45, kicks=False)
# ---------- 23-31: thermal: synth pulse + arps, stinger at the reveal ----------
for b in range(int((31 - 23) / 0.125)):
    at = 23 + b * 0.125
    n = [33, 33, 45, 33, 36, 33, 45, 40][b % 8] if at < 26.0 else [34, 34, 46, 34, 37, 34, 46, 41][b % 8]
    place(music, bass(note(n), 0.11), at, 0.3)
    if b % 4 == 0:
        place(music, kick(), at, 0.45)
    if b % 2 == 1:
        place(music, hat(), at, 0.12)
for i in range(16):
    place(music, pluck(note([69, 72, 76, 81][i % 4]), 0.18, 1.0), 23.0 + i * 0.1875, 0.15)
place(music, strings([note(n) for n in [46, 53, 58, 61, 65]], 3.6, 3200), 27.3, 0.7)
place(music, sub(note(34), 2.0), 27.3, 0.8)
# ---------- 31-38: whodunit pizz + glock; ducked during the rewind ----------
whod = [57, 60, 64, 63, 62, 61, 60, 57]
for i in range(int((34.5 - 31) / 0.4)):
    place(music, pizz(note(whod[i % 8] - 12)), 31 + i * 0.4, 0.45)
    if i % 2 == 0:
        place(music, glock(note(whod[i % 8] + 24), 0.6), 31 + i * 0.4, 0.15)
for i in range(4):
    place(music, pizz(note(whod[i] - 12)), 36.5 + i * 0.4, 0.45)
# ---------- 38-46: awkward conversation: walking bass, hits under each line ----------
for i in range(int((44.3 - 38) / 0.5)):
    place(music, bass(note([36, 40, 43, 45, 46, 45, 43, 40][i % 8]), 0.4), 38 + i * 0.5, 0.45)
    place(music, hat(), 38 + i * 0.5 + 0.25, 0.12)
for at in [38.4, 40.1, 41.2, 42.9]:
    place(music, ep([note(n) for n in [60, 64, 67, 71]], 0.6), at, 0.3)
# ---------- 46-54: thermal camera: the sultry callback under the censor bars, then a deflate ----------
place(music, strings([note(n) for n in [50, 57, 62]], 1.2, 2500), 46.0, 0.4)
sultry(47.6, 51.2, 0.9)
for i, (f0, d) in enumerate([(311, 0.3), (294, 0.3), (277, 0.3), (262, 0.7)]):
    tt = t_(d)
    ph = 2 * np.pi * np.cumsum(f0 * (1 - 0.03 * tt / d)) / SR
    x = lp(sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 9)), 1300) * np.sin(np.pi * tt / d) ** 0.5
    place(music, x, 51.4 + i * 0.33, 0.35)
# ---------- 54-60: bright bouncy outro ----------
groove(54.0, 58.8, [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]], [(0.0, 79, 0.2), (0.25, 81, 0.2), (0.5, 84, 0.3), (1.0, 79, 0.2), (1.5, 76, 0.3), (2.0, 74, 0.2), (2.5, 72, 0.5)], gain=0.7)
place(music, glock(note(96), 1.4), 54.0, 0.35)


def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


gain(4.85, 4.9, 0.0)
gain(13.8, 14.5, 0.0)  # the censor cut
gain(34.5, 34.5 + 2.0, 0.25)
gain(44.3, 46.0, 0.0)  # crickets
fade = np.ones_like(music)
fi = int(58.8 * SR)
fade[fi:] = np.linspace(1, 0, len(fade) - fi)
music *= fade
music /= np.max(np.abs(music))
music = 0.97 * np.tanh(music * 2.5) / np.tanh(2.5)
write("music.wav", music)

# ---------------- sfx ----------------
t = t_(3.2)
amb = lp(noise(3.2), 450) * 0.35 * np.minimum(1, t / 0.3) * np.minimum(1, (3.2 - t) / 0.8)
for at in [0.4, 1.6, 2.5]:
    tt = t_(0.14)
    f = rs.uniform(2800, 3800) * (1 + 0.3 * np.sin(np.pi * tt / 0.14))
    place(amb, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.14), at, 0.2)
write("street.wav", amb)

# poof: airy burst + rising sparkle
t = t_(0.9)
pf = bp(noise(0.9), 800, 6000) * np.exp(-t * 8) * 0.8
for i in range(10):
    place(pf, glock(note(84 + i * 2), 0.5), 0.03 + i * 0.035, 0.12)
write("poof.wav", pf)

tt = t_(0.35)
write("sip.wav", bp(noise(0.35), 600, 3000) * np.sin(np.pi * tt / 0.35) * (0.5 + 0.5 * np.sin(2 * np.pi * 30 * tt)) * 0.6)
tt = t_(0.12)
write("step.wav", lp(noise(0.12), 1500) * np.exp(-tt * 45))

# scream: an "AAAH" vowel that rises and wobbles
t = t_(1.2)
f = 420 + 260 * np.minimum(1, t / 0.2) + 25 * np.sin(2 * np.pi * 7 * t)
ph = 2 * np.pi * np.cumsum(f) / SR
v = sum(np.sin(k * ph) / k for k in range(1, 12))
v = bp(v, 700, 1300) * 0.8 + bp(v, 1100, 2600) * 0.5
write("scream.wav", v * np.minimum(1, t / 0.05) * np.minimum(1, (1.2 - t) / 0.3) * 0.6)

t = t_(0.4)
write("splat.wav", lp(noise(0.4), 900) * np.exp(-t * 14) * 1.2 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 20) * 0.6)
t = t_(0.25)
write("thud.wav", lp(noise(0.25), 400) * np.exp(-t * 25) + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 18) * 0.7)
t = t_(0.6)
write("gasp.wav", bp(noise(0.6), 700, 3500) * np.sin(np.pi * np.clip(t / 0.35, 0, 1)) ** 0.6 * 0.7)

# dreamy harp gliss into the thought
dr = np.zeros(int(1.6 * SR))
for i, n in enumerate([60, 64, 67, 71, 72, 76, 79, 83, 84, 88]):
    place(dr, pluck(note(n), 0.9, 0.7), i * 0.06, 0.25)
write("dreamy.wav", dr)

# censor bleep + record scratch
t = t_(0.55)
write("bleep.wav", np.sin(2 * np.pi * 1000 * t) * 0.5 * np.minimum(1, t / 0.005) * np.minimum(1, (0.55 - t) / 0.01))
t = t_(0.45)
f = 900 * (1 - 0.8 * np.sin(np.pi * t / 0.45))
write("scratch.wav", bp(noise(0.45), 500, 4000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * np.cumsum(f / 300) / SR * 300))) * np.exp(-t * 3) * 0.8)

t = t_(0.8)
write("ray.wav", np.sin(2 * np.pi * np.cumsum(500 + 900 * t / 0.8) / SR) * np.sin(np.pi * t / 0.8) * 0.25)
# bonk: hollow metal clang
t = t_(1.0)
bk = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(520, 6), (1310, 9), (2150, 14), (3350, 20)]) * 0.35
write("bonk.wav", bk + lp(noise(1.0), 2000) * np.exp(-t * 40) * 0.6)
tw = np.zeros(int(1.4 * SR))
for i, n in enumerate([96, 93, 98, 95, 100]):
    place(tw, glock(note(n), 0.5), i * 0.18, 0.18)
write("twinkle.wav", tw)

# thermal scanner power-up
t = t_(1.0)
write("scanner.wav", (np.sin(2 * np.pi * np.cumsum(200 + 1200 * t) / SR) * 0.25 + bp(noise(1.0), 3000, 8000) * 0.05) * np.minimum(1, t / 0.1) * np.exp(-np.maximum(0, t - 0.7) * 8))
t = t_(0.35)
write("whip.wav", bp(noise(0.35), 600, 5000) * np.sin(np.pi * t / 0.35) ** 2 * 0.8)
lk = np.zeros(int(0.5 * SR))
for i in range(3):
    tt = t_(0.07)
    place(lk, np.sin(2 * np.pi * 2400 * tt) * 0.4, i * 0.1)
write("lock.wav", lk)
t = t_(1.4)
write("stinger.wav", (sum(np.sin(2 * np.pi * f * t) for f in [233, 277, 349]) / 3 * np.exp(-t * 2) + lp(noise(1.4), 300) * np.exp(-t * 5)) * 0.8)

# VHS rewind: fast chirps rising
t = t_(2.0)
rw = np.sin(2 * np.pi * np.cumsum(1500 + 1200 * np.sin(2 * np.pi * 9 * t)) / SR) * 0.15 + bp(noise(2.0), 2000, 9000) * 0.12
write("rewind.wav", rw * np.minimum(1, t / 0.05) * np.minimum(1, (2.0 - t) / 0.2))

t = t_(0.18)
write("squelch.wav", lp(noise(0.18), 1200) * np.exp(-t * 20) * 0.9 + np.sin(2 * np.pi * np.cumsum(300 - 800 * t) / SR) * np.exp(-t * 25) * 0.3)
cr = np.zeros(int(1.8 * SR))
for at in np.arange(0, 1.6, 0.4):
    tt = t_(0.12)
    place(cr, np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 60 * tt) > 0) * np.exp(-tt * 20), at, 0.4)
write("crickets.wav", cr)
t = t_(0.2)
write("shutter.wav", bp(noise(0.2), 1500, 7000) * (np.exp(-t * 60) + 0.6 * np.exp(-np.maximum(0, t - 0.08) * 60) * (t > 0.08)))
t = t_(0.7)
write("zipup.wav", np.sin(2 * np.pi * np.cumsum(300 + 1500 * t / 0.7) / SR) * np.sin(np.pi * t / 0.7) * 0.3 + bp(noise(0.7), 2000, 7000) * 0.1)
write("clink.wav", glock(note(100), 0.8) * 0.6 + glock(note(103), 0.8) * 0.3)

print("wrote", sorted(os.listdir(OUT)))
