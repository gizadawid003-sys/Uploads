"""Soundtrack + SFX for "What if Earth stopped spinning?" (all synthesised).

Run: python3 scripts/make_spin_audio.py   -> writes public/spin/*.wav
"""
import os

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audiokit.py")).read())
setup("spin", 16700)

STOP, WIND_TO, PLAN_B = 1.7, 9.6, 9.9
RECEDE, YEAR, DUSK, NIGHT, DAWN, WALK, HOME, END = 14.0, 24.0, 30.8, 31.6, 36.0, 40.8, 50.6, 56.1

ISLAND = [[50, 54, 57], [55, 59, 62], [57, 61, 64], [55, 59, 62]]  # D G A G
HOOKMEL = [(0.0, 74, 0.2), (0.25, 78, 0.2), (0.5, 81, 0.3), (1.0, 78, 0.2), (1.25, 76, 0.3)]

# 0-1.7 tropical hook: steel-drum-ish glocks over a light groove, cut dead by the stop
groove(0.0, STOP, ISLAND, HOOKMEL, gain=0.6, swing=0.05)
for at, n in [(0.0, 86), (0.375, 90), (0.75, 93), (1.125, 90), (1.5, 86)]:
    place(music, glock(note(n), 0.5), at, 0.18)
gain(STOP - 0.03, WIND_TO, 0.0)
# 1.7-9.6 the stop: stinger, then a chaos bed of low strings + toms
place(music, sfx_stinger((147, 175, 208), 1.8), STOP, 0.8)
place(music, strings([note(38), note(39), note(45)], 7.6, 900), STOP + 0.3, 0.55)
place(music, strings([note(62), note(63)], 6.0, 1400), 3.6, 0.22)
for i, at in enumerate(np.arange(2.2, 9.3, 0.5)):
    place(music, tom(60 + (i % 3) * 8, 0.5), at, 0.35 + 0.02 * i)
    if i % 2:
        place(music, tom(48, 0.4), at + 0.25, 0.25)
place(music, sfx_riser(1.6, 120, 900), 7.9, 0.4)
gain(9.45, PLAN_B, 0.0)
# 9.9-14 Plan B: calm electric piano
for i, ch in enumerate([[62, 66, 69], [59, 62, 66], [55, 59, 62, 66], [57, 61, 64]]):
    place(music, ep([note(n) for n in ch], 1.4), PLAN_B + 0.4 + i * 0.95, 0.5)
for i, n in enumerate([78, 76, 74, 73]):
    place(music, glock(note(n), 0.9), PLAN_B + 0.9 + i * 0.95, 0.16)
# 14-24 the oceans drain: descending arp + strings, wonder rising into the continent reveal
DRAIN = [[50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 49, 52]]  # Dm C Bb A
arp(RECEDE, 19.6, DRAIN, step=0.25, octave=12, g=0.11)
place(music, strings([note(38), note(45), note(53)], 5.8, 900), RECEDE, 0.45)
groove(19.6, YEAR, [[50, 54, 57], [55, 59, 62], [52, 55, 59], [57, 61, 64]], [(0.0, 74, 0.4), (0.5, 78, 0.4), (1.0, 81, 0.8)], gain=0.55, kicks=False)
place(music, strings([note(50), note(57), note(66)], 4.4, 1500), 19.6, 0.45)
# 24-30.8 timelapse: a ticking arp that gets hotter
arp(YEAR, DUSK, [[62, 66, 69], [64, 67, 71]], step=0.125, octave=12, g=0.08, bright=0.9)
for at in np.arange(YEAR, DUSK, 0.5):
    place(music, sfx_tick(), at, 0.5)
place(music, strings([note(50), note(57)], 6.6, 1100), YEAR, 0.3)
place(music, strings([note(64), note(69)], 2.2, 1800), 28.6, 0.22)
# 30.8-36 dusk -> six months of night: low minor drone + slow bells
place(music, sfx_riser(0.8, 900, 120) * 1.0, DUSK, 0.5)
place(music, strings([note(38), note(41), note(45)], DAWN - NIGHT + 0.2, 600), NIGHT, 0.6)
for i, n in enumerate([69, 65, 62, 64]):
    place(music, glock(note(n), 1.6), NIGHT + 0.3 + i * 1.05, 0.14)
# 36-40.8 dawn: brightening strings
place(music, strings([note(50), note(57), note(62), note(66)], 4.8, 1900), DAWN, 0.55)
place(music, sfx_riser(1.2, 300, 1500), WALK - 1.3, 0.35)
# 40.8-50.6 the walk: adventurous groove, building with each new place
WALKCH = [[50, 54, 57], [57, 61, 64], [59, 62, 66], [55, 59, 62]]  # D A Bm G
WALKMEL = [(0.0, 74, 0.25), (0.25, 76, 0.25), (0.5, 78, 0.5), (1.0, 81, 0.25), (1.25, 78, 0.25), (1.5, 76, 0.5)]
groove(WALK, HOME, WALKCH, WALKMEL, gain=0.66, swing=0.04)
arp(43.3, HOME, WALKCH, step=0.25, octave=12, g=0.08)
place(music, strings([note(50), note(57), note(62)], 4.9, 1400), 45.8, 0.3)
arp(48.2, HOME, WALKCH, step=0.125, octave=24, g=0.05)
# 50.6-56.1 home: the hook melody comes back, warmer
groove(HOME, END, ISLAND, HOOKMEL + [(2.0, 74, 0.6)], gain=0.55, swing=0.05)
place(music, strings([note(50), note(57), note(66)], 5.4, 1500), HOME, 0.35)
# 56.1-60 outro: soft bells, fading into the loop
for at, n, d in HOOKMEL:
    place(music, glock(note(n + 12), 1.4), 56.3 + at, 0.3)
