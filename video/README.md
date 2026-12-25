# KHFI video

The film of the app, made with React ([Remotion](https://remotion.dev)). It shows the real app, filmed frame by frame.

1. `npm install`
2. Serve the app from the repository's main folder: `python3 -m http.server 8123`
3. `npm run film` films the app (needs Playwright), `node prepare.mjs` copies fonts and pictures, `npm run music` makes the music
4. `npm run render wide` (1920x1080) or `npm run render tall` (1080x1920); the video lands in `out/`

Texts, lengths and colours are in `src/scenes.js`. Remotion is free for individuals and small teams; see its licence.
When you post the video, add `store/video-description.txt`: it credits the photographers.
