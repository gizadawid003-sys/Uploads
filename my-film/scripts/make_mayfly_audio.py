"""One-day friend: a mayfly, a birthday every hour, and the happy birthday tune (public domain) coming back slowly."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "mayfly"
setup(NAME, 241, bpm=116)
PH = 2.28  # one phrase of the slow tune (must match src/mayfly/timeline.ts)
LINES = [
    ("hook", "Pip's best friend only gets one day to live.", 0.1, 1.06),
    ("cake", "So they have a birthday every hour.", 0.22, 1.12),
    ("eat", "She can't eat. Mayflies have no mouths.", 0.22, 1.12),
    ("pip", "So Pip eats twenty-four cakes.", 0.2, 1.12),
    ("sea", "Her first time seeing the sea.", 0.55, 1.08),
    ("fly", "Her first time letting someone else fly.", 0.5, 1.1),
    ("dance", "Her first dance.", 0.45, 1.05),
    ("clock", "Then Pip saw the clock.", 1.05, 0.98),
    ("already", "Already?", 0.35, 0.85, None, PIP),
    ("bday", "Happy birthday.", 0.3 + PH * 3 + 1.62, 0.82, None, PIP),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=1.75), speed=1.1, lead=0.1)
L = {m["id"]: m for m in META}
# every line equally loud: the two voices come out of the model at very different levels
for m in META:
    a_, b_ = int((m["start"] - 0.03) * SR), int((m["end"] + 0.03) * SR)
    seg_ = vo[a_:b_]
    vo[a_:b_] = seg_ * (0.17 if m["who"] == PIP else 0.18) / (np.sqrt(np.mean(seg_ ** 2)) + 1e-9)
vo = np.tanh(vo * 1.25) / np.tanh(1.25)
write("vo.wav", vo)
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), "words", sum(len(m["words"]) for m in META), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same moments as src/mayfly/timeline.ts ----
CAKE, EAT, PIPE, BURP = S("cake") - 0.1, S("eat") - 0.1, S("pip") - 0.1, E("pip") + 0.03
SEA, SEE, FLY, DANCE = S("sea") - 0.12, W("sea", 3) - 0.08, S("fly") - 0.12, S("dance") - 0.12
CLOCK, SAW, TEAR = S("clock") - 0.2, W("clock", 2) - 0.05, E("already") + 0.3
LAKE, WIDE, MORN = TEAR + PH, TEAR + 2 * PH, TEAR + 3 * PH
ZERO, LAND, HATON = LAKE + 1.3, MORN + 0.95, S("bday") + 0.55

LEN = (0.75, 0.25, 1, 1, 1, 2)
P1, P2, P4 = (67, 67, 69, 67, 72, 71), (67, 67, 69, 67, 74, 72), (77, 77, 76, 72, 74, 72)
P3, LEN3 = (67, 67, 79, 76, 72, 71, 69), (0.75, 0.25, 1, 1, 1, 1, 1.6)


def tune(notes, lens, at, beat, voice_fn, g):
    for n, d in zip(notes, lens):
        place(music, voice_fn(n, d * beat), max(0, at), g)
        at += d * beat


def happy(a, b, g=1.0):
    """the hook and the ending share this, so the loop has no seam"""
    seq = [(60, 64, 67, 72), (57, 60, 64, 69), (65, 69, 72, 77), (67, 71, 74, 79)]
    st, k = 0.215, 0
    at = a
    while at < b - 0.05:
        ch = seq[(k // 8) % 4]
        place(music, pizz(note(ch[(0, 2, 1, 3, 2, 3, 1, 2)[k % 8]] + 12), 0.35), at, 0.34 * g)
        if k % 4 == 0:
            place(music, bass(note(ch[0] - 12), 0.4), at, 0.34 * g)
        if k % 8 == 0:
            place(music, strings([note(n) for n in ch[:3]], min(st * 8, b - at) + 0.5, 1500), max(0, at - 0.05), 0.34 * g)
        if k % 2 == 1:
            place(music, glock(note(ch[(k // 2) % 4] + 24), 0.6), at, 0.1 * g)
        at += st
        k += 1


mar = lambda n, d: marimba(note(n + 12), 0.45)
box_ = lambda n, d: glock(note(n + 12), 1.5)
flute = lambda n, d: strings([note(n + 12)], d + 0.55, 2600)

happy(0, CAKE)
# birthdays: the tune, fast and silly, and it never gets to finish
q = (EAT - CAKE) / 6
tune(P1, LEN, CAKE, q, mar, 0.55)
tune(P2, LEN, EAT + 0.0, (PIPE - EAT) / 6.6, mar, 0.42)
tune(P3, LEN3, PIPE, (BURP - PIPE) / 6.2, mar, 0.55)
for k in range(int((BURP - CAKE) / (q / 1)) + 1):
    at = CAKE + k * q
    if at > BURP - 0.1:
        break
    ch = [(60, 64, 67), (55, 59, 62), (55, 59, 65), (60, 64, 67)][(k // 3) % 4]
    if k % 3 == 0:
        place(music, bass(note(ch[0] - 12), 0.28), at, 0.6)
        place(music, kick(), at, 0.5)
    else:
        place(music, ep([note(n) for n in ch], 0.25), at, 0.42)
        place(music, hat(), at, 0.35)
# sea and sky: it opens up
CH = [(60, 67, 72, 76), (65, 72, 77, 81), (57, 64, 69, 76), (67, 74, 79, 83)]
for i, (a, b) in enumerate([(SEA, FLY), (FLY, DANCE)]):
    root = [(60, 64, 67, 72), (65, 69, 72, 76)][i]
    place(music, strings([note(n) for n in root], b - a + 0.4, 2600), a, 0.95)
    place(music, bass(note(root[0] - 12), b - a), a, 0.5)
    at, k = a, 0
    while at < b - 0.05:
        place(music, pluck(note(root[k % 4] + 12 + 12 * ((k // 4) % 2)), 0.24, 0.8), at, 0.3)
        at += 0.129
        k += 1
place(music, strings([note(n) for n in (67, 71, 74, 79)], DANCE - FLY - 1.0, 3000), FLY + 1.15, 0.7)
for at, n in [(0, 79), (0.25, 81), (0.5, 84), (0.9, 86), (1.3, 88)]:
    place(music, strings([note(n)], 0.7, 3200), FLY + 0.2 + at, 0.3)
# first dance
groove(DANCE, DANCE + BEAT * 3.65, [(57, 60, 64, 67), (53, 57, 60, 64)], mel=[(0.0, 81, 0.2), (BEAT * 0.5, 79, 0.2), (BEAT, 76, 0.3), (BEAT * 1.5, 79, 0.2), (BEAT * 2, 81, 0.2), (BEAT * 2.5, 84, 0.3), (BEAT * 3, 81, 0.4)], gain=1.15)
for k in range(4):
    place(music, kick(), DANCE + k * BEAT, 0.6)
# the clock: everything drops out
pad([45, 52, 57, 60], CLOCK, TEAR - 0.1, 800, 0.5)
place(music, strings([note(n) for n in (53, 57, 60, 64)], TEAR - SAW, 900), SAW + 0.25, 0.4)
# the tune again, slow, all the way through
b_ = PH / 6
tune(P1, LEN, TEAR - b_, b_, box_, 0.4)
place(music, strings([note(n) for n in (48, 55, 60, 64)], PH * 0.6, 1100), TEAR - 0.1, 0.5)
place(music, strings([note(n) for n in (43, 55, 59, 62)], PH * 0.6, 1100), TEAR + PH * 0.45, 0.5)
tune(P2, LEN, LAKE - b_, b_, box_, 0.42)
place(music, strings([note(n) for n in (43, 55, 59, 65)], PH * 0.62, 1300), LAKE - 0.1, 0.55)
place(music, strings([note(n) for n in (48, 55, 60, 64, 67)], PH * 0.75, 1700), LAKE + PH * 0.45, 0.7)
sw = t_(1.1)
place(music, bp(noise(1.1), 3000, 11000) * (sw / 1.1) ** 2.4, WIDE - 1.1, 0.12)
tune(P3, LEN3, WIDE - b_, b_, box_, 0.5)
tune(P3, LEN3, WIDE - b_, b_, flute, 0.95)
place(music, strings([note(n) for n in (41, 53, 57, 60, 65, 69, 72)], PH * 0.62, 3200), WIDE - 0.18, 1.7)
place(music, strings([note(n) for n in (45, 53, 57, 60, 65, 69)], PH * 0.72, 2600), WIDE + PH * 0.45, 1.35)
place(music, bass(note(41), 1.6), WIDE, 0.6)
for k in range(20):
    place(music, glock(note([77, 81, 84, 89, 93][int(rs.integers(5))] + 12), 1.2), WIDE + 0.1 * k + 0.05 * rs.random(), 0.07)
at = MORN - b_
for n, d in zip(P4, (0.28, 0.1, 0.3, 0.32, LAND - MORN - 0.62, 1.4)):
    place(music, glock(note(n + 12), 1.5), at, 0.42)
    at += d
place(music, strings([note(n) for n in (48, 55, 60, 64)], 0.9, 1400), MORN - 0.15, 0.55)
place(music, strings([note(n) for n in (43, 55, 59, 65)], 0.8, 1400), MORN + 0.45, 0.5)
place(music, strings([note(n) for n in (48, 55, 60, 64, 67)], 1.5, 1600), LAND - 0.1, 0.6)
happy(HATON + 0.02, DUR, 1.0)

duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.04)

# ---- sounds ----
win_ = lambda d, p=1.0: np.sin(np.pi * t_(d) / d) ** p


def wings(d, f=175, wob=9, shape=None):
    t = t_(d)
    ph = 2 * np.pi * np.cumsum(f + wob * np.sin(2 * np.pi * 6.3 * t) + 5 * np.sin(2 * np.pi * 13.7 * t)) / SR
    x = sum(np.sin(k * ph + k) / k ** 0.8 for k in range(1, 12)) + bp(noise(d), 900, 5000) * (0.5 + 0.5 * np.sin(ph)) * 1.2
    return bp(x, 260, 4200) * (win_(d, 0.5) if shape is None else shape(t / d))


def trill(ns, step=0.085, dur=0.13):
    """her voice: she has no mouth, so she hums with her wings"""
    out = np.zeros(int((step * len(ns) + dur + 0.05) * SR))
    for i, n in enumerate(ns):
        t = t_(dur)
        f = note(n) * (1 + 0.035 * np.sin(2 * np.pi * 31 * t))
        x = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / dur) ** 0.7
        i0 = int(i * step * SR)
        out[i0:i0 + len(x)] += x
    return out


sq = lambda d, f: bp(noise(d), 700, 3800) * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(f + 40 * t_(d)) / SR)) * win_(d, 1.4)
write("wings.wav", wings(0.75))
write("arrive.wav", wings(0.8, 190, 26, lambda k: (0.15 + k) * np.minimum(1, (1 - k) / 0.08)))
write("happy.wav", trill([86, 90, 93, 98]))
write("coo.wav", trill([88, 85, 81], 0.14, 0.22))
write("ask.wav", trill([81, 88], 0.13, 0.2))
write("boop.wav", pop(260, 900, 0.16))
write("pop.wav", pop(420, 1500, 0.14))
write("tap.wav", pizz(620, 0.12) + bp(noise(0.12), 1500, 6000) * np.exp(-t_(0.12) * 70) * 0.5)
t = t_(0.42)
hf = 330 + 190 * np.minimum(1, t / 0.12) - 60 * np.maximum(0, t - 0.3) / 0.12
hp_ = 2 * np.pi * np.cumsum(hf + 14 * np.sin(2 * np.pi * 38 * t)) / SR
write("horn.wav", bp(sum(np.sin(k * hp_) / k ** 0.5 for k in range(1, 9)), 350, 4500) * np.minimum(1, t / 0.02) * np.minimum(1, (0.42 - t) / 0.06))
write("popper.wav", bp(noise(0.5), 500, 9000) * np.exp(-t_(0.5) * 26) * 1.2 + np.sin(2 * np.pi * np.cumsum(420 - 500 * t_(0.5)) / SR) * np.exp(-t_(0.5) * 30))
ck = sfx_thud(0.4, 150)
sq3 = sq(0.3, 24)
ck[: len(sq3)] += sq3 * 0.8
write("cake.wav", ck)
write("squish.wav", sq(0.34, 26) + np.sin(2 * np.pi * np.cumsum(260 - 300 * t_(0.34)) / SR) * win_(0.34) * 0.35)
t = t_(0.42)
write("boing.wav", np.sin(2 * np.pi * np.cumsum(240 + 260 * t / 0.42 + 40 * np.sin(2 * np.pi * 17 * t)) / SR) * np.exp(-t * 6))
write("chomp.wav", chomp(0.24))
write("clink.wav", glock(2300, 0.35) * 0.7 + glock(3170, 0.35) * 0.5)
write("burp.wav", burp(0.75))
write("splash.wav", splash(1.7, 0.7))
write("whoosh.wav", sfx_whip(0.45))
write("wind.wav", wind(2.2, 350, 2600, False) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.1 * t_(2.2))))
t = t_(0.34)
write("gull.wav", bp(sum(np.sin(2 * np.pi * k * np.cumsum(1150 + 420 * np.sin(np.pi * t / 0.34)) / SR) / k for k in range(1, 6)), 800, 5200) * win_(0.34, 0.8))
write("tick.wav", tock(1900, 0.08))
write("tock.wav", tock(1450, 0.09))
write("stop.wav", lp(noise(0.35), 1400) * np.exp(-t_(0.35) * 9) * 0.5 + np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t_(0.35) * 5)) / SR) * np.exp(-t_(0.35) * 6))
write("sniff.wav", bp(noise(0.28), 1200, 5200) * win_(0.28, 1.5) * 0.7)
write("drip.wav", np.sin(2 * np.pi * np.cumsum(700 + 2600 * t_(0.12)) / SR) * np.exp(-t_(0.12) * 38))
write("wipe.wav", bp(noise(0.3), 700, 3200) * win_(0.3, 2) * 0.7)
write("hug.wav", bp(noise(0.5), 300, 1800) * win_(0.5, 2) * 0.8)


def sparkle(d, n, lo, hi, up=True):
    out = np.zeros(int((d + 1.0) * SR))
    for i in range(n):
        k = i / n
        f = lo * (hi / lo) ** (k if up else rs.random())
        x = glock(f * (1 + 0.04 * rs.standard_normal()), 0.9) * (0.4 + 0.6 * rs.random())
        i0 = int((k * d + 0.02 * rs.random()) * SR)
        out[i0:i0 + len(x)] += x
    return out


sh = sparkle(0.9, 26, 900, 4200)
air = bp(noise(1.5), 4000, 12000) * win_(1.5, 2) * 0.5
sh[: len(air)] += air
write("shimmer.wav", sh)
write("swarm.wav", sparkle(2.0, 60, 1400, 4600, False) * 0.7)
write("pat.wav", bp(noise(0.16), 300, 2200) * np.exp(-t_(0.16) * 34) + pizz(330, 0.16) * 0.5)
bd = np.zeros(int(2.4 * SR))
for at, f0, n in [(0.05, 3300, 3), (0.62, 4100, 4), (1.35, 3000, 2), (1.75, 3900, 3)]:
    for j in range(n):
        tt = t_(0.085)
        x = np.sin(2 * np.pi * np.cumsum(f0 + 900 * np.sin(np.pi * tt / 0.085) + 180 * j) / SR) * win_(0.085, 1.2)
        i0 = int((at + j * 0.105) * SR)
        bd[i0:i0 + len(x)] += x * rs.uniform(0.6, 1)
write("birds.wav", bd)
sp = np.zeros(int(0.75 * SR))
for j in range(15):
    x = tock(1500 + 90 * j, 0.05)
    i0 = int((0.62 * (j / 15) ** 0.8) * SR)
    sp[i0:i0 + len(x)] += x
write("spin.wav", sp)
write("ding.wav", ding(1046, 1.2) + ding(1568, 1.2) * 0.7)
print("sfx done")
