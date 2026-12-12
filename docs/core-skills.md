# Pixmind core skill releases

The four existing slugs keep their standalone installation and CLI names. Use English listing summaries and the user's language for responses. The host selects Builder tools when available. Only external hosts use Node.js 22.13+ with a process credential. The repository launchers retain .env support and delegate to the packaged scripts. Never request keys in chat.

- Generate images with gpt-image-2 by default. Forward requested quality and resolution. Generate videos with seedance-2.0-pro, 5 seconds and 1080p by default. Use the live catalog for alternatives. Honor explicit settings, infer reference mode and reject contradictory options.
- Image and video scripts preview locally without --yes. An approved submit creates one task. Polling by numeric task ID stops on terminal failure, cancellation, error or timeout. A lookup never resubmits.
- Compression uses pixmind_image_compress in Builder. Check inputs before upload, preserve relative paths for recursive external runs, save only successful downloads and report partial failures with a nonzero exit. No original may be overwritten.
- WeChat preserves the 13 themes and 4 layouts. A render-only request reads a saved article and updates its presentation with the latest revision, preserving supplied assets. It must never call a paid generation operation. Keep the request ID available for recovery.

```text
User intent → host confirmation → Pixmind generation → task ID → read-only status
WeChat project ID → read project → render with revision and operation key → HTML
Local file or URL → compression → validate result → exclusive file creation
```

Run the core skill tests using mocked fetch on isolated installs, plus the video suite. Verify public listing language, CLI help, archive contents, publication stage and Builder discovery. No live paid tasks are needed.
