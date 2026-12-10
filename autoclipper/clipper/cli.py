"""Command line entry point.

  python -m clipper clip VIDEO_OR_URL [options]   -> renders clips into out/<name>/
  python -m clipper upload out/<name> --to tiktok instagram [--limit 1]
  python -m clipper tiktok-auth                    -> one-time TikTok login
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from dataclasses import asdict
from pathlib import Path

from .config import ROOT, Settings


def _download(url: str, dest: Path) -> Path:
    dest.mkdir(parents=True, exist_ok=True)
    print(f"[download] {url}")
    out = subprocess.run(
        [sys.executable, "-m", "yt_dlp", "-f", "bv*[height<=1080]+ba/b[height<=1080]/b",
         "--merge-output-format", "mp4", "-o", str(dest / "%(title).80s.%(ext)s"),
         "--print", "after_move:filepath", "--no-simulate", url],
        capture_output=True, text=True, check=True,
    ).stdout.strip().splitlines()
    return Path(out[-1])


def post_text(meta: dict) -> str:
    tags = " ".join("#" + t for t in meta.get("hashtags", []))
    return f"{meta.get('caption', '')}\n\n{tags}".strip()


# ------------------------------------------------------------------ clip

def cmd_clip(a: argparse.Namespace) -> None:
    from .highlights import pick_heuristic, pick_with_claude
    from .render import render_clip
    from .transcribe import transcribe

    cfg = Settings()
    src = a.source
    video = _download(src, ROOT / "downloads") if re.match(r"https?://", src) else Path(src).resolve()
    if not video.exists():
        sys.exit(f"Video not found: {video}")

    out_dir = Path(a.out).resolve() / re.sub(r"[^\w\-]+", "_", video.stem)[:60]
    out_dir.mkdir(parents=True, exist_ok=True)

    words = transcribe(video, out_dir / "transcript.json", a.whisper_model or cfg.whisper_model, cfg.whisper_device)
    if not words:
        sys.exit("No speech found - this tool cuts clips from what people say.")

    if a.no_llm:
        clips = pick_heuristic(words, a.clips, a.min, a.max)
    else:
        try:
            clips = pick_with_claude(words, a.clips, a.min, a.max, a.kind, cfg.claude_model, a.notes)
        except Exception as e:  # noqa: BLE001 - surface any API/auth problem clearly
            sys.exit(f"Claude clip selection failed: {e}\n"
                     "Set ANTHROPIC_API_KEY (or run `ant auth login`), or pass --no-llm for the weak heuristic.")
    if not clips:
        sys.exit("No clips found. Try a lower --min or a longer video.")

    manifest = []
    for i, clip in enumerate(clips, 1):
        mp4 = out_dir / f"clip_{i:02d}.mp4"
        layout = render_clip(video, clip, words, mp4, cfg, a.layout)
        meta = {**asdict(clip), "file": mp4.name, "layout": layout, "source": str(video), "uploads": {}}
        mp4.with_suffix(".json").write_text(json.dumps(meta, indent=2))
        manifest.append(meta)
        print(f"  #{i} score={clip.score} {clip.start:.1f}-{clip.end:.1f}s  hook: {clip.hook}")

    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"\nDone: {len(clips)} clips in {out_dir}")
    print("WATCH THEM before posting. Then: python -m clipper upload", out_dir, "--to tiktok instagram")

    if a.upload:
        cmd_upload(argparse.Namespace(path=str(out_dir), to=a.upload, limit=0, tiktok_mode="draft", force=False))


# ------------------------------------------------------------------ upload

def cmd_upload(a: argparse.Namespace) -> None:
    from .upload import instagram, tiktok

    cfg = Settings()
    p = Path(a.path)
    metas = sorted(p.glob("clip_*.json")) if p.is_dir() else [p.with_suffix(".json")]
    metas.sort(key=lambda m: -json.loads(m.read_text()).get("score", 0))  # best first
    posted = 0
    for mf in metas:
        meta = json.loads(mf.read_text())
        video = mf.with_suffix(".mp4")
        did_any = False
        for platform in a.to:
            if meta["uploads"].get(platform) and not a.force:
                continue
            print(f"[upload] {video.name} -> {platform}")
            try:
                if platform == "tiktok":
                    res = tiktok.upload(cfg, video, post_text(meta), a.tiktok_mode)
                else:
                    res = instagram.upload(cfg, video, post_text(meta))
            except Exception as e:  # noqa: BLE001
                print(f"  failed: {e}")
                continue
            print(f"  {res}")
            meta["uploads"][platform] = res
            mf.write_text(json.dumps(meta, indent=2))
            did_any = True
        posted += did_any
        if a.limit and posted >= a.limit:
            break
    print(f"Uploaded {posted} clip(s).")


def cmd_tiktok_auth(_: argparse.Namespace) -> None:
    from .upload import tiktok

    cfg = Settings()
    if not (cfg.tiktok_client_key and cfg.tiktok_client_secret and cfg.tiktok_redirect_uri):
        sys.exit("Set TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET and TIKTOK_REDIRECT_URI in .env first.")
    url, verifier = tiktok.auth_url(cfg)
    print("1. Open this URL, log in, and approve:\n\n" + url + "\n")
    print("2. You'll be redirected to your redirect URI. Paste the FULL URL you land on:")
    tok = tiktok.exchange_code(cfg, input("> ").strip(), verifier)
    print(f"Saved. Logged in as open_id={tok.get('open_id')} scopes={tok.get('scope')}")


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="clipper", description="Long video -> viral-style vertical clips")
    sub = ap.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("clip", help="find, cut, reframe and caption clips")
    c.add_argument("source", help="local video file or URL (YouTube/Twitch/Kick via yt-dlp)")
    c.add_argument("--clips", type=int, default=5, help="max clips to make (default 5)")
    c.add_argument("--min", type=float, default=15, help="min clip seconds (default 15)")
    c.add_argument("--max", type=float, default=60, help="max clip seconds (default 60)")
    c.add_argument("--kind", choices=["auto", "streamer", "podcast", "speech"], default="auto")
    c.add_argument("--layout", choices=["auto", "face", "split", "blur"], default="auto")
    c.add_argument("--notes", default="", help='extra instructions, e.g. "only the poker hands"')
    c.add_argument("--whisper-model", default="", help="tiny/base/small/medium/large-v3")
    c.add_argument("--no-llm", action="store_true", help="heuristic picks instead of Claude (worse)")
    c.add_argument("--out", default=str(ROOT / "out"))
    c.add_argument("--upload", nargs="+", choices=["tiktok", "instagram"],
                   help="upload right after rendering (not recommended - review first)")
    c.set_defaults(func=cmd_clip)

    u = sub.add_parser("upload", help="upload rendered clips")
    u.add_argument("path", help="clip folder (out/<name>) or a single clip_XX.mp4")
    u.add_argument("--to", nargs="+", choices=["tiktok", "instagram"], required=True)
    u.add_argument("--limit", type=int, default=0, help="post at most N clips this run (drip-feed)")
    u.add_argument("--tiktok-mode", choices=["draft", "direct"], default="draft")
    u.add_argument("--force", action="store_true", help="re-upload even if already uploaded")
    u.set_defaults(func=cmd_upload)

    t = sub.add_parser("tiktok-auth", help="log in to TikTok once")
    t.set_defaults(func=cmd_tiktok_auth)

    a = ap.parse_args(argv)
    a.func(a)
