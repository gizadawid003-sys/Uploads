"""Voiceover, music and SFX for "Your lift just snapped" (PLAYBOOK v7: a choice under threat).

Run: python3 scripts/make_lift_audio.py -> public/lift/*.wav and src/lift/vo.json
Maths: 3 s of free fall = 9.81*3 = 29.4 m/s = 66 mph (44 m, ~14 floors). A good standing jump leaves at ~2.7 m/s = 6 mph.
Real story: Betty Lou Oliver, Empire State Building, 28 July 1945: 75 storeys, survived (Guinness World Records).
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py"):
    exec(open(os.path.join(_d, f)).read())
setup("lift", 1945, bpm=132)
LEM = "bm_george"
LINES = [
    ("hook", "Your lift just snapped. Do you jump?", 0.12, 1.2),
    ("jump", "Jump!", 0.18, 1.1, None, LEM),
    ("fast", "You're falling at sixty six miles an hour.", 0.12, 1.24),
    ("six", "Your best jump takes off six.", 0.28, 1.2),
    ("flat", "So lie flat on your back. It spreads the hit.", 0.2, 1.22),
    ("pray", "Or hope these still work.", 0.95, 1.18),
    ("brakes", "Brakes. Every lift has them.", 0.3, 1.18),
    ("real", "In 1945, one still fell seventy five floors. She lived.", 0.35, 1.2, "In nineteen forty five, one still fell seventy five floors. She lived."),
    ("stairs", "I'll take the stairs.", 0.55, 1.05, None, LEM),
]
vo, META, TOTAL = voice("lift", LINES, speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
print("lift total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
BITE = E("pray") + 0.1
STOP = BITE + 0.8
at, n = 0.0, 0
while at < BITE:
    root = 40 + (n // 16)
    place(music, kick(), at, 0.75)
    place(music, bass(note(root - 12), BEAT * 0.45), at, 0.7)
    place(music, bass(note(root - 12 + (1 if n % 8 > 5 else 0)), BEAT * 0.45), at + BEAT / 2, 0.55)
    place(music, hat(), at + BEAT / 2, 0.4)
    if n % 2:
        place(music, clap(), at, 0.4)
    at += BEAT
    n += 1
pad([64, 65, 71], 0.0, S("fast"), 2600, 0.4)
place(music, braam(41.2, 1.6), 0.0, 0.8)
pad([52, 59, 64, 67], S("flat"), BITE, 1600, 0.4)
place(music, sfx_riser(BITE - S("flat"), 200, 2600), S("flat"), 0.45)
music[int(BITE * SR):] = 0
# relief: lift muzak
seq = [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]]
at, k = STOP + 0.15, 0
while at < DUR - 0.2:
    ch = seq[k % 4]
    place(music, ep([note(m) for m in ch], BEAT * 2.4), at, 0.55)
    place(music, bass(note(ch[0] - 24), BEAT * 0.9), at, 0.5)
    place(music, marimba(note(ch[2] + 12), 0.4), at + BEAT, 0.3)
    place(music, marimba(note(ch[3] + 12), 0.4), at + BEAT * 1.5, 0.3)
    at += BEAT * 2
    k += 1
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)

d = 0.9
t = t_(d)
write("snap.wav", bp(noise(d), 800, 9000) * np.exp(-t * 28) * 1.6 + sum(np.sin(2 * np.pi * f * t * (1 + 0.02 * np.sin(40 * t))) * np.exp(-t * 7) for f in (311, 733, 1187)) * 0.35 + sfx_thud(d, 80) * 0.8)
write("fall.wav", wind(4.0, 120, 1500, False) * np.minimum(1, t_(4.0) / 0.3) + rumble(4.0, 100) * 0.4)
d = 1.0
t = t_(d)
f = 1700 - 700 * t / d
sc = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR + 2 * np.sin(2 * np.pi * 311 * t)))
write("screech.wav", (hp(sc, 700) * 0.4 + bp(noise(d), 1800, 8000) * 0.7) * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.12))
write("clunk.wav", sfx_thud(0.7, 65) + bp(noise(0.7), 300, 2500) * np.exp(-t_(0.7) * 22))
write("bonk.wav", np.sin(2 * np.pi * np.cumsum(320 * np.exp(-t_(0.3) * 6) + 90) / SR) * np.exp(-t_(0.3) * 12) + sfx_thud(0.3, 120) * 0.4)
write("splat.wav", bp(noise(0.5), 200, 2400) * np.exp(-t_(0.5) * 14) + sfx_thud(0.5, 85))
write("ding.wav", glock(note(84), 1.3) + np.pad(glock(note(79), 0.95), (int(0.35 * SR), int(1.3 * SR) - int(0.35 * SR) - int(0.95 * SR))))
write("door.wav", wind(0.8, 200, 1200, False) * np.sin(np.pi * t_(0.8) / 0.8) + np.pad(sfx_thud(0.2, 90), (int(0.6 * SR), int(0.8 * SR) - int(0.6 * SR) - int(0.2 * SR))) * 0.5)
write("whoosh.wav", sfx_whip(0.45))
write("tick.wav", sfx_tick())
print("BITE", round(BITE, 3))
