"""Soundtrack + SFX for "What if it was illegal to speak?" (all synthesised, no assets).

Run: python3 scripts/make_silence_audio.py   -> writes public/silence/*.wav
"""
import os

import numpy as np
from scipy.signal import lfilter

_src = open(os.path.join(os.path.dirname(__file__), "make_audio.py")).read()
exec(_src.split("# ---------------- music ----------------")[0])
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "silence")
os.makedirs(OUT, exist_ok=True)
rs = np.random.default_rng(31)

DUR = 60.0
BEAT = 0.6  # 100 bpm
BAR = BEAT * 4
music = np.zeros(int(DUR * SR))


def snap():
    t = t_(0.08)
    return bp(rs.standard_normal(len(t)), 1800, 7000) * np.exp(-t * 90) + np.sin(2 * np.pi * 2100 * t) * np.exp(-t * 120) * 0.3


def pizz(freq, dur=0.25):
    t = t_(dur)
    x = sum(np.sin(2 * np.pi * freq * k * t) * (0.6 / k) * np.exp(-t * (14 + 6 * k)) for k in range(1, 6))
    return x * np.minimum(1, t / 0.003)


# ---------- 0-34.4: sneaky pizzicato groove in E minor ----------
# bass walk per bar (midi)
walk = [[40, 43, 45, 46], [47, 46, 45, 43], [40, 43, 45, 47], [48, 47, 45, 43]]
mel = [76, None, 79, 78, 76, None, 74, 71, 72, None, 74, 71, 69, None, 71, None]
for bar_i, bar_t in enumerate(np.arange(0, 34.4, BAR)):
    for k, n in enumerate(walk[bar_i % 4]):
        place(music, pizz(note(n), 0.32), bar_t + k * BEAT, 0.75)
    if True:
        for k in range(16):
            n = mel[(k + bar_i * 5) % 16]
            if n is not None:
                place(music, pizz(note(n), 0.2), bar_t + k * BEAT / 4, 0.22 if bar_t < 18 else 0.28)
    # finger snaps on 2 and 4 (no claps in a silent world)
    for k in (1, 3):
        place(music, snap(), bar_t + k * BEAT, 0.45)
for tt in np.arange(0.6, 34.4 - 1e-6, BEAT):
    i = round(tt / BEAT)
    if i % 2 == 0:
        place(music, kick(0.3), tt, 0.45)
    if tt >= 11:
        place(music, hat(), tt + BEAT / 2, 0.22)
# tension pad under the drones (25-31)
t = t_(6.2)
padx = pad([note(n) for n in (52, 55, 59, 62)], 6.2) * np.minimum(1, t / 1.5)
place(music, lp(padx, 1800), 25.0, 0.35)
# tape-stop at 34.4: the groove slows to a halt over 0.7 s
seg = music[int(34.4 * SR) : int(35.4 * SR)].copy()
music[int(34.4 * SR) :] = 0
L = int(0.7 * SR)
speed = np.linspace(1, 0.05, L)
idx = np.cumsum(speed)
idx = idx[idx < len(seg) - 1]
stop = np.interp(idx, np.arange(len(seg)), seg) * np.linspace(1, 0, len(idx))
place(music, stop, 34.4, 1.0)
# slow-mo underlay: low swell that sucks in to the stub
t = t_(1.2)
swell = (np.sin(2 * np.pi * 41.2 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t)) * (t / 1.2) ** 2
place(music, lp(swell, 300), 34.4, 0.7)

# ---------- 38.3-49.7: the arrest (driving drums + bass ostinato) ----------
for bar_i, bar_t in enumerate(np.arange(38.4, 49.6, BAR)):
    for k in range(8):
        place(music, bass(note(40 if k % 4 else 52), BEAT * 0.45), bar_t + k * BEAT / 2, 0.45)
    place(music, pad([note(n) for n in ((52, 55, 59) if bar_i % 2 == 0 else (48, 52, 55))], BAR + 0.3), bar_t, 0.35)
for tt in np.arange(38.4, 49.6, BEAT):
    i = round((tt - 38.4) / BEAT)
    place(music, kick(), tt, 0.7)
    if i % 2 == 1:
        place(music, clap(), tt, 0.45)
    for s in range(4):
        place(music, hat(), tt + s * BEAT / 4, 0.18 if s % 2 else 0.26)
music[int(49.6 * SR) : int(50.0 * SR)] *= np.linspace(1, 0, int(0.4 * SR))
music[int(50.0 * SR) :] = 0

