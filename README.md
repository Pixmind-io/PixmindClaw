# Pixmind Claw Skills

30 skills for generating images and video, editing clips, analyzing ads, transcribing media and preparing WeChat articles. Browse the [skill directory](skills/) or [skills.sh](https://skills.sh/Pixmind-io/PixmindClaw).

## Install the collection

For a project, choose skills interactively or install the entire collection.

```bash
npx skills add Pixmind-io/PixmindClaw
npx skills add Pixmind-io/PixmindClaw --skill '*'
```

For Claude Code, add the Pixmind marketplace and install its plugin.

```bash
claude plugin marketplace add Pixmind-io/PixmindClaw
claude plugin install pixmind@pixmind-io
```

For Codex, use the same marketplace and plugin name.

```bash
codex plugin marketplace add Pixmind-io/PixmindClaw
codex plugin add pixmind@pixmind-io
```

## Runtime requirements

See each skill's `SKILL.md` for dependencies and data handling. Local operations may require Python, FFmpeg or other binaries. Cloud workflows send the selected inputs to Pixmind and can consume account credits. Configure a key only for skills that require one.

### Pixmind API key

1. Register at [pixmind.io](https://www.pixmind.io/)
2. Open the [API Platform key dashboard](https://www.pixmind.io/api-platform/dashboard/keys) and click **+ Create API Key**

![Create API Key](api-keys.png)

## Individual OpenClaw installs

```bash
clawhub install pixmind-image
clawhub install pixmind-video
clawhub install pixmind-image-compress
clawhub install pixmind-video-to-prompt
clawhub install pixmind-wechat-creator
```

## Configure

Set the API key in your environment (OpenClaw also injects it from the skill configuration):

```bash
export PIXMIND_API_KEY=your_api_key_here
```

That's it. The skill will auto-load the key on use.

## API Platform

Pixmind cloud skills use the production API Platform gateway with Bearer authentication:

| Purpose | Endpoint |
| --- | --- |
| Models | `GET /api-platform/v1/models` |
| Pricing | `GET /api-platform/v1/pricing` |
| Image/video generation | `POST /api-platform/v1/generations` |
| Task status | `GET /api-platform/v1/tasks/{taskId}` |
| Image compression | `POST /api-platform/v1/image/compress` |
| Video to storyboard prompts | `POST /api-platform/v1/video-to-prompt` |
| Create content project | `POST /api-platform/v1/content/projects` |
| Generate article stages | `POST /api-platform/v1/content/projects/{projectId}/{outline|article|review}` |

Base URL: `https://aihub-admin.aimix.pro`. Send `Authorization: Bearer $PIXMIND_API_KEY` on every request.

## Skills

### pixmind-image — AI Image Generation

Text-to-image and image-to-image generation. Both media CLIs preview settings locally by default. Add `--yes` after approval to submit. Use `--models` alone for the current catalog.

| Parameter        | Default        | Description                         |
| ---------------- | -------------- | ----------------------------------- |
| `--prompt`       | required       | Image description                   |
| `--model`        | `gpt-image-2` | Model name                          |
| `--aspect-ratio` | `1:1`          | `1:1`, `16:9`, `9:16`, `4:3`, `3:4` |
| `--count`        | `1`            | Number of images (1-4)              |
| `--enhance`      | off            | AI-enhance the prompt               |
| `--type`         | `text2img`     | `text2img` or `img2img`             |
| `--image`        | —              | Reference image URL (for img2img)   |

Pass `--quality` and `--resolution` for supported models. A reference URL selects image-to-image mode automatically.

```bash
# Text to image
node scripts/image-generate.js --prompt "a cute cat"

# High quality with specific model
node scripts/image-generate.js --prompt "oil painting of sunset" --model gpt-image-2 --quality high --aspect-ratio 16:9 --count 2

# Image to image
node scripts/image-generate.js --prompt "make it snowy" --type img2img --image https://example.com/photo.jpg
```

### pixmind-video — AI Video Generation

Text-to-video and image-to-video generation.

| Parameter        | Default      | Description                         |
| ---------------- | ------------ | ----------------------------------- |
| `--prompt`       | required     | Video description                   |
| `--model`        | `seedance-2.0-pro` | Model name                          |
| `--duration`     | 5 seconds    | Duration in seconds                 |
| `--aspect-ratio` | —            | `16:9`, `9:16`, `1:1`               |
| `--resolution`   | 1080p for the default model | `1080p`, `720p`                     |
| `--type`         | `text2video` | `text2video` or `img2video`         |
| `--image`        | —            | Reference image URL (for img2video) |

```bash
# Text to video
node scripts/video-generate.js --prompt "ocean waves crashing on rocks" --duration 5 --aspect-ratio 16:9
# After approval
node scripts/video-generate.js --prompt "ocean waves crashing on rocks" --duration 5 --aspect-ratio 16:9 --yes

# Image to video
node scripts/video-generate.js --prompt "camera slowly zooms in" --type img2video --image https://example.com/photo.jpg
```

### Check Task Status

An approved submission with `--yes` returns a `taskId`. Poll until complete:

```bash
node scripts/task-status.js --task-id 19399 --poll
```

Output on completion:

- **Image:** `data.images` — array of image URLs
- **Video:** `data.videoUrl` — video URL, `data.coverUrl` — cover image URL

### pixmind-image-compress — Image Compression

Compress, resize, and convert local files or remote images:

```bash
node skills/pixmind-image-compress/compress.js --file photo.png --preset web
```

### pixmind-video-to-prompt — Video Storyboard Extraction

Extract ordered storyboard prompts from one remote or local video. Videos can be up to 10 minutes and are billed per started 30 seconds at the current Lite rate.

```bash
node skills/pixmind-video-to-prompt/scripts/video-to-prompt.js --url https://example.com/video.mp4 --yes --poll
node skills/pixmind-video-to-prompt/scripts/video-to-prompt.js --file ./video.mp4 --language zh-cn --max-scenes 100 --yes --poll
```

### pixmind-wechat-creator — WeChat Official Account Articles

Create an idempotent article project, generate and review the article, format it with Pixmind images, then copy the rich result into the WeChat editor. Proprietary prompts and model routing remain in the Pixmind backend.

```bash
node skills/pixmind-wechat-creator/scripts/wechat-creator.js --topic "用 AI 提升公众号内容生产效率" --with-images --yes
node skills/pixmind-wechat-creator/scripts/wechat-creator.js --project-id content_xxx --yes
node skills/pixmind-wechat-creator/scripts/wechat-creator.js --project-id content_xxx --with-images --yes
node skills/pixmind-wechat-creator/scripts/wechat-creator.js --project-id content_xxx --render-only --theme ink --layout airy
```

Run the isolated CLI regression suite with `node --test scripts/core-skills.test.mjs`.

## Video toolkit

Install a single folder with `clawhub install <skill>`. Local media operations use Python 3.10+, FFmpeg and ffprobe. Optional tools include yt-dlp (downloads and platform captions), faster-whisper (offline speech recognition), rembg[cpu] (foreground masks) and Real-ESRGAN (AI upscaling). Cloud analysis, editing and remakes use Node 22+, PIXMIND_API_KEY and an explicit paid submission. Ad writing and summaries use the host agent.

| Skill | Purpose |
| --- | --- |
| `pixmind-video-background-remover` | Isolate the foreground and export transparent video or a solid backdrop. |
| `pixmind-video` | Generate demos, short clips and ads from text or reference images. |
| `pixmind-ai-video-editor` | Edit a subject, setting or style in an existing video with a prompt. |
| `pixmind-video-remake` | Create a new clip guided by a reference video's motion and composition. |
| `pixmind-advanced-video-remake` | Plan continuity and render a new video shot by shot. |
| `pixmind-video-editor` | Trim, crop, change speed, mute or join clips locally. |
| `pixmind-video-splitter` | Detect scene changes and split at cuts or selected timestamps. |
| `pixmind-video-enhancer` | Reduce noise, sharpen edges and adjust contrast. |
| `pixmind-video-upscaler` | Upscale video with Real-ESRGAN or conventional resampling. |
| `pixmind-video-to-gif` | Turn a selected clip into a palette-optimized looping GIF. |
| `pixmind-video-downloader` | Save one authorized video with its audio from a direct or supported page URL. |
| `pixmind-remove-video-subtitle` | Drop subtitle tracks or repair a fixed overlay region in your footage. |
| `pixmind-video-to-prompt` | Extract a storyboard, scene details and generation prompts. |
| `pixmind-drama-storyboard` | Map dramatic beats, blocking, dialogue and transitions to shots. |
| `pixmind-video-to-script` | Write a timed shooting script with visuals, dialogue and sound cues. |
| `pixmind-video-analyzer` | Analyze content, cinematography and editing rhythm with timecodes. |
| `pixmind-ugc-ad-analyzer` | Audit the hook, product demonstration, credibility and call to action. |
| `pixmind-facebook-ad-analyzer` | Review feed framing, muted viewing and the conversion path. |
| `pixmind-tiktok-ad-analyzer` | Evaluate opening seconds, pacing and vertical ad creative. |
| `pixmind-ugc-ad-examples` | Draft original, filmable creator ad examples for a product and audience. |
| `pixmind-video-to-text` | Extract captions or transcribe speech locally to a text file. |
| `pixmind-video-to-srt` | Export timed SRT subtitles from a caption track or local speech recognition. |
| `pixmind-video-summary` | Summarize a local video from timed captions or speech. |
| `pixmind-youtube-transcript` | Extract timed YouTube captions in the selected language. |
| `pixmind-youtube-summary` | Summarize a YouTube video by chapter with timestamp links. |
| `pixmind-tiktok-transcript` | Retrieve captions and timestamps from a TikTok share link. |
| `pixmind-tiktok-summary` | Identify the hook, main message and closing beat from TikTok captions. |

Edit shared helpers in `scripts/video/`, then run `node scripts/sync-video-scripts.mjs` to prepare standalone packages. Verify with `node scripts/sync-video-scripts.mjs --check` and `node --test scripts/video-skills.test.mjs`.

With the ClawHub CLI on PATH, preview this release using `./scripts/publish-video-skills.ps1`. The optional `-Publish` switch publishes to the existing Pixmind account. The script skips released versions, stops on conflicts, and leaves the already published pixmind-video package unchanged.

## License

MIT
