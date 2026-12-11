"""Soundtrack + SFX for "What if you grew one inch every day?" (synthesised, no assets).

Run: python3 scripts/make_grow_audio.py   -> writes public/grow/*.wav
Leaves headroom for a voiceover recorded on top.
"""
import os

import numpy as np
from scipy.interpolate import PchipInterpolator

# reuse the synth helpers from the Pip soundtrack script (everything above its music section)
_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "grow")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(11)

DUR = 58.0
BEAT = 0.6  # 100 bpm
music = np.zeros(int(DUR * SR))

# A minor: Am F C G
prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
BAR = BEAT * 4


def section(a, b):
    return np.arange(a, b - 1e-6, BEAT)


# 0-40: the build
for bar_i, bar_t in enumerate(np.arange(0, 40, BAR)):
    root, tri = prog[bar_i % 4]
    place(music, pad([note(n) for n in tri], BAR + 0.6), bar_t, 0.5 if bar_t < 21 else 0.7)
    if True:
        for k in range(4):
            place(music, bass(note(root), BEAT * 0.9), bar_t + k * BEAT, 0.5)
    # pluck arpeggio, 8ths; octave up from 21 s
    up = 12 if bar_t >= 21 else 0
    for k in range(8):
        n = tri[k % 3] + up + (12 if k in (3, 7) else 0)
        if bar_t >= 1.2 or k % 2 == 0:
            place(music, pluck(note(n), 0.45, 0.8), bar_t + k * BEAT / 2, 0.22)

for t in section(0.6, 40):
    i = round(t / BEAT)
    if t < 21:
        if i % 2 == 0:
            place(music, kick(), t, 0.55)
    else:
        place(music, kick(), t, 0.7)
        if i % 2 == 1:
            place(music, clap(), t, 0.4)
    if t >= 11:
        place(music, hat(), t + BEAT / 2, 0.35)
    if t >= 25:
        place(music, hat(), t, 0.25)
# hit at 35 (the full-year reveal): wide chord
place(music, pad([note(n) for n in (57, 60, 64, 69, 72)], 5.2), 35.0, 1.1)

# 46.4-53.6: low dread drone (A + Bb rub), slow tremolo
t = t_(7.2)
drone = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((55, 1.0), (58.27, 0.55), (110, 0.35), (116.5, 0.2)))
drone *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t)) * np.minimum(1, t / 1.2) * np.minimum(1, (7.2 - t) / 0.15)
place(music, lp(drone, 600), 46.4, 0.9)

# 54-58: end card - hopeful, sparse
for k, n in enumerate([69, 72, 76, 74, 72, 76, 79, 76]):
    place(music, marimba(note(n), 0.8), 54.3 + k * 0.3, 0.45)
place(music, pad([note(n) for n in (57, 60, 64)], 3.9), 54.1, 0.6)

# hard stop at 40 (pause) - fade the tail of everything placed before
i0, i1 = int(40.0 * SR), int(40.06 * SR)
music[i0:i1] *= np.linspace(1, 0, i1 - i0)
music[i1 : int(46.3 * SR)] = 0
music[int(53.6 * SR) : int(54.05 * SR)] = 0

# No voiceover: never leave dead air. After the scratch (40.0) and a short beat of silence,
# a ticking clock + rising sub drone carries the pause, the rewind and the first cards (40.6-46.4).
bed_from, bed_to = 40.6, 46.45
t = t_(bed_to - bed_from)
L = bed_to - bed_from
sub = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t)) * (0.25 + 0.75 * t / L)
sub *= np.minimum(1, t / 0.6) * np.minimum(1, (L - t) / 0.08)
place(music, lp(sub, 400), bed_from, 0.55)
k = 0
for tt in np.arange(bed_from, bed_to - 0.05, BEAT):
    tk_t = t_(0.06)
    f = 1800 if k % 2 == 0 else 1350
    tk = np.sin(2 * np.pi * f * tk_t) * np.exp(-tk_t * 120) + hp(rs.standard_normal(len(tk_t)), 4000) * np.exp(-tk_t * 260) * 0.4
    place(music, tk, tt, 0.35)
    k += 1
