"""The Rain Cloud: it follows him, he shouts at it, his house burns, it gives everything it has. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "cloud"
setup(NAME, 211, bpm=112)
LINES = [
    ("hook", "A rain cloud's been following Pip for three days.", 0.06, 1.16),
    ("umb", "He opens his umbrella. It squeezes in.", 0.16, 1.26),
    ("run", "He runs. It thinks that's a game.", 0.5, 1.2),
    ("door", "He locks the door. It uses the chimney.", 0.3, 1.24),
    ("shout", "Leave me alone!", 0.62, 1.0, None, PIP),
    ("does", "So it does.", 0.75, 0.95),
    ("night", "That night, his house catches fire.", 1.1, 1.12),
    ("made", "Then Pip remembers how clouds are made.", 7.55, 1.1),
    ("ever", "Now it follows him everywhere.", 3.1, 1.1),
    ("good", "Good.", 0.22, 0.95, None, PIP),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=1.3), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

b = lambda k, i: W(k, i)
UMB, RUN, DOOR, SHOUT = S("umb") - 0.1, S("run") - 0.12, S("door") - 0.14, S("shout") - 0.2
SQZ, GAME, SLAM, CHIM = b("umb", 4) - 0.02, b("run", 2) - 0.02, b("door", 1) + 0.02, b("door", 4) + 0.1
HURT, NIGHT = E("shout") + 0.1, S("night") - 0.12
WINC = E("night") + 0.1
WOW = WINC + 1.12
BURST, CU = WOW + 0.5, WOW + 2.2
REACH = CU + 1.1
LAST = REACH + 0.85
HISS = LAST + 0.94
MADE, IDEA, KET = S("made") - 0.42, b("made", 2) - 0.05, E("made") + 0.1
WAKE, NOSE, EVER = KET + 1.55, KET + 2.5, S("ever") - 0.12


def tune(at, step, notes, g=0.3, oct=12, inst=glock, d=1.2):
    """the cloud's own little tune. None is a rest"""
    for i, n in enumerate(notes):
        if n is not None and at + i * step < DUR - 0.03:
            place(music, inst(note(n + oct), d), at + i * step, g)


CLOUDY = [67, 72, 74, 76, None, 74, 72, 69, None, 72, 74, 79]
SOFT = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67)]
# a nuisance: plucky and cross, with the cloud's tune skipping happily over the top
comedy(0, RUN, SOFT, 1.0)
tune(0.3, BEAT / 2, CLOUDY, 0.2)
tune(SQZ, BEAT / 2, CLOUDY, 0.24)
chase(RUN, DOOR, 48, 0.9)
tune(GAME, BEAT / 4, CLOUDY, 0.24)
comedy(CHIM + 0.2, SHOUT, [(57, 60, 64, 69)], 1.0)
place(music, sfx_riser(0.6, 200, 900), SHOUT - 0.35, 0.25)
# sorry
tune(HURT + 0.05, 0.31, [76, 74, 72, 69, None, 72, 71, 67], 0.27, 12, glock, 1.8)
pad([57, 60, 64], HURT, HURT + 1.2, 1000, 0.42)
pad([53, 57, 60], HURT + 1.2, NIGHT, 900, 0.42)
# the fire
place(music, braam(55, 2.0), NIGHT, 0.55)
pad([45, 48, 52, 57], NIGHT, WOW, 700, 0.62)
heart(NIGHT + 0.2, WOW, 92, 128, 0.7)
for i in range(int((WINC - NIGHT) / 0.134)):
    place(music, pizz(note(45 + [0, 0, 3, 0, 5, 0, 3, 2][i % 8]), 0.2), NIGHT + i * 0.134, 0.3)
tune(WINC + 0.1, 0.17, [67, 72, 74, 76], 0.26)
place(music, sfx_riser(BURST - WINC - 0.2, 200, 1900), WINC + 0.2, 0.4)
# everything it has
BIG = [(53, 57, 60, 65), (55, 59, 62, 67), (57, 60, 64, 69), (60, 64, 67, 72)]
step = (LAST - BURST) / 4
place(music, braam(87.3, 1.6), BURST, 0.6)
for i, ch in enumerate(BIG):
    at, fall = BURST + i * step, (1, 1.05, 0.95, 0.7)[i]
    place(music, strings([note(n) for n in ch] + [note(n + 12) for n in ch[1:]], step + 0.7, 3000), max(0, at - 0.12), 1.35 * fall)
    place(music, bass(note(ch[0] - 12), step), at, 0.6 * fall)
    place(music, tom(98, 0.8), at, 0.7 * fall)
    place(music, tom(82, 0.6), at + step * 0.62, 0.45 * fall)