place(music, strings([note(50), note(57), note(66)], 3.4, 1300), 56.2, 0.35)
finish(fade_at=58.9)


# ---------------- sfx ----------------
def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


# waves: two lazy laps, cut at the stop
d = STOP + 0.08
t = t_(d)
write("waves.wav", lp(noise(d), 900) * (0.45 + 0.35 * np.sin(2 * np.pi * t / 1.6 - 1.2) ** 2) * env(t, d, 0.3, 0.06))
# screech: a planet-sized brake
d = 0.55
t = t_(d)
f = 1900 - 900 * t / d
ph = 2 * np.pi * np.cumsum(f * (1 + 0.02 * np.sin(2 * np.pi * 40 * t))) / SR
write("screech.wav", (bp(np.sign(np.sin(ph)), 800, 5000) * 0.3 + bp(noise(d), 2000, 7000) * 0.2) * env(t, d, 0.03, 0.1))
write("boom.wav", sfx_boom(2.2) + sfx_thud(2.2, 40) * 0.6)
# wind: a 1,670 km/h roar that tapers
d = WIND_TO - STOP
t = t_(d)
w = bp(noise(d), 200, 2200) * 0.7 + lp(noise(d), 150) * 0.8
w *= (0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * t)) * np.minimum(1, t / 0.12) * np.clip((d - t) / 1.4, 0, 1)
write("wind.wav", w)
d = 0.8
t = t_(d)
write("whoosh.wav", bp(noise(d), 400, 4000) * np.sin(np.pi * t / d) ** 2 * 0.9)
# rumble: the sea wall coming
d = 7.0
t = t_(d)
write("rumble.wav", (lp(noise(d), 120) * 1.3 + np.sin(2 * np.pi * 38 * t) * 0.35) * np.minimum(1, t / 2.0) * np.clip((d - t) / 0.4, 0, 1))
t = t_(0.5)
write("stamp.wav", sfx_thud(0.5, 80) * 0.9 + bp(noise(0.5), 1500, 6000) * np.exp(-t * 40) * 0.4)
write("swipe.wav", sfx_whip(0.45) * 0.8 + sfx_rewind(0.45) * 0.4)
# calm: breeze + gulls, the world exhaling
d = 3.8
t = t_(d)
c = lp(noise(d), 500) * 0.25 * env(t, d, 0.6, 0.8)
for at in [0.6, 1.9, 2.6]:
    tt = t_(0.35)
    f = 1500 + 700 * np.sin(np.pi * tt / 0.35)
    place(c, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.35) * 0.12, at, 1)
write("calm.wav", c)
# drain: an ocean going down the plughole
d = RECEDE + 0.6 - RECEDE + 7.5
t = t_(d)
dr = lp(noise(d), 700) * 0.6 * env(t, d, 1.2, 1.5)
for i in range(70):
    tt = t_(0.08)
    f0 = rs.uniform(200, 600)
    place(dr, np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2 * tt / 0.08)) / SR) * np.exp(-tt * 30) * 0.35, rs.uniform(0.2, d - 0.5), 1)
write("drain.wav", dr)
# flop: a stranded fish
fl = np.zeros(int(0.7 * SR))
for i in range(3):
    tt = t_(0.09)
    place(fl, lp(noise(0.09), 2500) * np.exp(-tt * 40), i * 0.2, 0.6)
write("flop.wav", fl)
# clock: fast tick-tock for a whole year
d = DUSK - YEAR
cl = np.zeros(int(d * SR))
k = 0
for at in np.arange(0, d - 0.1, 0.25):
    tt = t_(0.04)
    place(cl, np.sin(2 * np.pi * (2400 if k % 2 else 1800) * tt) * np.exp(-tt * 150) * 0.45, at, 1)
    k += 1
write("clock.wav", cl)
# sizzle
d = 1.8
t = t_(d)
write("sizzle.wav", bp(noise(d), 3000, 9000) * (0.25 + 0.1 * (rs.random(len(t)) > 0.995)) * env(t, d, 0.2, 0.5))
# dusk: the sun finally drops
d = 1.2
t = t_(d)
write("dusk.wav", bp(noise(d), 300, 2500) * np.sin(np.pi * t / d) ** 2 * 0.5 + strings([note(57), note(53)], d, 900) * 0.3)
# cold: six months of night wind
d = DAWN - NIGHT
t = t_(d)
f = 500 + 220 * np.sin(2 * np.pi * 0.35 * t)
ph = 2 * np.pi * np.cumsum(f) / SR
write("cold.wav", (bp(noise(d), 300, 1500) * 0.4 + np.sin(ph) * 0.06 + bp(noise(d), 900, 1300) * 0.25) * env(t, d, 0.8, 0.8))
# chatter: teeth
ch = np.zeros(int(1.6 * SR))
for i in range(22):
    tt = t_(0.02)
    place(ch, bp(noise(0.02), 2500, 7000) * np.exp(-tt * 200), i * 0.065 + rs.uniform(0, 0.01), 0.7)
write("chatter.wav", ch)
# dawn: shimmering rise
d = 2.4
t = t_(d)
dw = sfx_riser(d, 400, 2400) * 1.5
for i, n in enumerate([74, 78, 81, 86]):
    place(dw, glock(note(n), 1.0), 0.9 + i * 0.25, 0.3)
write("dawn.wav", dw)
write("thunk.wav", sfx_thud(0.4, 140) * 0.6)
# ding: the outro chime
d = 1.6
write("ding.wav", glock(note(86), d) * 0.5 + glock(note(93), d) * 0.3)
print("done")
