"""Animated word-by-word captions + hook text, written as an ASS subtitle file.

ASS lets ffmpeg/libass burn in styled text with per-word highlighting, which
is the caption style that performs on TikTok/Reels.
"""
from __future__ import annotations

import textwrap

from .transcribe import Word

# ASS colours are &HAABBGGRR
WHITE = "&H00FFFFFF"
BLACK = "&H00000000"
HIGHLIGHT = "&H0000E5FF"  # punchy yellow
SHADOW = "&H80000000"


def ass_time(t: float) -> str:
    t = max(0.0, t)
    cs = int(round(t * 100))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def _esc(text: str) -> str:
    return text.replace("\\", "").replace("{", "(").replace("}", ")").replace("\n", " ")


def remap_words(words: list[Word], segments: list[tuple[float, float]]) -> list[Word]:
    """Map source-time words onto the output timeline built from `segments`."""
    out, offset = [], 0.0
    for s, e in segments:
        for w in words:
            if w.start >= s - 0.05 and w.end <= e + 0.05:
                out.append(Word(offset + max(0.0, w.start - s), offset + min(e, w.end) - s, w.text))
        offset += e - s
    return out


def chunk_words(words: list[Word], max_words: int = 3, max_chars: int = 16) -> list[list[Word]]:
    """Short chunks read faster on a phone. Break on pauses and punctuation."""
    chunks, cur = [], []
    for i, w in enumerate(words):
        if cur:
            gap = w.start - cur[-1].end
            chars = sum(len(x.text) + 1 for x in cur) + len(w.text)
            if len(cur) >= max_words or chars > max_chars or gap > 0.45 or cur[-1].text[-1:] in ".?!,":
                chunks.append(cur)
                cur = []
        cur.append(w)
    if cur:
        chunks.append(cur)
    return chunks


def build_ass(
    words: list[Word],
    hook: str,
    font: str,
    duration: float,
    layout: str = "face",
    hook_seconds: float = 3.0,
    W: int = 1080,
    H: int = 1920,
) -> str:
    # Captions sit in the lower-middle: above TikTok's caption/UI area, below faces.
    # In split layout they sit on the seam between facecam and gameplay.
    cap_margin = H - 768 - 160 if layout == "split" else 620

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{font},86,{WHITE},{WHITE},{BLACK},{SHADOW},-1,0,0,0,100,100,1,0,1,7,3,2,60,60,{cap_margin},1
Style: Hook,{font},70,{BLACK},{BLACK},{WHITE},{WHITE},-1,0,0,0,100,100,0,0,3,18,0,8,80,80,230,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []

    if hook:
        wrapped = r"\N".join(textwrap.wrap(_esc(hook), 20))
        end = min(hook_seconds, duration)
        anim = r"{\fad(120,200)\fscx70\fscy70\t(0,160,\fscx104\fscy104)\t(160,260,\fscx100\fscy100)}"
        events.append(f"Dialogue: 2,{ass_time(0)},{ass_time(end)},Hook,,0,0,0,,{anim}{wrapped}")

    for chunk in chunk_words(words):
        chunk_end = chunk[-1].end
        for i, w in enumerate(chunk):
            start = w.start
            end = chunk[i + 1].start if i + 1 < len(chunk) else chunk_end
            if end <= start:
                continue
            parts = []
            for j, x in enumerate(chunk):
                t = _esc(x.text).upper()
                parts.append(rf"{{\c{HIGHLIGHT}&}}{t}{{\c{WHITE}&}}" if j == i else t)
            pop = r"{\fscx85\fscy85\t(0,90,\fscx100\fscy100)}" if i == 0 else ""
            events.append(f"Dialogue: 1,{ass_time(start)},{ass_time(end)},Cap,,0,0,0,,{pop}{' '.join(parts)}")

    return header + "\n".join(events) + "\n"
