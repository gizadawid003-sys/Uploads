"""Real word timings: aligns timelines/<video>.json to its voice.wav with a CTC-style transducer that emits token timestamps.
Usage: python align_words.py <sherpa-onnx-zipformer-small-en dir> <project> <video> [--write]"""
import difflib, json, re, sys
import numpy as np, sherpa_onnx, soundfile as sf
from scipy.signal import resample_poly

d, proj, video = sys.argv[1:4]
tlp = f"{proj}/src/glow/timelines/{video}.json"
tl = json.load(open(tlp))
x, sr = sf.read(f"{proj}/public/{tl['file']}", dtype="float32", always_2d=True)
x = resample_poly(x.mean(1), 16000, sr).astype(np.float32)
rec = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=f"{d}/encoder-epoch-99-avg-1.onnx", decoder=f"{d}/decoder-epoch-99-avg-1.onnx",
    joiner=f"{d}/joiner-epoch-99-avg-1.onnx", tokens=f"{d}/tokens.txt", num_threads=4)
# one decode per paragraph keeps the recogniser accurate
paras = {}
for l in tl["lines"]:
    paras.setdefault(l["para"], []).append(l)
FPS, drift, missed = 30, [], 0
keys = sorted(paras)
nz = lambda s: re.sub(r"[^a-z]", "", s.lower())
for i, k in enumerate(keys):
    ls = paras[k]
    a = max(0, ls[0]["from"] / FPS - 0.15)
    b = paras[keys[i + 1]][0]["from"] / FPS - 0.05 if i + 1 < len(keys) else len(x) / 16000
    st = rec.create_stream()
    st.accept_waveform(16000, np.concatenate([x[int(a * 16000) : int(b * 16000)], np.zeros(8000, np.float32)]))
    rec.decode_stream(st)
    hyp = []  # (word, time)
    for t, s in zip(st.result.tokens, st.result.timestamps):
        if t.startswith(("▁", " ")) or not hyp:
            hyp.append([nz(t), a + s])
        else:
            hyp[-1][0] += nz(t)
    # character-level match so "twenty-four" = "twenty four", "ninety-five" etc.
    hc = [(c, w, j) for j, (w, _) in enumerate(hyp) for c in w]
    ref = [(l, w) for l in ls for w in l["words"]]
    rc = [(c, j) for j, (_, w) in enumerate(ref) for c in nz(w["w"])]
    sm = difflib.SequenceMatcher(None, [c[0] for c in hc], [c[0] for c in rc], autojunk=False)
    got = {}
    for ai, bi, n in sm.get_matching_blocks():
        for o in range(n):
            got.setdefault(rc[bi + o][1], hyp[hc[ai + o][2]][1])
    old = [l["from"] / FPS + w["t"] for l, w in ref]
    new = [got.get(j) for j in range(len(ref))]
    missed += sum(v is None for v in new)
    new[0] = old[0] if new[0] is None else new[0]
    known = [j for j, v in enumerate(new) if v is not None]
    new = list(np.interp(range(len(ref)), known, [new[j] for j in known]))
    new = [max(0.0, v - 0.04) for v in new]  # tokens fire slightly after onset
    for j in range(1, len(new)):
        new[j] = max(new[j], new[j - 1] + 0.05)
    drift += [o - n for o, n in zip(old, new)]
    j = 0
    for l in ls:
        n = len(l["words"])
        l["from"] = int(round(new[j] * FPS))
        for w, t in zip(l["words"], new[j : j + n]):
            w["t"] = round(max(0, t - l["from"] / FPS), 3)
        j += n
    print(f"para {k}: {' '.join(h[0] for h in hyp)}")
dr = np.abs(drift)
print(f"{video}: {len(dr)} words, unmatched {missed}, caption drift mean {dr.mean()*1000:.0f} ms, p90 {np.percentile(dr,90)*1000:.0f} ms, max {dr.max()*1000:.0f} ms")
if "--write" in sys.argv:
    json.dump(tl, open(tlp, "w"), indent=1)
