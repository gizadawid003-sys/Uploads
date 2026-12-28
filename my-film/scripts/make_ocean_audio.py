"""Soundtrack + SFX for "What if the ocean drained overnight?" (all synthesised, no assets).

Run: python3 scripts/make_ocean_audio.py   -> writes public/ocean/*.wav
"""
import os

import numpy as np

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "ocean")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(47)

DUR = 60.0
BEAT = 0.5  # 120 bpm
BAR = BEAT * 4
music = np.zeros(int(DUR * SR))
N = len(music)


def noise(dur):
    return rs.standard_normal(int(dur * SR))


def env_ad(t, a, d):
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * d)


def bell(freq, dur=1.6):
    t = t_(dur)
    x = np.sin(2 * np.pi * freq * t) + 0.4 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 4) + 0.2 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t * 9)
    return x * np.exp(-t * 2.6) * (1 - np.exp(-t * 800))


def sub(freq, dur):
    t = t_(dur)
    return np.sin(2 * np.pi * freq * t) * np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.8)


Dm = [50, 53, 57]  # D F A
Bb = [46, 50, 53]
F = [53, 57, 60]
C = [48, 52, 55]
Gm = [43, 46, 50]
A = [45, 49, 52]

# ---------- 0-3: night sea. swelling waves, a low pad, two bells ----------
waves = np.zeros(int(3.2 * SR))
for k, at in enumerate([0.0, 1.4]):
    t = t_(2.2)
    w = lp(noise(2.2), 900) * np.sin(np.pi * t / 2.2) ** 2
    place(waves, w, at, 0.35)
place(music, waves, 0)
place(music, pad([note(n) for n in Dm], 3.2), 0, 0.9)
place(music, bell(note(74)), 0.05, 0.35)
place(music, bell(note(69)), 1.0, 0.3)
# riser into the yank
t = t_(1.7)
place(music, hp(noise(1.7), 2000) * (t / 1.7) ** 2 * 0.25, 0.05)

# ---------- 3-26: the drain. descending arpeggio, kick, bass, building ----------
prog = [Dm, Bb, F, C, Dm, Bb, Gm, A]  # one chord per bar
arp_pat = [2, 1, 0, 1, 2, 1, 0, -1]  # downward runs: the water falling away
bars = np.arange(3.0, 26.0, BAR)
for bi, bt in enumerate(bars):
    chord = prog[bi % len(prog)]
    intensity = 0.55 if bt < 8 else 0.75 if bt < 13 else 0.9 if bt < 20 else 1.0
    # arpeggio, 8ths
    for k in range(8):
        idx = arp_pat[k]
        n = chord[idx] + 24 if idx >= 0 else chord[0] + 12
        place(music, pluck(note(n), 0.45, bright=0.8 + 0.4 * intensity), bt + k * BEAT / 2, 0.32 * intensity)
    # bass on 1 and the "and" of 3
    place(music, bass(note(chord[0] - 12), BEAT * 1.5), bt, 0.55)
    place(music, bass(note(chord[0] - 12), BEAT * 1.0), bt + 2.5 * BEAT, 0.4)
    # pad underneath
    place(music, pad([note(n) for n in chord], BAR + 0.4), bt, 0.55 * intensity)
    for b in range(4):
        tb = bt + b * BEAT
        place(music, kick(), tb, 0.85)
        if bt >= 8:
            place(music, hat(), tb + BEAT / 2, 0.5)
        if bt >= 13 and b in (1, 3):
            place(music, clap(), tb, 0.45)
        if bt >= 20:
            place(music, hat(), tb + BEAT / 4, 0.25)
            place(music, hat(), tb + 3 * BEAT / 4, 0.25)
# riser into the deep at 26
t = t_(2.0)
place(music, hp(noise(2.0), 1500) * (t / 2.0) ** 2.5 * 0.4, 24.0)

# ---------- 26-35.5: the deep. sub drone, heartbeat, sonar pings ----------
place(music, sub(note(26), 9.6) * 0.9, 26.0)
place(music, pad([note(n) for n in [38, 45, 50]], 9.6), 26.0, 0.9)
for tb in np.arange(26.0, 35.4, 1.0):
    place(music, kick(0.5), tb, 0.75)
    place(music, kick(0.4), tb + 0.22, 0.4)
for tb in np.arange(26.5, 35.4, 2.0):
    place(music, bell(note(86), 2.0), tb, 0.12)
    place(music, bell(note(86), 2.0), tb + 0.33, 0.04)  # echo
for k, n in enumerate([62, 60, 57, 55, 53, 50, 48, 45]):
    place(music, marimba(note(n), 1.0), 26.25 + k * 1.15, 0.35)
# rim tension riser 33-35.5
t = t_(2.5)
place(music, hp(noise(2.5), 800) * (t / 2.5) ** 2 * 0.35, 33.0)
place(music, np.sin(2 * np.pi * np.cumsum(220 + 440 * (t / 2.5) ** 2) / SR) * (t / 2.5) ** 2 * 0.12, 33.0)

