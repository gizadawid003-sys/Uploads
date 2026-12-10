"""Word-level transcription with faster-whisper (runs locally, free)."""
from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path


@dataclass
class Word:
    start: float
    end: float
    text: str


def transcribe(video: Path, cache: Path, model_size: str = "small", device: str = "auto") -> list[Word]:
    """Transcribe `video`, caching the result as JSON so re-runs are instant."""
    if cache.exists():
        return [Word(**w) for w in json.loads(cache.read_text())]

    from faster_whisper import WhisperModel  # imported lazily: heavy

    print(f"[transcribe] loading whisper '{model_size}' (first run downloads the model)")
    model = WhisperModel(model_size, device=device, compute_type="auto")
    segments, info = model.transcribe(str(video), word_timestamps=True, vad_filter=True)
    print(f"[transcribe] language={info.language} duration={info.duration:.0f}s")

    words: list[Word] = []
    for seg in segments:
        for w in seg.words or []:
            text = w.word.strip()
            if text:
                words.append(Word(round(w.start, 3), round(w.end, 3), text))
        print(f"\r[transcribe] {seg.end:7.1f}s / {info.duration:.0f}s", end="", flush=True)
    print()

    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps([asdict(w) for w in words]))
    return words


def to_lines(words: list[Word], max_words: int = 18) -> list[tuple[float, float, str]]:
    """Group words into sentence-ish lines: (start, end, text)."""
    lines, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        gap = words[i + 1].start - w.end if i + 1 < len(words) else 99
        if w.text[-1:] in ".?!" or len(cur) >= max_words or gap > 1.2:
            lines.append((cur[0].start, cur[-1].end, " ".join(x.text for x in cur)))
            cur = []
    if cur:
        lines.append((cur[0].start, cur[-1].end, " ".join(x.text for x in cur)))
    return lines
