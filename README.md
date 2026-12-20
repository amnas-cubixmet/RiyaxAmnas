# RIYA × AMNAS

One full-screen, static page. The original hand-holding photograph stays behind a sequence of three photos and nine inline H.264 clips. Photos advance after 7.5 seconds. Videos play through to the end. Tap the print or activate it with the keyboard to skip ahead.

## Build and preview

Use Node.js 20 or later. No package installation, database, browser storage or external media service is required.

```sh
node build.mjs
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Vercel runs the same build and serves `dist`. The build checks script syntax and required files before copying the referenced assets.

## Soundtrack

The supplied Dhadak recording in `assets/dhadak.mp3` starts about two seconds before the first vocal. The page uses one looping player. If the browser blocks autoplay, the first tap, click or keypress starts playback. The speaker button enables sound if autoplay was blocked. Once playback starts it toggles video sound only. This choice carries over to the next clip and never mutes or rewinds the song.

The page plays only `assets/dhadak-soft.mp3`. Its audio level is 15.1 dB below the standalone track for the whole loop, including photos and silent clips. The quieter file avoids relying on device support for volume adjustments. The original video sound stays at its recorded level. The original MP3 remains available at its existing link.

Eight videos include their original AAC audio. The glasses clip has no audio in the source and is marked `data-silent`. Remove that attribute if replacing it with a recording that has audio. If a browser blocks sound, the clip starts muted and the first tap enables audio without skipping the clip.

## Media

- Keep the permanent background in `assets/hands.jpeg`. Its responsive crop is set in `style.css`.
- The first photo is in the print in `index.html`. The remaining photos and clips are listed in order inside the reel template. Keep the width and height attributes in sync with each file for correct portrait and landscape sizing.
- Keep only public media in this repository. Search indexing is discouraged, but anyone with the site or repository address can access the assets.
- The title uses a local subset of Cormorant Garamond. Its licence is in `assets/fonts/OFL.txt`.
