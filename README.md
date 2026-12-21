# RIYA × AMNAS

A single static page with a 35-second opening, three photographs, and nine inline H.264 videos. The hand-holding photograph and the Dhadak player stay in place throughout.

## Build and preview

Use Node.js 20 or later. No package installation or database is needed.

```sh
node build.mjs
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Vercel runs the same build and serves `dist`. The build checks the scripts and referenced assets before copying them.

## Playback

The first visit in a tab reveals the background at 0 seconds, the names at 5, Malayalam lines at 10 and 14, a collage at 18, and the finale at 26. The gallery opens at 35 seconds. **2020 — Our Beginning ♡** skips directly to the gallery. The page records the opening in `sessionStorage` as soon as it starts, so refreshing the tab skips it too. To preview it again, open the site in a fresh tab.

- **Auto** shows each print for five seconds, plays the videos in order, and returns to the first print after the final clip.
- **Photos** and **Videos** loop their respective collections. Tap the current print or film to advance.
- The speaker button controls only the music. The player tries to start immediately and retries on interaction when autoplay is blocked. Muting keeps the track running. Videos always play muted, with their original files intact.

## Static assets

- `assets/hands.jpeg` is the original background. Its framing is in `style.css`.
- The three prints in `index.html` form the preview and the gallery. The videos are listed in the `reel` template in playback order. Keep each file's dimensions accurate so portrait and landscape frames fit correctly.
- The site plays `assets/dhadak-soft.mp3` at its recorded level. The supplied recording was trimmed to begin about two seconds before the first vocal. The existing standalone link to `assets/dhadak.mp3` is preserved.
- Cormorant Garamond and Noto Serif Malayalam are served locally. Their licence is in `assets/fonts/OFL.txt`.

Only publish media cleared for public access. The site discourages indexing, but anyone with the site or repository address can access its files.
