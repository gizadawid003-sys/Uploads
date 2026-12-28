"""Pip can't draw, and everything he draws comes to life. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "draw"
setup(NAME, 307, bpm=124)
LINES = [
    ("hook", "Everything Pip draws comes to life. He can't draw.", 0.06, 1.06),
    ("legs", "Five legs. No idea how any of them work.", 0.3, 1.12),
    ("sun", "That's the sun.", 0.8, 1.05),
    ("house", "That's a house.", 0.9, 1.05),
    ("was", "That was a house.", 1.2, 1.0),
    ("lemon", "And that's supposed to be Lemon.", 0.5, 1.05),
    ("rub", "So he gets the eraser.", 0.75, 1.05),
    ("hide", "Everyone hides.", 1.0, 1.05),
    ("dog", "Except the dog.", 0.5, 0.98),
    ("leg", "It hides the extra leg.", 1.5, 0.92),
    ("match", "Now they match.", 6.1, 0.98),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=2.8), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same beats as src/draw/timeline.ts ----
word = lambda k, w: next(x["s"] for x in L[k]["words"] if x["w"].lower().startswith(w))
LETGO = 0.5
CANT = word("hook", "he") - 0.12
LEGS = S("legs") - 0.14
REV, GO = word("legs", "no"), word("legs", "any")
CRASH = GO + 0.42
SUN = S("sun") - 0.5
SUNPOP = SUN + 0.42
HOUSE = S("house") - 0.55
TIP = E("house") + 0.12
FALL = TIP + 0.86
LEMON = S("lemon") - 0.16
RUB = S("rub") - 0.14
WIPE = E("rub") + 0.02
HIDE, DIVE = S("hide") - 0.3, S("hide") + 0.12
DOG = S("dog") - 0.14
SEES = E("dog") + 0.52
LEG = S("leg") - 0.42
LOOK = E("leg") + 0.5
SNAP = LOOK + 1.3
DRAWL = SNAP + 0.62
LEGPOP = DRAWL + 1.0
BACK = LEGPOP + 0.55
LAND = S("match") - 0.5
TRIP = E("match") + 0.18
HEAP = TRIP + 0.55

C, F, G, Am, Em, Dm = (60, 64, 67), (53, 57, 60), (55, 59, 62), (57, 60, 64), (52, 55, 59), (50, 53, 57)
# an original wonky little tune: every bar has one step in the wrong place
WONK = [(C, (79, 76, 72, 76)), (G, (74, 0, 79, 78)), (F, (77, 81, 77, 72)), (C, (76, 79, 84, 0))]
WONK2 = [(F, (81, 84, 81, 77)), (C, (79, 0, 76, 79)), (Dm, (77, 81, 86, 85)), (G, (83, 79, 74, 0))]
SOFT = [(Am, (72, 0, 76, 0)), (F, (77, 0, 72, 0)), (C, (76, 0, 79, 0)), (G, (74, 0, 71, 0))]
JOY = [(C, (79, 84, 88, 84)), (F, (89, 88, 84, 81)), (G, (83, 86, 91, 88)), (C, (84, 88, 91, 96))]
HOME = [(F, (81, 84, 88, 86)), (C, (84, 0, 79, 0)), (G, (83, 86, 91, 0)), (C, (88, 0, 84, 0))]


def oom(a, b, beat=0.242, g=0.5):
    """soft kick and brushed snare, all above 120 Hz so a phone can play it"""
    at, k = a, 0
    while at < b - 0.04:
        d = 0.16
        x = np.sin(2 * np.pi * np.cumsum(165 + 160 * np.exp(-t_(d) * 45)) / SR) * np.exp(-t_(d) * 22) if k % 2 == 0 else bp(noise(d), 1400, 6500) * np.exp(-t_(d) * 34) * 0.55
        place(music, x, at, g * (1 if k % 4 != 3 else 0.8))
        at += beat
        k += 1


tune(0.0, CANT - 0.03, WONK, 0.242, 0.3); oom(0.0, CANT - 0.03, g=0.4)
# the splat: three notes falling over each other
for j, n in enumerate((67, 66, 62, 57)):
    place(music, pizz(note(n), 0.35), CANT + 0.12 + j * 0.13, 0.5)
tune(LEGS, REV, WONK2, 0.242, 0.28)
place(music, sfx_riser(GO - REV, 280, 1500), REV, 0.3); oom(REV, GO, 0.121, 0.35)
tune(GO, CRASH + 0.1, JOY, 0.121, 0.3)
tune(SUN, HOUSE, WONK, 0.242, 0.29); oom(SUN, HOUSE, g=0.4)
tune(HOUSE, TIP, WONK2, 0.242, 0.29); oom(HOUSE, TIP, g=0.4)
tune(LEMON, RUB, [(Am, (76, 75, 76, 0)), (Dm, (74, 73, 69, 0))], 0.242, 0.28); oom(LEMON, RUB, g=0.35)
tune(RUB, WIPE - 0.02, WONK, 0.242, 0.28); oom(RUB, WIPE, g=0.4)
place(music, strings([note(n) for n in (57, 60, 63)], 0.9, 1500), HIDE, 0.4)
sneak(DIVE + 0.35, DOG, 0.7)
# he trots in, not a care
tune(DOG, SEES - 0.03, [(C, (84, 88, 84, 79)), (F, (81, 84, 89, 84))], 0.242, 0.3, low=False)
pad([57, 64, 69], SEES + 0.05, LEG + 0.1, 900, 0.4)
carol(LEG, LOOK, SOFT, (LOOK - LEG) / 8, 1.0, 0.5, 1400)
pad([53, 60, 65, 69], LOOK - 0.05, SNAP - 0.02, 1100, 0.55)
heart(LOOK + 0.35, SNAP - 0.05, 76, 96, 0.55)
# he draws
for j, n in enumerate((60, 64, 67, 71, 72, 76, 79)):
    place(music, pizz(note(n), 0.4), DRAWL + 0.12 + j * 0.125, 0.42)
    place(music, glock(note(n + 12), 0.8), DRAWL + 0.12 + j * 0.125, 0.16)
carol(LEGPOP, LAND - 0.02, [(F, (81, 84, 88, 0)), (G, (83, 86, 91, 95))], (LAND - LEGPOP) / 8, 1.1, 0.7, 2600)
# into the drawing
tune(LAND, TRIP, JOY, 0.232, 0.34); oom(LAND, TRIP, 0.232, 0.5)
for i, ch in enumerate([(60, 67, 72, 76), (65, 69, 72, 77)]):
    at = LAND + i * 0.93
    if at < TRIP:
        place(music, strings([note(n) for n in ch], min(0.93, TRIP - at) + 0.4, 3000), at, 0.6)
carol(HEAP, DUR - 0.08, HOME, (DUR - 0.1 - HEAP) / 8, 1.35, 0.85, 2800)
duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.08)

rust = lambda d, lo=600, hi=4200, p=1.4: bp(noise(d), lo, hi) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t_(d) + 2 * np.sin(2 * np.pi * 5 * t_(d)))) * np.sin(np.pi * t_(d) / d) ** p


def scrib(d, rate=9.0, lo=900, hi=5200):
    """wax on paper, back and forth"""
    t = t_(d)
    return bp(noise(d), lo, hi) * np.abs(np.sin(np.pi * rate * t)) ** 0.7 * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.03) * 0.8


def bark(f=620, d=0.13):
    t = t_(d)
    fr = f * (1 + 0.75 * np.sin(np.pi * np.minimum(1, t / d) ** 0.7))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = sum(np.sin(ph * h) / h ** 0.9 for h in (1, 2, 3, 4, 5))
    return (x * 0.4 + bp(noise(d), 900, 3500) * 0.35) * np.sin(np.pi * np.minimum(1, t / d) ** 0.6) ** 0.8


def whine(d=0.6, f0=980, f1=640):
    t = t_(d)
    fr = f0 + (f1 - f0) * (t / d) ** 1.4 + 26 * np.sin(2 * np.pi * 8 * t)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    return (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 0.8 * 0.4


def slurp(d=0.2):
    t = t_(d)
    return bp(noise(d), 500, 2600) * np.sin(np.pi * t / d) ** 1.2 * (0.6 + 0.4 * np.sin(2 * np.pi * 48 * t)) + np.sin(2 * np.pi * np.cumsum(260 + 520 * t / d) / SR) * np.sin(np.pi * t / d) ** 2 * 0.35


def boing(d=0.55, f=210):
    t = t_(d)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t * 7)) + 60 * np.sin(2 * np.pi * 15 * t) * np.exp(-t * 5)) / SR) * np.exp(-t * 6)


write("lick.wav", slurp())
write("pop.wav", pop(260, 1500, 0.2) + rust(0.2, 1500, 7000) * 0.5)
write("boing.wav", boing())
write("whoop.wav", say("Whoa!", PIP, 1.25))
write("huh.wav", say("Huh?", PIP, 1.0))
write("ta.wav", say("Ta-da!", PIP, 1.15))
write("oh.wav", say("Oh.", PIP, 0.95))
write("ha.wav", say("Ha ha!", PIP, 1.15))
write("lem.wav", say("Oh no.", "bf_emma", 1.05))
for i, f in enumerate((600, 720, 540)):
    write(f"bark{i + 1}.wav", bark(f))
write("whine.wav", whine())
write("whimper.wav", np.concatenate([whine(0.22, 900, 760), np.zeros(int(0.06 * SR)), whine(0.3, 860, 620)]))
write("splat.wav", sfx_thud(0.4, 180) * 1.1 + bp(noise(0.4), 250, 1700) * np.exp(-t_(0.4) * 17) * 0.8 + stretch(0.4, 420, 190) * 0.3)
write("thud.wav", sfx_thud(0.4, 160) * 1.2 + bp(noise(0.4), 250, 1500) * np.exp(-t_(0.4) * 20) * 0.5)
cl = np.zeros(int(0.7 * SR))
for i in range(10):
    place(cl, tock(1500 + 260 * (i % 3), 0.05), i * 0.066, 0.7)
write("claws.wav", cl)
rv = np.zeros(int(1.05 * SR))
for i in range(38):
    place(rv, tock(900 + 22 * i, 0.03), 1.02 * (1 - (1 - i / 38) ** 1.25), 0.55)
write("whirr.wav", rv + bp(noise(1.05), 500, 2600) * np.linspace(0.1, 0.5, int(1.05 * SR)) * 0.5)
write("zoom.wav", wind(0.5, 400, 3600, False) * 1.2 + sfx_whip(0.5) * 0.6)
cr = np.zeros(int(1.3 * SR))
rg = np.random.default_rng(5)
for i in range(26):
    place(cr, tock(rg.uniform(700, 2300), 0.07), rg.uniform(0, 0.25) if i < 8 else rg.uniform(0.2, 1.2), rg.uniform(0.3, 0.9))
write("crayons.wav", cr + np.pad(sfx_thud(0.4, 170), (0, int(1.3 * SR) - int(0.4 * SR))) * 1.1)
write("scrib.wav", scrib(0.42, 9.5))
write("scriblong.wav", scrib(0.75, 8))
write("shine.wav", ding(1568, 1.0) * 0.7 + ding(2093, 1.0) * 0.5 + ding(2637, 1.0) * 0.3)
write("up.wav", sfx_whip(0.35) + pop(200, 700, 0.35) * 0.7)
write("creak.wav", creak(0.7, 240, 480))
write("fall.wav", np.sin(2 * np.pi * np.cumsum(980 - 640 * (t_(0.5) / 0.5) ** 1.5) / SR) * np.minimum(1, t_(0.5) / 0.03) * 0.4 + wind(0.5, 300, 1800, True) * 0.6)
write("crash.wav", crash(1.6) * 0.8 + np.pad(sfx_thud(0.6, 140), (0, int(1.6 * SR) - int(0.6 * SR))) * 1.5)
write("chatter.wav", sum(np.pad(tock(2300, 0.05), (int(i * 0.07 * SR), int(0.7 * SR) - int(0.05 * SR) - int(i * 0.07 * SR))) for i in range(9)) * 0.5)
write("rub.wav", rust(0.62, 500, 3400, 0.5) * 1.1 + stretch(0.62, 520, 760) * 0.14)
write("flat.wav", sfx_whip(0.3) * 0.7 + np.pad(bp(noise(0.12), 400, 3500) * np.exp(-t_(0.12) * 40) * 1.6, (int(0.16 * SR), int(0.3 * SR) - int(0.12 * SR) - int(0.16 * SR))))
write("drop.wav", tock(1100, 0.1) + tock(760, 0.1) * 0.6)
write("squeak.wav", stretch(0.3, 420, 760) * 0.5)
write("snap.wav", hp(noise(0.4), 900) * np.exp(-t_(0.4) * 40) * 1.6 + sfx_thud(0.4, 190) * 1.2 + tock(1500, 0.4) * 0.8)
write("strain.wav", creak(0.35, 300, 620) * 0.8)
write("sniff.wav", bp(noise(0.28), 1200, 5200) * np.sin(np.pi * t_(0.28) / 0.28) ** 1.5 * 0.7)
write("magic.wav", sum(np.pad(glock(note(n), 1.0), (int(i * 0.07 * SR), int(1.5 * SR) - len(glock(note(n), 1.0)) - int(i * 0.07 * SR))) for i, n in enumerate((79, 84, 88, 91))) * 0.5)
write("steps.wav", sum(np.pad(sfx_thud(0.12, 210) * 0.7, (int(i * 0.105 * SR), int(1.0 * SR) - int(0.12 * SR) - int(i * 0.105 * SR))) for i in range(8)))
write("pant.wav", sum(np.pad(bp(noise(0.12), 900, 3600) * np.sin(np.pi * t_(0.12) / 0.12) ** 1.5 * 0.6, (int(i * 0.17 * SR), int(1.1 * SR) - int(0.12 * SR) - int(i * 0.17 * SR))) for i in range(6)))
write("blink.wav", pop(900, 420, 0.07) * 0.7)
write("gulp.wav", pop(520, 210, 0.16) * 0.9)
