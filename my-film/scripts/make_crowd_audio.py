"""Voiceover, music and SFX for "This is every human alive" (PLAYBOOK v6: works on mute, big reveal).

Run: python3 scripts/make_crowd_audio.py -> public/crowd/*.wav and src/crowd/vo.json
Maths:
  8.2e9 people x 62 kg = 5.08e11 kg; at 985 kg/m3 that is 5.16e8 m3 -> a solid ball 995 m across ("one kilometre wide").
  World ocean area 3.61e14 m2. 5.16e8 / 3.61e14 = 1.43e-6 m = 0.0014 mm of sea level.
  A human hair is ~0.07 mm thick -> ~50 times thicker than the rise.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("crowd", 5150, bpm=112)

LEM = "bm_george"
LINES = [
    ("hook", "This is every human alive.", 0.22, 1.08),
    ("you", "All eight billion. And that's you.", 0.1, 1.2),
    ("elbow", "Your elbow's in my eye.", 0.2, 1.2, None, LEM),
    ("km", "Squashed together, we're only one kilometre wide.", 0.25, 1.2),
    ("drop", "Now drop us in the ocean.", 0.25, 1.12),
    ("guess", "How much does the sea rise?", 1.55, 1.14),
    ("this", "This much.", 0.75, 1.05),
    ("hair", "Fifty times thinner than a hair.", 0.45, 1.12),
    ("love", "Everyone you love. Everyone you hate.", 0.3, 1.08),
    ("end", "And the ocean didn't even notice.", 0.9, 1.02),
]
vo, META, TOTAL = voice("crowd", LINES, speed=1.2)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
HIT = E("guess") + 0.62  # the ball meets the sea


def braam(f=55, dur=1.8):
    t = t_(dur)
    x = np.zeros_like(t)
    for det in (0.994, 1.0, 1.007):
        for h in range(1, 14):
            x += np.sin(2 * np.pi * f * det * h * t + h) / h ** 0.9
    x = lp(x, 1500) * np.minimum(1, t / 0.03) * np.exp(-t * 1.5)
    return np.tanh(x * 0.6)


def pad(ns, a, b, br=1300, g=0.4):
    place(music, strings([note(n) for n in ns], b - a + 0.5, br), a, g)


# awe: one huge chord, then a warm walking groove
place(music, braam(49, 1.8), 0.0, 0.8)
pad([43, 55, 62, 67, 71], 0.0, S("you"), 2600, 0.55)
place(music, sfx_riser(1.1, 300, 2400), S("you"), 0.35)
groove(S("elbow"), S("drop"), [[55, 59, 62, 66], [52, 55, 59, 62]], gain=0.55, hats=True, kicks=True)
arp(S("km"), S("drop"), [[67, 71, 74], [64, 67, 71]], step=BEAT / 4, g=0.08)
# the drop: everything climbs, then nothing at all before impact
at, step, n = S("drop"), 0.45, 38
while at < HIT - 0.35:
    place(music, tom(70 + 40 * (at - S("drop")) / (HIT - S("drop")), 0.4), at, 0.6)
    at += step
    step = max(0.09, step * 0.88)
pad([50, 57, 62, 65], S("drop"), HIT - 0.35, 1800, 0.45)
place(music, sfx_riser(HIT - 0.35 - S("guess"), 160, 2600), S("guess"), 0.6)
music[int((HIT - 0.33) * SR):] = 0
place(music, braam(41.2, 2.0), HIT, 0.9)
# this much: silence, one tiny glock
place(music, glock(note(96), 1.0), S("this") + 0.25, 0.55)
for i, m_ in enumerate([91, 88, 84]):
    place(music, glock(note(m_), 0.8), S("hair") + i * 0.32, 0.35)
# the ending: slow piano-ish chords that thin out as we leave
seq = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 53, 60, 69], [43, 55, 62, 67]]
at = S("love") - 0.15
k = 0
while at < DUR - 0.3:
    ch = seq[k % 4]
    place(music, ep([note(n) for n in ch], 2.4), at, 0.75)
    place(music, pluck(note(ch[-1] + 12), 1.2, 0.5), at + BEAT, 0.2)
    at += 1.22
    k += 1
pad([48, 60, 67, 76], S("love") - 0.1, DUR - 0.2, 1500, 0.4)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.35)

write("hit.wav", sfx_boom(3.0))
d = 3.2
t = t_(d)
write("splash.wav", (bp(noise(d), 200, 6000) * np.exp(-t * 1.5) * np.minimum(1, t / 0.06) + lp(noise(d), 260) * np.exp(-t * 2.4) * 1.6))
d = 2.4
t = t_(d)
f = 1500 * np.exp(-t * 0.8)
write("fall.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.2) * 0.4 + bp(noise(d), 200, 1800) * (t / d) ** 2 * 0.5)
write("zoom.wav", sfx_whip(1.0) + np.pad(sfx_riser(0.9, 200, 1800), (0, int(SR) - int(0.9 * SR))) * 0.8)
write("whoosh.wav", sfx_whip(0.5))
write("squish.wav", bp(noise(0.4), 300, 1600) * np.exp(-t_(0.4) * 9) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 31 * t_(0.4)))))


def crowd(dur=3.0):
    """a murmuring crowd: many formant-filtered voices at random pitches"""
    t = t_(dur)
    x = np.zeros_like(t)
    for i in range(26):
        f0 = rs.uniform(110, 330) * (1 + 0.04 * np.sin(2 * np.pi * rs.uniform(1, 4) * t + rs.uniform(0, 6)))
        ph = 2 * np.pi * np.cumsum(f0) / SR
        v = sum(np.sin(k * ph) / k for k in range(1, 7))
        am = np.clip(np.sin(2 * np.pi * rs.uniform(1.5, 4.5) * t + rs.uniform(0, 6)), 0, 1)
        x += v * am
    x = bp(x, 350, 2400)
    return x / np.max(np.abs(x)) * np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.4)


write("crowd.wav", crowd(3.2))
d = 5.0
t = t_(d)
write("sea.wav", lp(bp(noise(d), 120, 2600), 1800) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.33 * t)) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.8))
write("plip.wav", np.sin(2 * np.pi * np.cumsum(900 + 1400 * t_(0.12) / 0.12) / SR) * np.exp(-t_(0.12) * 26))
write("tick.wav", sfx_tick())
print("HIT", round(HIT, 3), "wrote", sorted(os.listdir(OUT)))
