---
name: pixmind-video-upscaler
description: "视频超分。放大分辨率，支持 Real-ESRGAN 逐帧超分。 Upscale video with Real-ESRGAN or conventional resampling."
metadata: {"openclaw":{"requires":{"bins":["python","ffmpeg","ffprobe"]}}}
---

# Pixmind Video Upscaler

The default --scale ai uses the installed realesrgan-ncnn-vulkan executable, realesrgan-x4plus model and Vulkan GPU. Check free space for source and 4× PNG sequences first. For fast conventional Lanczos scaling explicitly choose --scale 2 or --scale 4 and label the method. Avoid switching silently. Check output size, frame cadence, text and edge flicker.

Use Python 3.10+ and FFmpeg with ffprobe. Choose a new output path. Run --help for options.

Resolve {baseDir} to the installed skill directory.

```sh
python "{baseDir}/scripts/media.py" "source.mp4" out.mp4
```

Verify the resulting file with ffprobe and report the actual path, duration, dimensions and audio status.
