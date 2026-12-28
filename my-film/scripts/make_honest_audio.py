"""Soundtrack + SFX for "What if nobody could lie?" (all synthesised, no assets).

Run: python3 scripts/make_honest_audio.py   -> writes public/honest/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "honest")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(8200)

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





C = [48, 52, 55]
G = [43, 47, 50]
Am = [45, 48, 52]
F = [41, 45, 48]
Dm = [50, 53, 57]
E = [52, 56, 59]

# ---------- 0-3: bouncy hook, cut dead on the zip ----------
for i, n in enumerate([72, 76, 79, 84, 79, 76]):
    place(music, pizz(note(n)), 0.05 + i * 0.22, 0.4)
for b in range(3):
    place(music, marimba(note([60, 64, 67][b]), 0.4), b * 0.5, 0.2)
    place(music, bass(note(36), 0.45), b * 0.5, 0.45)
# after the zip: a single nervous plucked note, repeating
for i in range(5):
    place(music, pizz(note(71)), 1.9 + i * 0.22, 0.25)

# ---------- 3-9: lie counter: busy ticking groove, then it drains ----------
groove(3.0, 5.4, [C, Am, F, G], [(0.0, 76, 0.2), (0.25, 79, 0.2), (0.5, 81, 0.3), (1.0, 79, 0.2), (1.5, 76, 0.3), (2.0, 74, 0.3)], gain=0.7)
t = t_(3.0)
f = 900 * 2 ** (-t * 1.4)
place(music, lp(sum(np.sin(k * 2 * np.pi * np.cumsum(f) / SR) / k for k in range(1, 5)), 2500) * (1 - t / 3.0) * 0.25, 5.3)
place(music, pad([note(n) for n in [60, 64, 67, 72]], 1.0), 8.2, 0.6)
place(music, glock(note(84), 1.2), 8.2, 0.35)

# ---------- 9-16: light walking groove for the awkward bits ----------
mel = [(0.0, 79, 0.25), (0.5, 76, 0.25), (1.0, 77, 0.25), (1.5, 74, 0.4), (2.5, 72, 0.25), (3.0, 74, 0.4)]
groove(9.0, 11.3, [C, Am], mel, gain=0.75, swing=0.04)
# awkward pause: music drops to a single held note
place(music, strings([note(64), note(65)], 1.2, 900), 11.3, 0.35)
groove(12.5, 14.6, [F, G], mel, gain=0.75, swing=0.04)
place(music, strings([note(52), note(58)], 1.4, 800), 14.6, 0.4)

# ---------- 16-23: "advert" jingle that glitches into honesty ----------
jing = [(0.0, 72, 0.2), (0.2, 76, 0.2), (0.4, 79, 0.2), (0.6, 84, 0.6)]
for rep, t0 in enumerate([16.1, 19.6]):
    for a, n, d in jing:
        place(music, pluck(note(n), d, 1.0), t0 + a, 0.38)
    place(music, pad([note(n) for n in C + [72]], 1.2), t0, 0.5)
for t0 in [17.4, 20.4]:
    # deflated version of the jingle
    for a, n, d in jing:
        place(music, pluck(note(n - 13), d, 0.5), t0 + 0.5 + a * 1.4, 0.3)
groove(17.6, 19.6, [F, C], None, gain=0.5, hats=True, kicks=False)
groove(20.6, 23.0, [F, C], None, gain=0.5, hats=True, kicks=False)

# ---------- 23-30: courtroom: stern low strings, then done in 3 seconds ----------
place(music, strings([note(n) for n in [38, 45, 50]], 3.3, 700), 23.0, 0.9)
for i in range(6):
    place(music, tom(70, 0.5), 23.0 + i * 0.5, 0.25)
place(music, strings([note(n) for n in [48, 55, 60, 64]], 1.0, 2500), 26.4, 0.9)
groove(27.0, 30.0, [C, G, Am, F], [(0.0, 84, 0.2), (0.5, 79, 0.2), (1.0, 81, 0.4), (2.0, 76, 0.4)], gain=0.6)

# ---------- 30-38: campaign brass-ish fanfare, deflates ----------
fan = [(0.0, 67), (0.25, 72), (0.5, 76), (0.75, 79), (1.25, 76), (1.5, 79)]
for a, n in fan:
    place(music, strings([note(n), note(n - 12)], 0.4, 3000), 30.0 + a, 0.6)
place(music, kick(), 30.0, 0.8)
for b in range(8):
    place(music, tom(90, 0.3), 30.0 + b * 0.25, 0.25)
place(music, pad([note(n) for n in C + [72]], 2.3), 30.1, 0.5)
# "...I'm not sure": everything stops
place(music, strings([note(64), note(63)], 1.6, 800), NOT_SURE := 32.4, 0.25)
groove(34.2, 38.0, [F, C, Dm, G], [(0.0, 77, 0.3), (0.75, 76, 0.3), (1.5, 74, 0.3), (2.25, 72, 0.6)], gain=0.55, kicks=False)

# ---------- 38-44: confidently wrong: jaunty, slightly out of tune ----------
for i, n in enumerate([72, 74, 76, 77, 79, 77, 76, 74, 72, 71, 72, 74, 76, 79, 81, 79]):
    place(music, pizz(note(n) * (1 + 0.012 * np.sin(i * 2.1))), 38.1 + i * 0.36, 0.35)
for b in range(12):
    place(music, bass(note([36, 43][b % 2]), 0.45), 38.0 + b * 0.5, 0.4)

# ---------- 44-52: quiet morning: soft pad, sparse glock ----------
place(music, pad([note(n) for n in [53, 57, 60, 64]], 4.0), 44.0, 0.8)
place(music, pad([note(n) for n in [48, 55, 60, 64]], 4.0), 48.0, 0.8)
for i, n in enumerate([76, 79, 84, 81, 79, 76, 77, 79]):
    place(music, glock(note(n), 1.4), 44.3 + i * 0.95, 0.2)
place(music, bass(note(41), 3.8), 44.0, 0.35)
place(music, bass(note(36), 3.8), 48.0, 0.35)

# ---------- 52-56: page turn, empty horoscopes: a shrug ----------
place(music, pad([note(n) for n in [57, 60, 64]], 2.0), 52.4, 0.6)
for i, n in enumerate([72, 71, 69]):
    place(music, pizz(note(n)), 52.9 + i * 0.3, 0.35)
place(music, pizz(note(60)), 54.6, 0.45)

# ---------- 56-60: warm outro ----------
place(music, pad([note(n) for n in [48, 55, 60, 64]], 4.0), 56.0, 1.0)
for i, n in enumerate([72, 76, 79, 84, 79, 76, 77, 76]):
    place(music, glock(note(n)), 56.2 + i * 0.4, 0.3)
place(music, bass(note(36), 3.6), 56.0, 0.5)


def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


gain(1.5, 1.88, 0.0)  # the zip cuts the music
fade = np.ones_like(music)
fi = int(58.8 * SR)
fade[fi:] = np.linspace(1, 0, len(fade) - fi)
music *= fade
music /= np.max(np.abs(music))
music = np.tanh(music * 3) / np.tanh(3)
write("music.wav", music)

# ---------------- sfx ----------------
t = t_(3.5)
write("street.wav", (lp(noise(3.5), 500) * 0.5 + bp(noise(3.5), 1500, 5000) * 0.08) * np.minimum(1, t / 0.4) * np.minimum(1, (3.5 - t) / 0.8))

# zipper: fast rising ratchet
zp = np.zeros(int(0.45 * SR))
for i in range(26):
    at = i * 0.013
    tt = t_(0.01)
    place(zp, bp(noise(0.01), 2500 + i * 120, 9000) * np.exp(-tt * 500), at, 0.8)
write("zip.wav", zp)

# muffled "mmm-mm!" through a closed mouth
t = t_(0.9)
f = np.where(t < 0.4, 220, 260 - 60 * (t - 0.4))
ph = 2 * np.pi * np.cumsum(f) / SR
mm = lp(sum(np.sin(k * ph) / k for k in range(1, 6)), 500) * (np.sin(np.pi * np.clip(t / 0.35, 0, 1)) + np.where(t > 0.42, np.sin(np.pi * np.clip((t - 0.42) / 0.45, 0, 1)), 0))
write("mmm.wav", mm * 0.7)

# a crowd of tiny chattering voices (the lies)
ch = np.zeros(int(2.4 * SR))
for at in np.sort(rs.uniform(0, 2.1, 40)):
    tt = t_(0.18)
    f0 = rs.uniform(250, 600)
    ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.25 * np.sin(2 * np.pi * 9 * tt))) / SR
    place(ch, bp(np.sign(np.sin(ph)) * 0.3, 400, 3000) * np.sin(np.pi * tt / 0.18), at, rs.uniform(0.2, 0.5))
write("chatter.wav", ch)

# counter spinning down
cd = np.zeros(int(3.2 * SR))
k = 0.0
step = 0.035
while k < 3.0:
    tt = t_(0.01)
    place(cd, np.sin(2 * np.pi * 2400 * tt) * np.exp(-tt * 600), k, 0.5)
    k += step
    step *= 1.045
write("countdown.wav", cd)
write("ding.wav", glock(note(91), 1.6) * 0.8 + glock(note(96), 1.6) * 0.3)

cr = np.zeros(int(2.0 * SR))
for at in np.arange(0, 1.8, 0.42):
    tt = t_(0.12)
    place(cr, np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 60 * tt) > 0) * np.exp(-tt * 20), at + rs.uniform(0, 0.05), 0.4)
write("crickets.wav", cr)

# wrapping paper rip
t = t_(0.5)
write("rip.wav", bp(noise(0.5), 1200, 8000) * np.exp(-t * 5) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 37 * t))))

# sad trombone (wah wah wah waaah)
st = np.zeros(int(2.2 * SR))
for i, (f0, d) in enumerate([(311, 0.38), (294, 0.38), (277, 0.38), (262, 0.9)]):
    tt = t_(d)
    f = f0 * (1 + (0.02 * np.sin(2 * np.pi * 6 * tt) if i == 3 else 0)) * (1 - 0.03 * tt / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = lp(sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 10)), 1400) * np.sin(np.pi * tt / d) ** 0.5
    place(st, x, i * 0.42, 0.5)
write("sadtrombone.wav", st)

# billboard glitch
t = t_(0.6)
gl_ = np.sign(np.sin(2 * np.pi * np.cumsum(200 + 2000 * (rs.random(len(t)) > 0.7)) / SR)) * 0.4 * (np.sin(2 * np.pi * 23 * t) > 0)
write("glitch.wav", bp(gl_ + noise(0.6) * 0.3, 300, 7000) * np.exp(-t * 3))

# courtroom room tone
t = t_(7.0)
write("room.wav", lp(noise(7.0), 300) * 0.4 * np.minimum(1, t / 0.5) * np.minimum(1, (7.0 - t) / 0.8))
# crowd gasp
t = t_(0.8)
write("gasp.wav", bp(noise(0.8), 500, 3500) * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 0.7 * 0.8)
# gavel: two hard wooden knocks
gv = np.zeros(int(1.0 * SR))
for at in [0.0, 0.18]:
    tt = t_(0.3)
    place(gv, (np.sin(2 * np.pi * 420 * tt) * np.exp(-tt * 40) + lp(noise(0.3), 2500) * np.exp(-tt * 70)), at, 0.9)
write("gavel.wav", gv)
# campaign crowd cheering, then murmur
t = t_(2.5)
write("crowd.wav", bp(noise(2.5), 300, 3000) * np.exp(-t * 0.9) * (0.8 + 0.2 * np.sin(2 * np.pi * 3 * t)) * 0.8)
t = t_(1.8)
write("murmur.wav", lp(noise(1.8), 700) * np.sin(np.pi * t / 1.8) * (0.6 + 0.4 * np.sin(2 * np.pi * 4 * t)) * 0.8)
tt = t_(0.12)
write("step.wav", lp(noise(0.12), 1500) * np.exp(-tt * 45))
# morning birds
bd = np.zeros(int(3.5 * SR))
for at in np.sort(rs.uniform(0, 3.2, 9)):
    tt = t_(0.14)
    f = rs.uniform(2600, 3800) * (1 + 0.3 * np.sin(np.pi * tt / 0.14))
    place(bd, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.14), at, rs.uniform(0.15, 0.35))
write("birds.wav", bd)
# newspaper rustle
pp = np.zeros(int(0.8 * SR))
for at in [0.0, 0.1, 0.22, 0.35]:
    tt = t_(0.25)
    place(pp, bp(noise(0.25), 1200, 8000) * np.exp(-tt * 14), at, rs.uniform(0.5, 0.9))
write("paper.wav", pp)

print("wrote", sorted(os.listdir(OUT)))
