# AutoClipper

Long video in → captioned 9:16 clips out → optional upload to TikTok and Instagram Reels.

```
video / URL ─► Whisper transcript ─► Claude picks moments + writes hooks
            ─► reframe to 9:16 (face-tracking / facecam split / blur)
            ─► word-by-word captions + hook text + loudness normalised
            ─► out/<video>/clip_01.mp4 + clip_01.json (caption, hashtags)
            ─► upload (TikTok draft/direct, Instagram Reels)
```

## Setup (once)

Python 3.10+ and **ffmpeg** (built with libass, which most builds include) are required.

```bash
cd autoclipper
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

1. **Claude** picks the clips and writes the hooks. Run `ant auth login`, or put `ANTHROPIC_API_KEY` in `.env`
   (get one at console.anthropic.com; this is separate from a Claude.ai subscription).
   One run on a 1-hour video costs roughly $0.10–0.30.
2. **Font**: download *Montserrat* from Google Fonts and copy `Montserrat-ExtraBold.ttf` into `fonts/`.
   Without it, captions fall back to a default font.
3. GPU optional. With an NVIDIA GPU set `WHISPER_DEVICE=cuda` and `WHISPER_MODEL=medium`.

## Make clips

```bash
python -m clipper clip "path/to/stream.mp4" --kind streamer --clips 6
python -m clipper clip "https://www.youtube.com/watch?v=..." --kind podcast --min 20 --max 45
python -m clipper clip vod.mp4 --notes "only the moments where he argues with chat"
```

| flag | what it does |
|---|---|
| `--kind` | `streamer`, `podcast`, `speech`, `auto`: changes what Claude looks for |
| `--layout` | `auto` (default), `face` (tracks the speaker), `split` (facecam on top, gameplay below), `blur` |
| `--clips/--min/--max` | how many clips and how long they are |
| `--notes` | free-text instructions for the editor |
| `--no-llm` | heuristic picks without Claude (much worse; for testing only) |

Each clip gets:
- **Hook**: big boxed text for the first 3 seconds, written to create a curiosity gap
- **Cold-open teaser** (when it helps): the punchline plays first, then the clip from the start
- **Captions**: 1–3 words at a time, current word highlighted, placed above the TikTok/Reels UI
- **Audio** normalised to −14 LUFS (the level TikTok and IG play at)
- `clip_XX.json` with caption + hashtags, used as the post text

The transcript is cached, so re-running with different `--notes` is fast and cheap.

## Upload

**Watch every clip before you post it.** Then:

```bash
python -m clipper upload out/<video> --to tiktok instagram            # all clips, best first
python -m clipper upload out/<video> --to tiktok instagram --limit 1  # drip-feed: next best clip only
```

Uploaded clips are recorded in their JSON, so nothing gets posted twice. Run `--limit 1` on a schedule
(cron / Task Scheduler) to post one clip per run instead of dumping all of them at once.

### TikTok setup
1. Create an app at developers.tiktok.com. Add **Login Kit** and the **Content Posting API**, plus the scopes
   `video.upload` and `video.publish`. Register a redirect URI (any HTTPS page you control works).
2. Put the key, secret and redirect URI in `.env`, then run `python -m clipper tiktok-auth` and paste the URL you're redirected to.
3. Modes:
   - `--tiktok-mode draft` (default): the clip goes to your TikTok inbox. Add a trending sound and post it from the app.
     This works without app review, and adding sound in-app is better for reach anyway.
   - `--tiktok-mode direct`: posts automatically. **Until TikTok audits your app, direct posts are private-only.**

### Instagram setup
1. Switch the IG account to **Professional** (Creator or Business).
2. Create a Meta app with the Instagram API (Instagram Login). Generate a long-lived token with
   `instagram_business_content_publish`, then put `IG_USER_ID` and `IG_ACCESS_TOKEN` in `.env`.
   Long-lived tokens expire after 60 days, so refresh them.

## Read this before you run a clip channel

- **Copyright.** Reposting a streamer's or celebrity's content without permission gets clips muted or taken down,
  and enough strikes get the account banned. The safe, paid route is **clipping programs**: many streamers and
  podcasters pay clippers per view and give permission (search "clipping campaign" / content-rewards platforms).
- **Originality.** Instagram downranks unoriginal reposts. The hook, captions, teaser and edit are what make a clip
  yours. Don't post the same clip on many accounts.
- **Quality over volume.** 1–3 strong clips a day beat 20 auto-posted ones. The review step is the product.

## Tests

```bash
python -m pytest -q tests
```
