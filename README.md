# RIYA × AMNAS

A single static page with a ten-second rose bloom, a 35-second introduction, three photographs, and nine inline H.264 videos. Dhadak plays across every scene. The original hand-holding photograph stays behind the entire experience after the rose.

## Build and preview

Use Node.js 20 or later. No package installation or database is needed.

```sh
node build.mjs
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Vercel runs the same build and serves `dist`. The build checks the scripts and referenced assets before copying them.

## Playback

The opening uses one clock starting when the page is ready to show the rose. Time spent connecting and downloading the page does not shorten the animation. The rose dissolves into the couple’s photograph and names at 10 seconds. Malayalam lines follow individually. At 30 seconds, **2025** fades in and can open the gallery immediately. At 45 seconds, the gallery opens automatically.

The opening timestamp is stored in `sessionStorage`. Refreshing the tab resumes the opening or goes straight to the gallery if it was already entered. Open a fresh tab to watch the opening again.

- **Auto** shows each print for five seconds, plays the videos in order, and returns to the first print after the final clip.
- **Photos** and **Videos** loop their respective collections. Tap the current print or film to advance.
- One looping audio element tries to play immediately. If autoplay is blocked, it retries on the first permitted gesture. There are no audio controls. All videos stay muted, with the original recordings intact.

## Rose animation

`art/rose.cpp` models the moving petals, sepals, stem, leaves and dew in 3D. It renders soft shadows from multiple angles. The website uses the pre-rendered 24 fps H.264 file with no audio track, so phones do not have to render meshes or run a 3D library. The first frame appears while the clip buffers. A smaller animated WebP is loaded only when the browser rejects playback.

The production build uses the three checked-in assets. To regenerate them after editing the model, run `sh art/render.sh` with a C++17 compiler with OpenMP, FFmpeg with libx264 and libwebp, and 1.5 GiB of free temporary storage.

## Static assets

- `assets/hands.jpeg` is the original background. Its framing is in `style.css`.
- The three prints in `index.html` form the preview and the gallery. The videos are listed in the `reel` template in playback order. Keep each file's dimensions accurate so portrait and landscape frames fit correctly.
- The site plays `assets/dhadak-soft.mp3` at its recorded level. The supplied recording was trimmed to begin about two seconds before the first vocal. The existing standalone link to `assets/dhadak.mp3` is preserved.
- Cormorant Garamond and Noto Serif Malayalam are served locally. Their licence is in `assets/fonts/OFL.txt`.

Only publish media cleared for public access. The site discourages indexing, but anyone with the site or repository address can access its files.
