"""Voiceover, music and SFX for "1p doubled every day vs £1 million" (V2 format, PLAYBOOK v4).

Run: python3 scripts/make_penny_audio.py -> public/penny/*.wav and src/penny/vo.json
Maths: day n you are given 2^(n-1) p, total after n days = 2^n - 1 p.
  day 10 £10.23 | day 20 £10,485.75 | day 25 £335,544.31 | day 27 £1,342,177.27 (beats £1m) | day 30 £10,737,418.23
UK 1p (Royal Mint): 3.56 g, 1.65 mm thick. Stack of the total:
  day 10 1.69 m | day 20 1.73 km | day 25 55 km | day 28 443 km (ISS orbits ~410 km) | day 30 1,772 km, 3,800 tonnes.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("penny", 3011, bpm=118)

LEM = "bm_george"
LINES = [
    ("hook", "This stack of pennies goes past the space station.", 0.15, 1.15),
    ("pick", "A million pounds now, or a penny doubled every day for a month? Pick one.", 0.3, 1.2),
    ("lem", "Million. Obviously.", 0.25, 1.05, None, LEM),
    ("d10", "Day ten. Ten pounds.", 0.1, 1.2),
    ("laugh", "Ha! Ten quid, mate.", 0.2, 1.1, None, LEM),
    ("d20", "Day twenty. Ten thousand.", 0.15, 1.2),
    ("d25", "Day twenty-five. Three hundred thousand.", 0.15, 1.2),
    ("d27", "Day twenty-seven. One point three million.", 0.2, 1.2),
    ("wait", "Wait, what?", 0.25, 1.05, None, LEM),
    ("d28", "Day twenty-eight, it passes the space station.", 0.2, 1.2),
    ("d30", "Day thirty. Ten point seven million pounds.", 0.35, 1.15),
    ("switch", "Can I switch?", 0.3, 1.05, None, LEM),
    ("no", "No.", 0.0, 1.0),
]
vo, META, TOTAL = voice("penny", LINES, speed=1.27)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.5
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
S = lambda k: L[k]["start"]
PICK, LEMS, D10, D20, D25, D27, WAIT, D28, D30, SW = (S(k) for k in ["pick", "lem", "d10", "d20", "d25", "d27", "wait", "d28", "d30", "switch"])

# hook: a hit and a big low drone
place(music, sfx_boom(2.0) * 0.6, 0.0, 0.5)
place(music, strings([note(38), note(45), note(50)], PICK, 1100), 0.0, 0.35)
# the choice: ticking clock, game-show tension
for i, at in enumerate(np.arange(PICK, D10, BEAT / 2)):
    place(music, sfx_tick(), at, 0.35)
    if i % 2 == 0:
        place(music, sub(note(33), BEAT * 0.4), at, 0.3)
# the days: a groove that gets busier every milestone
groove(D10, D25, [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]], gain=0.55, hats=True)
place(music, sfx_riser(D27 - D25, 200, 2600) * 0.7, D25, 0.4)
for i, at in enumerate(np.arange(D25, D27, BEAT / 4)):
    place(music, kick(0.2), at, 0.25 + 0.2 * (at - D25) / (D27 - D25))
# overtake: stinger + full drums
place(music, sfx_stinger((220, 277, 330), 1.6), D27 + 0.9, 0.5)
for i, at in enumerate(np.arange(D27 + 0.9, D30, BEAT / 2)):
    place(music, kick(0.35) if i % 2 == 0 else tom(150, 0.18), at, 0.45 if i % 2 == 0 else 0.2)
arp(D27 + 0.9, D30, [[69, 72, 76], [65, 69, 72], [67, 71, 74], [64, 67, 71]], step=BEAT / 4, octave=12, g=0.07, bright=1.1)
gain(D30 - 0.35, D30, 0.0)
# day 30: huge, then smug groove to the end
place(music, sfx_boom(2.5) * 0.6, D30, 0.55)
place(music, strings([note(45), note(52), note(57), note(61)], DUR - D30, 1800), D30, 0.4)
for i, at in enumerate(np.arange(SW, DUR, BEAT / 2)):
    place(music, pizz(note([69, 72, 76, 72][i % 4])), at, 0.25)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# coin: two bright metallic partials
d = 0.5
t = t_(d)
write("coin.wav", (np.sin(2 * np.pi * 3150 * t) * 0.5 + np.sin(2 * np.pi * 4720 * t) * 0.35 + np.sin(2 * np.pi * 6890 * t) * 0.2) * np.exp(-t * 9) * 0.6)
# cash register
write("kaching.wav", np.concatenate([bp(noise(0.08), 1500, 6000) * 0.6, glock(note(96), 0.7) * 0.8 + glock(note(100), 0.7) * 0.5]))
# coins pouring: many random clinks
d = 1.6
t = t_(d)
pour = np.zeros(len(t))
rng = np.random.default_rng(4)
for _ in range(90):
    at = rng.uniform(0, d - 0.15)
    f = rng.uniform(2500, 6000)
    i0 = int(at * SR)
    tt = t_(0.12)
    pour[i0 : i0 + len(tt)] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 40) * rng.uniform(0.1, 0.3)
write("pour.wav", pour * env(t, d, 0.05, 0.4))
write("laugh.wav", sfx_gasp(0.5))
write("ding.wav", glock(note(88), 1.2))
write("rise.wav", sfx_riser(1.2, 300, 3000) * 0.6)
write("thud.wav", sfx_thud(0.5, 55))
write("gasp.wav", sfx_gasp(0.6))
print("wrote", sorted(os.listdir(OUT)))
