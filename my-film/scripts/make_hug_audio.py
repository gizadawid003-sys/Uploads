"""The Last Hug: a snowman, a hug, a scarf, a fire, and the thing he was pointing at. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "hug"
setup(NAME, 107, bpm=84)
LINES = [
    ("hook", "Every hug makes Pip's best friend smaller.", 0.1, 1.08),
    ("scarf", "So he wraps him up nice and warm. Worse.", 0.3, 1.14),
    ("fire", "So he sits him by the fire. Much worse.", 0.3, 1.14),
    ("wave", "His friend keeps waving. So Pip waves back.", 0.35, 1.08),
    ("plead", "Please don't go.", 0.5, 0.9, None, PIP),
    ("never", "But he was never waving.", 0.75, 1.0),
    ("point", "He was pointing.", 0.85, 0.98),
    ("go", "Go, go, go!", 0.45, 1.15, None, PIP),
    ("peas", "Now he lives next to the peas.", 1.35, 1.1),
    ("end", "And every day, he asks for a hug.", 0.25, 1.05),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=0.45), speed=1.1, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

SCARF, FIRE, WAVE, PLEAD, NEVER, POINT, GO, PEAS, END = (S(k) - 0.12 for k in ("scarf", "fire", "wave", "plead", "never", "point", "go", "peas", "end"))
SLAM = E("go") + 0.42


def box(a, b, seq, step=0.357, g=1.0, low=True):
    """music box over soft strings: small, sweet, and a bit fragile"""
    at, k = a, 0
    while at < b - 0.05:
        ch = seq[(k // 6) % len(seq)]
        place(music, glock(note(ch[(0, 2, 1, 3, 2, 1)[k % 6]] + 24), 1.1), at, 0.24 * g)
        if k % 6 == 0:
            d = min(step * 6, b - at)
            place(music, strings([note(n) for n in ch[:3]], d + 0.7, 1100), max(0, at - 0.08), 0.42 * g)
            if low:
                place(music, bass(note(ch[0] - 12), step * 5), at, 0.4 * g)
        at += step
        k += 1


SAD = [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 67)]
LOW = [(57, 60, 64, 69), (53, 57, 60, 65), (50, 53, 57, 62), (52, 56, 59, 64)]
box(0, FIRE, SAD, g=1.05)
box(FIRE, PLEAD, LOW, g=1.0)
pad([45, 52, 57, 60], PLEAD, NEVER + 0.2, 700, 0.7)
heart(PLEAD + 0.1, NEVER, 54, 48, 0.55)
place(music, sfx_riser(POINT - NEVER, 220, 1500), NEVER, 0.4)
pad([53, 57, 60], NEVER, POINT, 900, 0.5)
place(music, braam(65.4, 1.5), W("point", 2) - 0.05, 0.55)
place(music, strings([note(n) for n in (60, 64, 67, 72)], GO - POINT + 0.6, 2400), W("point", 2) - 0.1, 0.8)
chase(GO, SLAM, 48, 0.95)
box(SLAM + 0.75, DUR, [(60, 64, 67, 72), (65, 69, 72, 77), (67, 71, 74, 79), (60, 64, 67, 72)], step=0.268, g=1.1)
duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.05)
sq = lambda d, f: bp(noise(d), 700, 3800) * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(f + 40 * t_(d)) / SR)) * np.sin(np.pi * t_(d) / d) ** 1.4
write("squish.wav", sq(0.42, 26) + np.sin(2 * np.pi * np.cumsum(190 - 160 * t_(0.42)) / SR) * np.sin(np.pi * t_(0.42) / 0.42) * 0.35)
write("drip.wav", np.sin(2 * np.pi * np.cumsum(700 + 2600 * t_(0.12)) / SR) * np.exp(-t_(0.12) * 38))
write("melt.wav", gurgle(1.1, 20) * np.sin(np.pi * t_(1.1) / 1.1))
write("cloth.wav", bp(noise(0.38), 500, 3000) * np.sin(np.pi * t_(0.38) / 0.38) ** 2 * 0.8)
write("fire.wav", fire(4.2, 0.35))
write("wag.wav", bp(noise(0.16), 900, 3600) * np.sin(np.pi * t_(0.16) / 0.16) ** 2 * 0.5)
write("click.wav", bp(noise(0.05), 1500, 8000) * np.exp(-t_(0.05) * 90) + tock(1500, 0.05) * 0.4)
write("ding.wav", ding(1046, 1.4) + ding(1568, 1.4) * 0.7)
write("whoosh.wav", sfx_whip(0.45))
write("step.wav", sfx_step())
write("open.wav", bp(noise(0.3), 200, 1800) * np.exp(-t_(0.3) * 14) + sfx_thud(0.3, 95) * 0.7)
write("slam.wav", sfx_thud(0.5, 62) * 1.4 + bp(noise(0.5), 300, 2600) * np.exp(-t_(0.5) * 18))
write("hum.wav", (np.sin(2 * np.pi * 100 * t_(2.6)) * 0.5 + np.sin(2 * np.pi * 200 * t_(2.6)) * 0.2 + lp(noise(2.6), 500) * 0.35) * np.minimum(1, t_(2.6) / 0.2) * np.minimum(1, (2.6 - t_(2.6)) / 0.4))
write("pop.wav", pop(420, 1500, 0.16))
write("sniff.wav", bp(noise(0.28), 1200, 5200) * np.sin(np.pi * t_(0.28) / 0.28) ** 1.5 * 0.7)
write("aww.wav", say("Aww", PIP, 0.9))