# ---------- 50-56: mugshot, slow and glum ----------
for bar_i, bar_t in enumerate(np.arange(50.0, 56.0, BAR)):
    for k, n in enumerate([40, None, 43, 42]):
        if n is not None:
            place(music, pizz(note(n), 0.5), bar_t + k * BEAT, 0.6)
    place(music, pad([note(n) for n in (52, 55, 59)], BAR + 0.4), bar_t, 0.25)
    for k in range(4):
        place(music, hat(), bar_t + k * BEAT + BEAT / 2, 0.12)
music[int(55.8 * SR) : int(56.0 * SR)] *= np.linspace(1, 0, int(0.2 * SR))
music[int(56.0 * SR) :] = 0

# ---------- 56.4: sad trombone ----------
def trombone(freq, dur, vib=0.0):
    t = t_(dur)
    f = freq * (1 + vib * 0.03 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.3))
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 14))
    env = np.minimum(1, t / 0.04) * np.minimum(1, (dur - t) / 0.08)
    # "wah": filter opens then closes on each note
    open_ = 400 + 1800 * np.sin(np.pi * np.minimum(1, t / dur)) ** 0.7
    out = np.zeros_like(saw)
    blk = 256
    for i in range(0, len(saw), blk):
        out[i : i + blk] = lp(saw[i : i + blk], float(open_[min(i, len(open_) - 1)]), order=1)
    return out * env


for k, (n, d) in enumerate([(58, 0.5), (57, 0.5), (56, 0.5), (55, 1.6)]):
    place(music, trombone(note(n), d, vib=1.0 if k == 3 else 0.0), 56.4 + k * 0.52, 0.5)

def gain(a, b, g, ramp=0.05):
    i0, i1 = int(a * SR), int(b * SR)
    env = np.full(i1 - i0, g)
    r = int(ramp * SR)
    env[:r] = np.linspace(1, g, r)
    env[-r:] = np.linspace(g, 1, r)
    music[i0:i1] *= env


gain(0.0, 34.4, 4.6)
gain(50.0, 56.0, 8.0)
# gentle soft-clip on the music bus: tames pizzicato transients so the groove sits fuller
music = music / np.max(np.abs(music))
music = np.tanh(3.0 * music) / np.tanh(3.0)
write("music.wav", lp(music, 12000))

# ================= SFX =================
def formant_voice(f0, formants, dur, breath=0.15):
    """Glottal pulse train through time-varying formant resonators.
    f0: array (Hz) per sample; formants: list of (freq_array, bandwidth)."""
    n = len(f0)
    ph = np.cumsum(f0) / SR
    src = np.zeros(n)
    for k in range(1, 30):
        src += np.sin(2 * np.pi * k * ph) / k ** 1.2 * (k * f0 < 8000)
    src += rs.standard_normal(n) * breath
    out = np.zeros(n)
    for fr, bw in formants:
        y = np.zeros(n)
        y1 = y2 = 0.0
        r = np.exp(-np.pi * bw / SR)
        for i in range(n):
            th = 2 * np.pi * fr[i] / SR
            a1 = 2 * r * np.cos(th)
            a2 = -r * r
            yi = src[i] * (1 - r) + a1 * y1 + a2 * y2
            y[i] = yi
            y2, y1 = y1, yi
        out += y / np.max(np.abs(y) + 1e-9)
    return out


# OW! — cartoon yelp gliding from "ah" to "oo"
d = 0.95
t = t_(d)
k = np.minimum(1, t / d)
f0 = 290 + 190 * np.exp(-((t - 0.13) / 0.08) ** 2) + 120 * np.exp(-t * 3) - 60 * k
f0 = f0 * (1 + 0.025 * np.sin(2 * np.pi * 7 * t))
glide = np.clip((t - 0.25) / 0.5, 0, 1)
F1 = 820 - 470 * glide
F2 = 1250 - 450 * glide
F3 = 2600 - 300 * glide
ow = formant_voice(f0, [(F1, 110), (F2, 140), (F3, 220)], d)
env = np.minimum(1, t / 0.02) * (1 - 0.35 * k) * np.minimum(1, (d - t) / 0.18)
ow = ow * env
write("ow.wav", hp(ow / np.max(np.abs(ow)) * 0.95, 120))

