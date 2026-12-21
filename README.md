# RIYA × AMNAS

One static page with a full-screen invitation and automatic sound mixing on audible films. All media, fonts and animations are served from this repository. There is no database, account system or editor.

## Build and preview

Use Node.js 20 or later. The production build has no package dependencies.

```sh
node build.mjs
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Vercel serves the same `dist` directory. The build parses the JavaScript and checks the assets referenced in the markup and stylesheets before copying them.

## Timing

- Touch anywhere on the invitation, click, or focus it and press Enter or Space. The first activation starts Dhadak and the bloom in the same gesture.
- The original invitation appears immediately and waits for one tap. The rose film and decoded frame sheet preload independently of the soundtrack, photos, fonts and initial clip. If the visitor taps before the rose is ready, the invitation remains visible until either rose renderer is prepared. A failed rose download offers a retry rather than hiding the invitation.
- The bloom lasts 10 seconds. The outer petals begin opening after two seconds, the heart opens from five seconds and the fully open flower holds for the last two seconds.
- The names, Malayalam lines, collage and closing promise lead directly into the gallery. Cuts use the song position and a local tempo map. Malayalam reveals use grapheme clusters, with intact words on older engines.
- Three prints appear for about five seconds each. Nine films follow in order, then the first print returns. Each film advances on its actual end. Only the next film is preloaded.
- Backgrounding the page suspends the clock and playback. Returning resumes the same scene subject to browser permission. A fresh page load returns to the invitation.
- Reduced motion keeps the same timeline with quieter fades and smaller movements. The lightweight device profile reduces decorative elements and filters.

## Sound

A single looping `audio` element plays the existing stereo `assets/dhadak.mp3`, trimmed to roughly two seconds before the first vocal. The original standalone `dhadak-soft.mp3` URL is preserved. The site never plays both.

The Web Audio mixer measures the film soundtrack independently. It lowers the music under audible sections, holds the level through short pauses, then eases back up. A compressor and output headroom protect the combined signal. Eight films have audio. Video audio is enabled automatically. There are no sound controls. The original `glasses.mp4` has no audio stream, so the music plays at its usual level.

If a browser rejects audible inline video, the player can decode the clip’s original track in the context opened by the first touch and sync it to the picture. This requires browser support for the file’s audio codec. Without Web Audio, the player uses native volume settings where the browser permits them.

## Media and artwork

The permanent backdrop is `assets/hands.jpeg`. The three prints and the film order are declared in `index.html`. Keep the source dimensions accurate, and use `data-silent` only for files with no soundtrack. Cormorant Garamond and Noto Serif Malayalam are served locally under the licence in `assets/fonts/OFL.txt`.

The rose is an offline 3D render. `art/rose.cpp` models the individual petals, sepals, stem, leaves and dew, with moving light, shadows and depth of field. The page plays a silent 24 fps H.264 render and keeps the bud visible during opening preparation. A compact sheet of 48 frames continues from the last presented film frame if playback is blocked or frozen. The transition follows the video ended event or the completed frame-sheet sequence. Phones do not need a WebGL context.

The production build uses the checked-in artwork. To regenerate it, use a C++17 compiler with OpenMP, FFmpeg with libx264 and libwebp, and at least 2.5 GiB of temporary space.

```sh
sh art/render.sh
g++ -std=c++17 -O3 -ffast-math art/satin.cpp -o /tmp/satin
/tmp/satin 1920 1080 | ffmpeg -loglevel error -y -i - -quality 91 assets/silk-wide.webp
/tmp/satin 1080 1920 | ffmpeg -loglevel error -y -i - -quality 91 assets/silk-tall.webp
```

Only publish media cleared for public access. Anyone with the site or repository address can access the files.

## Browser check

With a local preview running and Playwright plus its browser binaries installed for development, run the following checks. Each runs through the first audible film and the complete memory loop, measuring the soundtrack and picture separately. Pass a fourth argument (normal, slow or fallback) to simulate delayed asset requests or a blocked rose video.

```sh
node tests/playback.cjs chromium no-preference
node tests/playback.cjs webkit reduce
```

The optional third argument is the preview URL. Use a browser build with H.264 and AAC support. These checks emulate a phone viewport and touch input.
