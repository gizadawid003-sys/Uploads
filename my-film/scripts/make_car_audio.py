"""Voiceover, music and SFX for "Your car's sinking" (PLAYBOOK v8, survival choice 1). -> public/car/*.wav, src/car/vo.json
Maths: water 0.7 m up a 1 m wide door pushes with rho*g*w*h^2/2 = 2,400 N = a quarter of a ton.
Advice: Prof. Gordon Giesbrecht (over 100 submersion tests): about a minute, belt off, side window down, out. NPR, 26 March 2024.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM = "bm_george"

setup("car", 2024, bpm=138)
LINES = [
    ("hook", "Your car's sinking. Do you open the door?", 0.1, 1.2),
    ("door", "Obviously the door!", 0.16, 1.15, None, LEM),
    ("pin", "Wrong. The water's holding it shut with a quarter of a ton.", 0.16, 1.22),
    ("minute", "And you've got about one minute.", 0.2, 1.2),
    ("belt", "So, belt off. Window down. Yes, electric ones still work, for a bit.", 0.16, 1.2),
    ("go", "Now swim!", 0.95, 1.12),
    ("real", "One scientist tested this over a hundred times. The window wins.", 0.4, 1.2),
    ("lem", "Got the door open.", 0.75, 1.0, None, LEM),
]
vo, META, TOTAL = voice("car", LINES, speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit


chase(0, S("go"), 40)
pad([64, 65, 71], 0, S("pin"), 2600, 0.4)
place(music, braam(41.2, 1.7), 0, 0.9)
heart(S("minute"), S("go"), 90, 150, 0.6)
place(music, sfx_riser(max(0.6, S("go") - S("belt")), 180, 2600), S("belt"), 0.4)
pad([60, 67, 72, 76], S("go"), S("lem") - 0.2, 1900, 0.5)
chase(S("go") + 0.1, E("real"), 36, 0.6, half=True)
comedy(E("real") + 0.15, DUR)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
write("splash.wav", splash(2.0, 1.5))
write("splash2.wav", splash(1.2, 0.6))
write("gurgle.wav", gurgle(4.0))
write("under.wav", lp(gurgle(3.5, 26), 700) * 1.4)
write("thunk.wav", sfx_thud(0.35, 90) + bp(noise(0.35), 400, 2200) * np.exp(-t_(0.35) * 30) * 0.6)
write("click.wav", bp(noise(0.12), 1200, 7000) * np.exp(-t_(0.12) * 60) + np.pad(bp(noise(0.05), 800, 5000) * np.exp(-t_(0.05) * 90), (int(0.05 * SR), int(0.12 * SR) - int(0.05 * SR) - int(0.05 * SR))) * 0.7)
d = 1.3
t = t_(d)
write("motor.wav", np.tanh(2 * np.sin(2 * np.pi * np.cumsum(150 + 30 * t / d + 4 * np.sin(2 * np.pi * 11 * t)) / SR)) * 0.4 * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.06) + bp(noise(d), 600, 2400) * 0.12)
write("creak.wav", stretch(0.9, 90, 60) * 0.8 + bp(noise(0.9), 150, 700) * 0.2 * np.sin(np.pi * t_(0.9) / 0.9))
write("whoosh.wav", sfx_whip(0.45))
write("tick.wav", sfx_tick())
