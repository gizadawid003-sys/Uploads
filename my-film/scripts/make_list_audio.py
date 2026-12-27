"""My Nan's to-do list comes true. The voices are one acted take (scripts/list_take.mp3), cut phrase by phrase on to the pictures:
Pip pitched up to a kid, down to a giant, up to a snail. Fiction, no facts to check."""
import os
import subprocess

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
NAME = "list"
setup(NAME, 743, bpm=100)
TAKE = os.path.join(_d, "list_take.mp3")

# id, text, start on screen, take in, take out, who/voice, tempo, level dB (0 = normal), exact word starts in the take (optional)
KID, GIANT, SNAIL, NAN = "kid", "giant", "snail", "nan"
P = [
    ("hook", "My Nan doesn't know this.", 0.06, 0.08, 1.78, KID, 1.06, -1),
    ("hook2", "But whatever goes on that board...", 1.80, 2.03, 3.62, KID, 1.04, -1),
    ("hook3", "happens.", 3.42, 3.86, 4.68, KID, 1.0, 0),
    ("mon", "Monday.", 4.36, 5.05, 5.72, KID, 1.04, 0),
    ("mon2", "No shoes.", 5.08, 5.84, 6.86, KID, 1.02, 0),
    ("lemon", "Lemon was still IN his!", 7.00, 7.27, 8.98, KID, 1.02, 1),
    ("tue", "Tuesday.", 9.02, 9.42, 10.10, KID, 1.04, 0),
    ("tue2", "Defrost.", 9.76, 10.46, 11.36, KID, 1.04, 0),
    ("what", "Defrost WHAT, Nan?", 10.95, 11.64, 12.96, KID, 1.02, 0),
    ("clive", "That's Clive.", 13.45, 13.37, 14.47, KID, 1.02, 0),
    ("bath", "He's in our bath.", 14.62, 14.61, 15.66, KID, 1.02, 0),
    ("bites", "He bites.", 16.05, 16.05, 16.80, KID, 1.0, 0),
    ("wed", "Wednesday.", 17.10, 17.36, 18.02, KID, 1.04, 0),
    ("wed2", "Feed the cat.", 17.84, 18.40, 19.34, KID, 1.04, 0),
    ("cat", "We haven't GOT a cat.", 18.88, 19.64, 20.98, KID, 1.04, 0),
    ("gasp", "", 21.62, 21.12, 21.44, KID, 1.0, 2),
    ("oh", "Oh.", 21.98, 21.58, 22.02, KID, 1.0, 0),
    ("which", "She didn't say WHICH cat.", 22.90, 22.22, 23.88, KID, 1.02, 0),
    ("today", "Then today...", 24.96, 24.26, 25.12, KID, 1.04, 0),
    ("wall", "she saw the wall.", 25.86, 25.26, 26.58, KID, 1.04, 0),
    ("growup", "Oh, GROW UP!", 27.42, 26.78, 28.02, NAN, 1.0, 1),
    ("write", "Nan, no, no no, don't WRITE it!", 28.72, 28.24, 30.34, KID, 1.0, 1),
    ("ooh", "Ooh.", 32.55, 30.66, 31.42, GIANT, 1.0, 1),
    ("bin", "It's bin day.", 33.42, 31.58, 32.74, GIANT, 1.0, 1),
    ("so", "So I wrote,", 34.90, 33.08, 33.88, GIANT, 1.06, 0),
    ("small", "\u201cPip is small.\u201d", 35.72, 34.02, 35.14, GIANT, 1.05, 0),
    ("bus", "But my finger's the size of a BUS.", 36.92, 35.34, 37.52, GIANT, 1.05, 1),
    ("snail", "It says snail.", 40.62, 37.84, 39.08, SNAIL, 1.0, 0),
    ("cloth", "Then Nan got the cloth out.", 42.05, 39.38, 41.14, SNAIL, 1.04, 0),
    ("clive2", "Clive?", 45.20, 41.44, 42.12, SNAIL, 1.0, 1),
    ("top", "And right at the top,", 47.75, 42.46, 43.52, SNAIL, 1.0, 0),
    ("years", "from years ago...", 48.95, 43.72, 44.78, SNAIL, 1.0, 0),
    ("someone", "\u201cSomeone to look after.\u201d", 50.15, 45.16, 46.56, SNAIL, 0.98, 0),
    ("me", "That's me.", 51.95, 46.98, 47.84, SNAIL, 0.98, 0),
    ("nan1", "Nan?", 53.00, 48.14, 48.62, SNAIL, 1.0, -1),
    ("nan2", "Nan!", 53.66, 48.84, 49.34, SNAIL, 1.0, 0),
    ("nan3", "NAN!", 54.32, 49.52, 50.20, SNAIL, 1.0, 1),
    ("hum", "", 63.30, 50.50, 51.90, NAN, 1.0, -3),
    ("now", "Now then.", 64.75, 52.04, 52.98, NAN, 1.04, 0),
    ("where", "Where was I?", 65.62, 53.18, 54.10, NAN, 1.04, 0),
    ("knows", "She SO knows.", 66.95, 54.40, 56.18, KID, 1.08, 1),
]
WORDAT = {"knows": [0.0, 0.33, 0.93]}  # whispered: no voice for the estimator to hold on to
END = 68.6
PITCH = {KID: 1.17, GIANT: 0.70, SNAIL: 1.30, NAN: 1.0}


