"""Voiceover, music and SFX for "What if you jumped into a hole through the Earth?" (V2 format).

Run: python3 scripts/make_tunnel_audio.py -> public/tunnel/*.wav and src/tunnel/vo.json
Physics (real density profile, vacuum tunnel; Klotz 2015 "gravity tunnel" figures):
  g ~ 10 m/s^2 through the mantle -> +36 km/h every second; core-mantle boundary after ~12.7 min;
  centre after ~19 min at ~9.8 km/s (~35,000 km/h); out the other side after ~38 min.
  Antipode of the UK: the Pacific south-east of New Zealand. Core ~5,200 C vs Sun's surface ~5,500 C.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("tunnel", 8300, bpm=104)

LINES = [
    ("jump", "You jump into a hole that goes straight through the Earth.", 0.2),
    ("fall", "No air. Heat-proof suit. You just fall.", 0.25, 1.05),
    ("speed", "Every second, you go 36 km/h faster.", 0.3, 1.12, "Every second, you go thirty-six kilometres an hour faster."),
    ("core", "13 minutes in, you hit the core. It's as hot as the Sun's surface.", 0.3, 1.12,
     "Thirteen minutes in, you hit the core. It's as hot as the Sun's surface."),
    ("centre", "At the centre, you're doing 35,000 km/h, and gravity is zero.", 0.3, 1.12,
     "At the centre, you're doing thirty-five thousand kilometres an hour, and gravity is zero."),
    ("slow", "Now gravity pulls you backwards, so you slow down.", 0.3),
    ("out", "38 minutes after you jumped, you pop out the other side. Jump in the UK, and that's the sea near New Zealand.", 0.3, 1.14,
     "Thirty-eight minutes after you jumped, you pop out the other side. Jump in the U.K., and that's the sea near New Zealand."),
    ("hang", "For one second, you just hang there.", 0.35, 1.0),
    ("back", "And if nobody grabs you, you fall all the way back. Forever.", 0.4),
    ("ask", "Would you jump? Yes or no?", 0.0, 1.05),
]
vo, META, TOTAL = voice("tunnel", LINES)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.9
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (v["start"], v["end"]) for k, v in L.items()})
S = lambda k: L[k]["start"]
FALL, SPEED, CORE, CENTRE, SLOW, POP, HANG, BACK, ASK = (S(k) for k in ["fall", "speed", "core", "centre", "slow", "out", "hang", "back", "ask"])

# hook: a hit and a tense pulse from frame 0
place(music, sfx_boom(2.0) * 0.6, 0.0, 0.5)
place(music, strings([note(38), note(45), note(50), note(53)], FALL, 1200), 0.0, 0.5)
for i, at in enumerate(np.arange(0.0, FALL, BEAT / 2)):
    place(music, sub(note(26), BEAT * 0.45), at, 0.3)
# fall -> core: accelerating arp, rising toms, the pitch climbs with speed
DRIVE = [[50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 49, 52]]
arp(FALL, CORE, DRIVE, step=BEAT / 4, octave=12, g=0.1, bright=0.75)
for i, at in enumerate(np.arange(FALL, CORE, BEAT)):
    place(music, kick(0.35), at, 0.35)
    place(music, sub(note(26 if (i // 4) % 2 == 0 else 24), BEAT * 0.9), at, 0.4)
    if i % 2:
        place(music, tom(80 + i * 3, 0.3), at + BEAT / 2, 0.2)
place(music, sfx_riser(CORE - SPEED, 150, 2200) * 0.8, SPEED, 0.35)
# core: heat. big minor chord with a burning shimmer
place(music, sfx_stinger((147, 175, 220), 1.6), CORE, 0.45)
place(music, strings([note(38), note(45), note(50), note(53), note(57)], CENTRE - CORE, 2400), CORE, 0.6)
arp(CORE, CENTRE, [[62, 65, 69], [61, 65, 68]], step=BEAT / 4, octave=12, g=0.09, bright=1.0)
for i, at in enumerate(np.arange(CORE, CENTRE, BEAT)):
    place(music, kick(0.35), at, 0.4)
# centre: weightless, everything floats (drums stop, airy major pad)
place(music, strings([note(50), note(57), note(62), note(66), note(69)], SLOW - CENTRE + 0.4, 2000), CENTRE, 0.55)
for i, n in enumerate([74, 78, 81, 86, 81, 78]):
    place(music, glock(note(n), 1.4), CENTRE + 0.2 + i * 0.42, 0.25)
# slow: the drive returns but decelerating (gaps grow)
at, gap = SLOW, BEAT / 3
while at < POP - 0.1:
    place(music, pluck(note(62 + int(rs.integers(0, 3)) * 3), 0.4, 0.7), at, 0.16)
    place(music, tom(70, 0.3), at, 0.12)
    at += gap
    gap *= 1.12
place(music, strings([note(43), note(50), note(55), note(59)], POP - SLOW, 1500), SLOW, 0.45)
# out: splash + bright lift
place(music, sfx_boom(1.6) * 0.5, POP, 0.45)
place(music, strings([note(43), note(50), note(55), note(59), note(62)], HANG - POP, 1900), POP, 0.55)
arp(POP, HANG, [[67, 71, 74], [69, 72, 76]], step=BEAT / 4, octave=12, g=0.08, bright=1.0)
# hang: silence apart from a single held note (the dead stop)
gain(HANG, BACK, 0.0)
place(music, glock(note(86), 2.0), HANG + 0.15, 0.35)
# back: the fall again, darker; the loop
place(music, sfx_riser(1.2, 1800, 120), BACK, 0.45)
place(music, strings([note(38), note(45), note(50), note(53)], DUR - BACK, 1200), BACK, 0.5)
for i, at in enumerate(np.arange(BACK, DUR, BEAT / 2)):
    place(music, sub(note(26), BEAT * 0.45), at, 0.3)
for i, n in enumerate([74, 72, 69, 65]):
    place(music, glock(note(n), 1.2), ASK + 0.1 + i * 0.3, 0.25)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.3)


# ---------------- sfx ----------------
def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# wind: rushing air that rises in pitch (falling)
d = 7.0
t = t_(d)
wd = (bp(noise(d), 300, 1500) * (0.3 + 0.7 * t / d) + bp(noise(d), 1500, 5000) * (t / d) ** 2 * 0.6) * env(t, d, 0.3, 0.6)
write("wind.wav", wd)
# rumble of the core
d = 4.0
t = t_(d)
write("core.wav", (lp(noise(d), 160) * 1.5 + bp(noise(d), 600, 2400) * 0.2 * (0.5 + 0.5 * np.sin(2 * np.pi * 3 * t))) * env(t, d, 0.2, 1.0))
# float: a reverse swell
d = 1.6
t = t_(d)
f = 900 * (1.6 ** (t / d))
write("float.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, 0.6, 0.6) * 0.25 + bp(noise(d), 3000, 8000) * env(t, d, 0.5, 0.6) * 0.05)
# splash
d = 1.6
t = t_(d)
sp = bp(noise(d), 400, 6000) * np.exp(-t * 3.5) * 0.9
place(sp, sfx_thud(0.5, 70), 0, 0.6)
for i in range(30):
    place(sp, glock(rs.uniform(1500, 4000), 0.15) * 0.15, 0.2 + rs.uniform(0, 1.2), 0.25)
write("splash.wav", sp)
write("plop.wav", sfx_thud(0.4, 120))
write("ding.wav", glock(note(88), 1.2))
write("gulp.wav", sfx_gasp(0.6))
print("wrote", sorted(os.listdir(OUT)))