# "H—": breathy onset cut short
t = t_(0.32)
f0 = np.full(len(t), 240.0) + 30 * t
hv = formant_voice(f0, [(np.full(len(t), 700.0), 130), (np.full(len(t), 1700.0), 160)], 0.32, breath=0.6)
henv = np.where(t < 0.12, (t / 0.12) * 0.5, np.maximum(0, 1 - (t - 0.12) / 0.2)) * np.where(t > 0.3, 0, 1)
hcut = hv * henv
write("h.wav", hcut / np.max(np.abs(hcut)) * 0.6)

# "mmph": muffled hum behind gloves
t = t_(0.45)
f0 = 210 + 60 * np.sin(np.pi * t / 0.45)
mm = formant_voice(f0, [(np.full(len(t), 260.0), 80), (np.full(len(t), 1000.0), 300)], 0.45, breath=0.05)
mm = lp(mm, 600) * np.minimum(1, t / 0.03) * np.minimum(1, (0.45 - t) / 0.1)
write("mmph.wav", mm / np.max(np.abs(mm)) * 0.6)

# psst
t = t_(0.6)
p = bp(rs.standard_normal(len(t)), 300, 3000) * np.exp(-t * 80) * 0.6
s = hp(rs.standard_normal(len(t)), 4200) * np.where((t > 0.05) & (t < 0.45), 1, 0) * np.minimum(1, (t - 0.05) / 0.05).clip(0, 1)
tc = bp(rs.standard_normal(len(t)), 2000, 8000) * np.exp(-np.maximum(0, t - 0.47) * 200) * (t > 0.47)
write("psst.wav", (p + s * 0.5 + tc * 0.6) * 0.7)

# slap of gloves over mouth
t = t_(0.2)
slap = bp(rs.standard_normal(len(t)), 400, 5000) * np.exp(-t * 60) + np.sin(2 * np.pi * 160 * t) * np.exp(-t * 40) * 0.5
write("slap.wav", slap * 0.7)

# drone hum: rotor buzz with beating harmonics
for name, dur in (("drone_a.wav", 6.2), ("drone_b.wav", 10.8)):
    t = t_(dur)
    f = 172 + 4 * np.sin(2 * np.pi * 0.4 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    hum = sum(np.sin(k * ph + k) / k for k in range(1, 9)) + 0.6 * np.sin(2 * np.pi * np.cumsum(f * 1.013) / SR)
    hum = hum * (0.8 + 0.2 * np.sin(2 * np.pi * 31 * t)) + bp(rs.standard_normal(len(t)), 900, 3500) * 0.25
    hum *= np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 0.8)
    write(name, lp(hum, 4000) / 3.5)

# footsteps: tiptoe (soft) and walking
def steps(dur, rate, soft):
    buf = np.zeros(int((dur + 0.2) * SR))
    for i, tt in enumerate(np.arange(0.05, dur, 1 / rate)):
        t = t_(0.08)
        tap = lp(rs.standard_normal(len(t)), 1200 if soft else 2500) * np.exp(-t * (90 if soft else 60)) + np.sin(2 * np.pi * (170 + 20 * (i % 2)) * t) * np.exp(-t * 50) * 0.5
        place(buf, tap, tt, 0.45 if soft else 0.9)
    return buf


write("tiptoe.wav", steps(5.3, 2.4, True))
write("walk.wav", steps(3.4, 4.0, False))

# slow-mo whoosh (pitch falling)
t = t_(1.2)
f = 900 * np.exp(-t * 2.2) + 60
wh = bp(rs.standard_normal(len(t)), 200, 3000) * (t / 1.2) ** 1.5 + 0.3 * np.sin(2 * np.pi * np.cumsum(f) / SR)
write("slowmo.wav", wh * np.minimum(1, (1.2 - t) / 0.05) * 0.6)

# toe meets bollard: dull metal donk + crunch
t = t_(0.9)
donk = sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * dc) for f, a, dc in ((210, 1.0, 9), (535, 0.5, 14), (1130, 0.25, 20)))
donk += bp(rs.standard_normal(len(t)), 300, 4000) * np.exp(-t * 70) * 0.8
write("donk.wav", donk * 0.7)

# impact boom under the OW
t = t_(1.4)
f = 35 + 80 * np.exp(-t * 7)
boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.5) + lp(rs.standard_normal(len(t)), 600) * np.exp(-t * 8) * 0.4
write("boom.wav", boom)

