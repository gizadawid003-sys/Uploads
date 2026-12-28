"""One acted take, cut phrase by phrase on to the pictures. Needs P, PITCH, HIGH, LOW, WORDAT, TAKE, END, NAME."""
# Not for Pip any more: he uses am_puck at natural pitch in every new video (see the voice rule at the top of PLAYBOOK.md).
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
        e = np.sqrt(np.mean(x[np.abs(x) > np.abs(x).max() * 0.06] ** 2))
        x = x / e * 0.16 * 10 ** (db / 20)
        x = np.tanh(x * 2.0) / 2.0  # even out peaks
        if who in LOW:
            x = x + 0.5 * lp(x, 220)
        if who in HIGH:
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
        place(vo, room(x, 0.55, 1.6) if who in LOW else room(x, 0.10, 0.25), at)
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

