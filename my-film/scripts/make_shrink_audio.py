"""Soundtrack + SFX for "What if you shrank one inch every day?" (synthesised, no assets).

Run: python3 scripts/make_shrink_audio.py   -> writes public/shrink/*.wav
"""
import os

import numpy as np
from scipy.interpolate import PchipInterpolator

# reuse the synth helpers from the Pip soundtrack script (everything above its music section)
_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "shrink")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(23)

DUR = 58.0
BEAT = 0.6  # 100 bpm
BAR = BEAT * 4
music = np.zeros(int(DUR * SR))

# D minor, i - VI - III - VII : Dm Bb F C. Arpeggios run DOWN; the register climbs as Pip gets tiny.
prog = [(38, [62, 65, 69]), (46, [62, 65, 70]), (41, [60, 65, 69]), (36, [60, 64, 67])]

for bar_i, bar_t in enumerate(np.arange(0, 40, BAR)):
    root, tri = prog[bar_i % 4]
    place(music, pad([note(n) for n in tri], BAR + 0.6), bar_t, 0.45 if bar_t < 18 else 0.6)
    for k in range(4):
        place(music, bass(note(root), BEAT * 0.9), bar_t + k * BEAT, 0.5)
    up = 0 if bar_t < 18 else 12 if bar_t < 31 else 19
    desc = [tri[2] + 12, tri[1] + 12, tri[0] + 12, tri[2], tri[1], tri[0], tri[2], tri[1]]
    for k in range(8):
        if bar_t >= 1.2 or k % 2 == 0:
            place(music, pluck(note(desc[k] + up), 0.42, 0.9), bar_t + k * BEAT / 2, 0.2)
    # glassy music-box sparkle once Pip is phone-sized
    if bar_t >= 25:
        for k in (0, 3, 6):
            place(music, marimba(note(tri[k % 3] + 24), 0.5), bar_t + k * BEAT / 2 + BEAT / 4, 0.12)

for t in np.arange(0.6, 40 - 1e-6, BEAT):
    i = round(t / BEAT)
    if t < 18:
        if i % 2 == 0:
            place(music, kick(), t, 0.55)
    else:
        place(music, kick(), t, 0.68)
        if i % 2 == 1:
            place(music, clap(), t, 0.38)
    if t >= 11:
        place(music, hat(), t + BEAT / 2, 0.33)
    if t >= 25:
        place(music, hat(), t, 0.22)
# hit as the coin lands (34.5): wide chord
place(music, pad([note(n) for n in (62, 65, 69, 74, 77)], 5.0), 34.5, 1.0)

# hard stop at 40 (pause)
i0, i1 = int(40.0 * SR), int(40.06 * SR)
music[i0:i1] *= np.linspace(1, 0, i1 - i0)
music[i1 : int(54.05 * SR)] = 0

# 40.6-45.7: ticking clock + rising sub so the pause and rewind never go silent
bed_from, bed_to = 40.6, 45.75
L = bed_to - bed_from
t = t_(L)
sub = (np.sin(2 * np.pi * 36.7 * t) + 0.5 * np.sin(2 * np.pi * 73.4 * t)) * (0.25 + 0.75 * t / L)
sub *= np.minimum(1, t / 0.6) * np.minimum(1, (L - t) / 0.08)
place(music, lp(sub, 400), bed_from, 0.6)
for k, tt in enumerate(np.arange(bed_from, bed_to - 0.05, BEAT)):
    tk_t = t_(0.06)
    f = 1800 if k % 2 == 0 else 1350
    tk = np.sin(2 * np.pi * f * tk_t) * np.exp(-tk_t * 120) + hp(rs.standard_normal(len(tk_t)), 4000) * np.exp(-tk_t * 260) * 0.4
    place(music, tk, tt, 0.35)
for tt in np.arange(42.9, bed_to - 0.1, BEAT * 2):
    place(music, kick(0.35), tt, 0.35)

