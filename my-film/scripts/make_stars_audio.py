"""Every star is switched off. Nobody notices for four years, because the light is old: Alpha Centauri 4.4 light years, Sirius 8.6, Deneb about 2,600."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP, NAN = "am_puck", "bf_emma"
NAME = "stars"
setup(NAME, 200, bpm=120)
LINES = [
    ("hook", "I just switched off every star.", 0.04, 1.12, None, PIP),
    ("noth", "Nothing happened.", 0.04, 1.0, None, PIP),
    ("old", "Because that light left years ago.", 0.04, 1.1, None, PIP),
    ("way", "The last of it is still on its way.", 0.04, 1.1, None, PIP),
    ("four", "Four years later...", 0.04, 1.0, None, PIP),
    ("who", "Who did that?", 0.04, 0.98, None, NAN),
    ("clive", "It was the penguin.", 0.04, 1.0, None, PIP),
    ("back", "Fine. Back on.", 0.04, 1.05, None, PIP),
    ("wait", "Give it four years.", 0.04, 1.0, None, PIP),
    ("worked", "It worked!", 0.04, 1.0, None, PIP),
]
END = 22.6
START = {'hook': 0.05, 'noth': 2.55, 'old': 4.3, 'way': 6.3, 'four': 8.5, 'who': 12.35, 'clive': 13.6, 'back': 15.35, 'wait': 17.0, 'worked': 20.75}
vo, META, TOTAL = voice(NAME, LINES, speed=1.1, lead=0.05, starts=START)
_f = os.path.join(_d, "..", "src", NAME, "vo.json")
_j = json.load(open(_f))
_j["dur"] = END
json.dump(_j, open(_f, "w"), indent=1)
L = {m["id"]: m for m in META}
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ================================================================ music: a music box waltz that gets switched off, note by note. Every star has its own bell
exec(open(os.path.join(_d, "v14kit.py")).read())
music = np.zeros(int((END + 3) * SR))
CLUNK, NOTH, YANK, OLD, WAY, FOUR, POP1, SKY, BLACK, CLIVE, SWING, BACK, CLUNK2, WAIT, LAPSE, PING, FULL, JUMP, GRAB = 0.42, 2.3, 3.42, 4.18, 6.1, 8.4, 9.62, 10.2, 12.0, 13.5, 13.95, 15.25, 15.95, 16.95, 18.15, 19.45, 20.7, 21.0, 21.62
OFF = [POP1] + [SKY + 0.1 + (BLACK - SKY - 0.35) * (1 - (1 - i / 29) ** 1.6) for i in range(1, 30)]
ON = [PING] + [PING + 0.45 + 0.85 * i / 29 for i in range(1, 30)]
PENTA = [0, 2, 4, 7, 9]
deg = lambda k: 60 + 12 * (k // 5) + PENTA[k % 5]


def oom(a, b, ch, u, g=1.0):
    """bass, chord, chord"""
    k = 0
    while a + k * u < b - 0.04:
        r_, c_ = ch[(k // 3) % len(ch)]
        at = a + k * u
        if k % 3 == 0:
            pl(pizz(note(r_), 0.35), at, 0.62 * g)
        else:
            for j, q in enumerate(c_):
                pl(uke(note(q), 0.16), at + 0.005 * j, 0.20 * g)
        k += 1


W = [(48, (64, 67, 72)), (45, (64, 69, 72)), (53, (65, 69, 72)), (43, (65, 67, 71))]
# the joyful end runs into the first second
oom(0.0, 2.2, W, 0.20, 1.0)
for i, n in enumerate([84, 83, 84, 79, 76, 79, 84, 88, 86, 84]):
    pl(celesta(note(n), 0.35), 0.0 + 0.20 * i, 0.30)
    pl(ding(note(n), 0.4), 0.0 + 0.20 * i, 0.10)
for n in (60, 64, 67, 72):
    pl(brass(note(n), 0.6), 1.42, 0.30)
# nothing. then up the cord and into a commuters' march
n0 = int(0.95 * SR)
pl(airy([60, 67, 72], 1.0, 5000, 0.2)[:n0] * np.linspace(0.05, 1, n0) ** 2, OLD - 0.15, 0.5)
u = 0.155
k = 0
MAR = [72, 76, 79, 76, 81, 79, 76, 72, 74, 77, 81, 77, 79, 76, 74, 71]
while 4.62 + k * u < FOUR - 0.05:
    at = 4.62 + k * u
    pl(pizz(note((48, 55, 48, 55, 53, 57, 55, 50)[k % 8]), 0.2), at, 0.55)
    if k % 2 == 0:
        pl(marimba(note(MAR[(k // 2) % 16]), 0.22), at, 0.42)
        pl(fife(note(MAR[(k // 2) % 16] + 12), 0.13), at, 0.15)
    else:
        pl(tock(1300, 0.04), at, 0.14)
    k += 1
pl(held([48, 60, 67], 3.6, 1800, 0.3, 0.4), 4.7, 0.22)
# seasons swirl
for i in range(16):
    pl(celesta(note(deg(5 + (i * 3) % 11)), 0.25), FOUR + 0.055 * i, 0.20)
# the stars go: each on its own bell, down the scale
for i, a in enumerate(OFF):
    n = 91 if i == 0 else deg(21 - (i * 21) // 30)
    pl(ding(note(n), 0.7), a, 0.55 if i == 0 else 0.30)
    pl(marimba(note(n - 12), 0.3), a, 0.40)
n0 = int(1.75 * SR)
pl(strings([note(45), note(51), note(57), note(60)], 1.8, 1900)[:n0] * np.linspace(0.05, 1, n0) ** 1.6, SKY, 0.62)
pl(timp(50, 1.2), BLACK, 0.7)
for i in range(6):
    pl(pizz(note((45, 46, 45, 44, 45, 46)[i]), 0.18), BLACK + 0.95 + 0.09 * i, 0.32)
pl(tuba(note(38), 0.35), SWING + 0.02, 0.8)
pl(tuba(note(33), 0.55), SWING + 0.42, 0.8)
for i, n in enumerate((57, 56, 55, 54)):
    pl(bassoon(note(n - 4), 0.2), 14.55 + 0.16 * i, 0.42)
n0 = int(0.62 * SR)
pl(strings([note(48), note(55), note(64)], 0.7, 2200)[:n0] * np.linspace(0.05, 1, n0) ** 1.5, CLUNK2 - 0.64, 0.6)
for i, n in enumerate((55, 54, 53, 50)):
    pl(brass(note(n), 0.2 if i < 3 else 0.6), 17.82 + 0.13 * i, 0.34)
k = 0
while LAPSE + 0.108 * k < PING - 0.06:
    pl(tock(1900 if k % 2 else 1450, 0.05), LAPSE + 0.108 * k, 0.32)
    if k % 2 == 0:
        pl(pizz(note((48, 52, 55, 59, 60, 64)[(k // 2) % 6]), 0.2), LAPSE + 0.108 * k, 0.42)
    k += 1
for i, a in enumerate(ON):
    n = 91 if i == 0 else deg(1 + (i * 21) // 30)
    pl(ding(note(n), 0.8), a, 0.62 if i == 0 else 0.26)
    pl(celesta(note(n), 0.4), a, 0.24)
n0 = int(0.95 * SR)
pl(strings([note(48), note(55), note(64), note(67), note(72)], 1.0, 3200)[:n0] * np.linspace(0.05, 1, n0) ** 1.5, FULL - 0.94, 0.8)
for n in (48, 60, 64, 67, 72, 76):
    pl(brass(note(n), 0.7), FULL, 0.30)
pl(timp(60, 0.9), FULL, 0.8)
oom(FULL, END, W, 0.20, 1.0)
for i, n in enumerate([84, 88, 91, 88, 84, 86, 88, 91, 93]):
    pl(celesta(note(n), 0.35), FULL + 0.20 * i, 0.30)
    pl(fife(note(n - 12), 0.15), FULL + 0.20 * i, 0.16)
i = int(END * SR)
tail = music[i: i + int(0.8 * SR)].copy()
music = music[:i]
music[: len(tail)] += tail * np.linspace(1, 0, len(tail))
duck_under(vo, 0.42, 0.25)
pk = np.max(np.abs(music))
music = np.tanh(music / pk * 1.5) / np.tanh(1.5) * 0.85
write("music.wav", music)


def fx(name, x, a=0.003, r=0.05):
    write(name + ".wav", soft(norm(x, 0.9), a, r))


def swish(d, lo, hi):
    t = t_(d)
    return norm(bp(noise(d + 0.01)[: len(t)], lo, hi) * np.sin(np.pi * np.minimum(1, t / d)) ** 1.5)


def voices(d, f0, f1, form, n=7, seed=5):
    r = np.random.default_rng(seed)
    out = 0
    for j in range(n):
        o = (-12, 0, 0, 5, 7, 12, -5)[j % 7]
        x = soft(norm(vox(note(ramp_(d, (0, f0 + o), (0.25, f0 + o + 1), (1, f1 + o))) * (1 + 0.02 * np.sin(2 * np.pi * (5 + r.uniform(0, 2)) * t_(d))), form, 0.8, 0.12, 6500)), 0.05, 0.2)
        out = mix(d + 0.15, (out, 0, 1.0), (x, r.uniform(0, 0.09), 0.5)) if j else mix(d + 0.15, (x, 0, 0.5))
    return out


AH, OH, AW = [(780, 160, 1.0), (1250, 200, 0.7), (2900, 400, 0.25)], [(480, 130, 1.0), (880, 180, 0.6), (2500, 400, 0.15)], [(620, 150, 1.0), (980, 190, 0.7), (2600, 400, 0.2)]
fx("creakrope", norm(creak(0.42, 170, 420)))
fx("clunk", np.tanh(mix(1.3, (norm(sfx_thud(0.5, 62)), 0, 1.0), (tock(330, 0.16), 0.0, 0.9), (tock(880, 0.09), 0.012, 0.5), (tock(240, 0.2), 0.10, 0.45), (verb(norm(ding(196, 1.0)), 0.8, 0.4), 0.01, 0.35)) * 1.5))
fx("boing", norm(np.sin(glide(240 * (1 + 0.4 * np.sin(2 * np.pi * 11 * t_(0.5)) * np.exp(-t_(0.5) * 6)))) * np.exp(-t_(0.5) * 7)))
fx("thud", norm(sfx_thud(0.25, 100)))
fx("tada", voices(0.0 + 0.5, 64, 67, AH, 1))
q = t_(0.05)
cr = np.zeros(int(1.2 * SR))
for a in (0.0, 0.06, 0.12, 0.55, 0.61, 0.67):
    place(cr, soft(np.sin(2 * np.pi * 4300 * q), 0.006, 0.015), a, 0.7)
fx("cricket", cr)
fx("rip", mix(0.25, (tock(420, 0.1), 0, 0.8), (norm(creak(0.16, 200, 400)), 0, 0.5)))
fx("zoom", mix(0.7, (swish(0.62, 250, 5200), 0, 1.0)))
fx("whoosh", swish(0.4, 300, 2600))
fx("snore", mix(1.0, (norm(lp(noise(0.5), 500)) * np.sin(np.pi * np.linspace(0, 1, int(0.5 * SR))) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * t_(0.5)[: int(0.5 * SR)])), 0, 0.9), (norm(np.sin(glide(np.linspace(700, 380, int(0.35 * SR))))) * np.sin(np.pi * np.linspace(0, 1, int(0.35 * SR))), 0.58, 0.18)))
fx("pop", mix(0.6, (norm(plop(520, 0.1)), 0, 1.0), (ding(2637, 0.5), 0.0, 0.3), (norm(plop(300, 0.1)), 0.05, 0.4)))
fx("huh", voices(0.22, 60, 66, OH, 1, 2))
fx("gasp", mix(0.7, (swish(0.35, 700, 5000), 0, 0.7), (voices(0.45, 67, 64, OH, 6), 0.12, 0.5)))
fx("torch", mix(0.2, (tock(1500, 0.05), 0, 0.9), (tock(900, 0.05), 0.045, 0.5)))
fx("aww", voices(0.75, 62, 52, AW, 7))
fx("flump", np.tanh(mix(0.9, *[(norm(sfx_thud(0.25, 90 + 14 * i)), 0.075 * i, 0.8) for i in range(6)]) * 1.2))
fx("ooh", voices(0.7, 60, 66, OH, 6, 9))
fx("cheer", voices(1.3, 65, 68, AH, 7, 11))
fx("yank", norm(plop(260, 0.14)))
fx("beard", mix(0.5, (norm(plop(180, 0.16)), 0, 0.9), (swish(0.4, 700, 3600), 0.04, 0.7)))
fx("blink", norm(plop(700, 0.06)))
print("effects written", len([f for f in os.listdir(OUT) if f.endswith(".wav")]))
