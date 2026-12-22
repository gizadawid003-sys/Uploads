"""Shared bits for the v7 batch (gum, topple, lift, grav). exec() after audiokit.py and v2voice.py."""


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


def pop(f0=300, f1=1800, dur=0.18):
    t = t_(dur)
    return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / dur) / SR) * np.exp(-t * 14)


def stretch(dur=0.6, f0=140, f1=420):
    """rubbery squeak of something inflating"""
    t = t_(dur)
    k = t / dur
    f = f0 + (f1 - f0) * k ** 1.5 + 12 * np.sin(2 * np.pi * 23 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.25 * np.sin(3.02 * ph)
    return (x * 0.5 + bp(noise(dur), 300, 1500) * 0.5) * np.sin(np.pi * k) ** 0.8


def rumble(dur=3.0, f=160):
    t = t_(dur)
    return lp(noise(dur), f) * np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.6) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t))


def crash(dur=2.6):
    t = t_(dur)
    x = bp(noise(dur), 120, 5000) * np.exp(-t * 2.2) + lp(noise(dur), 200) * np.exp(-t * 1.6) * 1.8
    for i in range(26):
        d = rs.uniform(0.05, 0.16)
        at = rs.uniform(0.05, dur - 0.4) ** 1.2
        g = np.exp(-at * 1.4) * rs.uniform(0.3, 1)
        c = bp(noise(d), 500, 5200) * np.exp(-t_(d) * 40) * g
        n0 = int(min(at, dur - 0.3) * SR)
        x[n0:n0 + len(c)] += c
    return x


def wind(dur=2.0, lo=200, hi=1800, up=True):
    t = t_(dur)
    k = t / dur
    return bp(noise(dur), lo, hi) * ((k ** 1.6) if up else 1) * np.minimum(1, (dur - t) / 0.15) * np.minimum(1, t / 0.05)


def say(text, who="bm_george", speed=1.1):
    """a one-off voiced effect (a sneeze, a shout) that needs no caption"""
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(KOKORO_DIR, "kokoro-v1.0.onnx"), os.path.join(KOKORO_DIR, "voices-v1.0.bin"))
    x, sr = k.create(text, voice=who, speed=speed, lang="en-gb" if who.startswith("b") else "en-us")
    return resample_poly(np.asarray(x, dtype=np.float64), SR, sr)
