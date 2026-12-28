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
PITCH = {KID: 1.17, GIANT: 0.56, SNAIL: 1.30, NAN: 1.0}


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

# ---- the same beats as src/list/timeline.ts ----
from scipy.signal import fftconvolve

music = np.zeros(int((END + 3) * SR))
HAPPENS, MON, SHOES, LEMON, TUE, BERG, BATH, BITE = 3.42, 4.27, 5.55, 6.92, 8.92, 10.45, 13.3, 16.4
WED, DOOR, KNOCK, OPEN, MEW, CRANE, HEADS, MEOW = 17.0, 18.62, (20.18, 20.34, 20.5), 20.65, 21.1, 21.75, 22.7, 24.3
TODAY, REVEAL, CROSS, GROW0, BURST, ROOF, CLOUDS, LEMFLY = 24.88, 25.95, 27.35, 28.62, 30.45, 31.2, 32.15, 33.95
HAND, SMEAR0, SMEAR1, POP, CLOTH, GONE_C, POOF, SNAILFACE = 34.72, 37.0, 38.9, 40.05, 41.95, 44.0, 44.5, 45.05
RAIN, TOP, TOUCH, MEFACE, STOPS = 46.45, 47.55, 51.65, 51.9, 55.05
INK, THUMB, POP2, AGAIN = (58.15, 60.55), (60.7, 61.05), 61.05, 64.4

# every stroke the pen makes on the board, taken from penAt() in src/list/kitchen.tsx:
# (start, end) as a part of the row's writing time, which way it goes in four steps of 15 degrees, x on the board
PEN = {
"shoes": [(0.0,0.125,6,-3,-3,6,-0.305),(0.145,0.256,-9,-4,3,8,-0.203),(0.293,0.381,-12,-4,-5,12,-0.091),(0.411,0.451,-6,-6,-6,-6,-0.069),(0.48,0.521,-6,-6,-6,-6,-0.031),(0.542,0.56,0,0,0,0,-0.067),(0.583,0.693,-9,-4,4,8,0.018),(0.713,0.753,-6,-6,-6,-6,0.066),(0.778,0.799,0,0,0,0,0.066),(0.819,0.838,0,0,0,0,0.063),(0.858,0.878,0,0,0,0,0.06),(0.91,1.0,-12,-3,-5,12,0.159)],
"defrost": [(0.0,0.041,-6,-6,-6,-6,-0.297),(0.068,0.137,-2,-4,-8,12,-0.297),(0.168,0.209,-6,-6,-6,-6,-0.235),(0.235,0.255,0,0,0,0,-0.235),(0.275,0.293,0,0,0,0,-0.237),(0.313,0.332,0,0,0,0,-0.235),(0.358,0.398,-6,-6,-6,-6,-0.178),(0.425,0.447,0,0,0,0,-0.183),(0.466,0.482,0,0,0,0,-0.178),(0.499,0.537,-6,-6,-6,-6,-0.129),(0.561,0.636,0,-7,-9,-3,-0.129),(0.665,0.775,-9,-4,4,8,-0.043),(0.804,0.892,-12,-4,-5,12,0.04),(0.92,0.948,0,0,0,0,0.055),(0.96,1.0,-6,-6,-6,-6,0.08)],
"cat": [(0.0,0.027,-6,-6,-6,-6,-0.302),(0.044,0.059,0,0,0,-1,-0.306),(0.072,0.083,0,0,0,0,-0.303),(0.095,0.121,-6,-6,-6,-6,-0.253),(0.139,0.152,0,0,0,0,-0.252),(0.166,0.178,-1,0,0,0,-0.256),(0.192,0.205,0,0,0,0,-0.257),(0.222,0.249,-6,-6,-6,-6,-0.201),(0.265,0.28,0,0,0,0,-0.201),(0.293,0.305,0,0,0,0,-0.201),(0.318,0.331,0,0,0,0,-0.2),(0.35,0.378,-6,-6,-6,-6,-0.146),(0.396,0.443,-2,-4,-8,-12,-0.146),(0.468,0.486,0,0,0,0,-0.062),(0.495,0.522,-6,-6,-6,-6,-0.039),(0.541,0.568,-6,-6,-6,-6,0.004),(0.587,0.615,-6,-6,-6,-6,0.039),(0.628,0.641,0,0,0,0,0.005),(0.653,0.681,-6,-6,-6,-6,0.062),(0.699,0.712,0,0,0,0,0.063),(0.726,0.738,-1,0,0,0,0.06),(0.752,0.765,0,0,0,0,0.062),(0.791,0.845,-12,-8,-5,1,0.192),(0.853,0.91,5,4,-5,-5,0.209),(0.923,0.933,0,0,-1,-1,0.221),(0.946,0.965,0,0,0,0,0.27),(0.973,1.0,-6,-6,-6,-6,0.293)],
"grow": [(0.0,0.117,-11,-6,-1,8,-0.26),(0.13,0.15,-6,-6,-6,-6,-0.261),(0.182,0.231,-6,-6,-6,-6,-0.242),(0.263,0.354,-1,-7,-8,-3,-0.242),(0.39,0.522,-9,-4,4,8,-0.163),(0.545,0.708,-6,3,-4,5,-0.121),(0.73,0.843,-6,-4,4,6,-0.015),(0.857,0.905,-6,-6,-6,-6,0.048),(0.936,1.0,0,-4,-8,11,0.048)],
"snail": [(0.0,0.042,-6,-6,-6,-6,-0.301),(0.066,0.11,2,-4,-7,-11,-0.305),(0.135,0.18,-7,-7,-6,-6,-0.223),(0.207,0.249,-7,-7,-7,-7,-0.195),(0.273,0.313,1,-4,-8,-11,-0.2),(0.339,0.381,-6,-6,-6,-6,-0.105),(0.408,0.477,-11,-4,-4,-12,-0.04),(0.509,0.577,-11,-4,-5,12,0.057),(0.593,0.627,6,6,6,6,0.075),(0.633,0.731,-5,5,3,-5,0.076),(0.742,0.785,5,5,5,5,0.156),(0.792,0.835,-5,-5,-5,-6,0.18),(0.853,0.863,0,0,0,0,0.169),(0.881,0.933,-6,-6,-6,0,0.229),(0.955,1.0,-6,-6,-6,1,0.278)],
"someone": [(0.0,0.033,-12,-4,-5,-12,-0.292),(0.046,0.089,-9,-4,4,8,-0.267),(0.1,0.152,6,-3,3,-6,-0.246),(0.163,0.179,-6,-6,-6,-6,-0.207),(0.189,0.196,0,0,0,0,-0.207),(0.204,0.21,0,0,0,0,-0.207),(0.218,0.225,-1,0,0,0,-0.207),(0.237,0.28,-8,-4,4,8,-0.166),(0.292,0.34,6,-3,-2,6,-0.143),(0.345,0.36,-6,-6,-6,-6,-0.108),(0.371,0.378,0,0,0,0,-0.107),(0.387,0.393,0,0,0,0,-0.107),(0.401,0.407,0,0,0,0,-0.108),(0.42,0.429,0,0,0,0,-0.065),(0.434,0.451,-6,-6,-6,-6,-0.053),(0.464,0.508,-9,-4,4,8,-0.018),(0.518,0.54,-6,-6,-6,0,0.019),(0.551,0.595,-8,-4,4,8,0.057),(0.605,0.648,-9,-4,4,8,0.093),(0.655,0.672,-6,-6,-6,-6,0.115),(0.684,0.696,-8,-8,-9,-10,0.138),(0.701,0.712,-4,-4,-4,-5,0.125),(0.719,0.754,5,4,-5,-5,0.161),(0.762,0.767,0,0,0,0,0.167),(0.775,0.79,-6,-6,-6,-6,0.195),(0.801,0.809,0,0,0,0,0.193),(0.817,0.823,0,0,0,0,0.195),(0.83,0.839,0,0,0,0,0.219),(0.844,0.86,-6,-6,-6,-6,0.231),(0.871,0.888,-6,-6,-6,-6,0.251),(0.899,0.906,0,0,0,0,0.252),(0.914,0.92,0,0,0,0,0.251),(0.928,0.935,0,0,0,0,0.251),(0.945,0.961,-6,-6,-6,-6,0.28),(0.972,1.0,-1,-7,-8,-4,0.28)],
"notyet": [(0.0,0.165,6,-3,-3,6,0.13),(0.19,0.33,-9,-4,4,8,0.18),(0.35,0.383,0,0,0,0,0.197),(0.398,0.454,-6,-6,-6,-6,0.21),(0.497,0.528,-4,-4,-4,-4,0.241),(0.551,0.612,-8,-8,-6,-6,0.263),(0.65,0.707,-6,-6,-6,-6,0.273),(0.742,0.765,0,0,0,0,0.273),(0.79,0.81,0,0,0,0,0.272),(0.837,0.859,0,0,0,0,0.272),(0.895,0.927,0,0,0,0,0.298),(0.944,1.0,-6,-6,-6,-6,0.311)],
}


def pl(x, at, g=1.0):
    place(music, x, at, g)


def soft(x, a=0.004, r=0.02):
    """fade both ends so nothing clicks"""
    x = np.array(x, dtype=np.float64)
    i, j = max(1, min(len(x) // 2, int(a * SR))), max(1, min(len(x) // 2, int(r * SR)))
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j)
    return x


def norm(x, p=1.0):
    return x / (np.max(np.abs(x)) + 1e-9) * p


def mix(dur, *parts):
    buf = np.zeros(int(dur * SR))
    for x, at, g in parts:
        place(buf, x, at, g)
    return buf


def cut(a, fn, ramp=0.012):
    """run fn(), then stop whatever it added dead at time a (tails included)"""
    global music
    keep = music
    music = np.zeros_like(keep)
    fn()
    i, r = int(a * SR), int(ramp * SR)
    music[i - r:i] *= np.linspace(1, 0, r)
    music[i:] = 0
    music += keep


def warp(x, rate):
    """play x at a changing speed (one value per output sample)"""
    pos = np.cumsum(rate)
    return np.interp(pos[pos < len(x) - 1], np.arange(len(x)), x)


def verb(x, d=1.0, wet=0.3, lo=250, hi=4500, seed=5):
    g = np.random.default_rng(seed)
    t = t_(d)
    ir = bp(g.standard_normal(len(t)), lo, hi) * np.exp(-t * 5.5 / d) * np.minimum(1, t / 0.012)
    ir /= np.sqrt(np.sum(ir ** 2))
    w = fftconvolve(x, ir)
    return np.pad(x, (0, len(w) - len(x))) * (1 - wet) + w * wet


def ramp_(d, *pts):
    return np.interp(np.linspace(0, 1, int(d * SR)), [p[0] for p in pts], [p[1] for p in pts])


def glide(f):
    return 2 * np.pi * np.cumsum(f) / SR


def vox(f, forms, tilt=0.9, breath=0.03, top=7500):
    """a throat: f = pitch in Hz for every sample; forms = (centre points, width Hz, strength), centres move over the sound"""
    n = len(f)
    k = np.linspace(0, 1, n)
    ph = glide(f)
    cs = [(np.interp(k, [p[0] for p in c], [p[1] for p in c]) if isinstance(c, (list, tuple)) else np.full(n, float(c)), bw, a) for c, bw, a in forms]
    x = np.zeros(n)
    for h in range(1, max(2, int(top / np.min(f)))):
        g = sum(a / (1 + ((h * f - c) / bw) ** 2) for c, bw, a in cs)
        x += np.sin(h * ph + 0.7 * h * h) * g / h ** tilt
    if breath:
        x += breath * bp(noise(n / SR + 0.01)[:n], 1200, 6000)
    return x


# ---- THE TUNE. It is Nan's own hum in the recording (50.5 to 51.9 s): measured 63.5, 57.7, 54, 50 in midi numbers, E A F# D, a long, a short, a long, a very long.
# Everything else grows out of those four notes: the same fall one step up, once more, then four steps home. (when, note, how long) in thirds of a beat
TUNE = [(0, 76, 2), (2, 69, 1), (3, 66, 2), (5, 62, 4), (9, 64, 2), (11, 66, 1), (12, 78, 2), (14, 71, 1), (15, 67, 2), (17, 64, 4), (21, 66, 2), (23, 67, 1),
        (24, 79, 2), (26, 76, 1), (27, 73, 2), (29, 69, 1), (30, 71, 2), (32, 73, 4), (36, 74, 6)]
HARM = [(0, 38, (62, 66, 69)), (12, 40, (59, 64, 67)), (24, 45, (61, 64, 67)), (36, 38, (62, 66, 69))]
HUM = (63.35, 63.71, 63.89, 64.17)  # when she hums them at the end


def harm(n):
    return [h for h in HARM if h[0] <= n % 48][-1][1:]


def play(at, u, fn, lo=0, hi=12, tr=0, g=1.0, skip=(), length=1.0):
    """notes lo to hi of the tune, with an instrument, starting at `at`"""
    for on, n, d in TUNE:
        if lo <= on < hi and on not in skip:
            pl(fn(note(n + tr), max(0.05, d * u * length)), at + (on - lo) * u, g)


# ---- instruments ----
def pad0(x, d):
    n = int(d * SR)
    return np.pad(x[:n], (0, max(0, n - len(x))))


def tuba(f, d=0.3):
    t = t_(d)
    ph = glide(f * (1 - 0.06 * np.exp(-t * 50)))
    return soft(lp(sum(np.sin(h * ph) / h ** 0.7 for h in range(1, 14)), 900) * np.exp(-t * 2.2), 0.014, 0.05) * 0.6


def mute(f, d=0.2):
    """a trumpet with its hand over its mouth"""
    d = max(0.09, d)
    t = t_(d)
    ph = glide(f * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.15) - 0.02 * np.exp(-t * 60)))
    s = sum(np.sin(h * ph) / h ** 0.4 for h in range(1, 14))
    wah = np.sin(np.pi * np.minimum(1, t / d)) ** 0.7
    return soft(bp(s, 900, 1500) * 0.9 + bp(s, 1700, 2900) * 0.6 * wah + 0.04 * bp(noise(d), 1500, 5000), 0.012, 0.05) * 0.35


