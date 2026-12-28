"""Soundtrack + SFX for "What if the Earth was flat?" (all synthesised, no assets).

Run: python3 scripts/make_flat_audio.py   -> writes public/flat/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "flat")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(7100)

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
Em = [52, 55, 59]

# ---------- 0-3: playful hook ----------
for i, n in enumerate([72, 76, 79, 76, 84, 79, 76, 72, 74, 77, 81, 77]):
    place(music, pizz(note(n)), 0.05 + i * 0.25, 0.42)
for b in range(6):
    place(music, marimba(note([60, 64, 67][b % 3]), 0.4), b * 0.5, 0.18)
    place(music, bass(note(36 if b < 4 else 43), 0.45), b * 0.5, 0.45)
place(music, pad([note(n) for n in C + [60]], 3.0), 0.0, 0.45)

# ---------- 3-9: wonder swell as the globe flattens ----------
place(music, strings([note(n) for n in [48, 55, 60, 64]], 3.2, 1200), 3.0, 0.9)
place(music, strings([note(n) for n in [45, 52, 57, 64]], 3.2, 1600), 6.0, 1.0)
for i in range(22):
    n = [72, 76, 79, 84, 79, 76][i % 6] + (0 if i < 12 else -3)
    place(music, glock(note(n), 0.9), 3.1 + i * 0.26, 0.16 + 0.004 * i)
place(music, sub(note(36), 6.0), 3.0, 0.35)

# ---------- 9-16: gravity: curious staccato groove ----------
prog = [Am, F, C, G]
for b in range(28):
    at = 9.0 + b * 0.25
    ch = prog[(b // 7) % 4]
    place(music, pizz(note(ch[b % 3] + 24), 0.3), at, 0.34)
    if b % 2 == 0:
        place(music, bass(note(ch[0] - 12), 0.45), at, 0.45)
for i, ch in enumerate(prog):
    place(music, pad([note(n) for n in ch + [ch[0] + 12]], 1.75), 9.0 + i * 1.75, 0.6)
for i, n in enumerate([76, 74, 72, 71, 72, 76, 79, 81]):
    place(music, pluck(note(n), 0.5, 0.8), 12.5 + i * 0.44, 0.3)

# ---------- 16-23: oceans + air: flowing arpeggio, thinning ----------
prog2 = [F, C, Am, G]
for b in range(56):
    at = 16.0 + b * 0.125
    ch = prog2[(b // 14) % 4]
    n = ch[b % 3] + 24 + (12 if b % 6 >= 3 else 0)
    place(music, pluck(note(n), 0.3, 0.9), at, 0.24 * (1 - 0.4 * max(0, (at - 19.5) / 3.5)))
for i, ch in enumerate(prog2):
    place(music, pad([note(n) for n in ch + [ch[0] + 12]], 1.75), 16.0 + i * 1.75, 0.8)
    place(music, bass(note(ch[0] - 12), 1.6), 16.0 + i * 1.75, 0.4)

# ---------- 23-29: night hush, then sunrise for everyone ----------
place(music, pad([note(n) for n in [45, 52, 57]], 1.7), 23.0, 0.55)
LIT = 24.6
place(music, strings([note(n) for n in [48, 55, 60, 64, 67]], 4.3, 2400), LIT - 0.05, 1.15)
place(music, sub(note(36), 4.2), LIT, 0.4)
for i, n in enumerate([84, 88, 91, 96, 91, 88, 84, 86, 88, 91]):
    place(music, glock(note(n), 1.2), LIT + 0.1 + i * 0.4, 0.2)
for b in range(8):
    place(music, marimba(note([60, 64, 67, 72][b % 4]), 0.4), 25.2 + b * 0.47, 0.14)

# ---------- 29-40: the climb: tense pulse that thins out with the air ----------
for i in range(88):
    at = 29.0 + i * 0.125
    if at >= 40.0:
        break
    thin = max(0.0, (at - 29.5) / 10.0)
    n = [33, 33, 33, 36][(i // 16) % 4]
    place(music, bass(note(n), 0.11), at, 0.5 * (1 - 0.75 * thin))
    if i % 8 == 0:
        place(music, kick(0.3), at, 0.55 * (1 - 0.6 * thin))
for k, (a, ch) in enumerate([(29.0, [45, 52, 57]), (31.75, [46, 53, 58]), (34.5, [47, 54, 59]), (37.25, [48, 55, 60])]):
    place(music, hp(strings([note(n) for n in ch + [ch[0] + 12]], 2.9, 1600 - 250 * k), 150 + 220 * k), a, 0.85 - 0.12 * k)
# heartbeat near the top
for i in range(8):
    at = 36.4 + i * 0.45
    place(music, lp(kick(0.25), 120), at, 0.5)
    place(music, lp(kick(0.25), 120), at + 0.16, 0.32)

# ---------- 40-44: at the rim: near-silent suspense ----------
place(music, hp(strings([note(n) for n in [57, 63]], 4.0, 1200), 300), 40.0, 0.5)
place(music, sub(note(33), 4.0), 40.0, 0.25)

# ---------- 44: reveal sting, then cheesy tourist-attraction muzak ----------
place(music, strings([note(n) for n in [53, 57, 60, 65, 69]], 1.2, 3000), 44.0, 1.2)
place(music, tom(70, 0.8), 44.0, 0.6)
bossa = [(0.0, 79, 0.3), (0.5, 76, 0.3), (0.75, 77, 0.3), (1.25, 79, 0.5), (2.0, 81, 0.3), (2.5, 79, 0.3), (3.0, 76, 0.6)]
t0 = 45.0
for rep in range(2):
    for a, n, d in bossa:
        place(music, marimba(note(n), d + 0.2), t0 + rep * 4 + a, 0.26)
for b in range(20):
    at = t0 + b * 0.25
    ch = [F, Dm, C, G][(b // 8) % 4]
    if b % 4 in (0, 3):
        place(music, bass(note(ch[0] - 12), 0.24), at, 0.4)
    if b % 2 == 1:
        place(music, hat(), at, 0.25)
    if b % 8 in (2, 5):
        for n in ch:
            place(music, pluck(note(n + 12), 0.25, 0.6), at, 0.12)
place(music, pad([note(n) for n in F + [57]], 5.0), 45.0, 0.45)

# ---------- 50-55: throw, wait for it... bonk, woozy ----------
for i, n in enumerate([72, 74, 76, 79, 81, 84, 86, 88]):
    place(music, pizz(note(n)), 50.95 + i * 0.1, 0.3)
place(music, pad([note(n) for n in [67, 71, 74]], 1.2), 51.6, 0.5)
for i, n in enumerate([88, 86, 84, 81, 79, 76, 74, 72]):
    place(music, pizz(note(n)), 51.9 + i * 0.1, 0.3)
BONK = 52.7
for i in range(14):
    n = [72, 71, 70, 71, 72, 69][i % 6]
    place(music, pizz(note(n) * (1 + 0.02 * np.sin(i * 1.7)), 0.3), BONK + 0.5 + i * 0.16, 0.3)
place(music, bass(note(36), 2.0), BONK + 0.4, 0.35)

# ---------- 55-60: collapse into a ball, warm outro ----------
place(music, sub(note(31), 2.2), 55.2, 0.5)
place(music, strings([note(n) for n in [43, 50, 55, 59]], 2.2, 900), 55.2, 0.9)
place(music, pad([note(n) for n in [48, 55, 60, 64]], 3.0), 57.2, 1.0)
for i, n in enumerate([72, 76, 79, 84, 79, 76, 77, 76]):
    place(music, glock(note(n)), 57.3 + i * 0.32, 0.3)
place(music, bass(note(36), 2.6), 57.2, 0.5)


def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


gain(BONK - 0.02, BONK + 0.45, 0.0)  # everything stops for the bonk
fade = np.ones_like(music)
fi = int(58.8 * SR)
fade[fi:] = np.linspace(1, 0, len(fade) - fi)
music *= fade
music /= np.max(np.abs(music))
music = np.tanh(music * 3) / np.tanh(3)
write("music.wav", music)

# ---------------- sfx ----------------
# spinning disc whirr
t = t_(3.0)
wh = bp(noise(3.0), 600, 3000) * (0.55 + 0.45 * np.sin(2 * np.pi * 4.2 * t / (2 * np.pi) * 6.28 * 0.7) ** 2)
write("whirr.wav", wh * np.minimum(1, t / 0.3) * np.minimum(1, (3.0 - t) / 0.4) * 0.6)

# morph stretch: rubbery rising groan
t = t_(2.8)
f = 90 * 2 ** (t * 0.9)
ph = 2 * np.pi * np.cumsum(f * (1 + 0.04 * np.sin(2 * np.pi * 6 * t))) / SR
st = sum(np.sin(k * ph) / k for k in range(1, 8))
write("stretch.wav", lp(st, 1800) * np.sin(np.pi * t / 2.8) ** 0.7 * 0.6 + bp(noise(2.8), 1500, 5000) * 0.05 * np.sin(np.pi * t / 2.8))

write("ding.wav", glock(note(88), 1.6) * 0.8 + glock(note(95), 1.6) * 0.3)
write("plink.wav", ping_tone(1500, 0.5) * 0.7)

# water slosh: low filtered noise swells
t = t_(2.6)
sl = lp(noise(2.6), 600) * (np.sin(np.pi * t / 2.6) ** 0.8) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.6 * t))
for at in rs.uniform(0.2, 2.2, 10):
    tt = t_(0.12)
    place(sl, np.sin(2 * np.pi * np.cumsum(rs.uniform(300, 700) * (1 + 2 * tt)) / SR) * np.exp(-tt * 30) * 0.3, at)
write("slosh.wav", sl)

# air rushing toward the middle
t = t_(3.0)
write("air.wav", bp(noise(3.0), 400, 2500) * np.sin(np.pi * t / 3.0) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * t)) * 0.7)

# sunrise: bright swell + chime
t = t_(2.5)
sw = sum(np.sin(2 * np.pi * f * t) for f in [523.25, 659.25, 783.99, 1046.5]) * 0.15 * np.minimum(1, t / 0.15) * np.exp(-t * 1.0)
write("sunrise.wav", sw + np.concatenate([glock(note(96), 2.5)]) [: len(sw)] * 0.4)

# three clocks ticking in sync
tk = np.zeros(int(3.6 * SR))
for i in range(7):
    tt = t_(0.03)
    place(tk, bp(noise(0.03), 2500, 7000) * np.exp(-tt * 300) + np.sin(2 * np.pi * 3200 * tt) * np.exp(-tt * 200) * 0.4, i * 0.5, 0.8)
write("tick.wav", tk)

# thin, whistling high-altitude wind, fading as the air goes
t = t_(10.8)
tw = bp(noise(10.8), 900, 4000) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t) ** 2)
tw += np.sin(2 * np.pi * np.cumsum(1400 + 200 * np.sin(2 * np.pi * 0.3 * t)) / SR) * 0.02
write("thinwind.wav", tw * np.minimum(1, t / 0.8) * np.clip(1 - t / 11.5, 0.12, 1) * 0.6)

# gravel step / ice-axe chink
tt = t_(0.14)
write("step.wav", lp(noise(0.14), 1800) * np.exp(-tt * 40) + bp(noise(0.14), 3000, 8000) * np.exp(-tt * 70) * 0.3)
tt = t_(0.5)
write("chink.wav", (np.sin(2 * np.pi * 2700 * tt) + 0.6 * np.sin(2 * np.pi * 4100 * tt)) * np.exp(-tt * 14) * 0.5 + bp(noise(0.5), 2000, 9000) * np.exp(-tt * 60) * 0.5)

# scrape + grunt-ish haul over the lip
t = t_(1.2)
write("scrape.wav", bp(noise(1.2), 800, 4000) * np.sin(np.pi * t / 1.2) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) * 0.6)

# reveal sting: cymbal swell into hit
t = t_(1.6)
cy = hp(noise(1.6), 5000) * np.exp(-t * 2.5) * 0.5
write("sting.wav", cy)

# metal railing clang
t = t_(1.4)
cl = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(523, 3), (1310, 4), (2213, 6), (3380, 8)]) * 0.3
write("clang.wav", cl * (1 - np.exp(-t * 800)))

# coin drop into the viewer
cn = np.zeros(int(0.9 * SR))
for at, f0 in [(0.0, 5200), (0.09, 4700), (0.16, 4900), (0.21, 4300)]:
    tt = t_(0.25)
    place(cn, (np.sin(2 * np.pi * f0 * tt) + 0.5 * np.sin(2 * np.pi * f0 * 1.5 * tt)) * np.exp(-tt * 30), at, 0.6)
place(cn, lp(noise(0.2), 800) * np.exp(-t_(0.2) * 25), 0.35, 0.5)
write("coin.wav", cn)
tt = t_(0.25)
write("click.wav", (bp(noise(0.25), 1000, 5000) * np.exp(-tt * 80) + lp(noise(0.25), 400) * np.exp(-tt * 40) * 0.6) * 0.9)

# throw whoosh (rising)
t = t_(0.6)
write("throw.wav", bp(noise(0.6), 500, 5000) * np.sin(np.pi * t / 0.6) ** 2 * 0.8)

# BONK: wooden knock + springy boing
t = t_(0.9)
f = 520 * (1 + 0.5 * np.exp(-t * 30))
bk = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18) + lp(noise(0.9), 1500) * np.exp(-t * 60) * 0.6
f2 = 180 + 60 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3)
bk += np.sin(2 * np.pi * np.cumsum(f2) / SR) * np.exp(-t * 3.5) * 0.45
write("bonk.wav", bk)

# cartoon dizzy tweets
tw2 = np.zeros(int(1.8 * SR))
for i in range(6):
    tt = t_(0.16)
    f = 2600 + 700 * np.sin(np.pi * tt / 0.16)
    place(tw2, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.16), i * 0.27, 0.5)
write("tweet.wav", tw2)

# collapse: deep rumble + stretching groan downward
t = t_(2.6)
f = 160 * 2 ** (-t * 0.8)
ph = 2 * np.pi * np.cumsum(f) / SR
co = lp(noise(2.6), 120, 4) * 1.4 + lp(sum(np.sin(k * ph) / k for k in range(1, 6)), 900) * 0.4
write("collapse.wav", co * np.minimum(1, t / 0.3) * np.minimum(1, (2.6 - t) / 0.8))

print("wrote", sorted(os.listdir(OUT)))
