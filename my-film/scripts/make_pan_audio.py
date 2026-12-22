"""Voiceover, music and SFX for "Your pan's on fire" (PLAYBOOK v8, survival choice 5). -> public/pan/*.wav, src/pan/vo.json
Facts: water on burning oil = fireball, never move the pan, heat off if safe, smother, or get out and call (London Fire Brigade, West Sussex, Cambridgeshire FRS).
Maths: 1 litre of water boils to about 1,670 litres of steam at 100 C, so one cup becomes roughly 1,700 cups.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM = "bm_george"

setup("pan", 999, bpm=134)
LINES = [
    ("hook", "Your pan's on fire. Do you grab the water?", 0.1, 1.2),
    ("got", "Got it!", 0.75, 1.1, None, LEM),
    ("steam", "That cup just became seventeen hundred cups of steam.", 0.14, 1.22),
    ("oil", "And it threw the burning oil everywhere.", 0.18, 1.22),
    ("out", "I'll take it outside!", 0.22, 1.15, None, LEM),
    ("no", "Never move it. Heat off. Slide a lid on.", 0.2, 1.2),
    ("leave", "And leave it. If you peek too soon,", 0.62, 1.2),
    ("again", "it starts again.", 0.2, 1.18),
    ("big", "Can't cover it? Get out, shut the door, and call for help.", 0.34, 1.22),
    ("lem", "So, takeaway?", 0.8, 1.0, None, LEM),
]
vo, META, TOTAL = voice("pan", LINES, speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

BOOM = E("got") + 0.3
chase(0, BOOM, 40)
place(music, braam(41.2, 1.6), 0, 0.9)
pad([64, 65, 71], 0, BOOM, 2600, 0.4)
place(music, sfx_riser(BOOM, 200, 2600), 0, 0.4)
chase(S("steam"), S("no"), 43, 0.95)
pad([55, 62, 67, 70], S("steam"), S("no"), 1700, 0.4)
chase(S("no"), S("leave"), 40, 0.7, half=True)
sneak(S("leave"), S("again") - 0.5, 0.9)
chase(S("again"), E("big"), 41, 0.95)
comedy(E("big") + 0.1, DUR)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
write("fire.wav", fire(5.0))
write("fwoom.wav", fwoom(2.0) + np.pad(splash(0.5, 0.2), (0, int(2.0 * SR) - int(0.5 * SR))) * 0.5)
write("fwoom2.wav", fwoom(1.1) * 0.8)
write("slosh.wav", splash(0.6, 0.3))
write("clang.wav", sum(np.sin(2 * np.pi * f * t_(1.0)) * np.exp(-t_(1.0) * k) for f, k in ((523, 6), (1318, 8), (2210, 11), (3480, 15))) * 0.5 + sfx_thud(1.0, 120) * 0.6)
write("click.wav", bp(noise(0.08), 1200, 7000) * np.exp(-t_(0.08) * 70))
write("beep.wav", np.concatenate([np.sin(2 * np.pi * 3000 * t_(0.12)) * 0.5, np.zeros(int(0.1 * SR))] * 5))
write("hiss.wav", hp(noise(1.2), 2500) * np.exp(-t_(1.2) * 3))
write("step.wav", sfx_step())
write("slam.wav", sfx_thud(0.6, 62) * 1.4 + bp(noise(0.6), 200, 1800) * np.exp(-t_(0.6) * 18))
write("whoosh.wav", sfx_whip(0.45))
write("puff.wav", bp(noise(0.5), 300, 1600) * np.exp(-t_(0.5) * 7))
write("tick.wav", sfx_tick())
