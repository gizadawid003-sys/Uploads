"""Soundtrack + SFX for "What if every animal was 100x bigger?" (all synthesised).

Run: python3 scripts/make_giant_audio.py   -> writes public/giant/*.wav
"""
import os

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audiokit.py")).read())
setup("giant", 10100)

CHORDS = [[48, 52, 55, 60], [53, 57, 60, 65], [55, 59, 62, 67], [53, 57, 60, 64]]  # C F G F
MEL = [(0.0, 72, 0.2), (0.25, 76, 0.2), (0.5, 79, 0.35), (1.0, 77, 0.2), (1.25, 76, 0.2), (1.5, 74, 0.4), (2.0, 72, 0.3)]

# 0-2.6 hook: swell under the flyover, hit on the x100
place(music, strings([note(48), note(55), note(64)], 2.6, 1600), 0.0, 0.5)
place(music, sfx_boom(1.6) * 0.8, 0.9, 0.7)
place(music, sfx_stinger((262, 330, 392), 1.6), 0.9, 0.55)
# 2.6-10 ant: light pizz groove, then a sad little descent
groove(2.6, 7.6, [c[:3] for c in CHORDS], MEL, gain=0.55, kicks=False)
for i, n in enumerate([72, 71, 69, 67, 65, 64]):
    place(music, pizz(note(n), 0.5), 7.8 + i * 0.3, 0.45)
place(music, strings([note(53), note(56), note(60)], 2.0, 900), 7.9, 0.3)
# 10-18.5 mouse: heavier groove, tuba-ish bass
groove(10.0, 16.0, [c[:3] for c in CHORDS], MEL, gain=0.62)
for i, at in enumerate(np.arange(10.0, 16.0, 1.0)):
    place(music, sub(note(36 + [0, 5, 7, 5][i % 4]), 0.9), at, 0.5)
place(music, sfx_thud(0.6, 50), 16.0, 0.6)
groove(16.6, 18.5, [[48, 52, 55]], [(0.0, 67, 0.3), (0.5, 64, 0.3), (1.0, 60, 0.5)], gain=0.45, kicks=False)
# 18.5-25.6 pigeon: bigger, then frantic while it flaps
groove(18.5, 22.2, [c[:3] for c in CHORDS], MEL, gain=0.66)
arp(18.5, 22.2, CHORDS, step=0.25, octave=12, g=0.09)
groove(22.2, 25.0, [[50, 53, 57], [52, 55, 59]], [(0.0, 81, 0.12), (0.25, 79, 0.12), (0.5, 81, 0.12), (0.75, 84, 0.12)], gain=0.7, swing=0.0)
arp(22.2, 25.0, [[62, 65, 69], [64, 67, 71]], step=0.125, octave=12, g=0.11)
for i, n in enumerate([79, 76, 72, 67]):
    place(music, pizz(note(n), 0.4), 25.0 + i * 0.12, 0.4)
# 25.6-28 comedic pause; one plink on the "...really?"
place(music, glock(note(84), 1.2), 26.75, 0.35)
place(music, glock(note(83), 1.2), 27.1, 0.3)
# 28-32.8 elephant: majestic swell + timpani
place(music, strings([note(36), note(43), note(52), note(55)], 2.5, 1800), 28.0, 0.7)
place(music, strings([note(44), note(51), note(56), note(60)], 2.4, 1800), 30.4, 0.75)
for at in [28.0, 29.0, 30.0, 30.4, 31.4, 32.2, 32.5]:
    place(music, tom(70, 0.9), at, 0.55)
# 32.8-35.8: SILENCE. the sound is still on its way.
gain(32.8, 35.8, 0.0)
# 35.8-37.4 aftermath: low drone
place(music, strings([note(36), note(43)], 1.8, 500), 35.9, 0.45)
# 37.4-40.2 the hill wakes up
place(music, strings([note(37), note(44), note(49)], 2.9, 700), 37.4, 0.55)
for i, at in enumerate(np.arange(37.5, 40.2, 0.45)):
    place(music, tom(55, 0.4), at, 0.25 + i * 0.04)
# 40.2-44.6 "it's a cat": strutting groove
groove(40.3, 46.4, [[53, 57, 60], [55, 59, 62]], [(0.0, 77, 0.15), (0.25, 81, 0.15), (0.5, 84, 0.3), (1.0, 81, 0.15), (1.5, 77, 0.4)], gain=0.66, swing=0.06)
# 46.6-51.6 the eclipse: minor, sneaky
gain(46.2, 46.6, 0.5)
sneak(46.6, 51.6, 0.9)
place(music, strings([note(38), note(45), note(48)], 5.0, 800), 46.6, 0.45)
# 51.6-55 tension
place(music, strings([note(37), note(38), note(44)], 3.6, 600), 51.6, 0.55)
for i, at in enumerate(np.arange(51.8, 55.0, 0.55 - 0.0)):
    place(music, tom(52, 0.5), at, 0.4)
    place(music, tom(52, 0.5), at + 0.2, 0.28)
