"""The Thing Under The Bed: something grabs his foot every night, and the camera shows why. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "under"
setup(NAME, 211, bpm=80)
LINES = [
    ("hook", "Something grabs Pip's foot every night.", 0.06, 1.0),
    ("trap", "So he sets a trap.", 0.3, 1.1),
    ("bow", "It gives it back. With a bow on.", 0.95, 1.08),
    ("torch", "So he shines a light.", 0.38, 1.1),
    ("away", "It looks away first.", 0.8, 1.05),
    ("tape", "So he tapes himself to the bed.", 0.4, 1.12),
    ("still", "Doesn't help.", 0.6, 1.0),
    ("cam", "So he sets up a camera.", 0.4, 1.08),
    ("never", "It was never grabbing him.", 5.4, 0.95),
    ("cold", "He was cold.", 0.75, 0.9),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=7.3), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same beats as src/under/timeline.ts ----
GRAB, TUG2 = W("hook", 1), W("hook", 4)
TRAP = S("trap") - 0.14
SNAP = E("trap") + 0.36
BOW = S("bow") - 0.16
RIBBON = W("bow", 4) - 0.04
TORCH = S("torch") - 0.14
FOUND = E("torch") + 0.12
AWAY = W("away", 1) + 0.02
TAPE = S("tape") - 0.14
HELP = S("still") - 0.42
CAMERA = S("cam") - 0.14
TAPEON = E("cam") + 0.18
NEVER = S("never") - 0.1
NG = (S("cold") - 0.34 - NEVER) / 3
COLD = NEVER + 3 * NG
PAY = E("cold") + 0.45
LOWER, HANG, CLOSE = PAY + 0.5, PAY + 1.7, PAY + 2.55
TOUCH, WIDE, OFF = CLOSE + 0.72, CLOSE + 2.2, DUR - 0.36
KIND = TAPEON + 2.45  # the hand turns gentle


def creep(a, b, g=1.0, root=45):
    """a held note with a sour one leaning on it, high enough for a phone"""
    pad([root, root + 7, root + 12, root + 13], a, b, 850, 0.5 * g)
    pad([root + 24, root + 25], a, b, 2600, 0.13 * g)


def sour(a, b, step=0.42, g=1.0):
    """a music box that has gone slightly off"""
    seq, at, k = (76, 72, 69, 75, 71, 68, 74, 69), a, 0
    while at < b - 0.05:
        place(music, glock(note(seq[k % 8]) * (0.985 if k % 3 == 1 else 1.0), 1.0), at, 0.2 * g)
        at += step
        k += 1


def box(a, b, seq, step=0.3, g=1.0, low=True, st=0.42):
    at, k = a, 0
    while at < b - 0.05:
        ch = seq[(k // 6) % len(seq)]
        place(music, glock(note(ch[(0, 2, 1, 3, 2, 1)[k % 6]] + 24), 1.2), at, 0.27 * g)
        if k % 6 == 0:
            d = min(step * 6, b - at)
            place(music, strings([note(n) for n in ch[:3]], d + 0.7, 1300), max(0, at - 0.08), st * g)
            if low:
                place(music, bass(note(ch[0] - 12), step * 5), at, 0.4 * g)
        at += step
        k += 1


# fear
creep(0, BOW, 1.0)
sour(0.0, SNAP - 0.1, 0.42, 1.0)
heart(0.1, TRAP, 96, 120, 0.55)
place(music, braam(73.4, 1.6), GRAB - 0.02, 0.6)
place(music, sfx_riser(SNAP - TRAP - 0.5, 260, 1700), TRAP + 0.45, 0.28)
comedy(BOW, TORCH, g=0.8)
creep(TORCH, TAPE, 0.95, 44)
heart(TORCH, FOUND, 90, 128, 0.6)
place(music, braam(69.3, 1.3), FOUND, 0.55)
sneak(AWAY + 0.1, TAPE, 0.55)
sneak(TAPE, HELP, 0.8)
creep(HELP - 0.1, CAMERA + 0.1, 0.7)
sneak(CAMERA + 0.1, TAPEON - 0.05, 0.75)
creep(TAPEON, KIND + 0.15, 0.95, 43)
heart(TAPEON + 1.2, KIND, 72, 118, 0.7)
place(music, sfx_riser(1.0, 240, 1500), TAPEON + 1.4, 0.3)
# and then it is kind
WARM = [(60, 64, 67, 72), (55, 59, 62, 67), (57, 60, 64, 69), (53, 57, 60, 65)]
box(KIND + 0.12, NEVER, WARM, 0.3, 0.95, st=0.36)
box(NEVER, COLD, [(53, 57, 60, 65), (55, 59, 62, 67)], (COLD - NEVER) / 6, 1.0, st=0.5)
pad([45, 52, 57, 60, 64], COLD, PAY + 0.2, 1000, 0.5)
box(PAY, CLOSE, [(57, 60, 64, 69), (53, 57, 60, 65)], 0.32, 0.85, st=0.4)
pad([55, 62, 67, 71], CLOSE - 0.1, TOUCH + 0.1, 1100, 0.45)
# the peak: he holds on
for i, ch in enumerate([(53, 60, 65, 69, 72), (55, 62, 67, 71, 74), (48, 60, 64, 67, 76)]):
    at = TOUCH + 0.1 + i * 0.98
    d = 1.15 if i < 2 else DUR - at
    place(music, strings([note(n) for n in ch], d + 0.55, 3000), at - 0.12, 0.95)
    place(music, bass(note(ch[0] - (12 if i < 2 else 0)), d), at, 0.55)
    for j, n in enumerate((ch[2], ch[3], ch[4], ch[3])):
        if at + j * 0.245 < DUR - 0.3:
            place(music, glock(note(n + 12), 1.4), at + j * 0.245, 0.33)
for j, n in enumerate((76, 79, 84)):
    place(music, glock(note(n), 1.6), TOUCH + 0.1 + 2.94 + j * 0.3, 0.26)
i = int((KIND + 0.1) * SR)
music[:i] *= 1.55  # the frightening half has to be felt under the voice
duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.08)

rust = lambda d, lo=600, hi=4200, p=1.4: bp(noise(d), lo, hi) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t_(d) + 2 * np.sin(2 * np.pi * 5 * t_(d)))) * np.sin(np.pi * t_(d) / d) ** p
write("fur.wav", rust(0.5) * 0.8)
write("grab.wav", sfx_thud(0.45, 92) * 1.1 + rust(0.45, 400, 3200) * 0.9)
write("drag.wav", rust(0.55, 300, 2600, 0.9) + stretch(0.55, 150, 300) * 0.18)
write("cloth.wav", bp(noise(0.7), 350, 2800) * np.sin(np.pi * t_(0.7) / 0.7) ** 1.3 * 0.8)
write("clothlong.wav", bp(noise(1.1), 300, 2300) * np.sin(np.pi * t_(1.1) / 1.1) ** 1.1 * 0.8)
write("gasp.wav", say("Aah!", PIP, 1.15))
write("huh.wav", say("Huh?", PIP, 1.0))
rt = np.zeros(int(0.55 * SR))
for i in range(8):
    place(rt, tock(1300 + 90 * i, 0.06), i * 0.055)
write("ratchet.wav", rt)
write("snap.wav", hp(noise(0.35), 900) * np.exp(-t_(0.35) * 42) * 1.8 + sfx_thud(0.35, 180) * 1.1 + np.sin(2 * np.pi * 2300 * t_(0.35)) * np.exp(-t_(0.35) * 24) * 0.4)
chirp = lambda f, d=0.12: np.sin(2 * np.pi * np.cumsum(f + 900 * np.sin(np.pi * t_(d) / d)) / SR) * np.sin(np.pi * t_(d) / d)
bird = np.zeros(int(1.5 * SR))
for at, f in ((0.0, 2700), (0.16, 3000), (0.32, 2700), (0.8, 3300), (0.94, 3500), (1.08, 3300)):
    place(bird, chirp(f), at, 0.5)
write("birds.wav", bird)
write("pop.wav", pop(420, 1500, 0.16))
write("ding.wav", ding(1318, 1.1) + ding(1976, 1.1) * 0.5)
write("click.wav", bp(noise(0.05), 1500, 8000) * np.exp(-t_(0.05) * 90) + tock(1500, 0.05) * 0.5)
write("drop.wav", sfx_whip(0.4))
write("blink.wav", pop(900, 420, 0.07) * 0.7)
write("shy.wav", np.sin(2 * np.pi * np.cumsum(520 + 160 * np.sin(np.pi * t_(0.4) / 0.4) - 180 * t_(0.4)) / SR) * np.sin(np.pi * t_(0.4) / 0.4) ** 1.2 * 0.5)
write("rip.wav", bp(noise(0.34), 1400, 7500) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 85 * t_(0.34)))) * np.minimum(1, t_(0.34) / 0.03) * np.exp(-np.maximum(0, t_(0.34) - 0.24) * 40) * 0.8)
write("boop.wav", pop(500, 260, 0.14) + sfx_thud(0.14, 160) * 0.5)
write("beep.wav", np.sin(2 * np.pi * 1760 * t_(0.12)) * np.minimum(1, t_(0.12) / 0.005) * np.minimum(1, (0.12 - t_(0.12)) / 0.01) * 0.5)
write("tap.wav", tock(900, 0.08) + sfx_thud(0.08, 240) * 0.6)
H = COLD - TAPEON
write("hiss.wav", (hp(noise(H), 2500) * 0.16 + np.sin(2 * np.pi * 190 * t_(H)) * 0.07) * np.minimum(1, t_(H) / 0.05) * np.minimum(1, (H - t_(H)) / 0.1))
write("glitch.wav", bp(noise(0.16), 900, 7000) * (np.sin(2 * np.pi * 60 * t_(0.16)) > 0) * 0.7)
write("rew.wav", sfx_rewind(0.3))
ch = np.zeros(int(0.95 * SR))
for i in range(15):
    place(ch, tock(2500 + 300 * (i % 2), 0.05), i * 0.062, 0.45)
write("chatter.wav", ch)
write("creep.wav", creak(0.9, 170, 300) * 0.8 + rust(0.9, 300, 1800) * 0.7)
write("pat.wav", sfx_thud(0.22, 150) * 0.9 + bp(noise(0.22), 300, 1500) * np.exp(-t_(0.22) * 26) * 0.6)
write("squeak.wav", stretch(0.22, 620, 900) * 0.45)
write("sniff.wav", bp(noise(0.28), 1200, 5200) * np.sin(np.pi * t_(0.28) / 0.28) ** 1.5 * 0.7)
write("touch.wav", ding(784, 1.6) * 0.8 + ding(1175, 1.6) * 0.5)
write("purr.wav", bp(np.tanh(3 * np.sin(2 * np.pi * 27 * t_(1.7))), 150, 900) * np.sin(np.pi * t_(1.7) / 1.7) ** 1.1 * 0.7 + lp(noise(1.7), 700) * np.sin(np.pi * t_(1.7) / 1.7) ** 2 * 0.25)