# 45.6-53.6: frozen. A high glassy pad (D + E rub) that thins out, over a low hum.
L = 8.0
t = t_(L)
glass = sum(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.21 * t)) * a for f, a in ((1174.7, 0.5), (1318.5, 0.35), (587.3, 0.6), (880.0, 0.3)))
glass *= np.minimum(1, t / 1.5) * (1 - 0.6 * t / L) * np.minimum(1, (L - t) / 0.12)
hum = (np.sin(2 * np.pi * 73.4 * t) + 0.4 * np.sin(2 * np.pi * 77.8 * t)) * np.minimum(1, t / 1.0) * np.minimum(1, (L - t) / 0.12)
place(music, lp(glass, 5000), 45.6, 0.22)
place(music, lp(hum, 300), 45.6, 0.5)

# 54-58: end card - warm, hopeful
for k, n in enumerate([74, 77, 81, 79, 77, 81, 84, 81]):
    place(music, marimba(note(n), 0.8), 54.3 + k * 0.3, 0.45)
place(music, pad([note(n) for n in (62, 65, 69)], 3.9), 54.1, 0.6)

write("music.wav", lp(music, 12000))

# ---------------- SFX ----------------
def riser(dur):
    t = t_(dur)
    k = t / dur
    n = bp(rs.standard_normal(len(t)), 400, 6000)
    tone = np.sin(2 * np.pi * np.cumsum(200 + 1200 * k**2) / SR)
    return (n * 0.6 + tone * 0.4) * k**2 * np.minimum(1, (dur - t) / 0.03)


write("riser_long.wav", riser(2.6))

# shrink zap: a falling sweep with a shimmer, for every big drop in height
t = t_(1.4)
k = t / 1.4
f = 1400 * np.exp(-k * 2.6) + 90
zap = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)
zap = zap * np.exp(-k * 1.4) * np.minimum(1, t / 0.01) * np.minimum(1, (1.4 - t) / 0.1)
write("zap.wav", lp(zap, 6000) * 0.7)

# tiny footsteps under the table: soft taps at 4 per second for 3.2 s
steps = np.zeros(int(3.3 * SR))
for i, tt in enumerate(np.arange(0.05, 3.15, 0.25)):
    t = t_(0.08)
    tap = lp(rs.standard_normal(len(t)), 1800) * np.exp(-t * 70) + np.sin(2 * np.pi * (180 if i % 2 else 210) * t) * np.exp(-t * 60) * 0.6
    place(steps, tap, tt, 0.8 + 0.2 * (i % 2))
write("steps.wav", steps)

# purr: low growly pulses at ~26 Hz, breathing in and out
t = t_(1.8)
n = lp(rs.standard_normal(len(t)), 240)
pulses = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * t))
breath = 0.55 + 0.45 * np.sin(2 * np.pi * 0.9 * t - 1.2)
purr = (n * pulses + 0.4 * np.sin(2 * np.pi * 52 * t) * pulses) * breath * np.minimum(1, t / 0.2) * np.minimum(1, (1.8 - t) / 0.3)
write("purr.wav", purr / np.max(np.abs(purr)) * 0.8)

# phone notification: two bright bell tones
t = t_(0.9)
def bell(freq, tt):
    return sum(np.sin(2 * np.pi * freq * m * tt) * a * np.exp(-tt * (6 + 4 * m)) for m, a in ((1, 1.0), (2.76, 0.3), (5.4, 0.12)))
ping = np.zeros(int(1.1 * SR))
place(ping, bell(1318.5, t), 0.0, 0.7)
place(ping, bell(1760.0, t), 0.13, 0.7)
write("ping.wav", ping)

# coin rolling in: metallic rumble whose wobble speeds up, then the clink as it settles
t = t_(1.2)
k = t / 1.2
wob = 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(8 + 30 * k**2) / SR)
roll = bp(rs.standard_normal(len(t)), 1500, 7000) * (0.4 + 0.6 * wob) * np.minimum(1, t / 0.05) * (1 - 0.5 * k)
write("roll.wav", roll * 0.5)
t = t_(1.6)
clink = sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * dcy) for f, a, dcy in ((2093, 1.0, 3.0), (3483, 0.6, 4.5), (5128, 0.4, 6.0), (6977, 0.25, 8.0)))
clink += bp(rs.standard_normal(len(t)), 3000, 10000) * np.exp(-t * 200) * 0.6
write("clink.wav", clink * 0.6)