place(music, sfx_riser(1.5, 150, 1200), 53.5, 0.6)
gain(55.75, 56.1, 0.0)
# 56.1-60 outro
for at, n, d in MEL:
    place(music, glock(note(n + 12), 1.4), 56.3 + at, 0.35)
place(music, strings([note(48), note(55), note(64)], 3.4, 1300), 56.2, 0.4)
finish(fade_at=58.9)

# ---------------- sfx ----------------
def chirp(f0, f1, dur):
    t = t_(dur)
    f = f0 + (f1 - f0) * t / dur
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 2


# park ambience: wind + birds by day; crickets at noon once the cat eats the sun
pk = lp(noise(56.0), 400) * 0.12
t = t_(56.0)
pk *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.13 * t)
at = 0.4
while at < 46.4:
    f = rs.uniform(2500, 4200)
    for k in range(rs.integers(2, 5)):
        place(pk, chirp(f, f * rs.uniform(1.1, 1.4), 0.07), at + k * 0.09, 0.07)
    at += rs.uniform(0.6, 1.8)
at = 47.6
while at < 55.6:
    place(pk, np.sin(2 * np.pi * 4300 * t_(0.12)) * (np.sin(2 * np.pi * 60 * t_(0.12)) > 0) * 0.06, at, 1)
    at += 0.33
pk[int(55.7 * SR):] = 0
write("park.wav", pk)


def flaps(dur, rate, g=1.0):
    out = np.zeros(int(dur * SR))
    tt = t_(0.35)
    for i in range(int(dur * rate)):
        place(out, lp(noise(0.35), 260) * np.sin(np.pi * tt / 0.35) ** 2 * 1.4 + bp(noise(0.35), 300, 1400) * np.sin(np.pi * tt / 0.35) ** 3 * 0.4, i / rate, g)
    return out


t = t_(2.6)
write("flyover.wav", flaps(2.6, 2.2) * np.minimum(1, (2.6 - t) / 1.2) + bp(noise(2.6), 200, 2500) * 0.25 * np.sin(np.pi * t / 2.6))
t = t_(0.5)
write("stamp.wav", sfx_thud(0.5, 80) * 0.9 + bp(noise(0.5), 1500, 6000) * np.exp(-t * 40) * 0.4)
t = t_(0.05)
write("skitter.wav", bp(noise(0.05), 3000, 9000) * np.exp(-t * 120) * 0.5)
t = t_(0.18)
write("pat.wav", lp(noise(0.18), 1200) * np.exp(-t * 35) * 0.8)
t = t_(1.2)
write("wheeze.wav", bp(noise(1.2), 600, 2400) * (np.sin(np.pi * t / 0.6) ** 2) * 0.35 * np.exp(-t * 0.8))
write("flop.wav", sfx_thud(0.35, 120) * 0.6)
write("thud.wav", sfx_thud(0.8, 45) * 1.0 + lp(noise(0.8), 150) * np.exp(-t_(0.8) * 6) * 0.5)
sn = np.zeros(int(1.0 * SR))
for i in range(4):
    tt = t_(0.13)
    place(sn, bp(noise(0.13), 900, 4000) * np.sin(np.pi * tt / 0.13) * 0.6, i * 0.19, 1)
