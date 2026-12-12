"""Soundtrack + SFX for "What if dinosaurs never went extinct?" (all synthesised, no assets).

Run: python3 scripts/make_dino_audio.py   -> writes public/dino/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "dino")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(66)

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
            saw = sum(np.sin(k * ph) / k for k in range(1, 10))
            x += saw
    x = lp(x, bright)
    return x * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.6) / (len(freqs) * 3)


def sub(freq, dur):
    t = t_(dur)
    return np.sin(2 * np.pi * freq * t) * np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.6)


def groove(t0, t1, chords, mel=None, gain=1.0, hats=True, kicks=True, bass_on=True, swing=0.0):
    """4-on-the-floor-ish bouncy groove. chords: list of midi triads, one per bar."""
    buf = np.zeros(int((t1 - t0 + 2) * SR))
    nb = int(round((t1 - t0) / BEAT))
    for b in range(nb):
        at = b * BEAT
        bar = (b // 4) % len(chords)
        ch = chords[bar]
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
        # offbeat marimba comp
        if b % 2 == 1:
            for n in ch:
                place(buf, marimba(note(n + 12), 0.35), at, 0.14)
    if mel:
        for at, n, d in mel:
            if at < t1 - t0:
                place(buf, pluck(note(n), d, 0.8), at, 0.32)
    place(music, buf[: int((t1 - t0) * SR)], t0, gain)


C = [60, 64, 67]
G = [55, 59, 62]
Am = [57, 60, 64]
F = [53, 57, 60]
Dm = [50, 53, 57]
Bb = [46, 50, 53]
E = [52, 56, 59]

# ---------- 0-3: sneaky, slightly ominous (pizzicato in D minor + low drone) ----------
place(music, sub(note(26), 3.2), 0, 0.5)
for i, n in enumerate([50, 53, 50, 57, 56, 50]):
    place(music, pizz(note(n)), i * 0.5, 0.5)
place(music, strings([note(50), note(53)], 3.0, 900), 0, 0.5)
t = t_(1.0)
place(music, hp(noise(1.0), 2500) * (t / 1.0) ** 2 * 0.15, 2.0)

# ---------- 3-8: space. wide pad, rising tension into the near miss, then "today" ----------
place(music, pad([note(n) for n in [50, 57, 62, 65]], 2.4), 3.0, 1.0)
place(music, pad([note(n) for n in [46, 53, 58, 62]], 2.2), 5.2, 1.0)
t = t_(2.2)
place(music, bp(noise(2.2), 400, 5000) * (t / 2.2) ** 2.5 * 0.25, 5.1)
for i, n in enumerate([74, 77, 81, 86]):
    place(music, glock(note(n)), 7.3 + i * 0.12, 0.35)

# ---------- 8-11: prehistoric jungle: soft marimba ostinato in A minor ----------
for b in range(6):
    for k, n in enumerate([57, 64, 60, 64]):
        place(music, marimba(note(n), 0.4), 8.0 + b * 0.5 + k * 0.125, 0.22)
place(music, pad([note(n) for n in Am], 3.0), 8.0, 0.6)
# (record scratch at 11.0 is a sfx; the music cuts dead)

# ---------- 11.2-22: upbeat city groove in C ----------
mel1 = []
phrase = [(0, 72, 0.3), (0.5, 76, 0.3), (1.0, 79, 0.45), (1.75, 76, 0.25), (2.0, 74, 0.5), (3.0, 72, 0.3), (3.5, 74, 0.3),
          (4.0, 76, 0.3), (4.5, 79, 0.3), (5.0, 81, 0.45), (5.75, 79, 0.25), (6.0, 77, 0.6), (7.0, 76, 0.3), (7.5, 74, 0.3)]
for rep in range(2):
    for at, n, d in phrase:
        mel1.append((rep * 8 + at + 0.8, n, d))
groove(11.2, 22.0, [C, Am, F, G], mel1, gain=0.9)
# ---------- 22-26: timeline card: same chords, lighter (no kick) ----------
groove(22.0, 26.0, [F, G, C, C], None, gain=0.6, kicks=False)
for i, n in enumerate([72, 76, 79, 84]):
    place(music, glock(note(n)), 22.2 + i * 0.6, 0.25)

# ---------- 26-38: the stalk. music drops to dread: drone, cluster, heartbeat ----------
place(music, sub(note(26), 12.0), 26.0, 0.55)
place(music, strings([note(38), note(45)], 6.0, 600), 26.0, 0.9)
place(music, strings([note(38), note(44), note(51)], 6.2, 900), 31.8, 1.0)
for i in range(16):
    at = 30.0 + i * (0.75 - i * 0.02)
    if at > 37.6:
        break
    place(music, kick(0.3), at, 0.4)
    place(music, kick(0.3), at + 0.22, 0.25)
t = t_(4.0)
place(music, hp(noise(4.0), 1500) * (t / 4.0) ** 3 * 0.18, 33.6)
# hard cut to silence at 37.7 (roar sfx fills it)

# ---------- 38.6-44: "is that a collar?" music box ----------
box = [(0, 79), (0.4, 84), (0.8, 83), (1.2, 79), (1.8, 76), (2.4, 77), (2.8, 79), (3.6, 72), (4.2, 76), (4.6, 79)]
for at, n in box:
    place(music, glock(note(n), 1.4), 38.6 + at, 0.45)
place(music, pad([note(n) for n in C], 5.4), 38.6, 0.35)

# ---------- 44-56: cheerful dog-walk groove (F major, swung) ----------
mel2 = []
ph2 = [(0, 77, 0.25), (0.25, 79, 0.25), (0.5, 81, 0.4), (1.0, 84, 0.4), (1.5, 81, 0.3), (2.0, 79, 0.6), (3.0, 77, 0.25), (3.25, 76, 0.25), (3.5, 77, 0.4),
       (4.0, 81, 0.25), (4.25, 79, 0.25), (4.5, 77, 0.4), (5.0, 74, 0.4), (5.5, 76, 0.3), (6.0, 77, 0.8)]
for rep in range(2):
    for at, n, d in ph2:
        mel2.append((rep * 8 + at, n, d))
groove(44.0, 50.0, [F, Dm, Bb, C], mel2, gain=0.85, swing=0.04)
groove(50.0, 56.0, [F, Dm, Bb, C], mel2[:10], gain=0.75, swing=0.04)
# bass hit when the pigeon lands
place(music, sub(note(29), 1.2) * np.exp(-t_(1.2) * 3), 51.2, 0.55)

# ---------- 56-60: warm outro ----------
place(music, pad([note(n) for n in [53, 57, 60, 64]], 4.0), 56.0, 1.0)
for i, n in enumerate([72, 77, 81, 84, 81, 77, 79, 77]):
    place(music, glock(note(n)), 56.2 + i * 0.42, 0.3)
place(music, bass(note(41), 3.5), 56.0, 0.5)


# section gains (keeps the sections even after loudness normalisation)
def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


gain(0, 3, 1.1)
gain(3, 8, 1.0)
gain(8, 11, 0.9)
gain(11.0, 11.2, 0.0)
gain(26, 38, 1.0)
gain(37.7, 38.6, 0.0)
fade = np.ones_like(music)
fi = int(58.6 * SR)
fade[fi:] = np.linspace(1, 0, len(fade) - fi)
music *= fade
music /= np.max(np.abs(music))
music = np.tanh(music * 3) / np.tanh(3)
write("music.wav", music)

# ---------------- sfx ----------------
# big footstep: sub thump + gravelly crunch
t = t_(1.4)
f = 38 + 60 * np.exp(-t * 18)
thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4)
crunch = lp(noise(1.4), 600) * np.exp(-t * 14) * 0.5
debris = bp(noise(1.4), 1500, 5000) * np.exp(-((t - 0.12) ** 2) / 0.004) * 0.12
write("stomp.wav", thump + crunch + debris)
far = lp(thump + crunch, 220)
far = far + 0.4 * np.concatenate([np.zeros(int(0.09 * SR)), far[: -int(0.09 * SR)]])
write("stomp_far.wav", far)

# car alarm: two-tone square-ish whoop
t = t_(2.6)
tone = np.where((t * 4) % 1 < 0.5, 880, 660) * (1 + 0.04 * np.sin(2 * np.pi * 9 * t))
ph = 2 * np.pi * np.cumsum(tone) / SR
alarm = np.tanh(3 * np.sin(ph)) * np.minimum(1, t / 0.02) * np.minimum(1, (2.6 - t) / 0.4)
write("alarm.wav", bp(alarm, 300, 4000))

t = t_(3.0)
write("rumble.wav", lp(noise(3.0), 120, 4) * np.sin(np.pi * t / 3.0) ** 1.5)

# meteor flyby: noisy roar with doppler sweep, peaks at 0.5 s
t = t_(2.2)
env = np.exp(-((t - 0.5) ** 2) / (2 * 0.22 ** 2)) + 0.3 * np.exp(-np.maximum(0, t - 0.5) * 2) * (t > 0.5)
roar = lp(noise(2.2), 700) * env
swoosh = np.zeros_like(t)
fc = 3000 * np.exp(-np.maximum(0, t - 0.2) * 2.5) + 300
for i in range(0, len(t), 2205):
    seg = slice(i, min(len(t), i + 2205))
    swoosh[seg] = bp(noise(0.05)[: seg.stop - seg.start], max(200, fc[i] * 0.6), min(15000, fc[i] * 1.4))
write("meteor.wav", roar + 0.6 * swoosh * env)

# fast ticking counter
t = t_(1.7)
tick = np.zeros_like(t)
k = 0.0
step = 0.12
while k < 1.6:
    place(tick, bp(noise(0.02), 2500, 6000) * np.exp(-t_(0.02) * 300), k, 1.0)
    k += step
    step = max(0.035, step * 0.9)
write("tick.wav", tick)

# time-warp boom
t = t_(2.0)
f = 40 + 180 * np.exp(-t * 10)
boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.5) + lp(noise(2.0), 300) * np.exp(-t * 5) * 0.6
rev = hp(noise(0.8), 1000) * (t_(0.8) / 0.8) ** 3 * 0.3
write("boom.wav", np.concatenate([rev, boom]))

# jungle: chirpy birds + insects
jungle = bp(noise(4.0), 3500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t_(4.0))) * 0.06
for at in rs.uniform(0, 3.5, 9):
    tt = t_(0.18)
    f0 = rs.uniform(2200, 4200)
    chirp = np.sin(2 * np.pi * np.cumsum(f0 + 1200 * np.sin(np.pi * tt / 0.18)) / SR) * np.sin(np.pi * tt / 0.18)
    place(jungle, chirp, at, 0.25)
write("jungle.wav", jungle)

# record scratch
t = t_(0.55)
rate = np.where(t < 0.2, np.linspace(0.3, 2.2, len(t)), np.linspace(2.2, 0.2, len(t)))
src = bp(noise(0.55), 400, 3500)
idx = np.clip(np.cumsum(rate).astype(int), 0, len(src) - 1)
write("scratch.wav", src[idx] * np.exp(-t * 3) * (1 - np.exp(-t * 300)))

# car horn
t = t_(0.9)
hornf = np.where(t < 0.3, 1, 0) + np.where((t > 0.42) & (t < 0.85), 1, 0)
hx = (np.sign(np.sin(2 * np.pi * 415 * t)) + np.sign(np.sin(2 * np.pi * 520 * t))) * 0.5
write("honk.wav", lp(hx, 3000) * lp(hornf.astype(float), 60))

# sauropod: a long, low, gentle call
t = t_(1.8)
f = 70 + 30 * np.sin(np.pi * t / 1.8)
ph = 2 * np.pi * np.cumsum(f) / SR
call = sum(np.sin(k * ph) / k for k in range(1, 8))
write("low_call.wav", lp(call, 500) * np.sin(np.pi * t / 1.8) ** 0.7)

# beak pecks on a plastic bin
peck = np.zeros(int(1.7 * SR))
for at in [0.0, 0.16, 0.5, 0.62, 0.95, 1.1, 1.45]:
    tt = t_(0.06)
    place(peck, (bp(noise(0.06), 1200, 4000) + np.sin(2 * np.pi * 620 * tt)) * np.exp(-tt * 120), at, 1.0)
write("peck.wav", peck)

# pterosaur screech
t = t_(0.8)
f = 1500 - 500 * t + 120 * np.sin(2 * np.pi * 30 * t)
ph = 2 * np.pi * np.cumsum(f) / SR
scr = np.sin(ph + 2.5 * np.sin(ph * 1.5)) * env_ad(t, 0.03, 4)
write("screech.wav", scr + bp(noise(0.8), 2000, 6000) * env_ad(t, 0.02, 6) * 0.3)

# sign flip clack
t = t_(0.4)
clack = bp(noise(0.4), 1500, 6000) * np.exp(-t * 80) + 0.4 * np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 18)
write("clack.wav", clack)

# T. rex roar: growly formant noise + low saw with vibrato
t = t_(1.6)
f = 80 + 25 * np.sin(np.pi * t / 1.6) + 6 * np.sin(2 * np.pi * 7 * t)
ph = 2 * np.pi * np.cumsum(f) / SR
saw = sum(np.sin(k * ph) / k for k in range(1, 30))
growl = noise(1.6) * (0.6 + 0.4 * np.sin(ph * 0.5))
body = bp(saw * 0.7 + growl * 0.5, 120, 900) + 0.5 * bp(growl, 900, 2600)
envr = env_ad(t, 0.12, 0.6) * np.minimum(1, (1.6 - t) / 0.3)
write("roar.wav", np.tanh(2.0 * body * envr))

# "?" sting: two glock notes bending up
write("silence_sting.wav", np.concatenate([glock(note(79), 0.35), glock(note(84), 1.0)]))

# tag jingle
jing = np.zeros(int(0.9 * SR))
for at in [0.0, 0.11, 0.19, 0.33, 0.5]:
    tt = t_(0.4)
    f0 = rs.uniform(3200, 4200)
    place(jing, (np.sin(2 * np.pi * f0 * tt) + 0.6 * np.sin(2 * np.pi * f0 * 1.51 * tt)) * np.exp(-tt * 14), at, 0.5)
write("jingle.wav", jing)

# cute little "rawr"
t = t_(0.65)
f = 260 + 120 * np.sin(np.pi * t / 0.65)
ph = 2 * np.pi * np.cumsum(f) / SR
saw = sum(np.sin(k * ph) / k for k in range(1, 14))
write("rawr.wav", (bp(saw, 500, 1100) + 0.6 * bp(saw, 1100, 2400)) * np.sin(np.pi * t / 0.65) ** 0.8)

# Pip's shoes skidding
t = t_(1.3)
sk = bp(noise(1.3), 1800, 4500) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * 0.4
sq = np.sin(2 * np.pi * np.cumsum(1400 + 200 * np.sin(2 * np.pi * 6 * t)) / SR) * 0.25
write("skid.wav", (sk + sq) * np.minimum(1, t / 0.05) * np.minimum(1, (1.3 - t) / 0.3))

# pavement crack
crk = np.zeros(int(0.8 * SR))
for at in np.sort(rs.uniform(0, 0.35, 14)):
    place(crk, hp(noise(0.03), 800) * np.exp(-t_(0.03) * 150), at, rs.uniform(0.4, 1.0))
crk += lp(noise(0.8), 200) * np.exp(-t_(0.8) * 8) * 0.8
write("crack.wav", crk)

# gulp
t = t_(0.6)
f = 220 * np.exp(-t * 3) + 70
gl = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(t, 0.04, 6)
write("gulp.wav", gl + 0.3 * np.sin(2 * np.pi * 600 * t) * np.exp(-((t - 0.3) ** 2) / 0.0008))

# tail wag swishes
wag = np.zeros(int(0.8 * SR))
for at in [0.0, 0.25, 0.5]:
    tt = t_(0.25)
    place(wag, bp(noise(0.25), 400, 2500) * np.sin(np.pi * tt / 0.25) ** 2, at, 0.8)
write("wag.wav", wag)

# car crunch: metal hit + clanks + glass
t = t_(1.4)
hit = lp(noise(1.4), 1800) * np.exp(-t * 9)
for f0 in [310, 457, 692, 1031]:
    hit += 0.25 * np.sin(2 * np.pi * f0 * t) * np.exp(-t * 6)
glass = np.zeros_like(t)
for at in rs.uniform(0.05, 0.7, 18):
    tt = t_(0.08)
    place(glass, np.sin(2 * np.pi * rs.uniform(3000, 7000) * tt) * np.exp(-tt * 60), at, 0.25)
write("crunch.wav", np.tanh(1.5 * (hit + glass)))

# wing flutter
t = t_(1.0)
fl = bp(noise(1.0), 300, 2000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 14 * t))) * np.minimum(1, (1.0 - t) / 0.3)
write("flutter.wav", fl)

# pigeon coo: "croo-oo"
t = t_(0.95)
f = np.where(t < 0.35, 400 - 60 * t / 0.35, 330 + 25 * np.sin(np.pi * (t - 0.35) / 0.6))
ph = 2 * np.pi * np.cumsum(f) / SR
coo = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * (0.7 + 0.3 * np.sin(2 * np.pi * 28 * t))
envc = np.where(t < 0.35, np.sin(np.pi * t / 0.35), 0.0) + np.where(t >= 0.4, np.sin(np.pi * np.clip((t - 0.4) / 0.55, 0, 1)), 0.0)
write("coo.wav", lp(coo * envc, 1500))

# slurp
t = t_(0.7)
rate = 1 + 3 * t
src = bp(noise(0.7), 300, 2500)
wet = np.sin(2 * np.pi * np.cumsum(500 + 900 * t) / SR) * 0.4
write("slurp.wav", (src * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t)) + wet) * np.sin(np.pi * t / 0.7))

print("wrote", sorted(os.listdir(OUT)))
