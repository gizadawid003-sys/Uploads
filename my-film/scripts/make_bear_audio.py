"""Voiceover, music and SFX for "A bear's charging at you" (PLAYBOOK v8, survival choice 2). -> public/bear/*.wav, src/bear/vo.json
Speeds: grizzly up to 35 mph vs 27.8 mph for the fastest human (Washington State University). Advice and hump: US National Park Service.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM = "bm_george"

setup("bear", 1872, bpm=144)
LINES = [
    ("hook", "A bear's charging at you. Do you run?", 0.1, 1.22),
    ("run", "Run!", 0.3, 1.1, None, LEM),
    ("speed", "Never. It does thirty five miles an hour. Usain Bolt did twenty seven.", 0.16, 1.24),
    ("rule", "If a black bear gets you, fight back. If it's a grizzly, play dead.", 0.18, 1.2),
    ("trick", "But black bears can be brown. So check for the hump.", 0.26, 1.22),
    ("hump", "Hump. Play dead.", 0.32, 1.05),
    ("front", "On your front. Not one sound.", 1.1, 1.12),
    ("one", "Just one problem.", 0.3, 1.1),
    ("fruit", "Bears love fruit.", 0.62, 1.05),
    ("lem", "Run?", 0.35, 1.0, None, LEM),
]
vo, META, TOTAL = voice("bear", LINES, speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

chase(0, S("rule") - 0.05, 40)
place(music, braam(41.2, 1.7), 0, 0.9)
pad([64, 65, 71], 0, S("speed"), 2600, 0.4)
chase(S("rule"), S("hump") - 0.1, 43, 0.8)
pad([55, 62, 67, 70], S("rule"), S("hump"), 1800, 0.4)
place(music, braam(36.7, 1.6), S("hump") - 0.05, 0.9)
heart(S("hump") + 0.3, S("one") + 0.2, 70, 128, 1.0)
pad([52, 53, 59], S("front"), S("fruit"), 900, 0.45)
place(music, sfx_stinger(), S("fruit") + 0.1, 0.9)
place(music, braam(41.2, 1.2), S("lem") - 0.05, 0.9)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.02)
write("roar.wav", growl(1.5, 70, 0.7))
write("growl.wav", growl(1.3, 52, 0.1))
g = np.zeros(int(3.0 * SR))
for i in range(12):
    for j, o in enumerate((0, 0.06, 0.13)):
        at = i * 0.25 + o
        if at < 2.8:
            x = sfx_thud(0.16, 70 - 8 * j)
            n0 = int(at * SR)
            g[n0:n0 + len(x)] += x[: len(g) - n0]
write("gallop.wav", g)
d = 0.5
t = t_(d)
sn = bp(noise(d), 500, 2600) * (np.sin(2 * np.pi * 4 * t) > 0) * np.abs(np.sin(2 * np.pi * 4 * t)) ** 0.6
write("sniff.wav", sn)
write("lick.wav", bp(noise(0.6), 300, 1800) * np.sin(np.pi * t_(0.6) / 0.6) ** 2 + 0.3 * stretch(0.6, 200, 330))
write("skid.wav", bp(noise(0.7), 300, 3000) * np.exp(-t_(0.7) * 5))
write("thud.wav", sfx_thud(0.45, 75))
write("whoosh.wav", sfx_whip(0.45))
write("tick.wav", sfx_tick())
write("ping.wav", glock(note(88), 0.8))
