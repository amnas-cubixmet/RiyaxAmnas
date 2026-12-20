# RIYA × AMNAS — 2026 The Memory Universe

A dependency-free, mobile-first romantic cinema website. No invented photos, copyrighted audio, paid services, backend, analytics or uploads.

## Run locally
Use Node 22 (optional for checks) and Python 3:
```sh
node --check app.js
python -m http.server 8000
```
Open http://localhost:8000. Open Studio, select your own images/videos and appropriately licensed audio, set BPM, customise the letter and apply. Play the story or browse the gallery. Playback needs a user gesture. The movie uses four-beat scene durations based on the manually entered BPM; it does not automatically detect musical beats. Video scenes are muted in the movie; individual videos can play with audio in the gallery.

## Privacy
Repository is public. Never commit private media, secrets, or personal letters. Selected files use browser object URLs in memory; no server upload, storage, third-party requests or accounts. Reloading clears them and all personalisation. The site's public shell and default names are visible to anyone who has the URL; noindex is not access control. This is a local private gallery, not an authenticated shared online gallery. For remote shared access, make the repository private and implement authenticated storage and deployment protection before uploading any personal media.

## Vercel
Import this existing repository; choose framework preset Other, leave build command empty, set output directory to the repository root (or use the default static output). No environment variables. Do not add private assets to the repo or deployment. Check deployment protection separately if the shell itself should be private.

## Manual acceptance checks
- 320px mobile, tablet, desktop; keyboard tab order, focus and Escape in dialogs.
- Empty state, mixed photo/video selection, unsupported formats, clear/reload.
- Local licensed audio: play, pause, mute, skip, replay, background tab pause.
- Open/close letter, edit letter and caption, open photo/video gallery.
- Reduced-motion browser setting, offline after initial page load.
- Check Network: no media requests to external servers.

No claim of browser test completion is made in this repository.