lead = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (1.8, 76), (2, 76), (2.5, 74), (3, 72), (3.6, 67)]
for i, (p, n) in enumerate(lead):
    q = lead[i + 1][0] if i + 1 < len(lead) else 4
    place(music, strings([note(n), note(n + 12)], (q - p) * step + 0.5, 4200), BURST + p * step - 0.08, 0.95)
    place(music, glock(note(n + 12), 1.4), BURST + p * step, 0.24)
pad([60, 67], LAST - 0.1, HISS - 0.2, 900, 0.34)
tune(LAST + 0.05, 0.3, [72, 71, 67], 0.26, 12, glock, 1.6)
# nothing at all, until he looks at the puddle
tune(MADE + 0.02, 0.268, [67, 72, None, 76, None, 74, 72], 0.26, 12, glock, 1.5)
pad([60, 64, 67], IDEA - 0.1, KET, 1100, 0.42)
for i in range(7):
    place(music, pizz(note([48, 55, 60, 64, 55, 60, 64][i]), 0.35), KET + i * 0.268, 0.34)
pad([53, 57, 60, 64], KET, WAKE, 1100, 0.42)
place(music, sfx_riser(0.7, 500, 2000), WAKE - 0.7, 0.14)
pad([55, 59, 62, 67], WAKE, EVER, 1700, 0.55)
tune(WAKE, 0.12, [67, 72, 74, 76, 79], 0.3)
# the same tune as the start, but now it is his too
groove(EVER, DUR, SOFT, [(BEAT / 2 * i, n + 12, 0.4) for i, n in enumerate(CLOUDY) if n], 0.95, swing=0.02)
pad([60, 64, 67, 72], EVER, DUR - 0.2, 2400, 0.75)
tune(EVER, BEAT / 2, CLOUDY, 0.24)
duck_under(vo, depth=0.5)
music[int((HISS + 0.12) * SR): int((MADE - 0.02) * SR)] *= 0.0
finish(fade_at=DUR - 0.05)


def rain(dur, drops=150, body=0.35, f0=1400, fade=0.12):
    t = t_(dur)
    x = bp(noise(dur), f0, 8500) * body
    for _ in range(int(dur * drops)):
        at, d = rs.uniform(0, dur - 0.04), rs.uniform(0.006, 0.026)
        n0, f = int(at * SR), rs.uniform(1100, 4200)
        c = np.sin(2 * np.pi * (f * t_(d) + f * 9 * t_(d) ** 2)) * np.exp(-t_(d) * 160) * rs.uniform(0.15, 0.9)
        x[n0:n0 + len(c)] += c
    return x * np.minimum(1, t / 0.04) * np.minimum(1, (dur - t) / fade)


