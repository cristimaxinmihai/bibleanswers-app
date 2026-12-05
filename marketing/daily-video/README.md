# Daily short video (TikTok, Reels, Shorts)

`node make.js [YYYY-MM-DD] [outDir]` makes a 9:16 clip of about 12 seconds plus a caption file:
hook question, then a KJV verse, then "Ask the Bible anything" with askbibleanswers.com.

- Topics rotate from `topics.json` (one per day). Add or edit topics there.
- Painted backgrounds and real text, no AI images. No music: add a sound inside the app.
- Needs Node with Playwright (Chromium) and ffmpeg. This folder is not deployed (see .vercelignore).