def reed(f, d=0.6, br=1500):
    d = max(0.08, d)
    t = t_(d)
    ph = glide(f * (1 + 0.004 * np.sin(2 * np.pi * 4.8 * t) * np.minimum(1, t / 0.4)))
    return soft(lp(sum(np.sin(h * ph) / h for h in (1, 3, 5, 7, 9)) + 0.15 * np.sin(2 * ph), br), 0.03, min(0.12, d / 3)) * 0.7


def bassoon(f, d=0.2):
    d = max(0.08, d)
    t = t_(d)
    ph = glide(f * (1 - 0.03 * np.exp(-t * 60)))
    s = sum(np.sin(h * ph + h) / h ** 0.5 for h in range(1, 16))
    return soft(lp(s, 260) * 0.7 + bp(s, 380, 640) * 1.3 + bp(s, 1000, 1500) * 0.35, 0.012, 0.05) * np.exp(-t * 1.5) * 0.5


def fife(f, d=0.2):
    d = max(0.08, d)
    t = t_(d)
    ph = glide(f * (1 + 0.01 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t / 0.12) - 0.03 * np.exp(-t * 50)))
    return soft(np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.10 * bp(noise(d), 2000, 7000), 0.012, 0.04) * 0.6


def recorder(f, d=0.2):
    """a child's plastic recorder: nearly the right note"""
    d = max(0.1, d)
    t = t_(d)
    f = f * 2 ** (rs.uniform(-0.45, 0.35) / 12)
    ph = glide(f * (1 + 0.011 * np.sin(2 * np.pi * 7.5 * t) + 0.09 * np.exp(-t * 45)))
    return soft(np.sin(ph) + 0.32 * np.sin(3 * ph) + 0.1 * np.sin(5 * ph) + 0.12 * bp(noise(d), 1500, 6000), 0.01, 0.03) * 0.5


def uke(f, d=0.5):
    d = max(0.35, d)
    t = t_(d)
    return soft(sum(np.sin(2 * np.pi * f * h * t + h) * abs(np.sin(h * 0.9)) / h * np.exp(-t * (6 + 3 * h)) for h in range(1, 8)) * (1 - np.exp(-t * 1500)), 0.001, 0.05)


def strum(ns, at, g=0.2, up=False):
    for j, n in enumerate(sorted(ns, reverse=up)):
        pl(uke(note(n), 0.5), at + j * 0.013, g)


def boxnote(f, d=2.0):
    """a music box tooth: a tiny tick, then a pure ring"""
    d = max(0.7, d)
    t = t_(d)
    return soft(glock(f, d) * 0.9 + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9) + bp(noise(d), 2500, 6000) * np.exp(-t * 260) * 0.25, 0.001, 0.2)


def boxtick():
    """the same music box where a tooth is missing"""
    t = t_(0.05)
    return soft(bp(noise(0.05), 2200, 5200) * np.exp(-t * 170) + 0.3 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 200), 0.0005, 0.01)


def celesta(f, d=0.6):
    d = max(0.5, d)
    t = t_(d)
    return soft((np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) * np.exp(-t * 8) + 0.2 * np.sin(8 * np.pi * f * t) * np.exp(-t * 20)) * np.exp(-t * 5), 0.001, 0.1)


def held(ns, d, br=1500, a=0.15, r=0.15):
    return soft(strings([note(n) for n in ns], d + 0.8, br)[int(0.3 * SR):][: int(d * SR)], a, r)


def airy(ns, d, a=0.2, r=0.3):
    """very high, very wide strings: mostly bow and sky"""
    t = t_(d)
    x = np.zeros_like(t)
    for i, n in enumerate(ns):
        for det in (-0.13, 0.02, 0.12):
            ph = glide(note(n + det) * (1 + 0.004 * np.sin(2 * np.pi * (4.6 + 0.3 * i) * t + i + 9 * det)))
            x += np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph) + 0.3 * np.sin(4 * ph)
    return soft(x / (3 * len(ns)) + 0.10 * bp(noise(d), 3500, 9000), a, r)


def timp(f=73, d=0.9, g=1.0):
    t = t_(d)
    return soft((np.sin(glide(f * (1 + 0.10 * np.exp(-t * 14)))) * np.exp(-t * 4) + 0.6 * np.sin(2 * np.pi * f * 1.5 * t) * np.exp(-t * 6) + 0.45 * np.sin(2 * np.pi * f * 1.99 * t) * np.exp(-t * 7) + 0.3 * np.sin(2 * np.pi * f * 3.4 * t) * np.exp(-t * 14) + 0.5 * bp(noise(d), 150, 900) * np.exp(-t * 55)) * g, 0.001, 0.1)


def brass(f, d=0.4, br=2400):
    t = t_(d)
    x = np.zeros_like(t)
    for det in (0.996, 1.0, 1.005):
        ph = glide(f * det * (1 - 0.03 * np.exp(-t * 45)))
        x += sum(np.sin(h * ph) / h for h in range(1, 12))
    return soft(lp(x, br), 0.018, 0.06) * 0.4


AH = [(750, 130, 1.0), (1200, 150, 0.6), (2700, 300, 0.22)]
OO = [(360, 110, 1.0), (800, 140, 0.35), (2500, 300, 0.08)]


def choir(n, d, voices=5, vowel=AH, a=0.12, r=0.2, size=1.0):
    """people in a cold church"""
    t = t_(d)
    x = np.zeros_like(t)
    for v in range(voices):
        f = note(n + rs.normal(0, 0.09)) * (1 + 0.008 * np.sin(2 * np.pi * rs.uniform(4.8, 6.0) * t + rs.uniform(0, 6)) * np.minimum(1, t / 0.25) - 0.02 * np.exp(-t * rs.uniform(18, 40)))
        x += vox(f, [(c * size * rs.uniform(0.96, 1.04), bw, g) for c, bw, g in vowel], 0.95, 0.012, 5500)
    return soft(x / voices ** 0.6, a, r)


def meow(n, d, size=1.0, scoop=3.0, fall=4.0, m=0.16, bend=0.35, rough=0.0):
    """mee-ow on a note: size > 1 is a smaller cat"""
    k = np.linspace(0, 1, int(d * SR))
    t = k * d
    f = note(n) * 2 ** ((np.interp(k, [0, m, 0.35, 0.72, 1], [-scoop, 0, bend, 0, -fall]) + 0.12 * np.sin(2 * np.pi * 7 * t)) / 12)
    if rough:
        f = f * (1 + rough * lp(rs.standard_normal(len(k)), 60) * 6)
    x = vox(f, [([(0, 300 * size), (m, 380 * size), (0.5, 900 * size), (0.75, 800 * size), (1, 420 * size)], 160 * size, 1.0),
                ([(0, 1100 * size), (m, 2500 * size), (0.35, 2300 * size), (0.6, 1500 * size), (1, 850 * size)], 260 * size, 0.7), (3500 * size, 500 * size, 0.22)], 0.8, 0.03, 9000)
    e = np.interp(k, [0, m * 0.6, m * 1.3, 0.45, 0.8, 1], [0, 0.22, 0.85, 1, 0.55, 0])
    return soft(x * e, 0.012, 0.03)


def slide(d, *pts):
    """slide whistle through (part of the time, midi note)"""
    n = ramp_(d, *pts)
    t = t_(d)[: len(n)]
    ph = glide(note(n + 0.25 * np.sin(2 * np.pi * 7 * t)))
    return soft(np.sin(ph) + 0.12 * np.sin(2 * ph) + 0.05 * bp(noise(d + 0.01)[: len(n)], 1500, 6000), 0.015, 0.03)


