"""Pick the best moments and write hooks.

Primary path: Claude reads the timestamped transcript and returns clips as
validated JSON. Fallback (no API key / --no-llm): a crude heuristic based on
speech density and punctuation. The heuristic is much worse - use Claude.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field

from .transcribe import Word, to_lines


@dataclass
class Clip:
    start: float
    end: float
    hook: str  # on-screen text for the first ~3 seconds
    caption: str  # post caption
    hashtags: list[str]
    score: int  # 1-100, model's virality estimate
    reason: str = ""
    teaser: tuple[float, float] | None = None  # cold-open snippet played before the clip
    title: str = ""

    def segments(self) -> list[tuple[float, float]]:
        segs = [self.teaser] if self.teaser else []
        return segs + [(self.start, self.end)]

    @property
    def duration(self) -> float:
        return sum(e - s for s, e in self.segments())


KIND_GUIDANCE = {
    "streamer": "Livestream/gaming VOD. Best moments: big reactions, rage, clutch plays, funny fails, "
    "chat interactions, hot takes, stories with a punchline. Reactions often happen right AFTER the "
    "event, so include the build-up and the full reaction.",
    "podcast": "Podcast/interview. Best moments: controversial opinions, surprising facts, personal "
    "stories with a payoff, quotable one-liners, disagreements, actionable advice.",
    "speech": "Talk/speech by a famous person. Best moments: quotable lines, motivational peaks, "
    "strong claims, emotional moments, stories with a clear lesson.",
    "auto": "Work out the content type from the transcript and pick moments accordingly.",
}

SYSTEM = """You are a senior short-form video editor who has grown multiple TikTok and Instagram Reels \
accounts to millions of followers by clipping long-form content.

You get a timestamped transcript. Lines look like `[start-end] text` with times in seconds.
Pick the moments most likely to perform as standalone vertical shorts.

What makes a clip work:
- It is understandable with ZERO prior context. If a viewer needs to know what happened earlier, skip it.
- The first sentence grabs attention immediately: a bold claim, a question, conflict, or the middle of the action. \
Never start on filler ("so", "um", "anyway", "yeah so"), greetings, or setup that goes nowhere.
- It has a payoff (punchline, reveal, reaction, conclusion) and ENDS right after it. Cut dead air after the payoff.
- One idea per clip. Tight beats long.

Rules for timestamps:
- start/end must come from the transcript times: start at the start time of a line, end at the end time of a line.
- Clips must not overlap.
- Optional cold-open teaser: if the payoff is a short, punchy line or reaction (<= 3 seconds) that would make a \
great opening, set has_teaser=true and give its exact time range INSIDE the clip. It plays first, then the clip \
plays from the start. Only use it when it genuinely increases curiosity; otherwise has_teaser=false and teaser \
times 0.

