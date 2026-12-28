"""Voiceover, music and SFX for "Gravity doubles every second" (PLAYBOOK v7: how long do YOU last?).

Run: python3 scripts/make_grav_audio.py -> public/grav/*.wav and src/grav/vo.json
Maths (clock starts at T0 = 1.0 s, g = 2^s):
  s3 = 8 g (fighter pilots work at the 9 g limit); s4 = 16 g (70 kg -> 1.1 t, a small car)
  s5.53 = 46.2 g (John Stapp's 1954 rocket sled, voluntary, brief); s7 = 128 g
  Air: scale height kT/mg = 8.5 km / g -> s10 = 8.3 m, s15 = 26 cm (ideal gas at constant temperature: a simple model)
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py"):
    exec(open(os.path.join(_d, f)).read())
setup("grav", 981, bpm=120)
LEM = "bm_george"
T0 = 1.0
LINES = [
    ("hook", "Gravity doubles every second. How long do you last?", 0.1, 1.26),
    ("pilot", "Three seconds. Fighter pilots black out.", 0.1, 1.26),
    ("stapp", "Forty six g. One man did that on purpose.", 0.1, 1.24),
    ("city", "Now the skyscrapers go.", 0.1, 1.2),
    ("sky", "At ten, the whole sky is lower than your house.", 0.1, 1.2),
    ("ankle", "Fifteen. It's up to your ankles.", 0.1, 1.14),
    ("off", "Then it stops.", 0.1, 1.1),
    ("thin", "Do I look thinner?", 0.5, 1.05, None, LEM),
]
vo, META, TOTAL = voice("grav", LINES, speed=1.2, lead=0.08,
                        starts={"pilot": T0 + 2.95, "stapp": T0 + 5.45, "city": T0 + 7.95, "sky": T0 + 9.75, "ankle": T0 + 14.6, "off": T0 + 17.0, "thin": T0 + 19.2})
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
print("grav total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
OFF = E("off") + 0.25
# everything sinks: each second the key drops a semitone
at, n = 0.0, 0
while at < OFF - 0.3:
    s = max(0, int(at - T0) + 1) if at >= T0 else 0
    root = 52 - s
    place(music, kick(), at, 0.85)
    place(music, bass(note(max(24, root - 12)), BEAT * 0.9), at, 0.7)
    place(music, hat(), at + BEAT / 2, 0.35)
    if n % 2:
        place(music, clap(), at, 0.4)
    at += BEAT
    n += 1
for s in range(int(OFF - T0)):
    pad([64 - s, 67 - s, 71 - s], T0 + s, min(T0 + s + 1, OFF - 0.3), 1500 - 50 * s, 0.35)
place(music, braam(49, 1.6), 0.0, 0.7)
place(music, braam(41.2, 2.0), S("sky") - 0.1, 0.7)
music[int((OFF - 0.28) * SR):] = 0
place(music, sfx_riser(0.5, 200, 2400), OFF, 0.5)
groove(OFF + 0.35, DUR - 0.05, [[60, 64, 67, 71], [57, 60, 64, 67]], gain=0.6, hats=True, kicks=True)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)

d = 0.5
write("thump.wav", sfx_thud(d, 52) * 1.2 + np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t_(d) * 5) + 28) / SR) * np.exp(-t_(d) * 7))
write("slam.wav", sfx_boom(2.0))
write("splat.wav", bp(noise(0.5), 200, 2400) * np.exp(-t_(0.5) * 14) + sfx_thud(0.5, 85))
write("crash.wav", crash(2.8) + sfx_boom(2.8) * 0.5)
write("groan.wav", lp(stretch(1.5, 80, 45), 600) + rumble(1.5, 140) * 0.6)
write("skyfall.wav", wind(2.2, 90, 900, True) + rumble(2.2, 110) * 0.5)
write("boing.wav", np.sin(2 * np.pi * np.cumsum(180 + 260 * t_(0.7) + 60 * np.sin(2 * np.pi * 13 * t_(0.7))) / SR) * np.exp(-t_(0.7) * 4))
write("whoosh.wav", sfx_whip(0.5))
write("tick.wav", sfx_tick())
print("OFF", round(OFF, 3))