# violation alarm: urgent beeps
buf = np.zeros(int(1.8 * SR))
for i in range(7):
    t = t_(0.12)
    beep = np.sign(np.sin(2 * np.pi * 1400 * t)) * 0.4 + np.sin(2 * np.pi * 1400 * t) * 0.6
    place(buf, lp(beep, 5000) * np.minimum(1, (0.12 - t) / 0.01), i * 0.24, 0.5)
write("alarm.wav", buf)

# crickets (the awkward silence)
t = t_(1.2)
cr = np.zeros(len(t))
for c0 in (0.0, 0.42, 0.84):
    m = (t >= c0) & (t < c0 + 0.22)
    cr += np.sin(2 * np.pi * 4500 * t) * m * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 45 * t)))
write("crickets.wav", lp(cr, 7000) * 0.25)

# siren: two-tone, 11.4 s
t = t_(11.4)
f = np.where((t % 1.0) < 0.5, 960, 770)
f = lp(f.astype(float), 30)
ph = 2 * np.pi * np.cumsum(f) / SR
sir = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
sir *= np.minimum(1, t / 0.4) * np.minimum(1, (11.4 - t) / 1.2)
write("siren.wav", lp(sir, 4000) * 0.5)

# van: screech in + idle
t = t_(2.6)
eng = sum(np.sin(2 * np.pi * (48 - 14 * np.minimum(1, t / 2)) * k * t) / k for k in range(1, 6)) * 0.4
squeal = bp(rs.standard_normal(len(t)), 2200, 4200) * np.exp(-((t - 1.7) / 0.35) ** 2) + np.sin(2 * np.pi * (2900 - 300 * t) * t) * np.exp(-((t - 1.7) / 0.3) ** 2) * 0.5
write("van_in.wav", (lp(eng, 800) + squeal * 0.5) * np.minimum(1, t / 0.6) * np.minimum(1, (2.6 - t) / 0.3))
t = t_(2.4)
rev = sum(np.sin(2 * np.pi * np.cumsum(40 + 50 * np.minimum(1, t / 1.2)) * k / SR) / k for k in range(1, 6))
write("van_out.wav", lp(rev, 900) * np.minimum(1, t / 0.1) * np.maximum(0, 1 - t / 2.4) * 0.55)

# door slide + slam
t = t_(0.6)
slide = bp(rs.standard_normal(len(t)), 500, 2500) * np.sin(np.pi * t / 0.6) * 0.5
write("door_slide.wav", slide)
t = t_(0.7)
slam = lp(rs.standard_normal(len(t)), 900) * np.exp(-t * 25) + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 12)
write("slam.wav", slam * 0.8)

# tractor beam hum
t = t_(4.2)
beam = np.sin(2 * np.pi * np.cumsum(300 + 200 * t / 4.2 + 15 * np.sin(2 * np.pi * 6 * t)) / SR) * 0.5 + np.sin(2 * np.pi * np.cumsum(603 + 400 * t / 4.2) / SR) * 0.25
write("beam.wav", beam * np.minimum(1, t / 0.2) * np.minimum(1, (4.2 - t) / 0.3) * 0.5)

# tape over the mouth: quick rip
t = t_(0.35)
rip = bp(rs.standard_normal(len(t)), 1500, 9000) * (1 - t / 0.35) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 70 * t)))
write("tape.wav", rip * 0.6)

# cuffs: metallic click-clack
t = t_(0.5)
clk = np.zeros(len(t))
for d0 in (0.0, 0.09):
    clk += sum(np.sin(2 * np.pi * f * (t - d0)) * np.exp(-(t - d0) * 60) * (t >= d0) for f in (3100, 4700, 6900))
write("cuffs.wav", clk * 0.4)

# camera flash: shutter click + charging whine
t = t_(0.9)
click = bp(rs.standard_normal(len(t)), 1000, 8000) * np.exp(-t * 150)
whine = np.sin(2 * np.pi * np.cumsum(2000 + 6000 * t) / SR) * np.exp(-t * 3) * (t > 0.08) * 0.15
write("flash.wav", (click + whine) * 0.8)

# cell door clank
t = t_(1.5)
clank = sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * dc) for f, a, dc in ((180, 1.0, 4), (437, 0.6, 5), (1023, 0.35, 7), (1777, 0.2, 9)))
clank += lp(rs.standard_normal(len(t)), 2000) * np.exp(-t * 40) * 0.6
write("clank.wav", clank * 0.5)

print("wrote", sorted(os.listdir(OUT)))