# ---- shoes (they are in the band and in the street) ----
def squeak(d, f0, f1, rough=0.3):
    """rubber or felt that sticks and slips"""
    t = t_(d)
    f = f0 + (f1 - f0) * (t / d) ** 0.8
    f = f * (1 + 0.02 * lp(rs.standard_normal(len(t)), 40) * 8)
    ph = glide(f)
    return soft((np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * (1 - rough + rough * np.sin(2 * np.pi * rs.uniform(70, 110) * t)), 0.006, min(0.03, d / 3))


def wet(d=0.08, lo=500, hi=3500, k=45):
    return soft(bp(noise(d), lo, hi) * np.exp(-t_(d) * k), 0.001, 0.01)


def shoe(kind, v=0):
    s = 1 + 0.07 * rs.uniform(-1, 1)
    if kind == "boot":
        return mix(0.3, (norm(sfx_thud(0.25, 165 * s)), 0, 0.6), (norm(wet(0.16, 200, 1100, 32)), 0, 1.0), (tock(700 * s, 0.05), 0.004, 0.45))
    if kind == "clog":
        return mix(0.16, (tock((620 if v % 2 else 780) * s, 0.12), 0, 1.0), (tock(1420 * s, 0.07), 0.002, 0.45), (norm(wet(0.05, 400, 1500, 70)), 0, 0.3))
    if kind == "heel":
        return mix(0.1, (tock(2250 * s, 0.05), 0, 0.8), (tock(1500 * s, 0.05), 0.018, 0.3))
    if kind == "trainer":
        return mix(0.16, (norm(wet(0.07, 300, 1800, 60)), 0, 0.7), (squeak(0.075, 1500 * s, 2250 * s), 0.02, 0.5))
    if kind == "welly":
        return mix(0.22, (norm(wet(0.12, 180, 1300, 30)), 0, 0.9), (stretch(0.12, 190 * s, 430 * s), 0.05, 0.8))
    if kind == "slipper":
        return mix(0.14, (soft(bp(noise(0.12), 600, 2600) * np.sin(np.pi * t_(0.12) / 0.12) ** 2, 0.01, 0.02), 0, 0.8))
    if kind == "flip":
        return mix(0.18, (norm(wet(0.05, 500, 3800, 80)), 0, 0.7), (norm(wet(0.06, 350, 2600, 70)), 0.075, 1.0))
    return mix(0.14, (squeak(0.055, 2600 * s, 3300 * s, 0.1), 0, 0.5), (norm(wet(0.04, 900, 3000, 90)), 0, 0.4))  # baby shoe


KINDS = ("boot", "clog", "heel", "trainer", "welly", "slipper", "flip", "baby")


# ---- music ----
def sneak(at, u, lo, hi, end, whisper=1.0):
    """on tiptoe: the tune plucked an octave down, somebody whispering it into a muted trumpet, a clock"""
    for n in range(lo, hi):
        x, m = at + (n - lo) * u, n % 48
        if x >= end - 0.01:
            break
        root, ch = harm(m)
        for on, q, d in TUNE:
            if on == m:
                pl(pizz(note(q - 12), 0.34), x, 0.62)
                pl(marimba(note(q), 0.24), x, 0.16)
                if d >= 2:
                    pl(mute(note(q), min(d * u * 0.62, 0.42)), x + 0.012, 0.34 * whisper)
        if m % 6 == 0:
            pl(pizz(note(root + 12 if m % 12 == 0 else root + 19), 0.4), x, 0.75)
        elif m % 3 == 0:
            pl(pizz(note(ch[(m // 3) % 3] - 12), 0.22), x, 0.30)
        if m % 3 == 2:
            pl(tock(1500 if m % 2 else 1150, 0.05), x, 0.09)


SU = 0.19
cut(HAPPENS - 0.004, lambda: sneak(0.0, SU, 0, 18, HAPPENS), 0.01)


def happens():  # everything in the kitchen jumps, the music too, and then it does not dare to breathe
    for n, g in ((38, 0.9), (50, 0.8), (57, 0.5), (64, 0.5), (69, 0.4)):
        pl(pizz(note(n), 0.45), HAPPENS, g)
    pl(mute(note(76), 0.1), HAPPENS, 0.4)


cut(MON, happens)


def stinger(at, fn, tr=0, g=0.5, u=0.075, bend=None):
    """a new day: the four notes, very fast"""
    for on, q, d in TUNE[:4]:
        pl(fn(note(q + tr + ((bend or {}).get(q, 0))), (0.1, 0.07, 0.1, 0.3)[(0, 2, 3, 5).index(on)]), at + on * u, g)


def monday():
    stinger(MON + 0.01, bassoon, -24, 0.9)
    stinger(MON + 0.01, pizz, -12, 0.3)
    for i, n in enumerate((57, 59, 61)):  # left, right, left
        pl(pizz(note(n), 0.2), SHOES - 0.342 + i * 0.114, 0.35 + 0.15 * i)
        pl(shoe("clog", i), SHOES - 0.342 + i * 0.114, 0.12 + 0.1 * i)


cut(SHOES, monday)

MU = (LEMON - SHOES) / 12


def march(at, u, lo, hi, end, g=1.0, grow=0.0, skip=(), holes=()):
    """a regiment of shoes with nobody in them: tuba, fife, clogs, boots, one trainer that squeaks"""
    for n in range(lo, hi):
        x, m = at + (n - lo) * u, n % 48
        if x >= end - 0.01:
            break
        q = g * (1 - grow + grow * (n - lo) / max(1, hi - lo))
        root, ch = harm(m)
        if m in holes:
            continue
        if m % 3 == 0:
            b = m // 3
            if b % 2 == 0:
                pl(tuba(note(root if b % 4 == 0 else (root + 7 if root < 41 else root - 5)), 0.26), x, 1.0 * q)
                pl(shoe("boot"), x, 0.55 * q)
            else:
                for c in ch:
                    pl(reed(note(c), 0.09), x, 0.18 * q)
                pl(shoe("boot"), x, 0.4 * q)
                pl(shoe("trainer"), x, 0.32 * q)
        if m % 3 != 1:
            pl(shoe("clog", m), x, (0.42 if m % 3 == 0 else 0.3) * q)
        else:
            pl(shoe("slipper"), x, 0.16 * q)
    play(at, u, lambda f, d: fife(f, d * 0.8), lo, hi, 12, 0.42 * g, skip)
    play(at, u, lambda f, d: reed(f, d * 0.7, 2200), lo, hi, 0, 0.34 * g, skip)


cut(LEMON, lambda: march(SHOES, MU, 0, 12, LEMON, 1.0, 0.4), 0.006)


def lemon_():  # the same regiment, pulling. Everything it does is one more step up
    march(LEMON, MU, 12, 28, 8.7, 0.9, 0.0)
    d = 8.7 - LEMON
    t = t_(d)
    ph = glide(note(50 + 14 * (t / d) ** 1.6))
    pl(soft(lp(sum(np.sin(h * ph) / h for h in range(1, 9)), 1900) * (0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(7 + 9 * t / d) / SR)) * (0.1 + 0.9 * (t / d) ** 1.5), 0.05, 0.004), LEMON, 0.30)


cut(8.7, lemon_, 0.005)


def tuesday():
    stinger(TUE + 0.01, celesta, 12, 0.5, bend={66: -1})
    for x, n in ((9.76, 81), (9.90, 77), (10.12, 88)):
        pl(celesta(note(n), 0.7), x, 0.16)
    x = 9.95
    while x < BERG - 0.02:  # something very big is coming down the road
        q = (x - 9.95) / 0.5
        pl(timp(73, 0.4), x, 0.12 + 0.55 * q ** 1.5)
        x += 0.055


cut(BERG, tuesday, 0.006)


def berg():
    """a cold choir for something the size of a church. It gets smaller, and so do they: 28 voices, 12, 6, one girl, one tooth of a music box"""
    st = [(BERG, 0.80, (38, 45, 50, 57, 62, 65, 76), 4, 1.0, 1.0), (11.24, 0.50, (46, 53, 58, 62, 69), 3, 0.62, 1.05), (11.70, 0.56, (55, 62, 70, 77), 2, 0.42, 1.12), (12.22, 0.66, (69, 86), 1, 0.45, 1.25)]
    for at, d, ns, v, g, size in st:
        for i, n in enumerate(ns):
            top = i == len(ns) - 1
            pl(verb(choir(n, d, v + (2 if top and v > 1 else 0), AH if n > 52 else OO, 0.05, 0.16, size), 1.1, 0.4), at, g * (0.95 if top else 0.42 if n > 52 else 0.2))
        if v > 1:
            pl(timp(73 if at == BERG else 58, 1.3), at, 1.0 * g)
            pl(brass(note(ns[0] + 12), d * 0.9, 1300), at, 0.32 * g ** 1.5)
            pl(brass(note(ns[0]), d * 0.9, 1100), at, 0.25 * g ** 1.5)


cut(12.84, berg, 0.03)
pl(boxnote(note(98), 1.0), 12.85, 0.30)


def bath():  # Clive's own way of playing it: a bassoon that has seen everything
    u = 0.15
    play(13.62, u, lambda f, d: bassoon(f, d * 0.55), 0, 12, -24, 1.0)
    play(13.62 + 12 * u, u, lambda f, d: bassoon(f, d * 0.55), 12, 16, -24, 1.0)
    for i in range(6):
        x = 13.62 + i * 3 * u
        root, ch = harm(i * 3)
        if x < 15.9:
            pl(pizz(note(root + (0 if i % 2 == 0 else 7) + 12), 0.3), x, 0.6)
            pl(soft(np.sin(glide(note(ch[i % 3] + 12) * (1 + 0.9 * t_(0.07) / 0.07))) * np.exp(-t_(0.07) * 22), 0.004, 0.02), x + 1.5 * u, 0.30)  # a bubble, in tune


cut(15.98, bath)  # "He bites." needs no music
pl(bassoon(note(38), 0.13), 16.86, 0.55)


def wednesday():
    def purr_reed(f, d):
        t = t_(max(0.1, d))
        return reed(f, d) * (0.8 + 0.2 * np.sin(2 * np.pi * 26 * t))[: len(reed(f, d))]
    stinger(WED + 0.01, purr_reed, 0, 0.8)
    stinger(WED + 0.01, pizz, -12, 0.35)
    for x, n in ((17.86, 62), (18.08, 64), (18.30, 66)):
        pl(pizz(note(n - 12), 0.25), x, 0.5)


cut(DOOR, wednesday)


def door():  # a dark hall and two careful plucks. The knock is not ours
    for x, n in ((18.70, 50), (19.12, 57), (19.54, 54), (19.92, 49)):
        pl(pizz(note(n), 0.4), x, 0.55)


cut(20.14, door)


def open_():
    for i, n in enumerate((62, 66, 69, 74, 76, 78, 81, 86)):
        pl(celesta(note(n), 0.9), OPEN + 0.03 + i * 0.045, 0.26 - 0.012 * i)
        pl(uke(note(n - 12), 0.7), OPEN + 0.03 + i * 0.045, 0.22)


cut(CRANE + 0.1, open_, 0.2)


def cats():
    """the cats have learned it. First her on the mat, then the wall, then everybody"""
    u = (HEADS - CRANE) / 6
    row = {0: ((12, 1.35, 1.0),), 2: ((12, 1.3, 0.8), (0, 1.05, 0.8)), 3: ((12, 1.35, 0.6), (0, 1.0, 0.9), (0, 1.15, 0.7), (-12, 0.8, 0.6)), 5: ((12, 1.4, 0.6), (0, 1.0, 0.9), (0, 1.2, 0.8), (-12, 0.75, 0.9), (7, 1.1, 0.4))}
    for on, q, d in TUNE[:4]:
        for tr, size, g in row[on]:
            pl(meow(q + tr + rs.normal(0, 0.15), max(0.22, d * u * 0.95) if on != 5 else 0.24, size, 2.5, 2.5), CRANE + on * u + rs.uniform(0, 0.02), 0.34 * g)
    w = (MEOW - HEADS) / 12
    for i, (on, q, d) in enumerate(TUNE[6:12]):
        for v in range(4 + 2 * i):
            tr, size = ((0, 1.0), (12, 1.35), (0, 1.2), (-12, 0.78), (7, 1.1), (-5, 0.9))[v % 6]
            pl(meow(q + tr + rs.normal(0, 0.22), d * w * rs.uniform(0.85, 1.1), size * rs.uniform(0.95, 1.06), 2.5, 2.0), HEADS + (on - 12) * w + rs.uniform(-0.012, 0.03), 0.26 / (1 + 0.12 * v))
    for i in range(6):  # a small band has followed them up the road
        x = CRANE + i * 3 * u if i < 2 else HEADS + (i - 2) * 3 * w
        root = harm(0 if i < 2 else 12)[0]
        pl(pizz(note(root + (12 if i % 2 == 0 else 19)), 0.4), x, 0.6)
        for c in harm(0 if i < 2 else 12)[1]:
            pl(uke(note(c), 0.35), x + (1.5 * w if i > 1 else 1.5 * u), 0.10)
    d = MEOW - CRANE
    pl(held((50, 57, 62, 69), HEADS - CRANE, 1500, 0.3, 0.05) * np.linspace(0.2, 1, int((HEADS - CRANE) * SR)), CRANE, 0.35)
    pl(held((52, 59, 64, 71), MEOW - HEADS, 2200, 0.05, 0.02) * np.linspace(0.6, 1.2, int((MEOW - HEADS) * SR)), HEADS, 0.45)


cut(MEOW, cats, 0.01)


def meowall():
    pl(timp(73, 0.8), MEOW, 0.8)
    pl(tuba(note(38), 0.5), MEOW, 0.8)
    for n in (50, 57, 62, 66, 69, 76):
        pl(brass(note(n), 0.5, 2600), MEOW, 0.22)


cut(TODAY, meowall, 0.03)


def today():  # her kitchen, her washing-up (the hum itself is an effect, she never finishes it)
    u = 0.18
    for i, (n, ch) in enumerate(((0, (57, 62, 66, 69)), (3, (62, 66, 69)), (5, (57, 62, 66)))):
        strum(ch, TODAY + 0.05 + n * u, 0.16, i % 2 == 1)
    pl(pizz(note(50), 0.5), TODAY + 0.05, 0.4)


cut(REVEAL - 0.02, today, 0.05)


def reveal():  # the drawing plays it too
    u = (CROSS - REVEAL) / 12
    play(REVEAL, u, lambda f, d: recorder(f, d * 0.8), 0, 12, 12, 0.40)
    play(REVEAL, u, lambda f, d: marimba(f, 0.25), 0, 12, 12, 0.5)
    for i in range(4):
        pl(tock(380 if i % 2 == 0 else 520, 0.12), REVEAL + i * 3 * u, 0.5)  # a saucepan


cut(CROSS, reveal, 0.006)


def cross():
    for f, g in ((73, 1.3), (110, 0.6)):
        pl(timp(f, 1.2), CROSS, 0.6 * g)
    for n in (38, 45, 50, 56):
        pl(brass(note(n), 0.24, 1700), CROSS, 0.35)
    d = GROW0 - CROSS - 0.2
    pl(soft(strings([note(n) for n in (62, 63, 69)], d, 1800) * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * t_(d))) * np.linspace(0.3, 1, int(d * SR)), 0.1, 0.01), CROSS + 0.2, 1.6)


cut(GROW0, cross)


def grow():
    """the four notes, in the tuba, and every time round it is a size bigger"""
    d = BURST - GROW0
    x, i, step = GROW0 + 0.02, 0, 0.262
    line = (38, 45, 42, 38, 40, 47, 43, 40, 42, 49, 45, 42, 43, 45, 47, 49)
    while x < BURST - 0.03:
        q = (x - GROW0) / d
        n = line[min(i, 15)]
        pl(tuba(note(n), 0.24), x, 0.6 + 0.7 * q)
        pl(tuba(note(n + 12), 0.2), x, 0.25 + 0.7 * q)
        if i % 2 == 0:
            pl(timp(note(n) if n < 45 else note(n - 12), 0.5), x, 0.3 + 1.0 * q)
        if q > 0.45:
            for m in (12, 19, 24):
                pl(brass(note(n + m), 0.12, 1500 + 1500 * q), x, 0.34 * q)
        x += step * (1 - 0.45 * q)
        i += 1


cut(BURST, grow, 0.01)


def burst():
    d = ROOF - BURST
    t = t_(d)
    k = t / d
    for n, g in ((38, 1.0), (45, 0.7), (50, 0.8), (57, 0.5), (62, 0.45), (66, 0.35)):
        ph = glide(note(n + 12 * k ** 1.5) * (1 + 0.006 * np.sin(2 * np.pi * 6 * t)))
        pl(soft(lp(sum(np.sin(h * ph) / h ** 0.9 for h in range(1, 11)), 2300) * (0.35 + 0.65 * k), 0.02, 0.006), BURST, 0.32 * g)
    x = BURST
    while x < ROOF - 0.02:
        q = (x - BURST) / d
        pl(timp(73 * 2 ** (0.5 * q), 0.4), x, 0.35 + 0.9 * q)
        x += 0.075 - 0.03 * q


cut(ROOF, burst, 0.006)


def roof():  # the biggest the little tune ever gets
    for x, n, bass_, ch, d in ((31.20, 76, 38, (50, 57, 62, 66, 69), 0.25), (31.45, 69, 45, (57, 61, 64, 69), 0.14), (31.58, 66, 47, (54, 59, 62, 66), 0.22), (31.80, 74, 38, (50, 57, 62, 66, 69), 0.42)):
        pl(timp(note(bass_ if bass_ < 44 else bass_ - 12), 0.9), x, 0.8)
        pl(tuba(note(bass_), d + 0.05), x, 0.9)
        pl(tuba(note(bass_ + 12), d + 0.05), x, 0.9)
        for m in ch:
            pl(brass(note(m), d + 0.04, 1900), x, 0.30)
        for m in (n, n + 12, n - 12):
            pl(brass(note(m), d + 0.05, 3400), x, 1.25 if m == n else 0.7)
        pl(crash(0.9), x, 0.12 if x > 31.3 else 0.22)


cut(CLOUDS, roof, 0.03)


def clouds():  # so high that there is hardly any music left. One tuba could not be bothered to stay down
    pl(airy((86, 90, 93, 100), HAND - CLOUDS + 0.1, 0.12, 0.1), CLOUDS, 0.55)
    pl(airy((74, 81, 88), HAND - CLOUDS + 0.1, 0.5, 0.1), CLOUDS, 0.30)
    for x, n, d in ((32.24, 52, 0.30), (32.98, 45, 0.2), (33.22, 42, 0.32), (34.05, 38, 0.6)):
        pl(tuba(note(n), d + 0.25), x, 0.95)
        pl(tuba(note(n - 12), d + 0.25), x, 0.5)


cut(HAND, clouds, 0.02)


def hand_():  # a tuba holding a piccolo between two fingers
    u = (36.85 - HAND) / 12
    play(HAND, u, lambda f, d: fife(f, d * 0.45), 0, 12, 24, 0.20)
    for i in range(4):
        root, ch = harm(i * 3)
        pl(tuba(note(root if i % 2 == 0 else root + 7), 0.34), HAND + i * 3 * u, 1.0)
        for c in ch:
            pl(uke(note(c + 12), 0.2), HAND + (i * 3 + 2) * u, 0.10)


cut(36.85, hand_)


def smear():  # wet: the second line of the tune slides down the board like the word does
    global music
    keep = music
    music = np.zeros(int(4 * SR))
    u = 0.165
    play(0.0, u, lambda f, d: celesta(f, 0.7) + 0.6 * pad0(reed(f, d), 0.7), 12, 24, 0, 0.5)
    pl(held((52, 59, 64, 67), 2.0, 1500, 0.05, 0.3), 0, 0.5)
    pl(held((49, 57, 61, 67), 1.6, 1500, 0.2, 0.3), 1.7, 0.5)
    x, music = music, keep
    d = SMEAR1 - 36.86
    k = np.linspace(0, 1, int(d * SR))
    rate = 1 - 0.42 * k ** 1.3 + (0.05 + 0.10 * k) * np.sin(2 * np.pi * np.cumsum(1.4 + 1.6 * k) / SR)
    y = warp(x, rate)[: len(k)]
    pl(soft(y * np.linspace(1, 0.6, len(y)), 0.005, 0.12), 36.86, 1.0)


smear()
for x, n in ((39.18, 57), (39.42, 56)):  # read it
    pl(pizz(note(n), 0.35), x, 0.5)


def snail():
    u = 0.078
    pl(slide(0.16, (0, 74), (1, 90)), POP - 0.02, 0.22)
    play(POP + 0.12, u, lambda f, d: uke(f, 0.4), 0, 6, 12, 0.55)
    strum((69, 74, 78, 81), POP + 0.12, 0.16)
    strum((69, 74, 78, 81), POP + 0.12 + 5 * u, 0.2, True)


cut(40.64, snail, 0.05)  # flat: "It says snail."
pl(slide(0.30, (0, 88), (0.25, 91), (1, 69)), 41.66, 0.17)

CU = (GONE_C - CLOTH) / 12


def cloth_():
    """all six notes of the first line, for the last time. The cloth reaches the board on the fifth"""
    play(CLOTH, CU, lambda f, d: uke(f, 0.45), 0, 9, 0, 0.55)
    play(CLOTH, CU, lambda f, d: reed(f, d * 0.8), 0, 9, 0, 0.28)
    for i in range(4):
        root, ch = harm(0)
        pl(pizz(note(root + (12 if i % 2 == 0 else 19)), 0.4), CLOTH + i * 3 * CU, 0.6 - 0.1 * (i == 3))
        if i < 3:
            for c in ch:
                pl(uke(note(c), 0.25), CLOTH + (i * 3 + 2) * CU, 0.11)
    f, d = note(64), 0.36  # the fifth is rubbed while it rings
    t = t_(d)
    x = sum(np.sin(h * glide(f * 2 ** (-2.5 * (t / d) ** 1.5 / 12))) / h for h in range(1, 5))
    pl(soft(lp(x, 900) * (1 - t / d) * (0.5 + 0.5 * np.sin(2 * np.pi * 15 * t)), 0.01, 0.05), CLOTH + 9 * CU, 0.32)
    pl(boxtick(), CLOTH + 11 * CU, 0.35)  # and the sixth is gone


cut(GONE_C, cloth_)


def gone():
    for x, n in ((44.03, 54), (44.17, 47), (44.24, 43), (44.38, 40)):
        pl(bassoon(note(n), 0.09), x, 0.9)


cut(POOF, gone, 0.004)
pl(uke(note(66), 0.45), 45.98, 0.42)  # NO SHOES: two notes left of that line, then one
pl(boxtick(), 46.24, 0.35)


def rain_():  # the regiment comes home from above. Half of it is missing
    u = (TOP - RAIN) / 12
    march(RAIN, u, 24, 36, 47.30, 0.9, 0.0, skip=(26, 29, 32), holes=(25, 26, 28, 29, 31, 32, 34, 35))


cut(47.50, rain_, 0.05)

TU = 0.3125


def top():
    """the music box again and again, slower, and the drum keeps turning where the teeth are gone"""
    for on, q, d in TUNE[:12]:
        x = TOP + on * TU
        if on in (9, 14, 21, 23):
            pl(boxtick(), x, 0.30 if on < 20 else 0.2)
        else:
            pl(boxnote(note(q), 2.2), x, (0.5 if on < 12 else 0.40) * (1 if on != 17 else 0.7))
            if on < 6:
                pl(uke(note(q - 12), 0.8), x, 0.16)
    pl(held((50, 57, 62), 1.95, 900, 0.3, 0.6), TOP, 0.40)
    pl(held((50, 57), 2.1, 800, 0.4, 0.5), TOP + 1.8, 0.32)
    pl(held((57, 64), MEFACE - TOP - 3.4, 900, 0.3, 0.3), TOP + 3.4, 0.24)
    d = 54.7 - 52.2  # one thread
    t = t_(d)
    pl(soft(np.sin(2 * np.pi * note(88) * t) * np.linspace(1, 0, len(t)) ** 1.5 * (1 + 0.2 * np.sin(2 * np.pi * 4 * t)), 0.4, 0.3), 52.2, 0.035)
    for x in (53.80, 54.42):
        pl(boxtick(), x, 0.1)


cut(STOPS - 0.05, top, 0.05)

# STOPS to INK: nothing. A fridge, a tap, a clock.
LETTER = (0.0, 0.046, 0.1, 0.163, 0.237, 0.292, 0.345, 0.42, 0.464, 0.518, 0.551, 0.605, 0.655, 0.719, 0.775, 0.83, 0.871, 0.945)  # where each of the 18 letters of SOMEONE TO LOOK AFTER begins
INKT = [INK[0] + (INK[1] - INK[0]) * k for k in LETTER]


def ink():
    """eighteen letters, and the tune up to its last step home has eighteen notes"""
    for i, (x, (on, q, d)) in enumerate(zip(INKT, TUNE)):
        k = i / 17
        pl(boxnote(note(q), 1.6), x, 0.40 + 0.12 * k)
        if i > 5:
            pl(ep([note(q - 12)], 0.7), x, 0.10 + 0.22 * k)
        if i % 6 == 0:
            pl(ep([note(n) for n in harm(on)[1]], 1.3), x, 0.10 + 0.16 * k)
    pl(held((59, 64, 67), INKT[12] - INKT[6] + 0.15, 1200, 0.3, 0.15), INKT[6], 0.22)
    d = POP2 - INKT[12]
    pl(held((45, 57, 61, 64, 67), d, 1900, 0.3, 0.02) * np.linspace(0.4, 1.25, int(d * SR)), INKT[12], 0.5)
    pl(pizz(note(45), 0.7), INKT[12], 0.5)
    pl(pizz(note(45), 0.7), 60.72, 0.5)


cut(POP2, ink, 0.02)

BU = (HUM[0] - POP2) / 12


def home():
    """the whole small band at last: ukulele, double bass, clarinet, music box, three strings, and the trumpet has taken its hand away. The last line is hers"""
    def horn(f, d):
        t = t_(max(0.12, d))
        ph = glide(f * (1 + 0.007 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.2) - 0.02 * np.exp(-t * 40)))
        return soft(lp(sum(np.sin(h * ph) / h ** 1.1 for h in range(1, 9)), 2000), 0.025, 0.07) * 0.4
    line = [(0, 76, 2), (2, 69, 1), (3, 66, 2), (5, 74, 1), (6, 78, 2), (8, 71, 1), (9, 67, 2), (11, 73, 1)]
    for on, q, d in line:
        x = POP2 + on * BU
        pl(boxnote(note(q + 12), 1.2), x, 0.30)
        pl(horn(note(q), d * BU * 0.95), x, 1.25)
        pl(reed(note(q - (5 if on < 6 else 4)), d * BU * 0.95, 1700), x, 0.30)
        pl(held((q,), d * BU + 0.12, 2300, 0.04, 0.1), x, 0.50)
    for i, (root, ch) in enumerate(((38, (57, 62, 66, 69)), (45, (57, 62, 66, 69)), (43, (59, 62, 67, 71)), (45, (57, 61, 64, 67)))):
        x = POP2 + i * 3 * BU
        pl(pizz(note(root + 12), 0.6), x, 1.0)
        pl(bass(note(root + 12), 3 * BU * 0.8), x, 0.4)
        strum(ch, x, 0.17)
        strum(ch, x + 2 * BU, 0.12, True)
        pl(held([n for n in ch[:3]], 3 * BU + 0.08, 1500, 0.05, 0.1), x, 0.55)
    for i, n in enumerate((69, 74, 78, 81, 86)):
        pl(celesta(note(n), 0.8), POP2 + i * 0.028, 0.14)
    # and she hums it herself: we only hold the chord for her
    d = AGAIN + 0.15 - HUM[0]
    pl(held((50, 57, 62, 66), d, 1300, 0.08, 0.25), HUM[0] - 0.03, 0.55)
    pl(pizz(note(50), 0.8), HUM[0], 0.6)
    for x, n in ((HUM[0], 62), (HUM[1], 69), (HUM[2], 66), (HUM[3], 62)):
        pl(uke(note(n), 0.7), x, 0.14)
    pl(boxnote(note(86), 1.2), HUM[3] + 0.02, 0.12)
    pl(pizz(note(38 + 12), 0.8), HUM[3], 0.4)


cut(AGAIN + 0.2, home, 0.18)
# AGAIN: back on tiptoe, on the hook's own beat, so that the last step falls on 0 s
sneak(END - 22 * SU, SU, 14, 36, END + 1)
pl(mute(note(73), 0.82), END - 4 * SU, 0.30)  # the leading note leans over the edge
pl(pizz(note(57), 0.3), END - SU, 0.4)
tail = music[int(END * SR):].copy()
music[int(END * SR):] = 0
music[: len(tail)] += tail  # what still rings at the end rings on at the start
music[int(END * SR):] += music[: len(tail)]

# ---- how loud each scene is (rms of the file, dB). None = keep the level of the scene before, "loop" = the level of 0 s
LEVELS = [(0, -18.5), (MON, -18), (SHOES, -13), (8.7, None), (TUE, -19), (BERG, -12), (12.84, -26), (BATH, -18.5), (15.98, None), (WED, -17), (DOOR, -20), (OPEN, -20), (CRANE, -16.5), (MEOW, -11.5), (TODAY, -19), (REVEAL - 0.02, -17.5),
          (CROSS, -15), (GROW0, -14), (BURST, -11.5), (ROOF, -9), (CLOUDS, -17), (HAND, -17), (36.85, -17.5), (38.92, None), (POP - 0.03, -17), (40.66, None), (CLOTH, -18), (POOF, None), (RAIN, -14), (TOP, -20), (MEFACE - 0.6, -25), (STOPS, None),
          (INK[0] - 0.01, -18.5), (POP2 - 0.005, -9.2), (HUM[0] - 0.03, -18.5), (AGAIN, "loop"), (END, "loop"), (END + 3, None)]
gains = np.ones_like(music)
last = first = 0.0
for (a, lv), (b, _) in zip(LEVELS, LEVELS[1:]):
    i, j = int(a * SR), int(b * SR)
    if lv == "loop":
        last = first
    elif lv is not None:
        last = 10 ** (lv / 20) / np.sqrt(np.mean(music[i:j] ** 2) + 1e-12)
    first = first or last
    gains[i:j] = last
r = int(0.012 * SR)
gains = np.convolve(np.pad(gains, r, mode="edge"), np.ones(r) / r, mode="same")[r:-r]
music *= gains

# under every line the tune steps back until the voice stands at least 14.5 dB in front of it (300 to 4000 Hz, as the player mixes it)
inband = lambda x: bp(bp(x, 300, 4000, 4), 300, 4000)
_v, _m = inband(vo), inband(music)
dip = np.ones(len(music))
for m in META:
    i, j = int(m["start"] * SR), int(m["end"] * SR)
    mg = 20 * np.log10(np.sqrt(np.mean(_v[i:j] ** 2)) / (np.sqrt(np.mean(_m[i:j] ** 2)) * 0.42 * 0.42 + 1e-9))
    need = {"ooh": 17.5, "lemon": 15.5}.get(m["id"], 14.5)  # these two share their line with other noises
    if mg < need:
        i, j, q = i - int(0.06 * SR), j + int(0.05 * SR), 10 ** ((mg - need) / 20)
        dip[max(0, i):j] = np.minimum(dip[max(0, i):j], q)
        print("dip", m["id"], round(mg - need, 1), "dB")
r = int(0.09 * SR)
w = np.hanning(r)
dip[int(END * SR):] = dip[: len(dip) - int(END * SR)]
music *= np.convolve(np.pad(dip, r, mode="edge"), w / w.sum(), mode="same")[r:-r]
over = np.abs(music) > 0.6
music[over] = np.sign(music[over]) * (0.6 + 0.35 * np.tanh((np.abs(music[over]) - 0.6) / 0.35))


def raw(name, x):
    """write without touching the level"""
    y = np.clip(np.stack([x, x], axis=1), -1, 1)
    with wave.open(os.path.join(OUT, name), "wb") as w_:
        w_.setnchannels(2)
        w_.setsampwidth(2)
        w_.setframerate(SR)
        w_.writeframes((y * 32767).astype(np.int16).tobytes())


print("music peak", round(float(np.abs(music).max()), 3))
raw("music.wav", soft(music[: int((END + 0.3) * SR)], 0.0001, 0.1))
# the player fades the music in over the first 0.2 s; this gives exactly that part back, so the loop does not blink
n = int(0.2 * SR)
raw("loopin.wav", music[:n] * (1 - np.arange(n) / n))
if os.environ.get("MUSIC_ONLY"):
    raise SystemExit


# ---- effects ----
def fx(name, x, a=0.002, r=0.03):
    write(f"{name}.wav", soft(x, a, r))


def pen(name, key, t0, t1, a, b, hz=1300, hiss=1.0, tuned=None, pace=1.0):
    """the marker on the board: one squeak per stroke, exactly as long as the stroke. Up is higher, down is lower, a tick where the felt lands"""
    out = np.zeros(int((b - a + 0.05) * SR))
    T = t1 - t0
    for k0, k1, d1, d2, d3, d4, _x in PEN[key]:
        s, e = t0 + k0 * T, t0 + k1 * T
        if e <= a + 0.03 or s >= b - 0.02:
            continue
        s, e = max(s, a), min(e, b)
        d = max(0.035, (e - s) * pace)
        t = t_(d)
        up = np.interp(t / d, (0, 0.33, 0.67, 1), [np.sin(np.radians(15 * q)) for q in (d1, d2, d3, d4)])
        base = tuned(s) if tuned else hz * rs.uniform(0.94, 1.07)
        f = base * (1 + (0.05 if tuned else 0.20) * up) * (1 + 0.012 * lp(rs.standard_normal(len(t)), 45) * 8)
        ph = glide(f)
        e_ = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.35
        am = 0.72 + 0.28 * np.sin(2 * np.pi * rs.uniform(75, 120) * t)
        sq = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph) + 0.1 * np.sin(4 * ph)) * am * rs.uniform(0.55, 1.0)
        n_ = noise(d + 0.01)[: len(t)]
        x = (sq * 0.34 + hiss * (0.55 * bp(n_, 4300, 9000) + 0.16 * bp(n_, 1500, 4000))) * e_
        place(out, soft(x, 0.004, 0.01), s - a)
        place(out, tock(1150 * rs.uniform(0.9, 1.1), 0.03) + 0.6 * wet(0.03, 300, 1800, 160), s - a, 0.30)
    fx(name, out)


# -- the pen, wherever it writes
pen("penhook", "defrost", 0.10, 3.36, 0.10, 3.36, 1250, 0.7, pace=0.8)
pen("penmon", "shoes", MON - 0.9, 5.4, MON, 5.4)
pen("pentue", "defrost", TUE - 0.15, 9.95, TUE, 9.95, 1360)
pen("penwed", "cat", WED - 0.3, 18.35, WED, 18.35, 1280)
pen("pengrow", "grow", GROW0 + 0.1, 30.35, GROW0 + 0.1, 30.35, 1180)
pen("pensmall", "snail", 35.0, 36.75, 35.0, 36.75, 1750, 0.8)
pen("penink", "someone", INK[0], INK[1], INK[0], INK[1], hiss=0.8, tuned=lambda s: note(TUNE[max(i for i, x in enumerate(INKT) if x <= s + 0.004)][1] + 12))
pen("pennotyet", "notyet", 61.45, 62.3, 61.45, 62.3, 1500)
pen("penagain", "defrost", 65.45, 66.35, 65.45, 66.35, 1330)
fx("dot", mix(0.34, (tock(900, 0.06), 0, 0.8), (squeak(0.11, 1250, 2300, 0.15), 0.015, 0.9), (norm(bp(noise(0.05), 3000, 9000) * np.exp(-t_(0.05) * 60)), 0, 0.4)))


def rattle(d, n, fs, k=1.0):
    x = np.zeros(int(d * SR))
    for i in range(n):
        at = d * 0.8 * rs.uniform(0, 1) ** 2.2
        place(x, ding(rs.choice(fs) * rs.uniform(0.97, 1.03), 0.16) * np.exp(-t_(0.16) * 14), at, k * rs.uniform(0.2, 0.8) * (1 - at / d))
    return x


# every jar, cup and lid hops once
fx("jump", mix(0.8, (norm(sfx_thud(0.3, 130)), 0, 0.8), (norm(wet(0.12, 250, 1500, 35)), 0, 0.5), (rattle(0.6, 26, (2100, 2700, 3300, 4200)), 0.03, 0.55), (tock(620, 0.1), 0.05, 0.4), (tock(700, 0.1), 0.13, 0.3), (tock(820, 0.1), 0.19, 0.2)))


def foot(v=0):
    """a flat wet foot, and the small kiss when it comes off the lino"""
    s = 1 if v % 2 else 0.9
    return mix(0.2, (norm(wet(0.09, 220, 1500 * s, 38)), 0, 1.0), (norm(sfx_thud(0.1, 190 * s)), 0, 0.5), (norm(wet(0.04, 1600, 4500, 110)), 0.10, 0.22))


fx("waddle", mix(2.6, *[(foot(i), 0.03 + 0.285 * i, (1.0 if i % 2 else 0.8) * (0.7 + 0.3 * np.sin(np.pi * i / 8))) for i in range(9)]))
fx("feet", mix(1.75, *[(foot(i), 0.02 + 0.285 * i, (0.55 + 0.08 * i) * (1.0 if i % 2 else 0.8)) for i in range(6)]), r=0.05)
fx("pats", mix(0.5, (foot(0), 0, 0.8), (foot(1), 0.2, 1.0)))


def honk():
    """no feeling in it at all"""
    d = 0.23
    t = t_(d)
    ph = glide(np.full(len(t), 293.0) * (1 - 0.04 * np.exp(-t * 60)))
    s = sum(np.sin(h * ph) / h ** 0.45 for h in range(1, 18))
    return soft(bp(s, 700, 1150) * 1.1 + bp(s, 1700, 2400) * 0.6 + bp(s, 280, 620) * 0.5, 0.008, 0.025)


fx("honk", honk())

# -- Monday
steps = []
g_ = np.random.default_rng(11)
for i in range(150):  # each pair keeps its own time, near the beat; they reach the lens at 0.85 s
    at = 0.171 * g_.integers(0, 8) + g_.normal(0, 0.022) + g_.choice([0, 0.057, 0.114], p=[0.6, 0.2, 0.2])
    near = np.exp(-((at - 0.92) / 0.33) ** 2)
    steps.append((norm(shoe(KINDS[int(g_.integers(0, 8))], i)), float(np.clip(at, 0, 1.34)), (0.05 + 0.32 * near) * g_.uniform(0.4, 1.0)))
st_ = norm(np.tanh(mix(1.44, *steps) * 1.1))
c_ = int(0.57 * SR)
fx("stampede", st_[:c_], r=0.004)
fx("stampede2", st_[c_:], 0.004, 0.06)
for k in KINDS:
    fx("s_" + k, shoe(k, 1))


def chatterfeet(d, r0, r1):
    x, at = np.zeros(int((d + 0.2) * SR)), 0.0
    i = 0
    while at < d:
        q = at / d
        place(x, shoe("trainer", i), at, 0.6 + 0.4 * (i % 2))
        at += r0 + (r1 - r0) * q
        i += 1
    return x[: int(d * SR)]


fx("trainers", chatterfeet(1.76, 0.115, 0.075), r=0.01)
fx("frame", mix(1.7, (creak(0.55, 210, 330), 0, 0.7), (creak(0.5, 300, 460), 0.6, 0.8), (creak(0.5, 420, 700), 1.15, 1.0)))
fx("glovepop", mix(0.3, (norm(pop(420, 1500, 0.1)), 0, 1.0), (squeak(0.09, 900, 1700), 0, 0.5), (tock(520, 0.08), 0, 0.5)))

from kokoro_onnx import Kokoro

_K = Kokoro(os.path.join(KOKORO_DIR, "kokoro-v1.0.onnx"), os.path.join(KOKORO_DIR, "voices-v1.0.bin"))


def tts(text, who="am_puck", speed=1.0, ph=False):
    x, sr = _K.create(text, voice=who, speed=speed, lang="en-gb" if who.startswith("b") else "en-us", is_phonemes=ph)
    x = resample_poly(np.asarray(x, dtype=np.float64), SR, sr)
    on = np.where(np.abs(x) > np.abs(x).max() * 0.03)[0]
    return norm(x[max(0, on[0] - 300): on[-1] + 900])


def yell(d, *pts):
    """Lemon: a real throat (one vowel of the voice engine, looped a vibration at a time) at any height and any length"""
    x = tts("lˈɑː!", "am_puck", 0.6, True)
    n = int(0.03 * SR)
    ac = [np.fft.irfft(np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n), 4 * n)) ** 2)[:n] for i in range(int(0.12 * SR), int(0.3 * SR), 441)]
    lo, hi = SR // 420, SR // 80
    T0 = float(np.median([lo + np.argmax(a[lo:hi]) for a in ac]))
    f = note(ramp_(d, *pts) + 0.7 * np.sin(2 * np.pi * 8.5 * t_(d)))
    out, at, k = np.zeros(len(f) + 6000), 0.0, 0
    c0 = int(0.16 * SR)
    while at < len(f):
        c = int(c0 + (k % 24 if k % 48 < 24 else 24 - k % 24) * T0 * 0.5)
        w0 = x[c - int(T0 * 1.0): c + int(T0 * 1.0)]
        g = np.interp(np.arange(0, len(w0) - 1, 1.32), np.arange(len(w0)), w0) * np.hanning(len(np.arange(0, len(w0) - 1, 1.32)))
        o = int(at)
        out[o:o + len(g)] += g * rs.uniform(0.9, 1.1)
        at += SR / f[min(len(f) - 1, int(at))] * (1 + 0.012 * rs.standard_normal())
        k += 1
    y = norm(out[: len(f)])
    y = y + 0.9 * bp(y, 1000, 3600)
    return soft(np.tanh(norm(y) * 2.5), 0.02, 0.05)


fx("lemyell", yell(1.76, (0, 67), (0.05, 72), (0.3, 71), (0.55, 74), (0.78, 73), (0.8, 78), (1, 80)), r=0.01)
d = 0.24
fx("lemgone", mix(0.24, (yell(d, (0, 81), (1, 70)) * np.linspace(1, 0.12, int(d * SR)) ** 1.4, 0, 0.9), (chatterfeet(d, 0.04, 0.03) * np.linspace(1, 0.1, int(d * SR)), 0, 0.6), (norm(wind(d, 500, 4000, True))[::-1], 0, 0.45), (tock(480, 0.12), 0.0, 0.6)), r=0.03)
d = 1.15
k = np.linspace(0, 1, int(d * SR))
near = np.exp(-((k - 0.42) / 0.2) ** 2)
fx("lemfly", mix(d, (yell(d, (0, 78), (0.36, 77.5), (0.5, 72), (1, 70)) * near, 0, 1.0), (chatterfeet(d, 0.07, 0.07)[: len(k)] * near, 0, 0.5), (norm(bp(noise(d), 400, 2800)) * near ** 2, 0, 0.35)), 0.05, 0.1)

# -- Tuesday
fx("frost", mix(0.55, *[(ding(rs.uniform(3000, 6800), 0.12) * np.exp(-t_(0.12) * 25), 0.45 * rs.uniform() ** 0.8, rs.uniform(0.1, 0.45)) for _ in range(24)], (norm(bp(noise(0.5), 4500, 9000)) * np.linspace(0.05, 0.3, int(0.5 * SR)) ** 1, 0, 0.5)))


def glacier(d):
    """a cliff that groans, cracks and scrapes, and is a pebble by the end: everything climbs four octaves and loses weight"""
    t = t_(d)
    k = t / d
    size = np.interp(k, [0, 0.12, 0.92, 1], [1, 1, 0.03, 0.0])
    f = 62 * 2 ** (3.6 * k) * (1 + 0.05 * np.sin(2 * np.pi * 2.3 * t) + 0.03 * np.sin(2 * np.pi * 5.1 * t))
    ph = glide(f)
    groan = np.tanh(4 * np.sin(ph) + 2 * np.sin(2.02 * ph)) * (0.5 + 0.5 * (np.sin(glide(17 + 30 * k)) > -0.1))
    x = bp(groan, 120, 1500) * size * 0.9
    x += bp(noise(d), 200, 1300) * size * 0.9 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) + bp(noise(d), 2500, 8000) * (0.2 * size + 0.05)
    for i in range(16):
        q = (i + rs.uniform(0, 0.8)) / 17
        dd = 0.10 + 0.25 * (1 - q)
        place(x, norm(smash_ice(dd, 1 + 2.5 * q)), q * d, 0.75 * (1 - q) ** 1.1 + 0.05)
    return x


def smash_ice(d, s=1.0):
    t = t_(d)
    x = bp(noise(d), 500 * s, min(9000, 2800 * s)) * np.exp(-t * 40 * s) + np.sin(glide(150 * s * (1 + np.exp(-t * 50)))) * np.exp(-t * 25)
    for _ in range(4):
        x += np.sin(2 * np.pi * rs.uniform(1500, 3000) * s ** 0.5 * t) * np.exp(-t * rs.uniform(30, 70)) * 0.3
    return x


fx("glacier", glacier(2.42), 0.03, 0.05)
fx("melt", mix(2.3, *[(soft(np.sin(glide(rs.uniform(700, 1900) * (1 + 1.4 * t_(0.05) / 0.05))) * np.exp(-t_(0.05) * 60), 0.002, 0.01), 2.2 * rs.uniform() ** 0.6, rs.uniform(0.2, 0.7)) for _ in range(46)]))
fx("cube", mix(0.42, (ding(3100, 0.2) * np.exp(-t_(0.2) * 18), 0, 0.8), (tock(1700, 0.06), 0, 0.6), (norm(bp(noise(0.2), 2500, 7000)) * np.linspace(0.5, 0, int(0.2 * SR)), 0.03, 0.18), (ding(3500, 0.12) * np.exp(-t_(0.12) * 25), 0.16, 0.4), (ding(3700, 0.1) * np.exp(-t_(0.1) * 30), 0.23, 0.25)))


def plop(f=300, d=0.16):
    t = t_(d)
    return soft(np.sin(glide(f * (0.7 + 2.2 * (t / d) ** 2))) * np.exp(-t * 11), 0.004, 0.03)


def foam(d, dens=130):
    x = bp(noise(d), 5000, 11000) * 0.05
    for _ in range(int(d * dens)):
        place(x, soft(np.sin(glide(rs.uniform(1800, 6000) * (1 + t_(0.012) * 40))) * np.exp(-t_(0.012) * 220), 0.0005, 0.003), rs.uniform(0, d - 0.02), rs.uniform(0.05, 0.35))
    return x


fx("bathplop", mix(1.1, (norm(plop(210, 0.2)), 0, 1.0), (norm(splash(0.9, 0.5)), 0.03, 0.45), (norm(sfx_thud(0.2, 140)), 0, 0.5), (norm(plop(420, 0.1)), 0.3, 0.35), (norm(plop(600, 0.08)), 0.43, 0.25), (foam(1.0, 200), 0.1, 0.8)))
fx("foam", foam(3.6), 0.2, 0.05)


def scrub(d, down):
    t = t_(d)
    x = bp(noise(d), 1200 if down else 1700, 5200 if down else 7000) * np.sin(np.pi * t / d) ** 0.7 * (0.55 + 0.45 * np.sin(2 * np.pi * 95 * t))
    return norm(x)


fx("scrub", mix(1.35, *[(scrub(0.13, i % 2 == 0), 0.02 + 0.162 * i, 1.0 if i % 2 == 0 else 0.7) for i in range(8)]))
fx("scrubcut", mix(0.52, *[(scrub(0.13, i % 2 == 0), 0.02 + 0.162 * i, 1.0 if i % 2 == 0 else 0.7) for i in range(3)])[: int(0.49 * SR)], r=0.004)
# the rubber duck: one shriek above the voice, then, when he has finished talking, what it thinks of it
t = t_(0.2)
f = 2350 * (1 + 0.28 * np.sin(np.pi * np.minimum(1, t / 0.07)) + 0.03 * np.sin(2 * np.pi * 31 * t))
q1 = soft((0.22 * np.sin(glide(f)) + 1.0 * np.sin(2 * glide(f)) + 0.5 * np.sin(3 * glide(f))) * (1 - 0.6 * t / 0.2), 0.004, 0.05)
t = t_(0.15)
f = 1900 * (1 - 0.42 * (t / 0.15) ** 1.2) * (1 + 0.04 * np.sin(2 * np.pi * 27 * t))
q2 = soft(np.sin(glide(f)) + 0.6 * np.sin(2 * glide(f)) + 0.3 * np.sin(3 * glide(f)) + 0.2 * bp(noise(0.15), 2000, 7000), 0.008, 0.03)
fx("ducksq", q1, 0.002, 0.02)
fx("ducksq2", mix(0.17, (q2, 0, 0.9)), 0.002, 0.01)
fx("chomp", mix(0.12, (tock(640, 0.08), 0, 0.8), (norm(wet(0.05, 500, 2500, 70)), 0, 0.6)))


def drip(f=1250):
    return mix(0.35, (soft(np.sin(glide(f * (1 + 1.1 * (t_(0.07) / 0.07) ** 1.5))) * np.exp(-t_(0.07) * 34), 0.001, 0.01), 0.012, 1.0), (norm(wet(0.02, 2000, 6000, 200)), 0, 0.25), (soft(np.sin(glide(f * 0.62 * (1 + 0.8 * t_(0.05) / 0.05))) * np.exp(-t_(0.05) * 50), 0.001, 0.01), 0.085, 0.3))


fx("drip", verb(drip(), 0.5, 0.25))

# -- Wednesday
kn = lambda s: mix(0.3, (tock(310 * s, 0.2), 0, 1.0), (tock(560 * s, 0.12), 0, 0.6), (norm(sfx_thud(0.22, 165 * s)), 0, 0.7), (norm(wet(0.05, 700, 2600, 90)), 0, 0.4))
for i, s in enumerate((1.0, 0.94, 1.06)):
    fx(f"knock{i + 1}", np.tanh(norm(verb(kn(s), 0.45, 0.22, 200, 2500)) * 1.8))
fx("latch", mix(0.8, (tock(1300, 0.05), 0, 0.7), (tock(800, 0.08), 0.05, 0.6), (creak(0.42, 420, 760), 0.08, 0.6), (norm(bp(noise(0.5), 3000, 9000)) * np.sin(np.pi * t_(0.5) / 0.5), 0.1, 0.07)))
fx("mew", meow(86, 0.30, 1.55, 5, 6, 0.12, 0.8), 0.01, 0.03)
fx("shrug", soft(bp(noise(0.3), 900, 4500) * np.sin(np.pi * t_(0.3) / 0.3) ** 2, 0.02, 0.05))


def crowd_(d, n, rise, seed):
    """cats going about their business, near and far"""
    g = np.random.default_rng(seed)
    x = np.zeros(int((d + 0.8) * SR))
    for i in range(n):
        at = d * g.uniform(0, 1) ** (0.6 if rise else 1.0)
        far = g.uniform(0, 1)
        m = meow(g.uniform(66, 86) + 0 * i, g.uniform(0.18, 0.5), g.uniform(0.85, 1.5), g.uniform(1, 5), g.uniform(2, 7), 0.14, g.uniform(-0.5, 1.5))
        place(x, lp(m, 1500 + 4500 * (1 - far)), at, (0.9 - 0.7 * far) * (0.3 + 0.7 * at / d if rise else 1))
    return x[: int(d * SR)]


fx("catcrowd", verb(crowd_(2.5, 46, True, 3), 0.8, 0.35)[: int(2.55 * SR)], 0.1, 0.03)
purr = lambda d: soft(bp(noise(d), 120, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * t_(d))) ** 2, 0.1, 0.1)
fx("purr", purr(2.4))
# hundreds of heads turning on the same frame: collars, whiskers, one bell
fx("heads", mix(0.34, (norm(bp(noise(0.12), 1200, 6000) * np.sin(np.pi * t_(0.12) / 0.12) ** 2), 0, 0.8), (tock(430, 0.05), 0.085, 0.8), (norm(wet(0.05, 500, 2500, 70)), 0.085, 0.5), *[(bells(0.05), 0.09 + 0.01 * i, 0.16) for i in range(3)]))
g_ = np.random.default_rng(8)
d = 0.62
parts = []
for i in range(130):  # each of these stands for eight cats
    n = float(g_.choice([62, 66, 69, 74, 78, 81, 86])) + g_.normal(0, 0.45)
    parts.append((meow(n, 0.52 + g_.normal(0, 0.03), g_.uniform(0.8, 1.5), 4, 5, 0.2, 0.6), max(0, g_.normal(0.012, 0.018)), g_.uniform(0.2, 1)))
allc = norm(mix(d, *parts))
allc = allc + 0.6 * np.pad(allc, (int(0.031 * SR), 0))[: len(allc)] + 0.4 * np.pad(allc, (int(0.053 * SR), 0))[: len(allc)]
swell_ = np.interp(np.linspace(0, d, len(allc)), [0, 0.03, 0.17, 0.24, 0.45, d], [0.35, 0.55, 0.62, 1, 1, 0.3])  # opens up when he has finished his sentence
allc = np.tanh(norm(verb(allc * swell_, 0.7, 0.22)[: int(0.6 * SR)]) * 2.2)
c_ = int(0.2 * SR)
fx("meowall", allc[:c_], 0.004, 0.012)
fx("meowall2", allc[c_ - int(0.012 * SR):], 0.012, 0.03)
fx("bunting", mix(0.6, *[(norm(bp(noise(0.07), 700, 5000) * np.sin(np.pi * t_(0.07) / 0.07)), 0.055 * i, 0.9 - 0.07 * i) for i in range(9)]))

# -- today
fx("dishes", mix(1.0, (norm(splash(0.7, 0.2)), 0, 0.35), (ding(2350, 0.4), 0.12, 0.4), (squeak(0.13, 900, 1250), 0.34, 0.35), (norm(gurgle(0.6, 20)), 0.3, 0.25), (ding(1980, 0.4), 0.70, 0.35), (squeak(0.1, 1000, 1400), 0.82, 0.3)))
fx("plate", mix(0.5, (ding(1650, 0.4), 0, 0.7), (tock(1200, 0.06), 0, 0.5), (ding(1720, 0.2), 0.07, 0.25)))


def her_hum(a, b):
    r_ = subprocess.run(["ffmpeg", "-v", "error", "-i", TAKE, "-ss", str(a), "-to", str(b), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(r_, np.float32).astype(np.float64)
    return verb(hp(x, 120), 0.3, 0.12)


fx("nanhum", her_hum(50.5, 51.30)[: int(0.82 * SR)], 0.01, 0.05)  # three notes. She never gets to the fourth
fx("crayon", mix(0.5, (tock(1450, 0.05), 0, 0.8), (tock(1300, 0.05), 0.09, 0.5), *[(tock(1700 + 60 * i, 0.03), 0.16 + 0.035 * i, 0.3 - 0.03 * i) for i in range(8)]))
fx("turn", mix(0.3, (sfx_whip(0.22), 0, 1.0), (squeak(0.08, 1100, 1700), 0.05, 0.25)))
fx("cap", mix(0.16, (tock(1500, 0.05), 0, 0.9), (norm(pop(700, 1500, 0.05)), 0.004, 0.7), (norm(wet(0.03, 2000, 7000, 130)), 0, 0.35)))
fx("tug", mix(1.5, *[(norm(bp(noise(0.12), 700, 3800) * np.sin(np.pi * t_(0.12) / 0.12) ** 2), 0.36 * i, 0.8) for i in range(4)], *[(squeak(0.09, 700 + 60 * i, 1000 + 60 * i), 0.36 * i + 0.06, 0.4) for i in range(4)]))
d = 0.78
t = t_(d)
k = t / d
ph = glide(110 * 2 ** (2.3 * k ** 1.4) * (1 + 0.05 * np.sin(2 * np.pi * (13 + 14 * k) * t)))
fx("swell", mix(d, (soft((np.sin(ph) + 0.6 * np.sin(2.01 * ph) + 0.35 * np.sin(3.98 * ph)) * (0.25 + 0.75 * k), 0.02, 0.02), 0, 0.8), (norm(creak(0.7, 180, 520)), 0.05, 0.5), (norm(bp(noise(d), 300, 1800)) * k ** 2, 0, 0.35)))


def bits(d, n, fs, dec, late=1.4):
    x = np.zeros(int(d * SR))
    for _ in range(n):
        at = (d - 0.12) * rs.uniform(0, 1) ** late
        dd = 0.09
        place(x, np.sin(2 * np.pi * rs.choice(fs) * rs.uniform(0.8, 1.25) * t_(dd)) * np.exp(-t_(dd) * dec) + 0.5 * wet(dd, 600, 3500, 90), at, rs.uniform(0.15, 0.7) * (1 - 0.6 * at / d))
    return x


fx("ceiling", np.tanh(mix(0.95, (norm(sfx_thud(0.45, 88)), 0, 1.0), (norm(bp(noise(0.5), 180, 2600) * np.exp(-t_(0.5) * 13)), 0, 1.0), (norm(tock(260, 0.3)), 0.01, 0.6), (norm(bp(noise(0.08), 800, 5000) * np.exp(-t_(0.08) * 50)), 0.07, 0.6), (bits(0.9, 40, (420, 640, 900), 45), 0.04, 0.5)) * 3))
fx("roof", np.tanh(mix(0.97, (norm(sfx_boom(1.2)), 0, 0.4), (norm(bp(noise(0.7), 200, 4000) * np.exp(-t_(0.7) * 8)), 0, 1.0), (bits(1.5, 70, (950, 1300, 1750, 2300), 38, 1.2), 0.02, 0.8), (norm(crash(1.2)), 0.02, 0.4)) * 1.3), r=0.08)
fx("tile", mix(0.3, (ding(1250, 0.3) * np.exp(-t_(0.3) * 10), 0, 0.7), (tock(950, 0.1), 0, 0.8), (tock(1100, 0.08), 0.13, 0.4), (tock(1250, 0.08), 0.21, 0.25)))
d = HAND - CLOUDS
t = t_(d)
fx("sky", (bp(noise(d), 4200, 9500) * 0.6 + bp(noise(d), 350, 900) * 0.25) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.6 * t + 1)), 0.05, 0.04)
wob = lambda f, dd: soft(sum(np.sin(h * glide(f * (1 + 0.05 * np.sin(2 * np.pi * 24 * t_(dd))))) / h for h in range(1, 7)) * np.exp(-t_(dd) * 13) + 0.5 * bp(noise(dd), 3000, 8000) * np.exp(-t_(dd) * 26) * (0.5 + 0.5 * np.sin(2 * np.pi * 48 * t_(dd))), 0.003, 0.03)
fx("tache", mix(0.62, (norm(bp(noise(0.07), 1500, 8000) * np.linspace(0.1, 1, int(0.07 * SR)) ** 2), 0, 0.8), (norm(pop(500, 2100, 0.09)), 0.06, 0.8), (norm(wob(230, 0.2)), 0.11, 0.8), (norm(wob(260, 0.26)), 0.32, 0.55)))
fx("tie", mix(0.45, (norm(bp(noise(0.16), 1800, 7500)) * np.linspace(0.2, 1, int(0.16 * SR)), 0, 0.6), (soft(np.sin(glide(700 + 1700 * t_(0.16) / 0.16)), 0.02, 0.01), 0, 0.3), (squeak(0.1, 1500, 2300), 0.18, 0.35), (tock(1000, 0.06), 0.29, 0.8), (norm(wet(0.05, 400, 2200, 60)), 0.29, 0.5)))
# the bin lorry, eleven hundred metres down: three bleeps, a sigh, somebody's bins
bl = mix(2.45, *[(soft(np.sin(2 * np.pi * 1180 * t_(0.2)) + 0.3 * np.sin(2 * np.pi * 3540 * t_(0.2)), 0.01, 0.02), 0.42 * i, 0.5) for i in range(4)], (norm(bp(noise(0.5), 1500, 5000) * np.exp(-t_(0.5) * 5)), 1.62, 0.4), (norm(smash_ice(0.35, 0.5)), 2.02, 0.7), (tock(420, 0.2), 2.03, 0.6), (tock(510, 0.2), 2.16, 0.5))
fx("binlorry", verb(bl, 1.2, 0.5, 400, 3500)[: int(2.5 * SR)], 0.02, 0.1)

# -- snail
fx("glove", mix(1.0, (norm(bp(noise(0.7), 180, 1500) * np.sin(np.pi * t_(0.7) / 0.7) ** 1.5), 0, 0.8), (creak(0.4, 160, 240), 0.1, 0.4), (bits(0.9, 14, (420, 640), 50), 0.05, 0.35), (norm(sfx_thud(0.25, 120)), 0.22, 0.6)), 0.03, 0.1)
d = SMEAR1 - SMEAR0
t = t_(d)
fing = np.zeros(len(t))
for a_, b_, f0_, f1_ in ((0.0, 0.62, 520, 330), (0.66, 1.22, 610, 360), (1.26, 1.88, 700, 300)):  # three pushes of a wet fingertip
    dd = b_ - a_
    tt = t_(dd)
    ph = glide((f0_ + (f1_ - f0_) * tt / dd) * (1 + 0.03 * np.sin(2 * np.pi * 21 * tt)))
    place(fing, soft((np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * (0.55 + 0.45 * np.sin(2 * np.pi * 43 * tt)), 0.05, 0.06), a_, 0.5)
    place(fing, soft(bp(noise(dd), 350, 1500) * 0.8 + bp(noise(dd), 4200, 9000) * 0.7, 0.05, 0.08), a_, 0.9)
    place(fing, plop(260, 0.1), b_ - 0.05, 0.6)
fx("smear", fing, 0.02, 0.05)
fx("lift", mix(0.4, (norm(plop(240, 0.12)), 0, 0.9), (norm(wet(0.08, 600, 3000, 40)), 0, 0.5), (drip(1500), 0.2, 0.35)))
fx("snailpop", mix(0.5, (norm(pop(260, 1900, 0.12)), 0, 1.0), (norm(wet(0.05, 800, 5000, 70)), 0, 0.6), (norm(plop(500, 0.09)), 0.10, 0.4), (squeak(0.06, 1700, 2500), 0.19, 0.35), (squeak(0.06, 1900, 2800), 0.27, 0.35)))
fx("blink", mix(0.2, (tock(2300, 0.03), 0, 0.5), (tock(2600, 0.03), 0.09, 0.5)))
for i in range(3):  # a snail's step: a tiny kiss of glue
    s = 1 + 0.12 * i
    fx(f"slime{i + 1}", mix(0.34, (norm(wet(0.06, 700, 3200, 50)), 0, 0.4), (soft(np.sin(glide((330 + 420 * (t_(0.2) / 0.2) ** 2) * s * (1 + 0.05 * np.sin(2 * np.pi * 34 * t_(0.2))))) * np.sin(np.pi * t_(0.2) / 0.2), 0.02, 0.04), 0.03, 0.45), (norm(plop(560 * s, 0.07)), 0.22, 0.6)))
fx("wring", mix(1.15, (norm(squeak(0.28, 420, 620, 0.6)), 0, 0.45), (norm(gurgle(0.5, 30)), 0.05, 0.6), (norm(bp(noise(0.35), 500, 3500) * np.sin(np.pi * t_(0.35) / 0.35)), 0, 0.5), *[(drip(900 + 220 * i), 0.42 + 0.12 * i, 0.5 - 0.06 * i) for i in range(5)]))


def rub(d, strokes, wetness=1.0, f0=900):
    """a damp cloth on glass: hush, hush, and a squeak at every turn"""
    x = np.zeros(int(d * SR))
    dd = d / strokes
    for i in range(strokes):
        tt = t_(dd)
        e = np.sin(np.pi * tt / dd) ** 0.8
        place(x, (bp(noise(dd), 3600, 9000) * 0.55 + bp(noise(dd), 500, 1800) * 0.55 * wetness) * e, i * dd, 1.0)
        s = f0 * (1.0 if i % 2 == 0 else 1.22)
        place(x, squeak(dd * 0.5, s, s * 1.35, 0.4), i * dd + dd * 0.45, 0.20)
    return x


fx("wipe1", rub(0.82, 3))
fx("wipe2", rub(0.52, 2, 1.0, 1000))
fx("poof", mix(0.45, (norm(bp(noise(0.3), 300, 3500) * np.exp(-t_(0.3) * 18)), 0, 0.8), (norm(pop(900, 220, 0.1)), 0, 0.8), (foam(0.4, 260), 0.02, 0.8)))
fx("towelflop", mix(0.5, (norm(wet(0.18, 160, 1100, 22)), 0, 1.0), (norm(sfx_thud(0.18, 150)), 0, 0.7), (norm(wet(0.08, 600, 2600, 45)), 0.02, 0.5), (norm(plop(330, 0.08)), 0.12, 0.35)))
fx("brush", mix(0.6, (tock(720, 0.12), 0, 0.9), (tock(860, 0.1), 0.11, 0.6), (tock(780, 0.1), 0.19, 0.4), (tock(900, 0.08), 0.25, 0.25), (norm(plop(380, 0.1)), 0.33, 0.6)))
g_ = np.random.default_rng(21)
drops = []
for i in range(74):  # shoes out of the sky; every one of them is a particular shoe
    at = 1.05 * g_.uniform(0, 1) ** 0.85
    q = g_.uniform(0.15, 1) ** 1.5
    kd = KINDS[int(g_.integers(0, 8))]
    drops += [(norm(shoe(kd, i)), at, 0.55 * q), (norm(shoe(kd, i)), at + 0.09 + 0.05 * q, 0.2 * q)]
fx("shoerain", np.tanh(mix(1.25, *drops, (norm(sfx_thud(0.2, 120)), 0.03, 0.4)) * 1.4), r=0.12)
fx("lemland", mix(0.5, (norm(wet(0.14, 200, 1600, 28)), 0, 1.0), (norm(sfx_thud(0.22, 135)), 0, 0.9), (squeak(0.09, 1500, 1100), 0.04, 0.4), (norm(shoe("trainer")), 0.16, 0.5), (norm(shoe("trainer", 1)), 0.27, 0.5)))
ow = yell(0.17, (0, 76), (0.3, 79), (1, 70))
fx("lastshoe", mix(0.5, (tock(540, 0.18), 0, 1.0), (tock(1080, 0.09), 0, 0.5), (norm(shoe("welly")), 0, 0.6), (ow, 0.13, 0.5), (tock(700, 0.08), 0.3, 0.3)))

# -- the cloth like a wave, and then nothing
d = TOUCH - TOP
t = t_(d)
roll = 0.5 + 0.5 * np.sin(2 * np.pi * t / 1.1 - 1.4)
fx("wave", (bp(noise(d), 200, 700) * 0.7 + bp(noise(d), 4200, 9000) * 0.45 * roll) * np.linspace(0.35, 1, len(t)) * (0.4 + 0.6 * roll), 0.2, 0.1)
d = STOPS - TOUCH
t = t_(d)
drag = np.zeros(len(t))
for i, (a_, b_) in enumerate(((0.0, 0.8), (0.95, 1.7), (1.9, 2.55), (2.75, 3.4))):  # the cloth goes on over the first word in four slow pulls, and stops in the middle of the fourth
    dd = b_ - a_
    place(drag, soft(bp(noise(dd), 4300, 9000) * 0.6 + bp(noise(dd), 500, 1500) * 0.5, 0.18, 0.12 if i < 3 else 0.012), a_, 0.8)
    place(drag, squeak(dd * 0.6, 640 + 50 * i, 820 + 70 * i, 0.5), a_ + dd * 0.35, 0.10)
fx("drag", drag, 0.05, 0.01)
sh = np.zeros(int(2.8 * SR))
for i in range(30):  # his shell turning to glass
    place(sh, soft(np.sin(2 * np.pi * note(rs.choice([98, 102, 105, 110])) * t_(0.5)) * np.exp(-t_(0.5) * 7), 0.02, 0.1), 2.2 * i / 30 + rs.uniform(0, 0.05), rs.uniform(0.2, 0.7) * (1 - i / 40))
fx("ghost", sh, 0.1, 0.3)
d = 3.25
t = t_(d)
hum_ = sum(a_ * np.sin(2 * np.pi * 50 * h * t + h) for h, a_ in ((2, 0.5), (4, 1.0), (6, 0.6), (8, 0.35), (12, 0.12)))
fx("fridge", hum_ * (1 + 0.08 * np.sin(2 * np.pi * 1.3 * t)) + 0.25 * bp(noise(d), 200, 700), 0.25, 0.5)
ck = lambda f: mix(0.2, (tock(f, 0.05), 0, 0.8), (tock(f * 0.52, 0.09), 0.004, 0.6), (norm(wet(0.02, 2500, 7000, 200)), 0, 0.25))
fx("tick", ck(1500))
fx("tock", ck(1240))
fx("specslide", mix(0.4, (norm(bp(noise(0.3), 2500, 7000) * np.sin(np.pi * t_(0.3) / 0.3) ** 2), 0, 0.25), (tock(2100, 0.03), 0.01, 0.35)))
fx("specs", mix(0.25, (tock(2000, 0.05), 0, 0.8), (ding(3300, 0.12) * np.exp(-t_(0.12) * 30), 0, 0.35), (tock(2500, 0.04), 0.055, 0.5)))
t = t_(0.5)
fx("breath", bp(noise(0.5), 700, 2600) * np.sin(np.pi * (t / 0.5) ** 0.7) ** 1.6 * (0.8 + 0.2 * np.sin(2 * np.pi * 11 * t)), 0.05, 0.1)
fx("thumb", mix(0.36, (squeak(0.15, 760, 1150, 0.45), 0.0, 0.6), (squeak(0.15, 980, 1500, 0.45), 0.17, 0.7), (norm(bp(noise(0.33), 3800, 9000)) * (0.4 + 0.6 * np.abs(np.sin(np.pi * t_(0.33) / 0.165))), 0, 0.35)))
fx("poppip", mix(0.6, (norm(pop(240, 1500, 0.14)), 0, 1.0), (norm(wet(0.05, 600, 4000, 70)), 0, 0.5), (norm(shoe("slipper")), 0.13, 0.5), (norm(wet(0.1, 200, 1200, 35)), 0.13, 0.5), (norm(bp(noise(0.2), 500, 3000) * np.sin(np.pi * t_(0.2) / 0.2) ** 2), 0.18, 0.4)))
fx("tacheoff", mix(0.3, (norm(bp(noise(0.09), 1500, 7000)) * np.linspace(0.2, 1, int(0.09 * SR)), 0, 0.5), (norm(pop(900, 400, 0.08)), 0.08, 0.7)))
fx("tacheflop", mix(0.36, (norm(wet(0.08, 250, 1400, 42)), 0, 1.0), (norm(wob(210, 0.18)), 0.01, 0.5), (norm(wet(0.05, 300, 1400, 60)), 0.12, 0.35)))
fx("hug", soft(bp(noise(0.7), 300, 2200) * np.sin(np.pi * t_(0.7) / 0.7) ** 2, 0.1, 0.15))
fx("specsup", mix(0.3, (tock(2000, 0.05), 0.06, 0.6), (norm(bp(noise(0.08), 1500, 5000) * np.sin(np.pi * t_(0.08) / 0.08)), 0, 0.3), (tock(1500, 0.05), 0.12, 0.4)))
fx("thud", mix(0.45, (np.tanh(norm(mix(0.4, (norm(sfx_thud(0.35, 150)), 0, 1.0), (norm(wet(0.18, 160, 1300, 20)), 0, 1.0))) * 4), 0, 1.0)))
fx("settle", mix(0.8, (norm(sfx_thud(0.35, 105)), 0, 1.0), (norm(wet(0.18, 160, 1000, 24)), 0, 1.0), (rattle(0.6, 14, (2100, 2700, 3300)), 0.04, 0.35), (tock(640, 0.1), 0.06, 0.3)))
fx("towelup", mix(0.3, (norm(bp(noise(0.2), 500, 3500) * np.sin(np.pi * t_(0.2) / 0.2) ** 2), 0, 0.8), (norm(wet(0.08, 200, 1200, 40)), 0.14, 0.6)))
fx("wink", ding(4699, 0.35))
# the kitchen itself, one long sound cut at the loop: the last frame runs into the first
d = 8.6
t = np.arange(int(d * SR)) / SR
cutat = int((END - AGAIN) * SR)
bed = 0.5 * sum(a_ * np.sin(2 * np.pi * 50 * h * t + h) for h, a_ in ((2, 0.4), (4, 1.0), (6, 0.5), (8, 0.3))) + 0.8 * bp(noise(d + 0.01)[: len(t)], 250, 800) + 0.35 * bp(noise(d + 0.01)[: len(t)], 4000, 8000)
bed = bed / np.abs(bed).max()
x1, x2 = bed[:cutat].copy(), bed[cutat: cutat + int(4.3 * SR)].copy()
x1[: int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
x2[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
raw("roomend.wav", x1 * 0.5)
raw("roomstart.wav", x2 * 0.5)
print("effects written", len([f for f in os.listdir(OUT) if f.endswith(".wav")]))