# ---------- 35.5-40: the diagram. slow pulse, low strings ----------
place(music, pad([note(n) for n in [38, 45, 50, 53]], 4.6), 35.5, 1.0)
place(music, sub(note(26), 4.6) * 0.8, 35.5)
for tb in np.arange(35.5, 40.0, 1.0):
    place(music, kick(0.5), tb, 0.6)

# ---------- 40-45: sunrise over a dry planet. major swell + shimmer ----------
place(music, pad([note(n) for n in [53, 57, 60, 65]], 5.2), 40.0, 1.3)
place(music, pad([note(n) for n in [46, 53, 58, 62]], 3.0), 42.4, 0.9)
for k in range(20):
    n = [77, 81, 84, 89][k % 4]
    place(music, bell(note(n), 1.2), 40.1 + k * 0.24, 0.12)
place(music, sub(note(29), 5.0) * 0.6, 40.0)

# ---------- 45-53: the desert. almost nothing: low drone, sparse plucks ----------
place(music, pad([note(n) for n in [38, 45]], 8.2), 45.0, 0.8)
for k, (at, n) in enumerate([(45.4, 62), (46.9, 60), (48.4, 57), (49.9, 55), (51.4, 53)]):
    place(music, pluck(note(n), 1.4, bright=0.5), at, 0.35)

# ---------- 53-57: Mars. eerie whole-tone pad + high tremolo ----------
place(music, pad([note(n) for n in [50, 54, 58, 62]], 4.2), 53.0, 1.1)
t = t_(4.0)
trem = np.sin(2 * np.pi * note(86) * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / 1.0) * np.minimum(1, (4.0 - t) / 0.5)
place(music, trem, 53.0, 0.08)
place(music, bell(note(78), 2.5), 55.0, 0.25)

# ---------- 57-60: outro. the opening motif, soft ----------
place(music, pad([note(n) for n in Dm], 3.0), 57.0, 0.9)
for k, n in enumerate([74, 72, 69, 65, 62]):
    place(music, pluck(note(n), 0.9, bright=0.6), 57.1 + k * 0.4, 0.3)
place(music, bell(note(62), 2.4), 59.1, 0.2)


def gain(a, b, g, ramp=0.05):
    i0, i1 = int(a * SR), min(N, int(b * SR))
    env = np.full(i1 - i0, g)
    r = int(ramp * SR)
    env[:r] = np.linspace(1, g, r)
    env[-r:] = np.linspace(g, 1, r)
    music[i0:i1] *= env


music = music / np.max(np.abs(music))
gain(0, 3, 2.2)  # quiet intro gets lifted
gain(26, 40, 1.2)
gain(45, 53, 1.3)
gain(53, 57, 1.3)
gain(57, 60, 1.6)
music = music / np.max(np.abs(music))
music = np.tanh(3.0 * music) / np.tanh(3.0)
t = np.arange(N) / SR
music *= np.minimum(1, (60 - t) / 0.6)
write("music.wav", lp(music, 12000))

# ---------------- SFX ----------------
# chain: a quick run of metallic clinks
buf = np.zeros(int(0.5 * SR))
for k in range(7):
    t = t_(0.12)
    f = 2400 + rs.uniform(-400, 600)
    clink = (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.51 * t)) * np.exp(-t * 45)
    place(buf, clink + bp(noise(0.12), 3000, 8000) * np.exp(-t * 120) * 0.4, k * 0.045 + rs.uniform(0, 0.015), 0.8 - k * 0.07)
write("chain.wav", buf)

# pop: a deep suction "thwoomp"
t = t_(0.6)
f = 90 + 260 * np.exp(-t * 18)
pop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) + lp(noise(0.6), 1200) * np.exp(-t * 25) * 0.6
write("pop.wav", pop)

# drain: gurgling glugs over a rising rush of water (5 s)
D = 5.0
t = t_(D)
rush = bp(noise(D), 200, 2500) * np.minimum(1, t / 0.8) * np.minimum(1, (D - t) / 1.2)
rush *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t) ** 2
drain = rush * 0.5
for k in range(26):
    at = rs.uniform(0, D - 0.3)
    tb = t_(0.18)
    f0 = rs.uniform(180, 420)
    glug = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.5 * tb / 0.18)) / SR) * np.sin(np.pi * tb / 0.18) ** 2
    place(drain, glug, at, 0.5)
write("drain.wav", lp(drain, 6000))

# thud: plug hits the planks
t = t_(0.5)
thud = np.sin(2 * np.pi * np.cumsum(70 + 80 * np.exp(-t * 30)) / SR) * np.exp(-t * 10) + bp(noise(0.5), 300, 1800) * np.exp(-t * 30) * 0.7
write("thud.wav", thud)

# rush: the sea pulling away from the beach (4 s, fading into the distance)
D = 4.0
t = t_(D)
r = bp(noise(D), 300, 4000) * np.minimum(1, t / 0.15) * np.exp(-t * 0.8)
r = lp(r, 4000) + lp(noise(D), 300) * np.exp(-t * 1.2) * 0.6
write("rush.wav", r)

