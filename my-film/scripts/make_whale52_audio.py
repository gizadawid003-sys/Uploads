"""The whale with the wrong note. True: a whale call at about 52 hertz, far above blue and fin whales, first picked up in 1989 by
US Navy underwater microphones, never seen for certain. 52 Hz is a low G sharp (51.9 Hz), which a tuba can play."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "whale52"
setup(NAME, 152, bpm=76)
LINES = [
    ("hook", "This whale is real. And it sings the wrong note.", 0.06, 1.1),
    ("low", "Blue whales sing down here. This one sings up here.", 0.24, 1.12),
    ("navy", "The Navy picked it up in 1989.", 0.32, 1.12, "The Navy picked it up in nineteen eighty nine."),
    ("face", "Nobody even knows what it looks like.", 0.25, 1.12),
    ("sharp", "But that note is a G sharp.", 0.42, 1.08),
    ("tuba", "And a tuba can play a G sharp.", 0.24, 1.08),
    ("sorry", "Sorry!", 1.3, 1.1, None, PIP),
    ("nights", "Night after night. Nothing.", 0.42, 1.0),
    ("last", "So he plays one last note.", 0.5, 0.98),
    ("hi", "Hi.", 7.55, 0.85, None, PIP),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=2.2), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit
from scipy.signal import fftconvolve

LOW, NAVY, FACE, SHARP, TUBA = S("low") - 0.14, S("navy") - 0.16, S("face") - 0.06, S("sharp") - 0.12, S("tuba") - 0.12
UP, ODD, GS = W("low", 5) - 0.05, W("navy", 2), W("sharp", 5)
BLAT, NIGHTS, NOTHING, LAST = E("tuba") + 0.16, S("nights") - 0.14, W("nights", 3) - 0.08, S("last") - 0.16
NOTE = E("last") + 0.02
AERIAL, QUIET = NOTE + 0.62, NOTE + 2.2
ANSWER = QUIET + 0.95
BREACH = ANSWER + 1.3
CALM = BREACH + 2.3
HI, REPLY = S("hi"), E("hi") + 0.12
F52 = 52.0  # the real note; phones cannot play it, so every voice below is built on strong harmonics of it
GSH = 51.913


def hall(x, dur=2.6, wet=0.4, bright=3200, pre=0.02):
    """a big dark space"""
    n = int(dur * SR)
    tt = np.arange(n) / SR
    ir = lp(rs.standard_normal(n), bright) * np.exp(-tt * 6.9 / dur)
    ir[: int(pre * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    y = fftconvolve(np.concatenate([x, np.zeros(n)]), ir)[: len(x) + n]
    return np.concatenate([x, np.zeros(n)]) + wet * y


def whale(dur, glide=0.0, f=F52, vib=0.5, breath=0.12, attack=0.25, rel=0.5):
    """the call: a slow, reedy moan on 52 Hz. The energy sits on 104, 156, 208, 312, 416 Hz so a phone can sing it"""
    t = t_(dur)
    k = t / dur
    fr = f * 2 ** ((glide * (np.exp(-t * 5)) + 0.25 * np.sin(np.pi * k) + vib * 0.18 * np.sin(2 * np.pi * 4.3 * t) * np.minimum(1, t / 0.5)) / 12)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    amps = {1: 0.5, 2: 0.9, 3: 1.0, 4: 1.0, 5: 0.55, 6: 0.85, 8: 0.6, 9: 0.25, 10: 0.3, 12: 0.32, 16: 0.16}
    form = 0.65 + 0.35 * np.sin(2 * np.pi * 0.55 * t - 0.8)  # the mouth-ish 'oo-aw' colour
    x = np.zeros_like(t)
    for h, a in amps.items():
        x += a * np.sin(h * ph + h * 1.3) * (form if h >= 6 else 1)
    x += breath * bp(noise(dur), 200, 1300) * np.sin(np.pi * k)
    return x * np.minimum(1, t / attack) ** 1.3 * np.minimum(1, (dur - t) / rel) ** 1.2 * 0.24


def tuba(freq, dur, soft=1.0, attack=0.07, rel=0.18, vib=1.0):
    """brass: a saw whose top opens as the air comes in"""
    t = t_(dur)
    f = freq * (1 - 0.03 * np.exp(-t * 28)) * (1 + 0.0035 * vib * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - 0.35) / 0.4, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1, t / attack) * np.minimum(1, (dur - t) / rel)
    x = np.zeros_like(t)
    for h in range(1, 22):
        fc = h * freq
        if fc > 5000:
            break
        a = (1 / h ** 0.55) * np.exp(-(fc / (900 / soft)) ** 1.2) * (0.6 if h == 1 and freq < 90 else 1)
        x += a * np.sin(h * ph) * env ** (1 + 0.12 * h)
    return x * 0.3 + bp(noise(dur), 300, 1500) * env * 0.012


def blat(dur=0.85):
    """the worst note ever played on a tuba"""
    t = t_(dur)
    f = 78 * (1 + 0.16 * np.sin(2 * np.pi * 8.5 * t + 1.2 * np.sin(2 * np.pi * 3 * t))) * (1 - 0.35 * (t / dur) ** 3)
    ph = 2 * np.pi * np.cumsum(f) / SR
    buzz = np.tanh(5 * np.sin(ph) + 3 * np.sin(2 * ph + 0.7)) * (0.62 + 0.38 * np.sign(np.sin(2 * np.pi * 27 * t)))
    return (bp(buzz, 110, 1900) + 0.45 * bp(noise(dur) * (0.5 + 0.5 * np.sin(ph)), 300, 2200)) * np.minimum(1, t / 0.012) * np.minimum(1, (dur - t) / 0.09)


def wash(a, b, ns, g=0.4, br=1500, att=0.5):
    d = b - a + 0.9
    x = strings([note(n) for n in ns], d, br)
    place(music, hall(x, 2.2, 0.35), a, g)


def drops_(a, b, ns, step=0.31, g=0.16, seed=0):
    k = 0
    at = a
    while at < b - 0.05:
        place(music, glock(note(ns[(k * 5 + seed) % len(ns)] + 24), 1.4), at, g * (0.7 + 0.3 * ((k * 7) % 3) / 2))
        at += step
        k += 1


# G sharp is the floor of everything: G#m add9 at the start, E / B / F# / G#m when they find each other
wash(-0.0, LOW + 0.2, (44, 51, 56, 59, 63), 0.62, 1300)
place(music, hall(whale(1.35, 0.6), 2.4, 0.5), S("hook") + 1.45, 1.0)
drops_(0.1, LOW, (56, 59, 63, 70, 66), 0.3, 0.13)
# down here / up here
lowt = t_(UP - LOW + 0.3)
blue = sum(a * np.sin(2 * np.pi * h * 17.0 * lowt) for h, a in ((6, 0.8), (8, 0.9), (9, 0.5), (12, 0.6), (14, 0.35), (18, 0.25))) * (0.55 + 0.45 * np.sin(2 * np.pi * 1.02 * lowt - 1.2)) * np.minimum(1, lowt / 0.15) * np.minimum(1, (lowt[-1] - lowt) / 0.3)
place(music, hall(blue * 0.3, 1.6, 0.4), LOW, 1.0)
place(music, hall(whale(NAVY - UP + 0.1, -0.8, f=F52 * 2), 1.8, 0.45), UP, 0.95)
wash(LOW, NAVY + 0.1, (44, 51, 54, 58), 0.4, 900)
# 1989: a careful little spy tune in G sharp minor
sneakl = [44, 47, 49, 50, 51, 50, 49, 47]
at, k = NAVY + 0.05, 0
while at < SHARP - 0.1:
    place(music, pizz(note(sneakl[k % 8])), at, 0.62)
    if k % 2:
        place(music, pizz(note(sneakl[k % 8] + 24)), at, 0.3)
    at += 0.247
    k += 1
place(music, hall(whale(0.8, 0, f=F52 * 2, attack=0.03), 1.2, 0.3), ODD, 0.7)
# that note is a G sharp: glock, then the tuba arrives like royalty
place(music, sfx_riser(GS - SHARP, 220, 1400), SHARP, 0.35)
for j, n in enumerate((68, 80)):
    place(music, glock(note(n), 1.4), GS + 0.02 + j * 0.09, 0.42)
wash(SHARP, TUBA + 0.1, (44, 51, 56), 0.4, 1000)
for i, (n, d) in enumerate(((44, 0.3), (51, 0.3), (56, 0.3), (59, 0.75))):
    place(music, hall(tuba(note(n), d, 1.5) + 0.6 * tuba(note(n + 12), d, 1.5), 0.9, 0.25), TUBA + 0.05 + i * 0.24, 0.62)
at, k = TUBA + 1.0, 0
while at < BLAT - 0.35:
    place(music, tuba(note(44 if k % 2 == 0 else 39), 0.2, 1.1), at, 0.5)
    at += 0.24
    k += 1
# night after night: the same phrase, slower and lower each time (the toots are effects), then nothing but one string
wash(NIGHTS, NOTHING + 0.2, (44, 47, 51), 0.3, 700)
wash(NOTHING, NOTE + 0.1, (44, 51), 0.42, 620)
place(music, glock(note(75), 1.6), NOTHING + 0.35, 0.16)
place(music, glock(note(71), 1.6), NOTHING + 0.9, 0.15)
place(music, glock(note(68), 1.8), LAST + 0.55, 0.15)
# ONE LAST NOTE. A real low G sharp (51.9 Hz) with its harmonics, and the water starts to shine
n1 = hp(tuba(GSH, 2.25, 2.2, attack=0.14, rel=0.55) * 0.8 + tuba(GSH * 2, 2.25, 1.5, attack=0.18, rel=0.55) * 0.35, 140) + tuba(GSH * 4, 2.25, 1.3, attack=0.25, rel=0.6) * 0.6 + tuba(GSH * 6, 2.25, 1.0, attack=0.4, rel=0.6) * 0.16
n1 = n1 + 0.22 * tuba(GSH * 2, 2.25, 0.8, attack=0.14, rel=0.55)
place(music, hall(n1, 2.4, 0.5), NOTE, 0.95)
for i, n in enumerate((56, 63, 68, 71, 75, 80, 83, 87)):
    place(music, hall(glock(note(n), 1.5), 2.2, 0.4), NOTE + 0.05 + i * 0.27, 0.2)
wash(NOTE + 0.3, QUIET - 0.1, (56, 59, 63, 68), 0.42, 1800)
# silence is QUIET..ANSWER: only the tail and the water
# the answer: the same note, from below
place(music, hall(whale(2.0, 1.6, attack=0.35, rel=0.7), 3.6, 0.6), ANSWER, 1.35)
place(music, sfx_riser(BREACH - ANSWER - 0.1, 130, 900), ANSWER + 0.1, 0.55)
wash(ANSWER + 0.3, BREACH + 0.2, (44, 51, 56, 63), 0.6, 1500)
heart(ANSWER + 0.1, BREACH - 0.1, 90, 150, 0.4)
# up: E, B, F#, then home. Strings high and wide, tuba and whale trading G sharps underneath
prog = [((40, 52, 59, 64, 68, 71), 0.0, 1.15), ((47, 54, 59, 63, 71, 75), 1.15, 1.15), ((42, 54, 58, 61, 66, 73), CALM - BREACH, 1.0)]
for ns, a, d in prog:
    wash(BREACH + a - 0.02, BREACH + a + d, ns, 1.05, 3400)
    wash(BREACH + a - 0.02, BREACH + a + d, [n + 12 for n in ns[2:]], 0.5, 4200)
    place(music, tuba(note(ns[0]), d + 0.3, 1.2, attack=0.05, rel=0.35) + 0.7 * tuba(note(ns[0] + 12), d + 0.3, 1.2, rel=0.35), BREACH + a, 0.85)
for i, (n, a) in enumerate(((68, 0.0), (71, 0.38), (75, 0.76), (78, 1.15), (80, 1.53), (83, 1.92))):
    place(music, hall(strings([note(n), note(n + 12)], 0.95, 5200), 1.8, 0.4), BREACH + a, 0.55)
place(music, hall(whale(1.5, 2.5, f=F52 * 2, attack=0.1, rel=0.5), 2.6, 0.55), BREACH + 0.35, 1.05)
place(music, tom(70, 1.0), BREACH, 1.0)
place(music, tom(62, 1.0), BREACH + 1.15, 0.7)
# hi. They take turns now
wash(CALM + 0.7, REPLY + 0.9, (40, 52, 59, 64, 68), 0.62, 1700)
wash(REPLY + 0.75, DUR - 0.05, (44, 51, 56, 59, 63), 0.66, 1700)
drops_(CALM + 0.25, DUR - 0.2, (68, 71, 75, 78, 83), 0.42, 0.15, 2)
place(music, hall(whale(1.5, 0.8, attack=0.22, rel=0.6) + 0.5 * whale(1.5, 0.8, f=F52 * 2, attack=0.22, rel=0.6), 2.4, 0.5), REPLY, 1.15)
# story levels: the talky first half sits up, the wait really goes silent, the breach is the loudest thing
tg = np.arange(len(music)) / SR
lev = np.interp(tg, [0, NIGHTS - 0.1, NIGHTS, NOTE - 0.1, NOTE, QUIET - 0.1, QUIET + 0.35, ANSWER - 0.02, ANSWER + 0.05, BREACH - 0.05, BREACH, DUR], [2.7, 2.7, 3.4, 3.0, 1.5, 1.4, 0.07, 0.05, 1.0, 1.0, 1.15, 1.15])
music *= lev if music.ndim == 1 else (lev[:, None] if music.shape[0] == len(lev) else lev)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.12, drive=1.9)

nz = lambda d, a, b, p=1.0: bp(noise(d), a, b) * np.sin(np.pi * t_(d) / d) ** p
write("lap.wav", nz(1.4, 250, 1500, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.6 * t_(1.4))) + 0.3 * gurgle(1.4, 7))
write("eyeopen.wav", nz(0.5, 160, 900, 1.2) + 0.5 * np.sin(2 * np.pi * np.cumsum(110 + 180 * t_(0.5)) / SR) * np.sin(np.pi * t_(0.5) / 0.5))
write("gasp.wav", say("Oh!", PIP, 1.2))
write("rise.wav", nz(1.2, 300, 2600, 1.5) * 0.7 + 0.25 * sfx_riser(1.2, 160, 700))
write("rise2.wav", gurgle(1.1, 26) * (t_(1.1) / 1.1) ** 1.2 + rumble(1.1, 260) * 0.6 * (t_(1.1) / 1.1))
write("plunge.wav", splash(0.9, 0.7) * 0.7 + gurgle(0.9, 22) * 0.7)
write("bub.wav", gurgle(2.4, 9))
write("zing.wav", np.sin(2 * np.pi * np.cumsum(500 + 1500 * np.minimum(1, t_(0.5) / 0.25)) / SR) * np.exp(-t_(0.5) * 7) * 0.5 + ding(1661, 0.5) * 0.4)
tw = t_(3.0)
write("tape.wav", (bp(noise(3.0), 500, 2600) * 0.25 + np.sin(2 * np.pi * 220 * tw) * 0.05) * (0.75 + 0.25 * np.sin(2 * np.pi * 2.7 * tw)) * np.minimum(1, tw / 0.1) * np.minimum(1, (3 - tw) / 0.5))
write("pens.wav", hp(noise(1.6), 2500) * (0.5 + 0.5 * np.sin(2 * np.pi * 4.2 * t_(1.6))) ** 2 * 0.4)
write("scratch.wav", bp(noise(1.1), 1500, 6500) * (np.sin(2 * np.pi * 18 * t_(1.1)) > -0.1) * np.exp(-t_(1.1) * 1.6) + 0.3 * np.pad(ding(1245, 0.6), (0, int(1.1 * SR) - len(ding(1245, 0.6)))))
write("paper.wav", bp(noise(0.32), 1400, 8000) * np.abs(np.sin(2 * np.pi * 13 * t_(0.32))) * np.sin(np.pi * t_(0.32) / 0.32))
write("ding.wav", ding(1661, 1.0) + 0.5 * ding(830.6, 1.0))
write("whoosh.wav", sfx_whip(0.45))
write("creak.wav", creak(0.8, 120, 210))
write("inhale.wav", bp(noise(0.5), 500, 3800) * (t_(0.5) / 0.5) ** 1.3 * np.minimum(1, (0.5 - t_(0.5)) / 0.04))
write("blat.wav", blat())
write("pop.wav", pop(300, 1500, 0.18) + sfx_thud(0.18, 140) * 0.6)
write("slosh.wav", splash(0.8, 0.5) * np.sin(np.pi * t_(0.8) / 0.8))
write("plop.wav", np.sin(2 * np.pi * np.cumsum(320 + 1700 * t_(0.22) ** 1.2 * 3) / SR) * np.exp(-t_(0.22) * 16) + splash(0.8, 0.4)[: len(t_(0.22))] * np.exp(-t_(0.22) * 12) * 0.5)
write("blink.wav", tock(900, 0.08))
for nm, n, w in (("toot", 44, 1.0), ("toot2", 43.4, 1.2), ("toot3", 42.7, 1.4)):
    x = tuba(note(n), 0.4, 1.2) + 0.8 * tuba(note(n + 12), 0.4, 1.2)
    write(nm + ".wav", x * (1 - 0.12 * (w - 1) * np.sin(2 * np.pi * 9 * t_(0.4))))
write("rain.wav", hp(noise(0.55), 1500) * 0.5 * np.minimum(1, t_(0.55) / 0.04) * np.minimum(1, (0.55 - t_(0.55)) / 0.1))
write("sigh.wav", bp(noise(0.8), 500, 2400) * np.sin(np.pi * (t_(0.8) / 0.8) ** 0.6) ** 1.5)
sh = np.zeros(int(2.4 * SR))
for i, n in enumerate((92, 95, 99, 104, 107)):
    place(sh, glock(note(n), 1.2), i * 0.12)
write("shimmer.wav", sh)
rt = t_(1.2)
write("rattle.wav", bp(np.sign(np.sin(2 * np.pi * 52 * rt)) * noise(1.2), 700, 4200) * np.minimum(1, rt / 0.15) * np.exp(-rt * 1.8) * 0.7 + lp(np.sign(np.sin(2 * np.pi * 104 * rt)), 700) * 0.25 * np.exp(-rt * 2))
write("burst.wav", splash(2.6, 1.6) * 1.2 + crash(2.6) * 0.35 + sfx_boom(2.6) * 0.8 + bp(noise(2.6), 200, 4200) * np.exp(-t_(2.6) * 1.5) * 0.6)
write("pour.wav", bp(noise(2.0), 500, 6000) * np.minimum(1, t_(2.0) / 0.2) * np.exp(-t_(2.0) * 0.9) * (0.8 + 0.2 * np.sin(2 * np.pi * 11 * t_(2.0))))
write("crash.wav", splash(2.0, 2.0) + lp(noise(2.0), 500) * np.minimum(1, t_(2.0) / 0.3) * np.exp(-t_(2.0) * 2.2) * 1.4)
dz = np.zeros(int(2.6 * SR))
for i in range(60):
    p = rs.uniform(0, 2.4)
    place(dz, np.sin(2 * np.pi * rs.uniform(1400, 3600) * t_(0.06)) * np.exp(-t_(0.06) * 70), p, rs.uniform(0.1, 0.5) * np.exp(-p * 0.8))
write("drizzle.wav", dz)
print("BREACH", round(BREACH, 2), "CALM", round(CALM, 2))
