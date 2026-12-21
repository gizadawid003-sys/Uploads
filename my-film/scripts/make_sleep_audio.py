"""Voiceover, music and SFX for "What if you never slept again?" (V2 format, PLAYBOOK v5).

Run: python3 scripts/make_sleep_audio.py -> public/sleep/*.wav and src/sleep/vo.json
Facts:
  ~24 h awake performs like a blood alcohol of ~0.10% (Williamson & Feyer 2000; NIOSH): "like you're drunk".
  day 2: microsleeps - seconds-long lapses you don't notice. day 3+: perceptual distortions / hallucinations.
  Randy Gardner, 17, stayed awake 264 h (11 days), ending 8 Jan 1964; then slept ~14 h.
  Guinness stopped accepting sleep-deprivation records in the 1990s because of the health risk.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("sleep", 7211, bpm=96)

LEM = "bm_george"
LINES = [
    ("hook", "Day eleven with no sleep. Here's how you got here.", 0.2, 1.24),
    ("h24", "Twenty-four hours awake. Your brain works like you're drunk.", 0.2, 1.26),
    ("h48", "Day two. You fall asleep for seconds and don't even notice.", 0.25, 1.26),
    ("d3", "Day three. You start seeing things.", 0.15, 1.22),
    ("lem", "Oi. Go to bed.", 0.3, 1.1, None, LEM),
    ("real", "Real story: in 1964, a seventeen-year-old stayed awake for eleven days.", 0.2, 1.28, "Real story. In nineteen sixty-four, a seventeen-year-old stayed awake for eleven days."),
    ("slept", "Then he slept for fourteen hours.", 0.2, 1.22),
    ("guin", "Guinness won't even allow the record any more. Too dangerous.", 0.5, 1.26),
    ("morn", "Morning!", 0.4, 1.1, None, LEM),
]
vo, META, TOTAL = voice("sleep", LINES, speed=1.27)
L = {m["id"]: m for m in META}
# the alarm gag: leave a beat of silence before "Morning!"
DUR = TOTAL + 0.6
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
S = lambda k: L[k]["start"]
H24, H48, D3, LEMN, REAL, SLEPT, GUIN, MORN = (S(k) for k in ["h24", "h48", "d3", "lem", "real", "slept", "guin", "morn"])

# 0 s: a hit, then a lo-fi 3am groove that gets wonkier each day
place(music, sfx_boom(1.4) * 0.45, 0.0, 0.5)
groove(0.0, D3, [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60]], gain=0.5, hats=True, kicks=True, swing=0.15)
# day 3: detuned, eerie
place(music, strings([note(50), note(51), note(57)], REAL - D3, 700), D3, 0.35)
place(music, sfx_stinger((233, 277, 349), 1.0), LEMN, 0.3)
# real story: time-lapse pulse
for at in np.arange(REAL, SLEPT, BEAT / 2):
    place(music, tom(140, 0.15), at, 0.18)
arp(REAL, SLEPT, [[62, 65, 69], [60, 64, 67]], step=BEAT / 4, octave=12, g=0.06, bright=1.0)
# he sleeps: soft lullaby glock
for i, n in enumerate([74, 72, 69, 67, 69, 72]):
    place(music, glock(note(n), 0.9) * 0.5, SLEPT + i * BEAT / 2, 0.4)
place(music, strings([note(50), note(57), note(62)], MORN - SLEPT, 1200), SLEPT, 0.25)
gain(MORN - 0.9, MORN - 0.05, 0.0)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("bonk.wav", sfx_thud(0.4, 140) * 0.9)
d = 0.6
t = t_(d)
write("splash.wav", bp(noise(d), 600, 5000) * np.exp(-t * 7) * 0.9 + sfx_thud(d, 90) * 0.4)
write("snore.wav", (bp(noise(1.6), 80, 500) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.62 * t_(1.6))) ** 2) * 0.9)
# alarm clock: fast beeping
d = 1.6
a = np.zeros(int(d * SR))
for k in range(8):
    for j in range(2):
        place(a, np.sin(2 * np.pi * 2900 * t_(0.06)) * 0.35, k * 0.2 + j * 0.08, 1.0)
write("alarm.wav", a)
write("tick.wav", sfx_tick())
write("whoosh.wav", sfx_whip(0.45))
write("ding.wav", glock(note(84), 1.0))
write("gasp.wav", sfx_gasp(0.6))
write("thud.wav", sfx_thud(0.5, 60))
write("can.wav", bp(noise(0.25), 2000, 8000) * np.exp(-t_(0.25) * 18) * 0.7 + glock(note(100), 0.25) * 0.3)
print("wrote", sorted(os.listdir(OUT)))
