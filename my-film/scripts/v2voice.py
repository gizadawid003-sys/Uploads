"""Voiceover-first helpers for the V2 What-If videos. exec() it after audiokit.py.

voice(name, LINES)  synthesises each line with Kokoro TTS (local, offline), lays the lines
end to end, estimates word timings, and writes:
  public/<name>/vo.wav     the voiceover
  src/<name>/vo.json       {dur, lines:[{id,text,start,end,words:[{w,s,e}]}]}
duck_under(vo)      dips `music` under the voice (sidechain-style).

Kokoro model files are looked up in $KOKORO_DIR (kokoro-v1.0.onnx, voices-v1.0.bin).
"""
import json
import re

from scipy.signal import resample_poly

KOKORO_DIR = os.environ.get("KOKORO_DIR", "/tmp/claude-0/s/281225640218/scratchpad/tts")


def _syllables(w):
    extra = (2 if "%" in w else 0) + (1 if "×" in w else 0)
    w = re.sub(r"[^a-z0-9]", "", w.lower())
    if not w:
        return 0.5 + extra
    if w == "km":
        return 4
    if w.isdigit():
        return {1: 1, 2: 2, 3: 3, 4: 4, 5: 4}.get(len(w), 5) + extra
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1:
        n -= 1
    return max(1, n) + extra


def _voiced(x, sr):
    """[(a,b)] seconds where the line is actually speaking (pauses >90 ms removed)."""
    hop = int(0.01 * sr)
    e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    on = e > max(e) * 0.04
    segs, a, gap = [], None, 0
    for i, v in enumerate(on):
        if v:
            if a is None:
                a = i
            gap = 0
        elif a is not None:
            gap += 1
            if gap > 9:
                segs.append((a * 0.01, (i - gap + 1) * 0.01))
                a, gap = None, 0
    if a is not None:
        segs.append((a * 0.01, len(on) * 0.01))
    return segs


def _map(u, segs, start=False):
    """fraction u of voiced time -> seconds (a word start lands after a pause, not before it)"""
    total = sum(b - a for a, b in segs)
    left = u * total
    for a, b in segs:
        if left < b - a or (not start and left <= b - a):
            return a + left
        left -= b - a
    return segs[-1][1]


def voice(name, lines, speed=1.12, v="af_heart", lead=0.08, src_dir=None, starts=None):
    """starts: {line id: earliest start in seconds}, for lines that must hit a clock on screen"""
    from kokoro_onnx import Kokoro

    k = Kokoro(os.path.join(KOKORO_DIR, "kokoro-v1.0.onnx"), os.path.join(KOKORO_DIR, "voices-v1.0.bin"))
    out, meta, at = [], [], lead
    for ln in lines:
        lid, text, pause = ln[0], ln[1], ln[2]
        if starts and lid in starts:
            if at > starts[lid] + 0.02:
                print("LATE", lid, round(at - starts[lid], 2))
            at = max(at, starts[lid])
        spd = ln[3] if len(ln) > 3 else speed
        say = (ln[4] if len(ln) > 4 else None) or text  # what the voice reads (numbers spelt out)
        who = ln[5] if len(ln) > 5 else v  # a different voice for a character's line
        x, sr = k.create(say, voice=who, speed=spd, lang="en-gb" if who.startswith("b") else "en-us")
        x = resample_poly(np.asarray(x, dtype=np.float64), SR, sr)
        e = np.abs(x)
        thr = e.max() * 0.02
        idx = np.where(e > thr)[0]
        x = x[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.06 * SR)]
        segs = _voiced(x, SR)
        words = [w for w in text.split() if re.search(r"\w", w)]
        wts = [_syllables(w) for w in words]
        tot = sum(wts)
        acc, ws = 0.0, []
        for w, wt in zip(words, wts):
            s = _map(acc / tot, segs, True)
            acc += wt
            e_ = _map(acc / tot - 1e-6, segs)
            ws.append({"w": w, "s": round(at + s, 3), "e": round(at + e_, 3)})
        dur = len(x) / SR
        meta.append({"id": lid, "who": who, "text": text, "start": round(at, 3), "end": round(at + dur, 3), "words": ws})
        out.append((at, x))
        at += dur + pause
    total = at
    vo = np.zeros(int((total + 0.5) * SR))
    for a, x in out:
        place(vo, x, a)
    # voice polish: rumble cut, gentle presence lift, soft compression
    vo = hp(vo, 85)
    vo = vo + 0.35 * bp(vo, 2500, 6000)
    pk = np.max(np.abs(vo))
    vo = np.tanh(vo / pk * 1.8) / np.tanh(1.8)
    write("vo.wav", vo)
    src_dir = src_dir or os.path.join(_here, "..", "src", name)
    with open(os.path.join(src_dir, "vo.json"), "w") as f:
        json.dump({"dur": round(total, 3), "lines": meta}, f, indent=1)
    return vo, meta, total


def duck_under(vo, depth=0.62, rel=0.35):
    """music *= 1 - depth * (voice envelope), with a fast attack and slow release"""
    global music
    env = np.abs(vo[: len(music)])
    env = np.pad(env, (0, len(music) - len(env)))
    hop = 441
    blk = env[: len(env) // hop * hop].reshape(-1, hop).max(axis=1)
    blk = np.minimum(1, blk / (blk.max() * 0.25))
    sm = np.zeros_like(blk)
    a_r = np.exp(-0.01 / rel)
    for i in range(len(blk)):
        prev = sm[i - 1] if i else 0
        sm[i] = blk[i] if blk[i] > prev else prev * a_r + blk[i] * (1 - a_r)
    g = 1 - depth * np.repeat(sm, hop)
    g = np.pad(g, (0, len(music) - len(g)), constant_values=1)
    music *= g
