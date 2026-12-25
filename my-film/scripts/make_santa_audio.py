"""Santa skips Pip's house: every year the stocking is empty, and one night Pip hides to see why. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())

PIP = "am_puck"

NAME = "santa"
setup(NAME, 251, bpm=112)
LINES = [
    ("hook", "Santa has never stopped at Pip's house. Not once.", 0.06, 1.04),
    ("sign", "So he puts up a sign.", 0.3, 1.12),
    ("lights", "So he gets more lights.", 0.88, 1.12),
    ("runway", "So he builds a runway.", 0.88, 1.12),
    ("nope", "Nothing.", 1.4, 0.95),
    ("hide", "So he hides. And waits.", 0.45, 1.05),
    ("last", "Pip's house is always last. So the sack is always empty.", 2.5, 1.04),
    ("rest", "It's the only place he gets to sit down.", 0.8, 1.0),
    ("give", "But Pip never wanted a present. He had one for Santa.", 0.85, 1.0),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=6.9), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same beats as src/santa/timeline.ts ----
word = lambda k, w: next(x["s"] for x in L[k]["words"] if x["w"].lower().startswith(w))
ONCE = word("hook", "not") - 0.1
SIGN = S("sign") - 0.14
DROP = SIGN + 0.22
PASS1 = E("sign") - 0.1
LIGHTS = S("lights") - 0.16
FLICK = word("lights", "lights") + 0.04
RUN = S("runway") - 0.16
OVER = E("runway") + 0.12
NOPE = S("nope") - 0.3
HIDE = S("hide") - 0.16
ARRIVE = E("hide") + 0.2
LAND = ARRIVE + 0.85
SACK = S("last") - 0.2
TIP = word("last", "so") - 0.3
EYES = word("last", "empty") + 0.12
REST = S("rest") - 0.12
FLOP = REST + 0.55
GIVE = S("give") - 0.45
TAG = word("give", "he") - 0.12
OPEN = E("give") + 0.3
LID = OPEN + 0.85
LIFT = LID + 0.45
END = OPEN + 3.35


def bells(d=0.09, g=1.0):
    """one shake of a string of sleigh bells"""
    t = t_(d + 0.12)
    x = sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * (26 + 5 * i)) for i, f in enumerate((4180, 5230, 6120, 7340, 8410)))
    return (x * 0.22 + hp(noise(d + 0.12), 6000) * np.exp(-t * 38) * 0.35) * g


def jingle(a, b, beat=0.268, g=0.3):
    at, k = a, 0
    while at < b - 0.05:
        place(music, bells(), at, g * (1.0 if k % 2 == 0 else 0.55))
        at += beat
        k += 1


def tune(a, b, seq, beat=0.268, g=0.24, low=True):
    """bouncy music-box tune. seq = (chord, four notes); an original melody"""
    at, k = a, 0
    while at < b - 0.05:
        ch, ns = seq[(k // 4) % len(seq)]
        n = ns[k % 4]
        if n:
            place(music, glock(note(n), 0.8), at, g)
            place(music, pizz(note(n - 12), 0.3), at, g * 0.8)
        if low and k % 2 == 0:
            place(music, bass(note(ch[0] - (12 if k % 4 == 0 else 5)), beat * 1.3), at, 0.36)
        elif low:
            for m in ch[1:]:
                place(music, pizz(note(m), 0.22), at, 0.13)
        at += beat
        k += 1


def carol(a, b, seq, step=0.42, g=1.0, st=0.5, bright=1900):
    """the warm version of the same tune: strings underneath, bells on top"""
    at, k = a, 0
    while at < b - 0.05:
        ch, ns = seq[(k // 4) % len(seq)]
        if k % 4 == 0:
            d = min(step * 4, b - at)
            place(music, strings([note(n) for n in ch], d + 0.6, bright), max(0, at - 0.08), st * g)
            place(music, bass(note(ch[0] - 12), min(d, step * 3.5)), at, 0.36 * g)
        n = ns[k % 4]
        if n:
            place(music, glock(note(n), 1.5), at, 0.27 * g)
        at += step
        k += 1


C, F, G, Am, Em, Dm = (60, 64, 67), (53, 57, 60), (55, 59, 62), (57, 60, 64), (52, 55, 59), (50, 53, 57)
HOPE = [(C, (76, 79, 84, 79)), (F, (81, 79, 77, 76)), (G, (74, 77, 79, 83)), (C, (84, 79, 76, 0))]
SAD = [(Am, (76, 0, 72, 0)), (Dm, (74, 0, 69, 0))]
LOVE = [(F, (81, 84, 83, 79)), (C, (76, 79, 84, 0)), (Am, (81, 84, 88, 86)), (G, (83, 79, 86, 0)), (C, (84, 0, 79, 0))]
# the hook: a sad, slow music box
carol(0.0, SIGN - 0.02, SAD, 0.39, 1.0, 0.5, 1500)
# three hopeful years, each one bigger, each one cut dead
tune(SIGN, LIGHTS, HOPE); jingle(PASS1, LIGHTS, g=0.42)
tune(LIGHTS, RUN, HOPE, g=0.27); jingle(LIGHTS, RUN, g=0.3)
tune(RUN, OVER - 0.05, HOPE, g=0.3); jingle(RUN, OVER, beat=0.134, g=0.42)
place(music, sfx_riser(OVER - RUN - 0.2, 260, 1500), RUN + 0.2, 0.25)
for n in (64, 63, 62):
    pass
for j, n in enumerate((67, 63, 60)):
    place(music, pizz(note(n), 0.4), NOPE + 0.95 + j * 0.0, 0.0)
sneak(HIDE, ARRIVE - 0.02, 0.8)
pad([45, 52, 57], ARRIVE - 0.05, LAND, 900, 0.5)
heart(ARRIVE, LAND, 92, 124, 0.5)
place(music, strings([note(n) for n in (57, 60, 64)], SACK - LAND + 0.5, 1300), LAND + 0.45, 0.35)
# then the truth
SOFT = [(Am, (72, 0, 76, 0)), (F, (77, 0, 76, 0)), (C, (76, 0, 79, 0)), (G, (74, 0, 71, 0))]
carol(SACK, EYES, SOFT, (EYES - SACK) / 8, 0.9, 0.45, 1300)
carol(EYES, REST, [(F, (81, 79, 77, 0))], (REST - EYES) / 4, 1.0, 0.55, 1500)
carol(REST, GIVE, SOFT, (GIVE - REST) / 8, 0.9, 0.45, 1300)
carol(GIVE, OPEN, [(F, (72, 77, 81, 0)), (C, (79, 76, 72, 0)), (G, (74, 79, 83, 0)), (G, (86, 0, 0, 0))], (OPEN - GIVE) / 14, 0.95, 0.5, 1600)
pad([55, 62, 67, 71], OPEN - 0.05, LID + 0.05, 1200, 0.5)
# the peak: no words
carol(LID, DUR - 0.1, LOVE, (DUR - 0.2 - LID) / 20, 1.35, 0.85, 3000)
jingle(LIFT + 0.4, END, beat=0.42, g=0.12)
duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.08)

rust = lambda d, lo=600, hi=4200, p=1.4: bp(noise(d), lo, hi) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t_(d) + 2 * np.sin(2 * np.pi * 5 * t_(d)))) * np.sin(np.pi * t_(d) / d) ** p
write("shake.wav", rust(0.32, 500, 3600) + stretch(0.32, 200, 330) * 0.12)
fl = np.zeros(int(1.6 * SR))
for i in range(26):
    place(fl, bp(noise(0.03), 700, 3000) * np.hanning(int(0.03 * SR)), i * 0.058, 0.5 * (0.6 + 0.4 * np.sin(i)))
write("moth.wav", fl)
write("aw.wav", say("Oh.", PIP, 0.95))
write("gasp.wav", say("Aah!", PIP, 1.2))
write("yay.wav", say("Yay!", PIP, 1.2))
write("huh.wav", say("Huh?", PIP, 1.0))
write("ow.wav", say("Oof.", "bm_george", 0.95))
write("sigh.wav", say("Ahhh.", "bm_george", 0.8))
write("oh.wav", say("Oh!", "bm_george", 0.9))
write("sign.wav", sfx_thud(0.45, 130) * 1.2 + tock(620, 0.45) * 0.8 + bp(noise(0.45), 300, 1800) * np.exp(-t_(0.45) * 18) * 0.4)
sl = np.zeros(int(1.5 * SR))
for i in range(11):
    place(sl, bells(), i * 0.13, 0.9 * np.sin(np.pi * (i + 1) / 12.5))
write("sleigh.wav", sl + wind(1.5, 300, 1500, True) * 0.25)
write("click.wav", bp(noise(0.06), 1500, 8000) * np.exp(-t_(0.06) * 70) + tock(1400, 0.06) * 0.6)
write("zap.wav", zap(0.6))
write("hum.wav", (np.sin(2 * np.pi * 200 * t_(1.0)) * 0.3 + np.sin(2 * np.pi * 400 * t_(1.0)) * 0.15) * np.minimum(1, t_(1.0) / 0.02) * np.minimum(1, (1.0 - t_(1.0)) / 0.3))
write("down.wav", np.sin(2 * np.pi * np.cumsum(520 - 380 * np.clip(t_(0.6) / 0.6, 0, 1)) / SR) * np.exp(-t_(0.6) * 3) * 0.4)
write("over.wav", wind(1.1, 250, 3200, False) * 1.3 + sfx_thud(1.1, 160) * 0.6)
write("snow.wav", bp(noise(0.4), 300, 1800) * np.exp(-t_(0.4) * 11) + sfx_thud(0.4, 170) * 0.8)
write("plop.wav", sfx_thud(0.25, 210) * 0.7 + bp(noise(0.25), 500, 2500) * np.exp(-t_(0.25) * 24) * 0.7)
write("blink.wav", pop(900, 420, 0.07) * 0.7)
write("needles.wav", rust(0.5, 1800, 7000, 1.2) * 0.7)
write("pop.wav", pop(380, 1300, 0.16))
gr = np.zeros(int(0.8 * SR))
rg = np.random.default_rng(9)
for i in range(30):
    place(gr, bp(noise(0.03), 900, 4200) * np.hanning(int(0.03 * SR)), rg.uniform(0, 0.75), 0.5)
write("grit.wav", gr)
write("land.wav", sfx_thud(0.7, 120) * 1.4 + bp(noise(0.7), 250, 2200) * np.exp(-t_(0.7) * 9) * 0.8)
write("boots.wav", sfx_thud(0.2, 170) * 0.9 + tock(420, 0.2) * 0.5)
write("cloth.wav", bp(noise(0.6), 350, 2800) * np.sin(np.pi * t_(0.6) / 0.6) ** 1.3 * 0.8)
write("sofa.wav", sfx_thud(0.7, 150) * 1.1 + bp(noise(0.7), 250, 1600) * np.exp(-t_(0.7) * 7) * 0.7 + stretch(0.7, 260, 170) * 0.2)
write("step.wav", tock(700, 0.08) * 0.5 + rust(0.08, 1500, 6000) * 0.5)
write("ding.wav", ding(1318, 1.2) + ding(1976, 1.2) * 0.5)
write("lid.wav", pop(260, 900, 0.2) + rust(0.2, 1000, 5000) * 0.4)
sp = np.zeros(int(1.6 * SR))
for i, n in enumerate((79, 84, 88, 91, 96)):
    place(sp, glock(note(n), 1.2), i * 0.08, 0.45)
write("magic.wav", sp)
write("sniff.wav", bp(noise(0.28), 1200, 5200) * np.sin(np.pi * t_(0.28) / 0.28) ** 1.5 * 0.7)
write("boop.wav", pop(500, 300, 0.12) * 0.8)
sn = bp(np.tanh(3 * np.sin(2 * np.pi * 34 * t_(1.0))), 150, 900) * np.sin(np.pi * t_(1.0)) ** 1.2 * 0.6 + bp(noise(1.0), 300, 1400) * np.sin(np.pi * t_(1.0)) ** 2 * 0.3
write("snore.wav", sn)
cr = np.zeros(int(3.0 * SR))
for i in range(60):
    place(cr, bp(noise(0.02), 1000, 6000) * np.exp(-t_(0.02) * 160), rg.uniform(0, 2.95), rg.uniform(0.2, 0.9))
write("crackle.wav", cr)
