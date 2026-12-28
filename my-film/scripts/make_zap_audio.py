"""Voiceover, music and SFX for "Your hair just stood up" (PLAYBOOK v8, survival choice 3). -> public/zap/*.wav, src/zap/vo.json
Facts: hair on end = strike imminent, never lie flat, get in a hard-topped vehicle, ~5x the Sun's surface (US National Weather Service, NPS).
Roy Sullivan, park ranger, hit seven times 1942-77 (Guinness World Records).
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM = "bm_george"

setup("zap", 1977, bpm=134)
LINES = [
    ("hook", "Your hair just stood up. Lightning's picked you.", 0.12, 1.2),
    ("lie", "Everybody lie down!", 0.62, 1.1, None, LEM),
    ("ground", "Worst move. It runs along the ground, straight through you.", 0.2, 1.22),
    ("tree", "Under a tree?", 0.62, 1.15, None, LEM),
    ("jump", "Even worse. It jumps from the tree to you.", 0.16, 1.22),
    ("hot", "And it's five times hotter than the surface of the Sun.", 0.2, 1.24),
    ("car", "Get in a car. Roof on, windows up.", 0.75, 1.2),
    ("metal", "The metal carries it around you.", 0.3, 1.2),
    ("real", "One park ranger got hit seven times, and lived.", 0.34, 1.2),
    ("lem", "Amateur.", 0.8, 0.95, None, LEM),
]
vo, META, TOTAL = voice("zap", LINES, speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

chase(0, S("hot"), 38)
place(music, braam(36.7, 1.7), 0, 0.9)
pad([62, 63, 69], 0, S("ground"), 2600, 0.4)
pad([57, 60, 64, 68], S("ground"), S("car"), 1700, 0.35)
place(music, sfx_riser(E("car") + 0.2 - S("hot"), 180, 3000), S("hot"), 0.45)
chase(S("hot"), E("car") + 0.1, 41, 0.9)
pad([60, 67, 72, 76], S("metal") - 0.2, S("lem") - 0.2, 2000, 0.5)
chase(S("metal"), E("real"), 36, 0.6, half=True)
comedy(E("real") + 0.1, DUR)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
for i in range(3):
    write(f"zap{i}.wav", zap(1.7 - 0.2 * i))
d = 1.4
t = t_(d)
write("charge.wav", (hp(noise(d), 3500) * 0.35 + np.tanh(3 * np.sin(2 * np.pi * np.cumsum(120 + 500 * (t / d) ** 2) / SR)) * 0.3) * (t / d) ** 1.3 * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t)))
write("rumble.wav", rumble(3.5, 130))
write("fizz.wav", hp(noise(1.2), 2500) * np.exp(-t_(1.2) * 3) * (0.5 + 0.5 * np.sin(2 * np.pi * 21 * t_(1.2))))
write("door.wav", sfx_thud(0.35, 95) + bp(noise(0.35), 300, 2000) * np.exp(-t_(0.35) * 25) * 0.6)
write("ding.wav", glock(note(86), 0.7))
write("rain.wav", hp(noise(4.0), 1800) * 0.3 + bp(noise(4.0), 300, 1200) * 0.12)
write("puff.wav", bp(noise(0.5), 300, 1600) * np.exp(-t_(0.5) * 7))
write("whoosh.wav", sfx_whip(0.45))
write("tick.wav", sfx_tick())
