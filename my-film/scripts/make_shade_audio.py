"""Your shadow just moved without you. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM, PIP = "bm_george", "am_puck"

NAME = "shade"
setup(NAME, 103, bpm=112)
LINES = [
    ("hook", "Your shadow just moved without you.", 0.1, 1.12),
    ("up", "Then it stands up.", 0.7, 1.12),
    ("life", "It takes your chair. It tells your jokes.", 0.5, 1.18),
    ("lem", "You're so much funnier today!", 0.2, 1.1, None, LEM),
    ("worse", "And nobody notices.", 0.35, 1.1),
    ("idea", "But a shadow needs light. So you switch it off.", 0.35, 1.18),
    ("dark", "Bad idea. In the dark, it's all shadow.", 0.95, 1.08),
    ("now", "And in the morning, you do what it does.", 1.35, 1.1),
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

UP, LIFE, WORSE, IDEA, CLICK, DARK, MORN = S("up") - 0.12, S("life") - 0.12, S("worse") - 0.14, S("idea") - 0.14, E("idea") + 0.22, S("dark"), S("now") - 0.36
mystery(0, UP, step=0.268, g=1.2)
place(music, sfx_riser(UP + 0.5, 200, 1400), 0, 0.3)
place(music, braam(49, 1.5), UP + 0.25, 0.7)
sneak(LIFE, WORSE, 1.0)
mystery(WORSE, IDEA, step=0.268, g=1.1)
pad([53, 57, 60], WORSE, IDEA, 1000, 0.4)
sneak(IDEA, CLICK, 1.0)
heart(CLICK + 0.3, MORN, 70, 150, 1.0)
pad([38, 44, 50], CLICK + 0.2, MORN, 600, 0.7)
place(music, sfx_riser(1.6, 160, 2600), DARK + 0.4, 0.45)
mystery(MORN, DUR, step=0.268, g=1.2)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
write("swish.wav", bp(noise(0.2), 500, 2600) * np.sin(np.pi * t_(0.2) / 0.2) ** 2 * 0.7)
write("eyes.wav", pop(700, 1500, 0.12) + ding(2100, 0.12) * 0.3)
write("peel.wav", hp(noise(0.75), 900) * (0.45 + 0.55 * np.sin(2 * np.pi * np.cumsum(30 + 60 * t_(0.75)) / SR)) * np.sin(np.pi * t_(0.75) / 0.75) + np.sin(2 * np.pi * np.cumsum(70 + 110 * t_(0.75)) / SR) * np.sin(np.pi * t_(0.75) / 0.75) * 0.5)
write("step.wav", sfx_step())
write("thud.wav", sfx_thud(0.35, 80))
ha = lambda f: bp(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f * (1 - 0.25 * t_(0.11) / 0.11)) / SR)) + noise(0.11) * 0.25, 300, 2800) * np.sin(np.pi * t_(0.11) / 0.11)
write("laugh.wav", sum(np.pad(ha(np.full(int(0.11 * SR), f)), (int((i * 0.15 + o) * SR), int((1.2 - i * 0.15 - o) * SR)))[: int(1.2 * SR)] for f, o in ((290, 0), (380, 0.05), (210, 0.09)) for i in range(6)) * 0.4)
write("drain.wav", np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t_(1.1) * 1.5) + 12 * np.sin(2 * np.pi * 6 * t_(1.1))) / SR) * np.sin(np.pi * t_(1.1) / 1.1) * 0.6)
write("click.wav", bp(noise(0.09), 900, 7000) * np.exp(-t_(0.09) * 60) + sfx_thud(0.09, 160) * 0.6)
write("down.wav", np.sin(2 * np.pi * np.cumsum(180 * np.exp(-t_(0.8) * 3)) / SR) * np.exp(-t_(0.8) * 3))
write("boom.wav", sfx_boom(1.8))
write("breath.wav", bp(noise(1.6), 250, 1100) * np.sin(np.pi * t_(1.6) / 1.6) ** 2)
write("bird.wav", sum(np.pad(np.sin(2 * np.pi * np.cumsum(2600 + 900 * np.sin(2 * np.pi * 14 * t_(0.12))) / SR) * np.sin(np.pi * t_(0.12) / 0.12), (int(o * SR), int((0.9 - o) * SR)))[: int(0.95 * SR)] for o in (0, 0.16, 0.5, 0.64)) * 0.4)
write("whoosh.wav", sfx_whip(0.45))
