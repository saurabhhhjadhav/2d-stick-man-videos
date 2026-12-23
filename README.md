# What If: automatic Hindi stickman shorts

Every day at **5:47 PM IST**, GitHub Actions:
1. takes the next episode (`episodes/ep-XXX.json`) and checks it (the money must add up exactly, every scene word must be spoken),
2. makes the Hindi voice with **ElevenLabs** (with exact word timings),
3. renders a 1080×1920 stickman short in code: detailed backgrounds, the live **balance counter**, word-synced Hindi captions, music and sound effects,
4. uploads the video to **Google Drive → "What If - Ready to post"** (thumbnail goes to "What If - Thumbnails"),
5. a **Zapier** Zap sees the new file and posts it to **YouTube** (and Instagram, with a second Zap),
6. marks the episode done in `state/progress.json`.

If anything fails (no episode file, money doesn't add up, ElevenLabs error, wrong audio length, render error), nothing is posted and GitHub emails you.

## What it costs
- **Rendering, music, sound effects, captions, upload:** free (GitHub Actions + code).
- **Voice:** ElevenLabs credits, roughly one credit per character of `tts` text on `eleven_multilingual_v2`. Episode 1 is about 1,330 characters. Check the exact rate on your ElevenLabs plan page.
  To spend nothing on voice, record it yourself and run with `--audio my.mp3` (word times are then estimated).

## One-time setup

### 1. ElevenLabs (voice)
Repo → **Settings → Secrets and variables → Actions → New repository secret**:
| Secret | Value |
|---|---|
| `ELEVENLABS_API_KEY` | your key (ElevenLabs → Developers → API keys; restrict it to *Text to Speech*) |
| `ELEVENLABS_VOICE_ID` | the Hindi voice you want (ElevenLabs → Voices → My voices → ⋯ → *Copy voice ID*). Add the voice to *My voices* first |

Optional variable `ELEVENLABS_MODEL` (default `eleven_multilingual_v2`).

### 2. Google Drive (where finished videos go)
1. <https://console.cloud.google.com> → create a project → **APIs & Services → Library → Google Drive API → Enable**.
2. **OAuth consent screen**: External, add your email as a test user, then **Publish app → In production** (otherwise the token expires after 7 days).
3. **Credentials → Create credentials → OAuth client ID → Web application**, authorised redirect URI: `https://developers.google.com/oauthplayground`. Copy the client ID and secret.
4. <https://developers.google.com/oauthplayground> → ⚙️ → *Use your own OAuth credentials* (paste them) → scope `https://www.googleapis.com/auth/drive.file` → **Authorize APIs** → sign in → **Exchange authorization code for tokens** → copy the **refresh token**.
5. Add secrets `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`.

(If you already set these up for `ai-100-days`, you can reuse the same three values.)

### 3. First test
Repo → **Actions → Daily What-If short → Run workflow** with *Upload* **off**. Download the `renders-…` artifact and watch `ep-001.mp4`.
Then run it once with *Upload* **on**: the Drive folder appears with the video in it.

### 4. Zapier (posting)
New Zap: **Google Drive · New File in Folder** (folder: *What If - Ready to post*) → **YouTube · Upload Video**
- Video: the file · Title: file *Name* · Description: file *Description* · Privacy: Public. Turn it on.
- For Instagram Reels, a second Zap with the same trigger.

## Making episodes
Read `episodes/EPISODE_GUIDE.md`. In short, each `episodes/ep-XXX.json` has:
- `balance`: the starting money in rupees (e.g. `100000000000` = ₹10,000 crore). The scenes' `spend` values must add up to exactly this.
- `lines[]`, each with `tts` (what the voice says, numbers written as words), `caps` (on-screen captions: `|` splits chunks, `*` marks the one yellow word; digits are fine here) and `scenes`.
- `post`: YouTube title, description and tags. `cover`: the thumbnail.

Scene types (see `engine/src/scenes.js`): `wake` · `street` (`mode`: busy / empty / night) · `news` · `office` · `press` · `alert` · `rules` · `calc` · `shop` · `buy` (items: `cars penthouse jet yacht island stadium hotels mall jewellery shopping`) · `panic` · `idea` · `race` · `talk` · `endcard` · `cover`.
Any scene can show the hero invisible (`"invisible": true`). Money episodes set `balance`; other episodes leave it out and the counter is hidden.
A scene starts at its line (or at `"from": "<word>"`); `"at": "<word>"` is when its big moment lands (the SOLD stamp, the money drop).

## Local test (free, no voice)
Needs Node 22, ffmpeg, Chrome and Python 3 with `pip install -r requirements.txt`.
```bash
python pipeline/run_episode.py --ep 1 --check                  # validate only
python pipeline/run_episode.py --ep 1 --estimate --no-upload   # silent test render → renders/ep-001.mp4 + contact sheet
cd build && node tools/capture.mjs preview                     # watch it in a browser
```

## Useful controls
- Skip / redo an episode: edit `next_ep` in `state/progress.json`.
- Change post time: edit the `cron` lines in `.github/workflows/daily.yml` (UTC).
- Pause: Actions → Daily What-If short → ⋯ → Disable workflow.

## 3D episodes
An episode with `"engine": "3d"` and `"project": "engine3d/<name>"` is rendered with the three.js engine in that folder
(software WebGL in headless Chrome, 1080x1920 at 24 fps, about 45-60 min on GitHub's runner). Its `lines` have `text`
and `caps`; the shots live in `engine3d/<name>/src/shots.js`. Test locally with the free voice and a short render:
`KOKORO_DIR=... RENDER_TO=3 python pipeline/run_episode.py --ep 6 --kokoro --no-upload`.

`state/progress.json` can hold a `"queue": [6, ...]`: queued episodes post before `next_ep`.
