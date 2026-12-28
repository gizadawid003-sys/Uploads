"""Soundtrack + SFX for "What if the Grand Canyon filled with water?" (all synthesised, no assets).

Run: python3 scripts/make_canyon_audio.py   -> writes public/canyon/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "canyon")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(1760)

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
Am = [57, 60, 64]

# ---------- 0-3: something under the boat: low drone, sonar-like pizz motif ----------
place(music, sub(note(26), 3.3), 0, 0.55)
place(music, strings([note(38), note(45)], 3.2, 700), 0, 0.7)
for i, n in enumerate([62, 65, 62, 69, 68, 62]):
    place(music, pizz(note(n)), 0.1 + i * 0.45, 0.42)
t = t_(1.0)
place(music, hp(noise(1.0), 2500) * (t / 1.0) ** 2 * 0.15, 2.0)

# ---------- 3-8: scale and wonder: wide pad, slow glock fanfare ----------
place(music, pad([note(n) for n in [50, 57, 62, 65, 69]], 2.6), 3.0, 1.0)
place(music, pad([note(n) for n in [46, 53, 58, 62, 65]], 2.6), 5.5, 1.0)
for i, n in enumerate([74, 77, 81, 79, 77, 81, 86]):
    place(music, glock(note(n), 1.6), 3.3 + i * 0.66, 0.26)
place(music, sub(note(26), 5.0), 3.0, 0.35)

# ---------- 8-12: plug the ends: war-drum build ----------
for i, at in enumerate(np.arange(8.0, 12.0, 0.5)):
    place(music, tom(70 if i % 2 == 0 else 95), at, 0.7)
    if i >= 4:
        place(music, tom(120, 0.4), at + 0.25, 0.4)
place(music, strings([note(n) for n in [41, 48, 53, 57]], 2.0, 1200), 8.0, 0.9)
place(music, strings([note(n) for n in [36, 43, 48, 52]], 2.0, 1500), 10.0, 1.0)

# ---------- 12-18: the filling: flowing marimba ostinato, rising ----------
prog = [Dm, Bb, F, C, Dm, Bb, F, C, Gm, Bb, F, C]
for b in range(48):
    ch = prog[(b // 4) % len(prog)]
    place(music, marimba(note(ch[b % 3] + 12 + (12 if b % 8 > 5 else 0)), 0.35), 12.0 + b * 0.125, 0.18)
for i, ch in enumerate([Dm, Bb, F, C]):
    place(music, pad([note(n) for n in ch + [ch[0] + 12]], 1.6), 12.0 + i * 1.5, 0.85 + i * 0.1)
    place(music, bass(note(ch[0] - 12), 1.4), 12.0 + i * 1.5, 0.45)
t = t_(1.5)
place(music, bp(noise(1.5), 500, 6000) * (t / 1.5) ** 2.5 * 0.2, 16.5)

# ---------- 18-22: volume card: bright glock arpeggio over F ----------
place(music, pad([note(n) for n in [53, 57, 60, 65]], 4.0), 18.0, 0.8)
for i in range(16):
    n = [65, 69, 72, 77][i % 4] + (12 if i >= 8 else 0)
    place(music, glock(note(n), 0.9), 18.2 + i * 0.22, 0.18)

# ---------- 22-24.7: skywalk: light bouncy groove, stops for the jump ----------
mel1 = [(0, 72, 0.25), (0.5, 76, 0.25), (1.0, 79, 0.4), (1.5, 77, 0.25), (2.0, 81, 0.5)]
groove(22.0, 24.1, [F, C], mel1, gain=0.8)
place(music, glock(note(84), 0.6), 24.1, 0.3)

# ---------- 26-32: the deep: drone, low strings, distant pings ----------
place(music, sub(note(26), 6.2), 26.0, 0.6)
place(music, strings([note(38), note(45)], 6.2, 500), 26.0, 0.9)
place(music, strings([note(26), note(33)], 3.4, 300), 28.8, 0.9)
for at in [26.8, 28.6, 30.6]:
    place(music, ping_tone(1100, 1.6), at, 0.18)

# ---------- 32-40.3: sonar tension: pulse accelerates, cluster rises ----------
place(music, sub(note(26), 8.3), 32.0, 0.5)
place(music, strings([note(38), note(44)], 4.0, 700), 32.0, 0.8)
place(music, strings([note(38), note(44), note(51)], 4.4, 1000), 35.9, 1.0)
k = 33.0
step = 0.75
while k < 40.1:
    place(music, kick(0.3), k, 0.42)
    place(music, kick(0.3), k + 0.2, 0.26)
    k += step
    step = max(0.42, step * 0.93)
t = t_(3.0)
place(music, hp(noise(3.0), 1500) * (t / 3.0) ** 3 * 0.2, 37.3)

# ---------- 40.4-44: reveal sting, then a curious "question" ----------
t = t_(3.0)
hit = np.sin(2 * np.pi * np.cumsum(32 + 60 * np.exp(-t * 6)) / SR) * np.exp(-t * 1.2)
place(music, hit, 40.4, 0.9)
place(music, strings([note(n) for n in [38, 45, 50, 53]], 2.0, 2200), 40.4, 1.2)
for i, n in enumerate([74, 77, 76, 73]):
    place(music, pizz(note(n)), 42.2 + i * 0.3, 0.45)
place(music, glock(note(81), 1.6), 43.4, 0.35)

# ---------- 44-55: playful, curious groove in F (swung) ----------
mel2 = []
ph2 = [(0, 77, 0.25), (0.25, 79, 0.25), (0.5, 81, 0.4), (1.0, 84, 0.4), (1.5, 81, 0.3), (2.0, 79, 0.6), (3.0, 77, 0.25), (3.25, 76, 0.25), (3.5, 77, 0.4),
       (4.0, 81, 0.25), (4.25, 79, 0.25), (4.5, 77, 0.4), (5.0, 74, 0.4), (5.5, 76, 0.3), (6.0, 77, 0.8)]
for r in range(2):
    for at, n, d in ph2:
        mel2.append((r * 8 + at, n, d))
groove(44.0, 50.0, [F, Dm, Bb, C], mel2, gain=0.85, swing=0.04)
groove(50.0, 52.3, [F, Dm], mel2[:6], gain=0.7, swing=0.04, kicks=False)
# boop: stop, then a happy restart
place(music, glock(note(84), 1.0), 52.45, 0.4)
place(music, glock(note(89), 1.2), 52.6, 0.35)
groove(53.0, 55.0, [Bb, C], mel2[6:10], gain=0.75, swing=0.04)

# ---------- 55-60: warm sunset outro ----------
place(music, pad([note(n) for n in [53, 57, 60, 64]], 4.6), 55.0, 1.0)
for i, n in enumerate([72, 77, 81, 84, 81, 77, 79, 77]):
    place(music, glock(note(n)), 55.3 + i * 0.45, 0.3)
place(music, bass(note(41), 4.0), 55.0, 0.5)


def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


gain(0, 3, 1.1)
gain(8, 12, 0.85)
gain(36, 40.25, 0.75)
gain(24.7, 26.0, 0.0)  # silence around the splash, the sfx carries it
gain(40.25, 40.4, 0.0)  # beat of silence before the breach
fade = np.ones_like(music)
fi = int(58.8 * SR)
fade[fi:] = np.linspace(1, 0, len(fade) - fi)
music *= fade
music /= np.max(np.abs(music))
music = np.tanh(music * 3) / np.tanh(3)
write("music.wav", music)

# ---------------- sfx ----------------
# gentle lapping water
t = t_(3.0)
lap = lp(noise(3.0), 900) * (0.4 + 0.6 * np.maximum(0, np.sin(2 * np.pi * 0.9 * t)) ** 2) * 0.35
lap += bp(noise(3.0), 2000, 6000) * 0.04 * (0.5 + 0.5 * np.sin(2 * np.pi * 1.7 * t))
write("lap.wav", lap * np.minimum(1, t / 0.3) * np.minimum(1, (3.0 - t) / 0.6))

write("ping.wav", ping_tone(1250, 1.8))

t = t_(2.6)
write("swell.wav", lp(noise(2.6), 300, 4) * np.sin(np.pi * t / 2.6) ** 2 * 1.4)

t = t_(5.0)
wind = bp(noise(5.0), 250, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t)) * np.minimum(1, t / 0.6) * np.minimum(1, (5.0 - t) / 1.0)
write("wind.wav", wind)

# dam slam: sub thump + concrete rumble + debris
t = t_(2.2)
f = 34 + 70 * np.exp(-t * 14)
thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4)
rumble = lp(noise(2.2), 260) * np.exp(-t * 3.5) * 0.8
debris = bp(noise(2.2), 1200, 5000) * np.exp(-((t - 0.15) ** 2) / 0.01) * 0.12
write("slam.wav", np.tanh(1.3 * (thump + rumble + debris)))

# water rush (fills 12.2 -> 18)
t = t_(6.0)
rush = lp(noise(6.0), 500) * 0.6 + bp(noise(6.0), 600, 3000) * 0.25
write("rush.wav", rush * np.minimum(1, t / 1.0) * np.minimum(1, (6.0 - t) / 1.2))

# year counter ticks
tick = np.zeros(int(5.6 * SR))
k = 0.0
while k < 5.3:
    place(tick, bp(noise(0.02), 2500, 6000) * np.exp(-t_(0.02) * 300), k, 1.0)
    k += 0.09
write("tick.wav", tick)

# Lake Mead drops filling in
bl = np.zeros(int(2.4 * SR))
k = 0.0
i = 0
while k < 2.0:
    tt = t_(0.08)
    f0 = 700 + 12 * i
    place(bl, np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.8 * tt / 0.08)) / SR) * np.exp(-tt * 50), k, 0.5)
    k += max(0.03, 0.12 * 0.95 ** i)
    i += 1
write("blips.wav", bl)

# footsteps on glass
st = np.zeros(int(2.0 * SR))
for at in np.arange(0, 1.9, 0.19):
    tt = t_(0.08)
    place(st, (bp(noise(0.08), 1500, 6000) * 0.6 + np.sin(2 * np.pi * 2400 * tt) * 0.3) * np.exp(-tt * 70), at, 0.8)
write("steps.wav", st)

# big splash
t = t_(1.8)
spl = lp(noise(1.8), 2500) * env_ad(t, 0.01, 4) + bp(noise(1.8), 300, 1200) * env_ad(t, 0.02, 2.5) * 0.7
for at in rs.uniform(0.15, 1.2, 30):
    tt = t_(0.05)
    place(spl, np.sin(2 * np.pi * rs.uniform(900, 2500) * tt) * np.exp(-tt * 80), at, 0.12)
f = 60 + 80 * np.exp(-t * 12)
spl += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) * 0.6
write("splash.wav", spl)

# muffled underwater ambience
t = t_(6.0)
uw = lp(noise(6.0), 180, 4) * 1.4 + lp(noise(6.0), 600) * 0.12
write("underwater.wav", uw * np.minimum(1, t / 0.2) * np.minimum(1, (6.0 - t) / 0.8))

# bubbles
bub = np.zeros(int(2.0 * SR))
for at in np.sort(rs.uniform(0, 1.6, 24)):
    tt = t_(0.07)
    f0 = rs.uniform(400, 1300)
    place(bub, np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.5 * tt / 0.07)) / SR) * np.exp(-tt * 45), at, rs.uniform(0.3, 0.8))
write("bubbles.wav", bub)

# paddle strokes
pad_ = np.zeros(int(2.4 * SR))
for at in [0.0, 0.95]:
    tt = t_(0.7)
    place(pad_, bp(noise(0.7), 300, 2000) * np.sin(np.pi * tt / 0.7) ** 2 + lp(noise(0.7), 500) * np.exp(-tt * 6) * 0.3, at, 0.6)
write("paddle.wav", pad_)

# fish finder beeps, faster and faster (33.4 -> 40)
son = np.zeros(int(6.8 * SR))
k = 0.0
step = 0.6
while k < 6.5:
    tt = t_(0.09)
    place(son, np.sign(np.sin(2 * np.pi * 2200 * tt)) * 0.3 * np.minimum(1, (0.09 - tt) / 0.02), k, 0.6)
    k += step
    step = max(0.12, step * 0.9)
write("sonar.wav", bp(son, 800, 6000))

# plastic kayak creak
t = t_(1.0)
f = 180 + 60 * np.sin(2 * np.pi * 1.5 * t)
cr = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 37 * t))
write("creak.wav", bp(cr, 400, 2500) * np.sin(np.pi * t / 1.0) ** 2 * 0.4)

# heartbeat (two beats)
hb = np.zeros(int(0.95 * SR))
for at in [0.0, 0.16, 0.5, 0.66]:
    place(hb, kick(0.25), at, 0.7 if at in (0.0, 0.5) else 0.45)
write("heartbeat.wav", lp(hb, 300))

# surge: water heaving up
t = t_(1.2)
sg = lp(noise(1.2), 500) * (1 - t / 1.2) + lp(noise(1.2), 2000) * (t / 1.2)
write("surge.wav", sg * (t / 1.2) ** 1.5 * np.minimum(1, (1.2 - t) / 0.1) * 1.2)

# wake wash
t = t_(2.6)
write("wake.wav", bp(noise(2.6), 250, 2200) * np.sin(np.pi * t / 2.6) ** 1.5 * (0.7 + 0.3 * np.sin(2 * np.pi * 1.3 * t)) * 0.8)

# BOOP: soft rubbery nose bump
t = t_(0.45)
f = 200 + 260 * np.exp(-t * 9) + 80 * np.sin(np.pi * t / 0.45)
bp_ = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(t, 0.01, 7)
write("boop.wav", bp_ + lp(noise(0.45), 300) * np.exp(-t * 30) * 0.4)

print("wrote", sorted(os.listdir(OUT)))