# low pulse on every other beat once the cards start (42.9+)
for tt in np.arange(42.9, bed_to - 0.1, BEAT * 2):
    place(music, kick(0.35), tt, 0.35)

write("music.wav", lp(music, 12000))

# ---------------- SFX ----------------
def riser(dur):
    t = t_(dur)
    k = t / dur
    n = bp(rs.standard_normal(len(t)), 400, 6000)
    tone = np.sin(2 * np.pi * np.cumsum(200 + 1200 * k**2) / SR)
    return (n * 0.6 + tone * 0.4) * k**2 * np.minimum(1, (dur - t) / 0.03)


write("riser_short.wav", riser(1.3))
write("riser_long.wav", riser(3.7))

# bus horn: two-tone, slightly detuned square-ish
t = t_(0.75)
horn = sum(np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * f * t) for f in (311, 370))
horn = lp(horn, 2500) * np.minimum(1, t / 0.02) * np.minimum(1, (0.75 - t) / 0.08)
write("horn.wav", horn)

# boom: sub drop + noise burst
t = t_(2.2)
f = 30 + 90 * np.exp(-t * 6)
boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8) + lp(rs.standard_normal(len(t)), 500) * np.exp(-t * 6) * 0.5
write("boom.wav", boom)

# record scratch
t = t_(0.6)
sweep = 900 * np.sin(2 * np.pi * 6 * t) + 1200
scratch = bp(rs.standard_normal(len(t)), 300, 5000) * 0.7 + np.sin(2 * np.pi * np.cumsum(sweep) / SR) * 0.4
scratch *= np.exp(-t * 3) * np.minimum(1, t / 0.005)
write("scratch.wav", scratch)

# tape rewind: chirpy warble rising + hiss
t = t_(3.1)
k = t / 3.1
warble = np.sin(2 * np.pi * np.cumsum(1500 + 2500 * k + 400 * np.sin(2 * np.pi * 23 * t)) / SR)
rew = warble * 0.35 + hp(rs.standard_normal(len(t)), 3000) * 0.3
rew *= np.minimum(1, t / 0.1) * np.minimum(1, (3.1 - t) / 0.05)
write("rewind.wav", rew)

# heartbeat: lub-dub, accelerating 70 -> 120 bpm over 7 s
hb = np.zeros(int(7.2 * SR))
tt = 0.0
while tt < 7.0:
    bpm = 70 + 50 * (tt / 7.0)
    for off, amp in ((0, 1.0), (0.17, 0.7)):
        t = t_(0.18)
        beat = np.sin(2 * np.pi * (48 + 30 * np.exp(-t * 30)) * t) * np.exp(-t * 22)
        place(hb, beat, tt + off, amp)
    tt += 60 / bpm
write("heartbeat.wav", lp(hb, 300))

# bone crack: sharp click + crunchy noise bursts
t = t_(0.5)
crack = np.zeros_like(t)
for d, a in ((0, 1.0), (0.018, 0.6), (0.04, 0.45), (0.075, 0.3)):
    burst = bp(rs.standard_normal(len(t)), 800, 9000) * np.where(t >= d, np.exp(-(t - d) * 120), 0)
    crack += burst * a
crack += np.sin(2 * np.pi * 180 * t) * np.exp(-t * 25) * 0.5
write("crack.wav", crack)

# counter ticks: one per day increment during 0-11 s (matches the video's day curve)
keys = np.array([[0, 0], [0.6, 0], [3.8, 12], [6.0, 30], [11.0, 34]])
day = PchipInterpolator(keys[:, 0], keys[:, 1])
ticks = np.zeros(int(11.2 * SR))
ts = np.arange(0, 11.0, 1 / 600)
d = np.floor(day(ts) + 1e-6)
tick_t = ts[1:][np.diff(d) > 0]
for i, tt in enumerate(tick_t):
    t = t_(0.05)
    tk = np.sin(2 * np.pi * (2400 if i % 2 else 2000) * t) * np.exp(-t * 160) + hp(rs.standard_normal(len(t)), 5000) * np.exp(-t * 300) * 0.3
    place(ticks, tk, tt, 1.0)
write("ticks.wav", ticks)
print("ticks:", len(tick_t))
print("wrote", sorted(os.listdir(OUT)))
