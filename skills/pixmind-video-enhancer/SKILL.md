---
name: pixmind-video-enhancer
description: "视频增强。降噪、锐化并调整画面对比度。 Reduce noise, sharpen edges and adjust contrast."
metadata: {"openclaw":{"requires":{"bins":["python","ffmpeg","ffprobe"]}}}
---

# Pixmind Video Enhancer

Apply spatial and temporal noise reduction, mild contrast correction and unsharp masking at native resolution. Compare the same shadow, moving edge and skin detail before and after. If halos or motion smearing appear, show the tradeoff and keep the original. Do not promise recovery of missing detail.

Use Python 3.10+ and FFmpeg with ffprobe. Choose a new output path. Run --help for options.

Resolve {baseDir} to the installed skill directory.

```sh
python "{baseDir}/scripts/media.py" "source.mp4" out.mp4
```

Verify the resulting file with ffprobe and report the actual path, duration, dimensions and audio status.
