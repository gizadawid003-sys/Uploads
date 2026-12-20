"""Voiceover, music and SFX for "What if you tried to open the plane door at 35,000 ft?" (V2 format, PLAYBOOK v4).

Run: python3 scripts/make_door_audio.py -> public/door/*.wav and src/door/vo.json
Numbers:
  cruise cabin pressure differential ~8 psi = 55 kPa (cabin ~8,000 ft equivalent vs 35,000 ft outside).
  a main cabin door ~0.86 m x 1.83 m = 1.57 m^2 -> 55e3 x 1.57 = 86 kN ~ 8.8 tonnes-force: "about nine tonnes".
  it's a plug door: bigger than its frame, opens inwards first, so the pressure jams it into the frame.
  a car ~1.5 t -> six cars. one person pulls ~40-50 kgf -> ~200 people.
Reference: Asiana Airlines A321, 26 May 2023, Jeju -> Daegu: a passenger partly opened an exit door at ~213 m (700 ft)
  on approach (almost no pressure difference left); 12 people slightly hurt (breathing trouble, ear pain); he was arrested.
"Doors to manual": the cabin crew disarm the door slides at the gate; open an armed door and the slide fires.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("door", 6151, bpm=120)

LEM = "bm_george"
LINES = [
    ("hook", "Lemon's trying to open the plane door. Thirty-five thousand feet up.", 0.2, 1.24),
    ("guess", "Can he do it? Yes or no?", 0.2, 1.24),
    ("pull", "Come on... you... door!", 0.2, 1.18, None, LEM),
    ("why", "The door's bigger than the hole. The air inside jams it shut.", 0.2, 1.26),
    ("force", "With nine tonnes. That's six cars.", 0.25, 1.22),
    ("crowd", "He'd need about two hundred people pulling.", 0.15, 1.26),
    ("lads", "Lads! Heave!", 0.3, 1.15, None, LEM),
    ("real", "But in 2023, a passenger did open one.", 0.2, 1.26, "But in twenty twenty-three, a passenger did open one."),
    ("low", "They were two hundred metres up, about to land. He got arrested.", 0.3, 1.26),
    ("gate", "At the gate, though? Easy.", 0.3, 1.2),
    ("wee", "Wheeeee!", 0.35, 1.1, None, LEM),
    ("end", "Doors to manual, Lemon.", 0.4, 1.1),
]
vo, META, TOTAL = voice("door", LINES, speed=1.27)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.5
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
S = lambda k: L[k]["start"]
GUESS, PULL, WHY, FORCE, CROWD, LADS, REAL, LOW, GATE, WEE, END = (S(k) for k in ["guess", "pull", "why", "force", "crowd", "lads", "real", "low", "gate", "wee", "end"])

# 0 s: hit, then a heist-y pluck groove while Lemon strains
place(music, sfx_boom(1.4) * 0.5, 0.0, 0.5)
groove(0.0, REAL, [[45, 52, 57, 60], [43, 50, 55, 59], [41, 48, 53, 57], [40, 47, 52, 56]], gain=0.55, hats=True, kicks=True)
place(music, sfx_stinger((220, 262, 330), 1.0), FORCE, 0.3)
place(music, sfx_riser(1.6, 200, 1400) * 0.6, LADS - 1.2, 0.3)
place(music, sfx_thud(0.6, 50), LADS + 0.55, 0.6)
# real story: everything drops to a low pad
place(music, strings([note(45), note(52), note(57)], GATE - REAL, 900), REAL, 0.32)
for at in np.arange(REAL, GATE, BEAT):
    place(music, pizz(note(45)), at, 0.18)
# gate: bouncy again, then the slide gag
groove(GATE, DUR, [[48, 55, 60, 64], [53, 57, 60, 65]], gain=0.5, hats=True, kicks=True)
place(music, sfx_stinger((262, 330, 392), 1.0), END + 0.55, 0.32)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


d = 1.2
t = t_(d)
write("strain.wav", (np.sin(2 * np.pi * (60 + 8 * np.sin(2 * np.pi * 3 * t)) * t) * 0.3 + bp(noise(d), 80, 600) * 0.4) * env(t, d, 0.1, 0.3))
write("clunk.wav", sfx_thud(0.4, 120) * 0.9 + bp(noise(0.4), 800, 3000) * np.exp(-t_(0.4) * 20) * 0.5)
# cabin hum: low airflow noise
d = 6.0
t = t_(d)
write("hum.wav", (bp(noise(d), 60, 400) * 0.5 + np.sin(2 * np.pi * 110 * t) * 0.03) * env(t, d, 0.4, 1.0))
# wind rushing in through an open door
d = 3.5
t = t_(d)
write("rush.wav", (bp(noise(d), 200, 3000) * 0.9 + bp(noise(d), 2000, 7000) * 0.3) * env(t, d, 0.05, 0.8))
# slide inflation: a fast hiss + pop
d = 1.2
t = t_(d)
write("slide.wav", bp(noise(d), 1000, 7000) * np.exp(-t * 2.2) * 1.1 + sfx_thud(d, 80) * 0.6)
write("bump.wav", sfx_thud(0.35, 70) * 0.8)
c = np.zeros(int(1.0 * SR))
place(c, glock(note(76), 0.6), 0.0, 0.7)
place(c, glock(note(72), 0.6), 0.35, 0.7)
write("chime.wav", c)
write("whoosh.wav", sfx_whip(0.45))
write("ding.wav", glock(note(84), 1.0))
write("gasp.wav", sfx_gasp(0.6))
write("heave.wav", sfx_thud(0.5, 60))
print("wrote", sorted(os.listdir(OUT)))
