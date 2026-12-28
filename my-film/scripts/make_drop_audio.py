"""Voiceover, music and SFX for "What if you dropped your phone while skydiving?" (V2 format, PLAYBOOK v4).

Run: python3 scripts/make_drop_audio.py -> public/drop/*.wav and src/drop/vo.json
Physics:
  skydiver belly-to-earth terminal speed ~55 m/s (~200 km/h); under canopy ~5 m/s (~20 km/h).
  phone ~0.2 kg, tumbling: Cd*A ~0.007 m^2 -> v_t = sqrt(2mg / (rho Cd A)) ~ 21-23 m/s (~80 km/h).
  v = v_t tanh(g t / v_t): 95% of top speed after ~4 s and ~60 m (about a 20-storey building).
  so the phone is slower than you: it seems to fly UP when it slips; under canopy it drops past you.
Reference: Alaska Airlines 1282, 5 Jan 2024 - door plug blew out near Portland at ~16,000 ft (4.9 km);
  an iPhone that fell out was found by a roadside in a bush, still working.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("drop", 4127, bpm=128)

LEM = "bm_george"
LINES = [
    ("hook", "Your phone just slipped out. Four thousand metres up.", 0.15, 1.15),
    ("up", "And it's flying... up?", 0.3, 1.1),
    ("why", "Nope. You fall at two hundred kilometres an hour. Your phone? Eighty.", 0.2, 1.2),
    ("air", "After four seconds, air stops it going any faster.", 0.2, 1.2),
    ("floor", "Four kilometres hits as hard as the twentieth floor.", 0.25, 1.2),
    ("dead", "So it's dead, mate.", 0.3, 1.05, None, LEM),
    ("chute", "Parachute. Now you're slower.", 0.2, 1.2),
    ("bush", "And it lands... in a bush.", 0.4, 1.15),
    ("real", "Real story: in 2024, a phone fell five kilometres from a plane. Still worked.", 0.3, 1.2),
    ("text", "One new message.", 0.5, 1.1),
    ("lemon", "U up?", 0.4, 1.0, None, LEM),
]
vo, META, TOTAL = voice("drop", LINES, speed=1.27)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.9
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
S = lambda k: L[k]["start"]
UP, WHY, AIR, FLOOR, DEAD, CHUTE, BUSH, REAL, TEXT, LEMON = (S(k) for k in ["up", "why", "air", "floor", "dead", "chute", "bush", "real", "text", "lemon"])

# freefall: driving drums + wind from frame 0
place(music, sfx_boom(1.8) * 0.5, 0.0, 0.5)
for i, at in enumerate(np.arange(0.0, CHUTE, BEAT / 2)):
    place(music, kick(0.3) if i % 2 == 0 else tom(120, 0.18), at, 0.42 if i % 2 == 0 else 0.18)
    place(music, sub(note([33, 33, 36, 31][(i // 8) % 4]), BEAT * 0.45), at, 0.3)
arp(WHY, CHUTE, [[57, 60, 64], [60, 64, 67], [55, 59, 62], [53, 57, 60]], step=BEAT / 4, octave=12, g=0.06, bright=1.1)
place(music, sfx_stinger((147, 175, 220), 1.4), DEAD, 0.3)
# canopy: everything drops out, floaty pad
place(music, strings([note(57), note(64), note(69)], BUSH - CHUTE + 0.5, 1600), CHUTE, 0.35)
gain(BUSH + 0.2, BUSH + 0.9, 0.0)
# the true story: soft pulse
for at in np.arange(REAL, TEXT, BEAT):
    place(music, pizz(note(57)), at, 0.22)
place(music, strings([note(45), note(52), note(57)], TEXT - REAL, 1200), REAL, 0.3)
# punchline
place(music, sfx_stinger((262, 330, 392), 1.0), LEMON + 0.35, 0.35)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
d = 8.0
t = t_(d)
write("wind.wav", (bp(noise(d), 150, 1200) * 0.8 + bp(noise(d), 1500, 5000) * 0.25) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.7 * t)) * env(t, d, 0.2, 1.0))
d = 0.9
t = t_(d)
write("chute.wav", bp(noise(d), 200, 3000) * np.exp(-t * 4) * 1.2 + sfx_thud(0.9, 60) * 0.8)
write("rustle.wav", bp(noise(0.7), 1500, 6000) * np.exp(-t_(0.7) * 5) * 0.8)
write("notif.wav", glock(note(88), 0.6) * 0.8 + np.concatenate([np.zeros(int(0.12 * SR)), glock(note(95), 0.48) * 0.7]))
write("buzz.wav", np.sign(np.sin(2 * np.pi * 150 * t_(0.5))) * 0.15 * (np.sin(2 * np.pi * 8 * t_(0.5)) > 0))
write("gasp.wav", sfx_gasp(0.6))
write("scream.wav", sfx_scream(1.0, 520))
write("ding.wav", glock(note(84), 1.0))
write("thud.wav", sfx_thud(0.5, 60))
print("wrote", sorted(os.listdir(OUT)))
