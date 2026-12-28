"""Voiceover, music and SFX for "The sea just vanished" (PLAYBOOK v8, survival choice 4). -> public/tide/*.wav, src/tide/vo.json
Facts: near shore a tsunami still does 25-30 mph (Cal Poly Humboldt); the first wave is often not the biggest (NOAA).
Tilly Smith, 10, Mai Khao beach, Phuket, 26 Dec 2004: geography lesson two weeks before, about 100 people, nobody there killed (AP, UNDRR).
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM = "bm_george"

setup("tide", 2004, bpm=136)
LINES = [
    ("hook", "The sea just vanished. You've got minutes.", 0.1, 1.2),
    ("fish", "Free fish!", 0.2, 1.1, None, LEM),
    ("back", "Leave the fish. It's coming back.", 0.42, 1.2),
    ("fast", "Thirty miles an hour. You can't outrun that.", 0.18, 1.22),
    ("up", "So don't run away. Run up.", 0.9, 1.18),
    ("stay", "And stay up. The first wave often isn't the biggest.", 0.3, 1.22),
    ("real", "In 2004, a ten year old spotted it. She'd just done it in geography.", 0.14, 1.22, "In two thousand and four, a ten year old spotted it. She'd just done it in geography."),
    ("saved", "She saved about a hundred people.", 0.35, 1.16),
    ("lem", "I got one fish.", 0.8, 1.0, None, LEM),
]
vo, META, TOTAL = voice("tide", LINES, speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

place(music, braam(41.2, 1.8), 0, 0.9)
pad([64, 65, 71], 0, S("back"), 2600, 0.4)
chase(0.2, S("back"), 40, 0.7, half=True)
place(music, braam(36.7, 1.8), W("back", 3) - 0.05, 1.0)
chase(S("back") + 0.3, E("up") + 0.3, 40, 1.0)
place(music, sfx_riser(E("up") + 0.3 - S("fast"), 160, 2800), S("fast"), 0.5)
heart(S("stay"), S("real"), 100, 120, 0.7)
pad([52, 59, 64, 65], S("stay"), S("real"), 1300, 0.5)
pad([60, 64, 67, 72], S("real"), S("saved"), 1700, 0.5)
pad([65, 69, 72, 77], S("saved"), S("lem") - 0.1, 2200, 0.55)
arp(S("real"), S("lem") - 0.1, [[60, 64, 67, 72], [57, 60, 64, 69], [65, 69, 72, 77]], 0.17, 12, 0.18)
comedy(S("lem") - 0.05, DUR)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
d = 2.4
t = t_(d)
write("drain.wav", bp(noise(d), 200, 2600) * (1 - t / d) ** 1.2 + gurgle(d, 20) * 0.5)
write("roar.wav", rumble(5.0, 170) * 1.3 + bp(noise(5.0), 250, 2600) * 0.35 * (t_(5.0) / 5.0))
write("hit.wav", splash(2.6, 2.4) + sfx_boom(2.6) * 0.8)
write("flop.wav", bp(noise(0.16), 300, 2600) * np.exp(-t_(0.16) * 34) + sfx_thud(0.16, 160) * 0.5)
write("step.wav", sfx_step())
write("splash.wav", splash(1.2, 0.6))
write("whoosh.wav", sfx_whip(0.45))
write("slap.wav", bp(noise(0.2), 600, 5000) * np.exp(-t_(0.2) * 40) * 1.5 + sfx_thud(0.2, 140) * 0.7)
write("tick.wav", sfx_tick())
