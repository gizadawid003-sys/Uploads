"""Settings loaded from environment variables / a .env file."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # dotenv is optional
    pass

ROOT = Path(__file__).resolve().parent.parent


def _env(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


@dataclass
class Settings:
    # Rendering
    width: int = 1080
    height: int = 1920
    fps: int = 30
    caption_font: str = field(default_factory=lambda: _env("CAPTION_FONT", "Montserrat ExtraBold"))
    fonts_dir: Path = field(default_factory=lambda: ROOT / "fonts")
    hook_seconds: float = 3.0

    # Transcription
    whisper_model: str = field(default_factory=lambda: _env("WHISPER_MODEL", "small"))
    whisper_device: str = field(default_factory=lambda: _env("WHISPER_DEVICE", "auto"))

    # Claude
    claude_model: str = field(default_factory=lambda: _env("CLAUDE_MODEL", "claude-opus-5-5"))

    # Uploading
    tokens_dir: Path = field(default_factory=lambda: ROOT / ".tokens")
    tiktok_client_key: str = field(default_factory=lambda: _env("TIKTOK_CLIENT_KEY"))
    tiktok_client_secret: str = field(default_factory=lambda: _env("TIKTOK_CLIENT_SECRET"))
    tiktok_redirect_uri: str = field(default_factory=lambda: _env("TIKTOK_REDIRECT_URI"))
    ig_user_id: str = field(default_factory=lambda: _env("IG_USER_ID"))
    ig_access_token: str = field(default_factory=lambda: _env("IG_ACCESS_TOKEN"))
    ig_graph_host: str = field(default_factory=lambda: _env("IG_GRAPH_HOST", "graph.instagram.com"))
    ig_graph_version: str = field(default_factory=lambda: _env("IG_GRAPH_VERSION", "v23.0"))