# flop: a fish slapping the mud a few times
buf = np.zeros(int(1.4 * SR))
for k, at in enumerate([0.0, 0.32, 0.6, 0.95, 1.18]):
    t = t_(0.12)
    slap = bp(noise(0.12), 500, 3500) * np.exp(-t * 55) + np.sin(2 * np.pi * 160 * t) * np.exp(-t * 40) * 0.5
    place(buf, slap, at, 1 - k * 0.12)
write("flop.wav", buf)

# splat: wet landing
t = t_(0.4)
splat = bp(noise(0.4), 250, 3000) * np.exp(-t * 14) + np.sin(2 * np.pi * np.cumsum(120 + 200 * np.exp(-t * 20)) / SR) * np.exp(-t * 16) * 0.6
write("splat.wav", splat)


# footsteps on wet sand
def steps(dur, rate):
    buf = np.zeros(int(dur * SR))
    for k, at in enumerate(np.arange(0.05, dur - 0.1, 1 / rate)):
        t = t_(0.14)
        s = bp(noise(0.14), 300, 2500) * np.exp(-t * 40) + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 50) * 0.4
        place(buf, s, at + rs.uniform(-0.01, 0.01), 0.7 + 0.3 * (k % 2))
    return buf * np.minimum(1, (dur - np.arange(len(buf)) / SR) / 0.2)


write("steps_walk.wav", steps(7.0, 4.0))
write("steps_edge.wav", steps(2.5, 3.5))
write("steps_deep.wav", steps(4.9, 3.5))

# pebble: clicks tumbling away, quieter and further each time
buf = np.zeros(int(2.8 * SR))
at = 0.0
gap = 0.32
for k in range(9):
    t = t_(0.06)
    f = rs.uniform(2500, 4200)
    c = np.sin(2 * np.pi * f * t) * np.exp(-t * 90) + hp(noise(0.06), 3000) * np.exp(-t * 150) * 0.5
    place(buf, c, at, 0.9 * 0.72**k)
    at += gap
    gap *= 0.92
write("pebble.wav", buf)

# groan: a huge metal hull creaking
D = 3.0
t = t_(D)
f = 55 + 12 * np.sin(2 * np.pi * 0.7 * t) + 6 * np.sin(2 * np.pi * 2.3 * t)
groan = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in range(1, 8))
groan = bp(groan, 60, 1200) * np.minimum(1, t / 0.5) * np.minimum(1, (D - t) / 0.8)
groan += bp(noise(D), 400, 900) * 0.15 * np.minimum(1, (D - t) / 0.8)
write("groan.wav", groan)

# fall: Everest dropping in (descending whoosh, 1.8 s)
D = 1.8
t = t_(D)
fc = 2500 * np.exp(-t * 1.2) + 150
wh = np.zeros_like(t)
seg = int(0.05 * SR)
nz = noise(D)
for i in range(0, len(t), seg):
    j = min(len(t), i + seg)
    wh[i:j] = bp(nz[max(0, i - seg):j], max(80, fc[i] * 0.6), min(15000, fc[i] * 1.6))[-(j - i):]
wh *= np.minimum(1, t / 0.4) * np.minimum(1, (D - t) / 0.05)
write("fall.wav", wh)

# boom: it hits the trench floor
t = t_(2.0)
boom = np.sin(2 * np.pi * np.cumsum(35 + 90 * np.exp(-t * 9)) / SR) * np.exp(-t * 2.4) + lp(noise(2.0), 600) * np.exp(-t * 5) * 0.8
write("boom.wav", boom)

# wind: dry desert gusts (8 s)
D = 8.2
t = t_(D)
gust = 0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t + 1) * np.sin(2 * np.pi * 0.11 * t + 2)
wind = bp(noise(D), 250, 3200) * (0.35 + 0.65 * gust) * np.minimum(1, t / 0.8) * np.minimum(1, (D - t) / 0.6)
write("wind.wav", wind)

# gasp: three dry, heavy breaths
buf = np.zeros(int(3.0 * SR))
for at in (0.0, 1.0, 2.0):
    tb = t_(0.6)
    br = bp(noise(0.6), 600, 3500) * np.sin(np.pi * tb / 0.6) ** 1.5
    place(buf, br, at, 1.0)
write("gasp.wav", buf)

# creak: something drying out and shrinking (4 s)
D = 4.2
t = t_(D)
buf = np.zeros_like(t)
at = 0.0
while at < D - 0.2:
    tb = t_(0.05)
    tick = bp(noise(0.05), 700, 2400) * np.exp(-tb * 60)
    place(buf, tick, at, 0.6 + 0.4 * rs.uniform())
    at += rs.uniform(0.012, 0.05)
buf *= (0.4 + 0.6 * np.sin(np.pi * t / D)) * np.minimum(1, (D - t) / 0.3)
f = 180 - 60 * t / D
buf += np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.08 * np.sin(np.pi * t / D)
write("creak.wav", buf)

print("ok")
