"""v3 sound design: sub boom for cuts, UI click for labels, short swish for camera moves,
camera-shutter style flick for counters, and a film-grain texture (public/grain.png)."""
import os, sys, wave
import numpy as np

SR = 44100
OUT = sys.argv[1] if len(sys.argv) > 1 else "public"
rng = np.random.default_rng(11)


def save(name, x, width=0.0):
    x = np.asarray(x, dtype=np.float64)
    x = x / (np.max(np.abs(x)) or 1.0) * 0.89
    d = int(SR * 0.012 * width)
    r = np.concatenate([np.zeros(d), x[: len(x) - d]]) if d else x
    pcm = (np.stack([x, r], axis=1) * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def t_(d):
    return np.arange(int(SR * d)) / SR


def onepole(x, a):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y


# sub boom: 808-style pitch drop, soft click on top
tt = t_(1.1)
f = 38 + 70 * np.exp(-tt * 22)
sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 3.2)
sub = np.tanh(sub * 1.6)
sub += 0.25 * onepole(rng.standard_normal(len(tt)), 0.3) * np.exp(-tt * 60)
save("sub.wav", sub, 0.3)

# UI click: two short metallic clacks
tt = t_(0.09)
c = (np.sin(2 * np.pi * 2300 * tt) + 0.5 * np.sin(2 * np.pi * 5100 * tt)) * np.exp(-tt * 140)
c2 = np.zeros_like(c); o = int(SR * 0.018); c2[o:] = 0.6 * c[: len(c) - o]
save("click.wav", c + c2 + 0.15 * rng.standard_normal(len(tt)) * np.exp(-tt * 300))

# swish: short airy whoosh with a pitch sweep
tt = t_(0.38)
n = rng.standard_normal(len(tt))
env = np.sin(np.pi * np.clip(tt / 0.38, 0, 1)) ** 3
a = 0.04 + 0.5 * env
y = np.empty_like(n); acc = 0.0
for i, v in enumerate(n):
    acc += a[i] * (v - acc); y[i] = acc
y = y - onepole(y, 0.02)
save("swish.wav", y * env, 0.8)

# flick: a page-flip / counter tick, papery
tt = t_(0.06)
fl = onepole(rng.standard_normal(len(tt)), 0.6) * np.exp(-tt * 90)
save("flick.wav", fl)

# grain texture
import struct, zlib

g = (rng.standard_normal((512, 512)) * 60 + 128).clip(0, 255).astype(np.uint8)
raw = b"".join(b"\x00" + row.tobytes() for row in g)


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 512, 512, 8, 0, 0, 0, 0))
png += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
open(os.path.join(OUT, "grain.png"), "wb").write(png)
print("ok")
