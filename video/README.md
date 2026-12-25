# Hidden Morocco video

The film of the app, made with React ([Remotion](https://remotion.dev)). It shows the real app, filmed frame by frame.

1. `npm install`
2. Serve the app from the repository's main folder: `python3 -m http.server 8123`
3. `npm run film en` (then `fr` and `es`) films the app (needs Playwright), `node prepare.mjs` copies fonts and pictures, `npm run music` makes the music
4. `npm run render wide fr` (1920x1080, for YouTube and the Google Play page) or `npm run render tall fr` (1080x1920, for social media); the video lands in `out/`
5. `node store.mjs` makes the pictures of the Google Play page in `store/en`, `store/fr` and `store/es`

Texts, lengths and colours are in `src/scenes.js`, the French and Spanish in `src/words.js`. Remotion is free for individuals and small teams; see its licence.
When you post the video, add `store/video-description.txt`: it credits the photographers.
