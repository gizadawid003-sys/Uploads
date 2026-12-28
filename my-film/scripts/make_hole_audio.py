"""Soundtrack + SFX for "What if you fell into a black hole?" (all synthesised).

Run: python3 scripts/make_hole_audio.py   -> writes public/hole/*.wav
"""
import os

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audiokit.py")).read())
setup("hole", 6300, bpm=110)

JUMP, SPLIT, PHOTON, SELF, HORIZON, CROSS = 1.9, 2.6, 9.5, 12.6, 16.5, 19.4
SPAG, SING, CRASH, TRIP_END, MERGE, TELE, COUNT, END = 22.5, 33.0, 35.3, 38.0, 45.0, 48.8, 52.6, 56.1

DM = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]  # Dm Bb C A
SPACE = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]]

# 0-1.9 hook: a cold pad and a five-note motif; hit on the jump
place(music, strings([note(38), note(45), note(53), note(57)], 2.2, 900), 0.0, 0.55)
for i, n in enumerate([74, 77, 81, 79, 74]):
    place(music, glock(note(n), 1.2), 0.15 + i * 0.32, 0.3)
place(music, sfx_boom(1.4) * 0.7, JUMP, 0.6)
place(music, sfx_stinger((147, 220, 294), 1.4), JUMP, 0.4)
# 2.6-9.5 the fall: pulsing minor arp, building
arp(SPLIT, PHOTON, SPACE, step=0.136, octave=12, g=0.1, bright=0.7)
place(music, strings([note(38), note(45), note(50)], PHOTON - SPLIT, 700), SPLIT, 0.5)
for i, at in enumerate(np.arange(SPLIT, PHOTON, BEAT)):
    place(music, sub(note(26 if (i // 4) % 2 == 0 else 22), BEAT * 0.9), at, 0.45)
    if i % 2 == 0:
        place(music, tom(70, 0.35), at, 0.18 + 0.01 * i)
place(music, sfx_riser(1.6, 200, 1500), PHOTON - 1.6, 0.45)
# 9.5-16.5 the photon sphere: wonder (major lift), glittering
place(music, strings([note(50), note(57), note(62), note(66)], 3.2, 1800), PHOTON, 0.55)
place(music, strings([note(47), note(54), note(59), note(62)], 3.9, 1800), PHOTON + 3.1, 0.5)
arp(PHOTON, HORIZON, [[74, 78, 81], [71, 74, 78]], step=0.136, octave=12, g=0.06, bright=0.95)
# "...is that ME?" ripple: each copy's wave gets its own plink
for k in range(7):
    place(music, glock(note(86 - k * 2), 0.8), 14.2 + k * 0.45, 0.22 - 0.02 * k)
# 16.5-19.4 the horizon: tension
place(music, strings([note(37), note(38), note(44)], CROSS - HORIZON, 800), HORIZON, 0.6)
for i, at in enumerate(np.arange(HORIZON, CROSS, BEAT / 2)):
    place(music, tom(52, 0.3), at, 0.12 + i * 0.02)
place(music, sfx_riser(2.0, 120, 2400), CROSS - 2.0, 0.55)
gain(CROSS, CROSS + 0.75, 0.0)
# "...that's it?"
place(music, pizz(note(67), 0.4), 20.2, 0.5)
place(music, pizz(note(62), 0.6), 20.55, 0.5)
# 22.5-33 spaghettification: a sneaky pizz line that keeps stretching lower
sneak(SPAG, SING, 0.85)
place(music, strings([note(38), note(44)], SING - SPAG, 600), SPAG, 0.4)
for i in range(6):
    place(music, sfx_riser(0.8, 900, 140) * 0.6, 24.6 + i * 1.4, 0.25)
# 33-38 the singularity: everything rises, then the crash
place(music, sfx_riser(CRASH - SING, 80, 3200) * 1.3, SING, 0.8)
place(music, strings([note(37), note(38), note(43), note(44)], CRASH - SING, 2500), SING, 0.55)
gain(CRASH, MERGE, 0.0)
# 38-45 the two clocks: a lonely electric piano
for i, ch in enumerate([[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64], [62, 65, 69], [58, 62, 65]]):
    place(music, ep([note(n) for n in ch], 1.5), TRIP_END + 0.3 + i * 1.12, 0.55)
place(music, glock(note(81), 2.0), 41.5, 0.25)
# 45-56 the ending: strings swell, the motif comes back slower
place(music, strings([note(38), note(45), note(53), note(57)], 3.9, 1200), MERGE, 0.55)
place(music, strings([note(34), note(41), note(50), note(53)], 3.9, 1300), TELE, 0.55)
for i, n in enumerate([74, 77, 81, 79, 74]):
    place(music, glock(note(n), 1.6), MERGE + 0.3 + i * 0.7, 0.28)
arp(TELE, COUNT, [[62, 65, 69], [58, 62, 65]], step=0.272, octave=12, g=0.06)
place(music, sfx_stinger((147, 175, 220), 1.6), COUNT, 0.45)
place(music, strings([note(43), note(50), note(58), note(62)], 3.5, 1500), COUNT, 0.5)
# 56.1-60 outro: the motif, fading into the loop's cold pad
for i, n in enumerate([74, 77, 81, 79, 74]):
    place(music, glock(note(n + 12), 1.4), END + 0.2 + i * 0.36, 0.25)
place(music, strings([note(38), note(45), note(53), note(57)], 3.8, 900), END + 0.1, 0.4)
finish(fade_at=58.9)


# ---------------- sfx ----------------
def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


t = t_(0.6)
write("push.wav", bp(noise(0.6), 300, 2500) * np.exp(-t * 6) * 0.6 + sfx_thud(0.6, 90) * 0.5)
d = 0.9
t = t_(d)
f = 300 * (6 ** (t / d))
sp = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, 0.02, 0.4) * 0.25
place(sp, sfx_whip(0.5), 0, 0.4)
write("split.wav", sp)
# tick: a clock that speeds up until it blurs (9 -> 19.5 s)
d = 10.5
tk = np.zeros(int(d * SR))
at, gap, k = 0.0, 0.5, 0
while at < d - 0.1:
    place(tk, sfx_tick() * (1.0 if k % 2 else 0.7), at, 0.6)
    at += gap
    gap = max(0.035, gap * 0.93)
    k += 1
tk *= np.clip((d - t_(d)) / 1.0, 0, 1)
write("tick.wav", tk)
d = 2.5
t = t_(d)
sh = np.zeros(int(d * SR))
for i in range(40):
    place(sh, glock(rs.uniform(2000, 6000), 0.5) * 0.25, rs.uniform(0, d - 0.5), 0.3)
write("shimmer.wav", sh * env(t, d, 0.3, 0.6) + bp(noise(d), 4000, 9000) * 0.05 * np.sin(np.pi * t / d))
write("sting.wav", sfx_stinger((294, 370, 440), 1.2) * 0.7)
# slowmo: the world-voice dropping in pitch
d = 1.8
t = t_(d)
f = 420 * (0.35 ** (t / d))
ph = 2 * np.pi * np.cumsum(f) / SR
v = sum(np.sin(k * ph) / k for k in range(1, 9))
write("slowmo.wav", lp(v, 1400) * env(t, d, 0.05, 0.4) * 0.35)
# freeze: glassy crackle
d = 1.3
t = t_(d)
fz = bp(noise(d), 3000, 9000) * np.exp(-t * 3) * 0.4
for i in range(14):
    place(fz, glock(rs.uniform(1800, 4200), 0.4) * 0.3, rs.uniform(0, 0.4), 0.4)
write("freeze.wav", fz)
# cross: a soft "bloop" (that's all it is)
d = 0.7
t = t_(d)
f = 220 + 400 * np.exp(-t * 9)
write("cross.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) * 0.6)
# stretch: rubber band being pulled for ten seconds
d = 10.0
t = t_(d)
f = 90 * (4 ** (t / d)) * (1 + 0.01 * np.sin(2 * np.pi * 6 * t))
ph = 2 * np.pi * np.cumsum(f) / SR
write("stretch.wav", lp(np.sign(np.sin(ph)) * 0.15 + np.sin(ph) * 0.3, 1600) * env(t, d, 0.6, 0.8) * 0.6)
d = 0.8
t = t_(d)
f = 180 * (1 + 0.5 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3))
write("boing.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * 0.7)
# suck: everything drawn to the centre
d = CRASH - SING + 0.1
t = t_(d)
write("suck.wav", (bp(noise(d), 200, 4000) * (t / d) ** 2 * 0.8 + sfx_riser(d, 60, 900) * 1.2) * np.clip((d - t) / 0.05, 0, 1))
# error: an old-school error beep
d = 0.32
t = t_(d)
er = (np.sign(np.sin(2 * np.pi * 440 * t)) * 0.18 + np.sin(2 * np.pi * 660 * t) * 0.2) * env(t, d, 0.005, 0.05)
write("error.wav", lp(er, 3500))
# cut: power-off
d = 0.6
t = t_(d)
f = 900 * (0.05 ** (t / d))
write("cut.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, 0.005, 0.2) * 0.5 + sfx_thud(0.6, 50) * 0.4)
write("thud.wav", sfx_thud(0.8, 45) * 0.9)
d = 0.8
t = t_(d)
write("whoosh.wav", bp(noise(d), 400, 4000) * np.sin(np.pi * t / d) ** 2 * 0.9)
d = 1.0
t = t_(d)
f = 600 * (3 ** (t / d))
write("zoom.wav", (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15 + bp(noise(d), 1000, 5000) * 0.15) * np.sin(np.pi * t / d))
write("reveal.wav", sfx_stinger((196, 233, 294), 1.6) * 0.7 + sfx_boom(1.6) * 0.4)
d = 1.6
write("ding.wav", glock(note(86), d) * 0.5 + glock(note(93), d) * 0.3)
print("done")