def coo(notes, d=0.11, vib=0.0, air=0.05):
    """the cloud has no mouth, but it does have a voice: a small round hum that slides between notes"""
    dur = d * len(notes) + 0.08
    t = t_(dur)
    f = np.interp(t, np.arange(len(notes)) * d + d * 0.3, [note(n) for n in notes]) * (1 + (0.012 + vib) * np.sin(2 * np.pi * (6.5 + 9 * (vib > 0.02)) * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.42 * np.sin(2 * ph + 0.4) + 0.12 * np.sin(3 * ph) + air * bp(noise(dur), 900, 3000)
    return x * np.minimum(1, t / 0.025) * np.minimum(1, (dur - t) / 0.07) * (0.8 + 0.2 * np.sin(np.pi * t / d) ** 2)


write("rainA.wav", rain(UMB + 0.02, 170, 0.3))
write("rainB.wav", rain(SQZ - UMB, 160, 0.3))
write("tap.wav", rain(SQZ - UMB - 0.7, 120, 0.12, 900) + lp(rain(SQZ - UMB - 0.7, 160, 0.1, 500), 900) * 1.6)
write("rainC.wav", rain(RUN - SQZ - 0.3, 170, 0.32))
write("rainD.wav", rain(DOOR - RUN, 170, 0.32))
write("rainE.wav", rain(SHOUT + 0.35 - (E("door") - 0.12), 150, 0.24))
write("rainF.wav", rain(DUR - EVER, 130, 0.2, fade=0.05))
big = rain(LAST - BURST, 420, 0.75, 900, 1.0) + bp(noise(LAST - BURST), 170, 1500) * 0.85
write("pour.wav", big * np.interp(t_(LAST - BURST), [0, 0.06, CU - BURST, REACH - BURST, LAST - BURST], [0.2, 1.25, 0.9, 0.55, 0.12]))
write("sizzle.wav", hp(noise(3.4), 3200) * np.minimum(1, t_(3.4) / 0.25) * np.exp(-t_(3.4) * 0.9) * 0.7)
write("hiss.wav", hp(noise(0.85), 2600) * np.minimum(1, t_(0.85) / 0.012) * np.exp(-t_(0.85) * 5.2))
write("blaze.wav", fire(WOW - NIGHT + 0.6, 0.6))
bl = fire(LAST - WOW, 0.55)
write("blaze2.wav", bl * np.interp(t_(LAST - WOW), [0, 0.5, 1.2, 2.4, LAST - WOW], [1, 1, 0.6, 0.35, 0.1])[: len(bl)])
write("ember.wav", fire(0.95, 0.15))
write("roomtone.wav", lp(noise(1.2), 420) * 0.1 * np.sin(np.pi * t_(1.2) / 1.2))
write("splat.wav", bp(noise(0.16), 350, 4200) * np.exp(-t_(0.16) * 28) + lp(noise(0.16), 260) * np.exp(-t_(0.16) * 30) * 1.3 + rain(0.16, 120, 0.05) * 0.5)
write("skid.wav", bp(noise(0.3), 500, 3000) * np.exp(-t_(0.3) * 11) * np.minimum(1, t_(0.3) / 0.02) + rain(0.3, 90, 0.1) * 0.5)
write("click.wav", bp(noise(0.05), 1500, 8000) * np.exp(-t_(0.05) * 90) + tock(1500, 0.05) * 0.5)
write("umbrella.wav", fwoom(0.5) * 0.25 + bp(noise(0.5), 250, 2600) * np.exp(-t_(0.5) * 16) + pop(260, 700, 0.5) * 0.5)
write("squish.wav", bp(noise(0.4), 500, 3000) * np.sin(np.pi * t_(0.4) / 0.4) ** 2 * 0.4 + stretch(0.4, 300, 560) * 0.4)
write("happy.wav", coo([74, 79, 76, 83], 0.085))
write("wee.wav", coo([72, 76, 79, 84, 88, 84, 81], 0.085))
write("ask.wav", coo([74, 73, 79], 0.1))
write("sad.wav", coo([79, 77, 74, 71], 0.16, 0.02))
write("bye.wav", coo([72, 69], 0.2, 0.015) * 0.8)
write("brave.wav", coo([72, 72, 79], 0.1))
write("effort.wav", coo([76, 77, 78, 78, 79, 79, 78, 76, 74], 0.24, 0.05) * np.linspace(1, 0.6, int((0.24 * 9 + 0.08) * SR)))
write("tiny.wav", coo([81, 79, 74], 0.12, 0.03) * 0.8)
write("hello.wav", coo([79, 84, 81, 88], 0.09))
write("giggle.wav", coo([84, 81, 86, 81, 86, 83, 88], 0.07))
write("whoosh.wav", sfx_whip(0.4))
write("step.wav", sfx_step())
write("slam.wav", bp(noise(0.5), 160, 2400) * np.exp(-t_(0.5) * 17) * 1.3 + sfx_thud(0.5, 150) * 1.1)
write("lock.wav", np.concatenate([tock(900, 0.07) + bp(noise(0.07), 1500, 6000) * np.exp(-t_(0.07) * 60), tock(620, 0.09) + bp(noise(0.09), 900, 5000) * np.exp(-t_(0.09) * 50)]))
write("phew.wav", bp(noise(0.5), 500, 2600) * np.sin(np.pi * t_(0.5) / 0.5) ** 1.5 * 0.7)
write("rattle.wav", sum(np.pad(tock(300 + 90 * (i % 3), 0.08) + bp(noise(0.08), 200, 1500) * np.exp(-t_(0.08) * 40), (int(i * 0.055 * SR), int((0.6 - i * 0.055) * SR))) [: int(0.6 * SR)] for i in range(7)))
write("poof.wav", bp(noise(0.7), 180, 1800) * np.minimum(1, t_(0.7) / 0.01) * np.exp(-t_(0.7) * 7) * 1.4 + pop(200, 520, 0.7) * 0.4)
write("shake.wav", bp(noise(0.34), 700, 3400) * (0.5 + 0.5 * np.sin(2 * np.pi * 21 * t_(0.34))) * np.sin(np.pi * t_(0.34) / 0.34))
write("blip.wav", np.sin(2 * np.pi * np.cumsum(700 + 2600 * t_(0.12)) / SR) * np.exp(-t_(0.12) * 38))
write("drop.wav", (np.sin(2 * np.pi * np.cumsum(620 + 3400 * t_(0.5) * np.exp(-t_(0.5) * 9)) / SR) * np.exp(-t_(0.5) * 16)) + 0.25 * np.roll(np.sin(2 * np.pi * 1150 * t_(0.5)) * np.exp(-t_(0.5) * 12), int(0.12 * SR)) * (t_(0.5) > 0.12))
cg = lambda f, d: (bp(noise(d), 350, 2600) * 0.9 + growl(d, f, 0.1) * 0.6) * np.exp(-t_(d) * 13) * np.minimum(1, t_(d) / 0.008)
write("cough.wav", np.concatenate([cg(170, 0.19), np.zeros(int(0.07 * SR)), cg(150, 0.26)]))
write("crash.wav", crash(1.2))
write("creak.wav", creak(0.5, 260, 520))
write("fling.wav", bp(noise(0.4), 200, 2600) * np.exp(-t_(0.4) * 14) + sfx_thud(0.4, 160) * 0.8 + wind(0.4, 300, 2200, False) * 0.5)
write("inhale.wav", wind(0.5, 500, 3400, True))
write("burst.wav", splash(1.4, 0.6) * 1.1 + fwoom(1.4) * 0.4)
write("ding.wav", ding(1046, 1.0) + ding(1568, 1.0) * 0.7)
write("scoop.wav", gurgle(0.6, 26) + splash(0.6, 0.1) * 0.5)
write("clank.wav", (ding(880, 0.5) * 0.4 + ding(1390, 0.5) * 0.25) * np.exp(-t_(0.5) * 9) + tock(500, 0.5) if False else np.pad(tock(520, 0.1), (0, int(0.3 * SR))) + ding(1180, 0.4)[: int(0.1 * SR) + int(0.3 * SR)] * 0.3)
write("gas.wav", bp(noise(0.5), 250, 2200) * np.minimum(1, t_(0.5) / 0.03) * np.exp(-t_(0.5) * 6) + pop(150, 300, 0.5) * 0.4)
write("simmer.wav", gurgle(1.0, 30) * np.linspace(0.3, 1, int(1.0 * SR)))
t = t_(1.35)
wf = np.interp(t, [0, 0.45, 1.0, 1.35], [1300, 2050, 2150, 1750]) * (1 + 0.012 * np.sin(2 * np.pi * 14 * t))
write("whistle.wav", (np.sin(2 * np.pi * np.cumsum(wf) / SR) + 0.35 * np.sin(2 * np.pi * np.cumsum(wf * 1.503) / SR) + bp(noise(1.35), 1800, 5200) * 0.3) * np.interp(t, [0, 0.35, 0.9, 1.35], [0, 0.8, 0.9, 0]))
write("steam.wav", hp(noise(1.6), 3000) * np.sin(np.pi * t_(1.6) / 1.6) * 0.5)
write("twinkle.wav", sum(np.pad(glock(note(n), 0.8), (int(i * 0.05 * SR), int((0.3 - i * 0.05) * SR)))[: int(1.05 * SR)] for i, n in enumerate((84, 88, 91, 96))))
write("laugh.wav", say("Ha ha ha!", PIP, 1.15))