def ff(x, chain):
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", chain, "-f", "f32le", "-"],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)


def room(x, wet, sec, seed=5):
    n = int(sec * SR)
    ir = np.random.default_rng(seed).standard_normal(n) * np.exp(-np.linspace(0, 6.5, n))
    ir = bp(ir, 250, 3800)
    ir /= np.sqrt(np.sum(ir ** 2))
    y = np.concatenate([x, np.zeros(n)])
    m = len(y) + n
    return y + wet * np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(ir, m), m)[: len(y)]


def make_voice():
    raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", TAKE, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    vo, dry, meta = np.zeros(int((END + 0.5) * SR)), np.zeros(int((END + 0.5) * SR)), []
    for pid, text, at, a, b, who, tempo, db in P:
        x = raw[int(a * SR): int(b * SR)].copy()
        n = int(0.008 * SR)
        x[:n] *= np.linspace(0, 1, n)
        x[-n:] *= np.linspace(1, 0, n)
        L0 = len(x)
        x = np.concatenate([x, np.zeros(int(0.12 * SR))])
        x = ff(x, f"rubberband=tempo={tempo}:pitch={PITCH[who]}:formant=shifted:pitchq=quality:transients=crisp")
        x = x[: int(L0 / tempo) + int(0.03 * SR)]
        if pid == "write":  # he is already growing: the last two words sink with him
            t0, t1 = int(1.18 * SR), len(x)
            rate = 1 - 0.42 * np.clip((np.arange(t1 - t0 + SR) / SR) / 0.85, 0, 1) ** 1.6
            pos = t0 + np.cumsum(rate)
            pos = pos[pos < t1 - 1]
            x = np.concatenate([x[:t0], np.interp(pos, np.arange(t1), x)])
        e = np.sqrt(np.mean(x[np.abs(x) > np.abs(x).max() * 0.06] ** 2))
        x = x / e * 0.16 * 10 ** (db / 20)
        x = np.tanh(x * 2.0) / 2.0  # even out peaks
        if who == GIANT:
            x = x + 0.5 * lp(x, 220)
        if who == SNAIL:
            x = hp(x, 260)
        segs = _voiced(x, SR)
        words = [w for w in text.split() if re.search(r"\w", w)]
        if words:
            wts, acc, ws = [_syllables(w) for w in words], 0.0, []
            for i, (w, wt) in enumerate(zip(words, wts)):
                s = _map(acc / sum(wts), segs, True)
                acc += wt
                f = _map(acc / sum(wts) - 1e-6, segs)
                if pid in WORDAT:
                    s = WORDAT[pid][i] / tempo
                    f = WORDAT[pid][i + 1] / tempo - 0.03 if i + 1 < len(words) else len(x) / SR - 0.05
                ws.append({"w": w, "s": round(at + s, 3), "e": round(at + f, 3)})
            meta.append({"id": pid, "who": who, "text": text, "start": round(at, 3), "end": round(at + min(len(x) / SR, segs[-1][1] + 0.04), 3), "words": ws})
        place(dry, x, at)
        place(vo, room(x, 0.55, 1.6) if who == GIANT else room(x, 0.10, 0.25), at)
    vo = hp(vo, 95)
    vo = vo + 0.30 * bp(vo, 2500, 6000)
    pk = np.max(np.abs(vo))
    vo = np.tanh(vo / pk * 1.8) / np.tanh(1.8)
    write("vo.wav", vo)
    with open(os.path.join(_d, "..", "src", NAME, "vo.json"), "w") as f:
        json.dump({"dur": END, "lines": meta}, f, indent=1)
    return vo, meta


vo, META = make_voice()
L = {m["id"]: m for m in META}
TOTAL = END
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
for a, b in zip(META, META[1:]):
    if b["start"] < a["end"] - 0.01:
        print("OVERLAP", a["id"], a["end"], b["id"], b["start"])
print(NAME, "total", TOTAL, {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit
