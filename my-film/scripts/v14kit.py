"""Instruments and finishing shared by the short stories (drag, ball). exec() after v10kit.py and make_voice()."""
from scipy.signal import fftconvolve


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


def squeak(d, f0, f1, rough=0.3):
    """rubber or felt that sticks and slips"""
    t = t_(d)
    f = f0 + (f1 - f0) * (t / d) ** 0.8
    f = f * (1 + 0.02 * lp(rs.standard_normal(len(t)), 40) * 8)
    ph = glide(f)
    return soft((np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * (1 - rough + rough * np.sin(2 * np.pi * rs.uniform(70, 110) * t)), 0.006, min(0.03, d / 3))


def wet(d=0.08, lo=500, hi=3500, k=45):
    return soft(bp(noise(d), lo, hi) * np.exp(-t_(d) * k), 0.001, 0.01)


def plop(f=300, d=0.16):
    t = t_(d)
    return soft(np.sin(glide(f * (0.7 + 2.2 * (t / d) ** 2))) * np.exp(-t * 11), 0.004, 0.03)


def bits(d, n, fs, dec, late=1.4):
    x = np.zeros(int(d * SR))
    for _ in range(n):
        at = (d - 0.12) * rs.uniform(0, 1) ** late
        dd = 0.09
        place(x, np.sin(2 * np.pi * rs.choice(fs) * rs.uniform(0.8, 1.25) * t_(dd)) * np.exp(-t_(dd) * dec) + 0.5 * wet(dd, 600, 3500, 90), at, rs.uniform(0.15, 0.7) * (1 - 0.6 * at / d))
    return x




def fx(name, x, a=0.002, r=0.03):
    write(f"{name}.wav", soft(x, a, r))


def raw(name, x):
    """write without touching the level"""
    y = np.clip(np.stack([x, x], axis=1), -1, 1)
    with wave.open(os.path.join(OUT, name), "wb") as w_:
        w_.setnchannels(2)
        w_.setsampwidth(2)
        w_.setframerate(SR)
        w_.writeframes((y * 32767).astype(np.int16).tobytes())



def master(vo, META, END, special={}):
    """the tune steps back under every line until the voice stands 14.5 dB in front of it, then both files are written"""
    global music
    music = music / (np.max(np.abs(music)) + 1e-9) * 1.25
    inband = lambda x: bp(bp(x, 300, 4000, 4), 300, 4000)
    _v, _m = inband(vo), inband(music)
    dip = np.ones(len(music))
    for m in META:
        i, j = int(m["start"] * SR), int(m["end"] * SR)
        mg = 20 * np.log10(np.sqrt(np.mean(_v[i:j] ** 2)) / (np.sqrt(np.mean(_m[i:j] ** 2)) * 0.42 * 0.42 + 1e-9))
        need = special.get(m["id"], 14.5)
        if mg < need:
            dip[max(0, i - int(0.06 * SR)):j + int(0.05 * SR)] = np.minimum(dip[max(0, i - int(0.06 * SR)):j + int(0.05 * SR)], 10 ** ((mg - need) / 20))
            print("dip", m["id"], round(mg - need, 1), "dB")
    r = int(0.09 * SR)
    w = np.hanning(r)
    music *= np.convolve(np.pad(dip, r, mode="edge"), w / w.sum(), mode="same")[r:-r]
    over = np.abs(music) > 0.6
    music[over] = np.sign(music[over]) * (0.6 + 0.35 * np.tanh((np.abs(music[over]) - 0.6) / 0.35))
    print("music peak", round(float(np.abs(music).max()), 3))
    raw("music.wav", soft(music[: int((END + 0.3) * SR)], 0.0001, 0.1))
    n = int(0.2 * SR)
    raw("loopin.wav", music[:n] * (1 - np.arange(n) / n))
