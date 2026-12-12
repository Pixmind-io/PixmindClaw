---
name: pixmind-video-splitter
description: "AI 视频分割。检测场景切换，按镜头或指定时间点分割视频。 Detect scene changes and split at cuts or selected timestamps."
metadata: {"openclaw":{"requires":{"bins":["python","ffmpeg","ffprobe"]}}}
---

# Pixmind AI Video Splitter

First run with --preview to get the detected cut times without writing clips. The scene difference threshold defaults to 0.32. For a story-aware cut list inspect frames around boundaries and the supplied transcript, merge flash cuts and keep sentences intact. Provide the selected times via --cuts 2.3,7.8 instead of --preview to export. Otherwise remove --preview to use automatic cuts. Report numbered files in timeline order and check the first and last frames of adjacent segments.

Use Python 3.10+ and FFmpeg with ffprobe. Choose a new output path. Run --help for options.

Resolve {baseDir} to the installed skill directory.

```sh
python "{baseDir}/scripts/media.py" "source.mp4" part.mp4 --preview
```

Verify the resulting file with ffprobe and report the actual path, duration, dimensions and audio status.