write("sniff.wav", sn)
t = t_(0.7)
f = 330 + 160 * np.sin(np.pi * t / 0.7)
ph = 2 * np.pi * np.cumsum(f) / SR
write("squeak.wav", (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.sin(np.pi * t / 0.7) * 0.45)
t = t_(0.4)
cr = bp(noise(0.4), 1500, 7000) * np.exp(-t * 30) * 0.8
for i in range(6):
    place(cr, np.ones(40) * rs.uniform(-1, 1), rs.uniform(0, 0.08), 0.8)
write("crack.wav", cr)
write("boom.wav", sfx_boom(1.6) * 0.8)
t = t_(1.3)
write("landing.wav", flaps(1.3, 3.0) + bp(noise(1.3), 150, 1500) * 0.35 * np.sin(np.pi * t / 1.3))
t = t_(1.2)
cn = bp(noise(1.2), 1200, 6000) * np.exp(-t * 5) * 0.5 + sfx_thud(1.2, 55) * 0.9
for i in range(30):
    place(cn, glock(rs.uniform(2000, 5000), 0.08) * 0.4, rs.uniform(0, 0.6), 0.25)
write("crunch.wav", cn)
t = t_(5.3)
tone = np.where((t % 0.8) < 0.4, 760, 1020)
al = np.sign(np.sin(2 * np.pi * np.cumsum(tone) / SR)) * 0.25
write("alarm.wav", lp(al, 2600) * np.minimum(1, t / 0.05) * np.minimum(1, (5.3 - t) / 0.4))
co = np.zeros(int(1.6 * SR))
for i, (dur, f0) in enumerate([(0.35, 150), (0.25, 170), (0.6, 140)]):
    tt = t_(dur)
    ff = f0 * (1 + 0.06 * np.sin(2 * np.pi * 8 * tt))
    ph = 2 * np.pi * np.cumsum(ff) / SR
    v = sum(np.sin(k * ph) / k ** 1.5 for k in range(1, 8))
    place(co, lp(v, 900) * np.sin(np.pi * tt / dur), [0, 0.4, 0.75][i], 0.6)
write("coo.wav", co)
t = t_(2.9)
write("gust.wav", flaps(2.9, 4.0, 0.9) + bp(noise(2.9), 150, 3000) * 0.5 * np.sin(np.pi * t / 2.9) ** 0.7)
t = t_(0.5)
write("fall.wav", np.sin(2 * np.pi * np.cumsum(1600 - 1200 * t / 0.5) / SR) * 0.3 * np.minimum(1, t / 0.05))
t = t_(0.7)
write("splat.wav", lp(noise(0.7), 1100) * np.exp(-t * 9) * 1.3 + np.sin(2 * np.pi * 80 * t) * np.exp(-t * 14) * 0.7 + bp(noise(0.7), 2000, 6000) * np.exp(-t * 20) * 0.3)
t = t_(1.4)
f = 420 + 260 * np.sin(np.pi * np.clip(t / 0.9, 0, 1)) + 12 * np.sin(2 * np.pi * 9 * t)
ph = 2 * np.pi * np.cumsum(f) / SR
tr = sum(np.sin(k * ph) / k for k in range(1, 14))
write("trumpet.wav", lp(bp(tr, 400, 2600), 1500) * np.minimum(1, t / 0.08) * np.minimum(1, (1.4 - t) / 0.4) * 0.45)
t = t_(4.5)
bb = sfx_boom(4.5) * 1.1 + lp(noise(4.5), 120) * np.exp(-t * 0.8) * 0.9
for i in range(60):
    place(bb, lp(noise(0.05), 3000) * 0.5, rs.uniform(0.3, 3.5), rs.uniform(0.05, 0.2))
write("bigboom.wav", bb)
t = t_(3.0)
pr = lp(noise(3.0), 260) * (0.55 + 0.45 * np.sin(2 * np.pi * 24 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * 1.4
write("purr.wav", pr * np.minimum(1, t / 0.4) * np.minimum(1, (3.0 - t) / 0.6))
write("sting.wav", sfx_stinger((196, 247, 311), 1.4))
t = t_(1.5)
f = np.interp(t, [0, 0.35, 0.9, 1.5], [180, 290, 230, 150])
ph = 2 * np.pi * np.cumsum(f) / SR
v = sum(np.sin(k * ph) / k for k in range(1, 16))
form = np.interp(t, [0, 0.4, 1.5], [600, 1400, 700])
mw = np.zeros_like(v)
for i in range(0, len(v), 2048):
    seg = v[i:i + 2048]
    c = form[i]
    mw[i:i + 2048] = bp(seg, max(200, c * 0.6), c * 1.6)[: len(seg)]
write("meow.wav", lp(mw, 3000) * np.sin(np.pi * t / 1.5) ** 0.7 * 0.8)
t = t_(2.2)
write("eclipse.wav", np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 0.8) + 30) / SR) * np.exp(-t * 1.0) * 0.7 + bp(noise(2.2), 3000, 9000) * 0.08 * np.exp(-t * 1.5))
t = t_(0.25)
write("click.wav", bp(noise(0.25), 2000, 7000) * np.exp(-t * 80) * 0.6 + np.sin(2 * np.pi * 120 * t) * 0.08 * np.minimum(1, t / 0.02))
t = t_(0.5)
write("dilate.wav", np.sin(2 * np.pi * np.cumsum(500 + 2500 * t / 0.5) / SR) * np.exp(-t * 4) * 0.3 + bp(noise(0.5), 4000, 10000) * np.exp(-t * 8) * 0.2)
write("riser.wav", sfx_riser(1.4, 150, 900))
write("pounce.wav", sfx_whip(0.7) * 1.2 + lp(noise(0.7), 300) * np.sin(np.pi * t_(0.7) / 0.7) * 0.6)
write("thump.wav", sfx_thud(1.0, 40) * 1.4)
write("ding.wav", glock(note(84), 1.5) * 0.5 + glock(note(91), 1.5) * 0.3)
yes = np.zeros(int(1.4 * SR))
for i, n in enumerate([72, 76, 79, 84]):
    place(yes, glock(note(n), 1.0), i * 0.08, 0.35)
write("yes.wav", yes)
t = t_(0.55)
write("grow.wav", np.sin(2 * np.pi * np.cumsum(180 * (5 ** (t / 0.55))) / SR) * np.sin(np.pi * t / 0.55) * 0.25)
print("wrote", sorted(os.listdir(OUT)))