# record scratch
t = t_(0.6)
sweep = 900 * np.sin(2 * np.pi * 6 * t) + 1200
scratch = bp(rs.standard_normal(len(t)), 300, 5000) * 0.7 + np.sin(2 * np.pi * np.cumsum(sweep) / SR) * 0.4
scratch *= np.exp(-t * 3) * np.minimum(1, t / 0.005)
write("scratch.wav", scratch)

# tape rewind
t = t_(3.1)
k = t / 3.1
warble = np.sin(2 * np.pi * np.cumsum(1500 + 2500 * k + 400 * np.sin(2 * np.pi * 23 * t)) / SR)
rew = warble * 0.35 + hp(rs.standard_normal(len(t)), 3000) * 0.3
rew *= np.minimum(1, t / 0.1) * np.minimum(1, (3.1 - t) / 0.05)
write("rewind.wav", rew)

# wind: band-passed noise with slow gusts, 8 s
t = t_(8.0)
gust = 0.45 + 0.35 * np.sin(2 * np.pi * 0.23 * t) + 0.2 * np.sin(2 * np.pi * 0.61 * t + 1)
wind = bp(rs.standard_normal(len(t)), 250, 1400) * gust + bp(rs.standard_normal(len(t)), 2500, 6000) * gust**2 * 0.25
wind *= np.minimum(1, t / 1.5) * np.minimum(1, (8.0 - t) / 0.1)
write("wind.wav", wind / np.max(np.abs(wind)) * 0.8)

# ice crackle: sparse sharp ticks, getting denser
L = 5.0
crk = np.zeros(int(L * SR))
tt = 0.0
while tt < L - 0.1:
    t = t_(0.03)
    c = bp(rs.standard_normal(len(t)), 2500, 11000) * np.exp(-t * 400)
    place(crk, c, tt, 0.4 + 0.6 * rs.random())
    tt += rs.exponential(0.22 * (1 - 0.6 * tt / L))
write("crackle.wav", crk * 0.8)

# heartbeat slowing down 80 -> 40 bpm and fading over 7 s
hb = np.zeros(int(7.4 * SR))
tt = 0.0
while tt < 7.0:
    frac = tt / 7.0
    bpm = 80 - 40 * frac
    for off, amp in ((0, 1.0), (0.17, 0.7)):
        t = t_(0.18)
        beat = np.sin(2 * np.pi * (48 + 30 * np.exp(-t * 30)) * t) * np.exp(-t * 22)
        place(hb, beat, tt + off, amp * (1 - 0.55 * frac))
    tt += 60 / bpm
write("heartbeat.wav", lp(hb, 300))

# counter ticks: one per day change over 0-40 s (matches the video's day curve)
keys = np.array([[0, 0], [0.6, 0], [3.8, 6], [6.0, 33], [11.0, 36], [13.0, 45], [18.0, 47], [20.0, 57], [25.0, 58], [27.0, 63], [31.0, 64], [34.0, 68], [42.5, 68]])
day = PchipInterpolator(keys[:, 0], keys[:, 1])
ticks = np.zeros(int(40.2 * SR))
ts = np.arange(0, 40.0, 1 / 600)
d = np.floor(day(ts) + 1e-6)
tick_t = ts[1:][np.diff(d) > 0]
for i, tt in enumerate(tick_t):
    t = t_(0.05)
    tk = np.sin(2 * np.pi * (2400 if i % 2 else 2000) * t) * np.exp(-t * 160) + hp(rs.standard_normal(len(t)), 5000) * np.exp(-t * 300) * 0.3
    place(ticks, tk, tt, 1.0)
write("ticks.wav", ticks)
print("ticks:", len(tick_t))
print("wrote", sorted(os.listdir(OUT)))
