"""The Rope: it goes all the way round a tiny planet and is tied to the one pulling it. Story, no facts.
Geometry holds: a taut loop round a ball, one end in the hands, one at the waist. Haul the hand end in and the waist end is pulled back by the same amount."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "rope"
setup(NAME, 109, bpm=132)
LINES = [
    ("hook", "Every time Pip pulls this rope, it pulls back.", 0.1, 1.12),
    ("hard", "So he pulls harder.", 0.62, 1.12),
    ("car", "So he gets a car.", 1.5, 1.12),
    ("who", "Right. Who is doing this?", 2.2, 1.1, None, PIP),
    ("follow", "So he follows the rope. Past the car. Past the cactus.", 0.3, 1.16),
    ("wait", "Wait. That's my car.", 0.66, 1.05, None, PIP),
    ("round", "It goes all the way round the planet.", 0.4, 1.08),
    ("tied", "And it's tied to him.", 0.3, 1.0),
    ("let", "So Pip lets go. He's free.", 0.85, 1.1),
    ("ooh", "Ooh! A rope!", 0.6, 1.05, None, PIP),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=0.55), speed=1.1, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

Y1, HARD, Y2, CAR, WHO, FOLLOW, WAIT, ROUND, TIED, LET, OOH = W("hook", 7) + 0.06, S("hard") - 0.12, E("hard") + 0.14, S("car") - 0.14, S("who") - 0.16, S("follow") - 0.12, S("wait") - 0.12, S("round") - 0.14, W("tied", 2), S("let") - 0.14, S("ooh") - 0.12
GOCAR = E("car") - 0.05
Y3 = GOCAR + 0.72
comedy(0, HARD, g=1.15)
sneak(HARD, Y2, 1.1)
place(music, sfx_riser(Y2 - HARD, 180, 1500), HARD, 0.35)
comedy(Y2 + 0.4, CAR, g=0.9)
chase(CAR, Y3, 45, 1.0)
sneak(Y3 + 0.5, FOLLOW, 1.1)
chase(FOLLOW, WAIT, 43, 0.9)
mystery(WAIT, ROUND, step=0.227, g=1.2)
place(music, sfx_riser(TIED - ROUND, 160, 1700), ROUND, 0.5)
pad([45, 52, 57, 64], ROUND, TIED + 0.3, 1500, 0.8)
place(music, braam(55, 1.6), TIED, 1.0)
mystery(TIED + 0.7, LET, step=0.227, g=0.9)
comedy(LET, OOH, g=1.0)
sneak(OOH, DUR, 1.2)
duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.03)


def strain(dur=0.8, f0=150, f1=300):
    return creak(dur, f0, f1) + stretch(dur, f0 * 0.7, f1 * 0.8) * 0.35


def yoink(dur=0.5):
    t = t_(dur)
    f = 230 + 900 * (t / dur) ** 0.6 + 40 * np.sin(2 * np.pi * 17 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * 0.8 + sfx_whip(dur)


write("strain.wav", strain())
write("strain2.wav", strain(1.1, 140, 420))
write("yoink.wav", yoink())
write("thud.wav", sfx_thud(0.45, 68) * 1.3 + bp(noise(0.45), 200, 1600) * np.exp(-t_(0.45) * 16) * 0.6)
write("slide.wav", bp(noise(0.7), 300, 2200) * np.exp(-t_(0.7) * 4) * np.minimum(1, t_(0.7) / 0.04))
write("cactus.wav", bp(noise(0.4), 900, 6000) * np.exp(-t_(0.4) * 18) + sfx_thud(0.4, 130) * 0.8)
eng = lambda d, a, b: np.tanh(3 * np.sin(2 * np.pi * np.cumsum(np.linspace(a, b, int(d * SR))) / SR)) * 0.5 + lp(noise(d), 700) * 0.4
write("engine.wav", lp(eng(0.8, 55, 190), 1500) * np.minimum(1, t_(0.8) / 0.05) * np.minimum(1, (0.8 - t_(0.8)) / 0.08))
write("idle.wav", lp(eng(1.1, 42, 44), 700) * np.minimum(1, (1.1 - t_(1.1)) / 0.3))
hn = t_(0.5)
write("honk.wav", lp(np.sign(np.sin(2 * np.pi * 392 * hn)) + np.sign(np.sin(2 * np.pi * 494 * hn)), 2600) * (np.sin(np.pi * np.clip(hn / 0.13, 0, 1)) + np.sin(np.pi * np.clip((hn - 0.18) / 0.28, 0, 1))) * 0.3)
write("step.wav", sfx_step())
write("whoosh.wav", sfx_whip(0.45))
write("skid.wav", bp(np.sin(2 * np.pi * np.cumsum(900 - 500 * t_(0.35)) / SR) + noise(0.35) * 0.6, 500, 3500) * np.exp(-t_(0.35) * 6))
sw = t_(1.0)
write("run.wav", sum(np.pad(glock(note(72 + n), 0.35), (int(i * 0.075 * SR), 0))[: int(1.3 * SR)] if len(np.pad(glock(note(72 + n), 0.35), (int(i * 0.075 * SR), 0))) >= int(1.3 * SR) else np.pad(np.pad(glock(note(72 + n), 0.35), (int(i * 0.075 * SR), 0)), (0, int(1.3 * SR) - len(np.pad(glock(note(72 + n), 0.35), (int(i * 0.075 * SR), 0))))) for i, n in enumerate((0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26))))
write("ding.wav", ding(1568, 0.9))
write("pop.wav", pop(420, 1500, 0.16))
write("drop.wav", sfx_thud(0.25, 140) + bp(noise(0.25), 400, 2400) * np.exp(-t_(0.25) * 24) * 0.6)
write("yay.wav", say("Wahoo!", PIP, 1.1))
write("aah.wav", say("Aaah!", PIP, 1.2))