Rules for text:
- hook: on-screen text shown for the first 3 seconds. Max 8 words. Creates a curiosity gap or states the stakes. \
Must be truthful to the clip - no fake claims. No hashtags, no emojis.
- title: 2-5 word internal label for the clip.
- caption: 1-2 short sentences for the post description, conversational, ends with a question or call to comment \
when natural.
- hashtags: 3-5 relevant hashtags without the # sign. Mix broad and specific. Never #fyp spam.
- score: honest 1-100 estimate of viral potential relative to the other clips.
- reason: one sentence on why this clip works."""

SCHEMA = {
    "type": "object",
    "properties": {
        "clips": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "start": {"type": "number"},
                    "end": {"type": "number"},
                    "title": {"type": "string"},
                    "hook": {"type": "string"},
                    "caption": {"type": "string"},
                    "hashtags": {"type": "array", "items": {"type": "string"}},
                    "score": {"type": "integer"},
                    "reason": {"type": "string"},
                    "has_teaser": {"type": "boolean"},
                    "teaser_start": {"type": "number"},
                    "teaser_end": {"type": "number"},
                },
                "required": [
                    "start", "end", "title", "hook", "caption", "hashtags",
                    "score", "reason", "has_teaser", "teaser_start", "teaser_end",
                ],
                "additionalProperties": False,
            },
        }
    },
    "required": ["clips"],
    "additionalProperties": False,
}


def format_transcript(words: list[Word]) -> str:
    return "\n".join(f"[{s:.1f}-{e:.1f}] {t}" for s, e, t in to_lines(words))


def pick_with_claude(
    words: list[Word], n: int, min_len: float, max_len: float, kind: str, model: str, notes: str = ""
) -> list[Clip]:
    import anthropic

    client = anthropic.Anthropic()
    user = (
        f"Content type: {KIND_GUIDANCE.get(kind, KIND_GUIDANCE['auto'])}\n"
        f"Find up to {n} clips, each {min_len:.0f}-{max_len:.0f} seconds long "
        f"(sweet spot 25-45s). Fewer great clips beat more mediocre ones.\n"
        + (f"Extra instructions from the creator: {notes}\n" if notes else "")
        + f"\n<transcript>\n{format_transcript(words)}\n</transcript>"
    )
    print(f"[highlights] asking {model} to pick clips...")
    resp = client.beta.messages.create(
        model=model,
        max_tokens=16000,
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",  # if the model declines, the API retries on a fallback model
        thinking={"type": "adaptive"},
        output_config={"effort": "high", "format": {"type": "json_schema", "schema": SCHEMA}},
        system=SYSTEM,
        messages=[{"role": "user", "content": user}],
    )
    if resp.stop_reason == "refusal":
        raise RuntimeError("Claude declined this transcript; rerun with --no-llm to use the heuristic.")
    if resp.stop_reason == "max_tokens":
        raise RuntimeError("Response was cut off (max_tokens); ask for fewer clips.")
    text = next(b.text for b in resp.content if b.type == "text")
    raw = json.loads(text)["clips"]
    clips = [
        Clip(
            start=c["start"], end=c["end"], hook=c["hook"], caption=c["caption"],
            hashtags=c["hashtags"], score=c["score"], reason=c["reason"], title=c["title"],
            teaser=(c["teaser_start"], c["teaser_end"]) if c["has_teaser"] else None,
        )
        for c in raw
    ]
    return clean_clips(clips, words, min_len, max_len)[:n]


# --------------------------------------------------------------------------- validation

def _snap(words: list[Word], t: float, edge: str) -> float:
    """Snap a time to the nearest word boundary so we never cut mid-word."""
    if not words:
        return t
    if edge == "start":
        return min(words, key=lambda w: abs(w.start - t)).start
    return min(words, key=lambda w: abs(w.end - t)).end


def clean_clips(clips: list[Clip], words: list[Word], min_len: float, max_len: float) -> list[Clip]:
    """Snap to word boundaries, add breathing room, enforce lengths, drop overlaps."""
    total = words[-1].end if words else 0
    out: list[Clip] = []
    for c in sorted(clips, key=lambda c: -c.score):
        start = max(0.0, _snap(words, c.start, "start") - 0.15)
        end = min(total + 0.5, _snap(words, c.end, "end") + 0.35)
        if end - start > max_len:  # trim from the end, re-snapped to a word
            end = _snap(words, start + max_len, "end")
            if end - start > max_len:
                end = start + max_len
        if end - start < min_len * 0.75:
            continue
        teaser = None
        if c.teaser:
            ts, te = _snap(words, c.teaser[0], "start"), _snap(words, c.teaser[1], "end") + 0.1
            if start <= ts < te <= end and te - ts <= 4.0:
                teaser = (ts, te)
        if any(start < o.end and o.start < end for o in out):
            continue
        out.append(
            Clip(start, end, c.hook.strip(), c.caption.strip(),
                 [h.lstrip("#").replace(" ", "") for h in c.hashtags][:5],
                 c.score, c.reason, teaser, c.title)
        )
    return out


# --------------------------------------------------------------------------- fallback

def pick_heuristic(words: list[Word], n: int, min_len: float, max_len: float) -> list[Clip]:
    """No-LLM fallback: windows with dense, excited speech. Expect mediocre picks."""
    lines = to_lines(words)
    cands: list[Clip] = []
    for i, (s, _, first) in enumerate(lines):
        if first.split()[0].lower().strip(",.") in {"so", "um", "uh", "and", "but", "yeah", "like"}:
            continue
        j, text = i, []
        while j < len(lines) and lines[j][1] - s <= max_len:
            text.append(lines[j][2])
            j += 1
        if j == i:
            continue
        e = lines[j - 1][1]
        if e - s < min_len:
            continue
        body = " ".join(text)
        wps = len(body.split()) / (e - s)
        score = wps * 10 + body.count("!") * 4 + body.count("?") * 3
        hook = " ".join(first.split()[:8])
        cands.append(Clip(s, e, hook, first, [], int(min(score, 100))))
    return clean_clips(cands, words, min_len, max_len)[:n]
