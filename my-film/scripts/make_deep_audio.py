"""This lift only goes down. Hampstead 58.5 m (TfL); Mponeng about 4 km, rock 66 C; Kola 12,262 m, about 180 C, 23 cm wide; 12.262 / 6371 = 0.19 percent."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM, PIP = "bm_george", "am_puck"

NAME = "deep"
setup(NAME, 102, bpm=128)
LINES = [
    ("hook", "This lift only goes down. And Lemon keeps pressing the button.", 0.1, 1.2),
    ("tube", "Fifty eight metres. London's deepest tube station.", 0.4, 1.2),
    ("again", "Again!", 0.15, 1.1, None, LEM),
    ("mine", "Four kilometres. The deepest mine on Earth. The rock here is sixty six degrees.", 0.4, 1.22),
    ("again2", "Again!", 0.15, 1.1, None, LEM),
    ("hole", "Twelve kilometres. The deepest hole we've ever dug.", 0.4, 1.22),
    ("wide", "It's a hundred and eighty degrees, and as wide as a dinner plate.", 0.18, 1.22),
    ("pct", "And you're nought point two percent of the way down.", 0.35, 1.18),
    ("dont", "Lemon. Don't.", 0.3, 1.0, None, PIP),
    ("up", "Going up?", 1.75, 0.95, None, "bm_fable"),
]
vo, META, TOTAL = voice(NAME, before(LINES), speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

TUBE, A1, FALL1, MINE, A2, FALL2, HOLE, PCT, DONT, HELL = S("tube") - 0.3, S("again") - 0.1, E("again") + 0.02, S("mine") - 0.1, S("again2") - 0.08, E("again2") + 0.02, S("hole") - 0.12, S("pct") - 0.12, S("dont") - 0.14, S("up") - 0.42
PUSH = E("dont") + 0.28
chase(0, TUBE, 40, 0.95)
place(music, braam(41.2, 1.6), 0, 0.8)
comedy(TUBE, A1)
chase(A1, MINE, 41, 0.9)
sneak(MINE, A2, 1.1)
chase(A2, HOLE + 0.9, 43, 1.0)
pad([43, 50, 55], HOLE, PCT, 900, 0.5)
chase(HOLE + 0.9, PCT, 45, 0.8, half=True)
pad([50, 57, 62, 69], PCT, DONT, 2200, 0.6)
heart(DONT, PUSH, 80, 120, 0.9)
chase(PUSH, HELL, 46, 1.1)
place(music, sfx_riser(HELL - PUSH, 150, 3600), PUSH, 0.7)
comedy(HELL + 0.15, DUR)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
write("button.wav", sfx_thud(0.2, 130) + bp(noise(0.2), 1200, 6000) * np.exp(-t_(0.2) * 60) * 0.8 + ding(660, 0.2) * 0.4)
write("fall.wav", wind(1.8, 150, 1500, True) * 0.9 + rumble(1.8) * 0.5)
write("stop.wav", sfx_thud(0.6, 58) * 1.4 + bp(noise(0.6), 400, 3000) * np.exp(-t_(0.6) * 16) + creak(0.6, 260, 120) * 0.6)
write("ding.wav", ding(1175, 1.0))
write("train.wav", lp(noise(2.6), 500) * np.exp(-t_(2.6) * 1.0) * np.minimum(1, t_(2.6) / 0.1) + np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t_(2.6) * 0.9) + 200) / SR) * np.exp(-t_(2.6) * 1.5) * 0.12)
write("pick.wav", sum(np.sin(2 * np.pi * f * t_(0.5)) * np.exp(-t_(0.5) * k) for f, k in ((1870, 14), (3110, 18), (4720, 24))) * 0.4 + sfx_thud(0.5, 140) * 0.6)
write("sizzle.wav", hp(noise(1.6), 2600) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t_(1.6)) * np.sin(2 * np.pi * 5 * t_(1.6))) * np.minimum(1, t_(1.6) / 0.06) * np.minimum(1, (1.6 - t_(1.6)) / 0.6))
write("squeeze.wav", stretch(1.1, 120, 460) + creak(1.1, 150, 520) * 0.5)
write("plate.wav", sum(np.sin(2 * np.pi * f * t_(0.8)) * np.exp(-t_(0.8) * k) for f, k in ((1420, 9), (2690, 12), (4130, 18))) * 0.4 + sfx_thud(0.8, 110) * 0.8)
write("zoom.wav", wind(1.6, 120, 900, False) * np.exp(-t_(1.6) * 1.4))
write("boom.wav", sfx_boom(1.8))
write("fire.wav", fire(2.4))
write("whoosh.wav", sfx_whip(0.45))
