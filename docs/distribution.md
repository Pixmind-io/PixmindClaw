# Pixmind plugin distribution

The public Git repository owns the skill sources under `skills/<slug>/`. Claude Code, Codex and Cursor discover the same collection through root plugin manifests. Use one plugin called `pixmind` and the marketplace name `pixmind-io`. Catalogs may expose this package only after a user chooses to install it. Installation must not start a server, run a hook or provision credentials.

A release changes the plugin version across manifests together. Use English listing text. The 30 skill identifiers stay stable. Keep the skill folders independent of marketplace packaging. Include only the plugin manifest and tracked skill files in standalone upload archives. Publication to each third-party directory is tracked separately from publishing the Git repository.

Verify with `node --test scripts/distribution.test.mjs` and the installed Claude and Codex plugin clients in isolated profiles. An install must resolve the root plugin, find all 30 skills and keep their scripts and reference files.
