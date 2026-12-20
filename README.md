# RIYA × AMNAS — 2026 The Memory Universe

A dependency-free, mobile-first romantic cinema website. No invented photos, copyrighted audio, paid services, backend, analytics or uploads.

## Run locally
Use Node 22 (optional for checks) and Python 3:
```sh
node --check app.js
python -m http.server 8000
```
Open http://localhost:8000. Open Studio, select your own images/videos and appropriately licensed audio, set BPM, customise the letter and apply. Play the story or browse the gallery. Playback needs a user gesture. Photo scene timing uses the manually entered BPM; it does not automatically detect musical beats. Movie video scenes can play original audio, with a muted fallback if browser restrictions prevent audio playback.

## Privacy
Repository is public. Never commit private media, secrets, or personal letters. Selected files use browser object URLs and optional on-device IndexedDB; no server upload, third-party requests or accounts. Reloading clears session-only content unless you opt into local browser storage. The site's public shell and default names are visible to anyone who has the URL; noindex is not access control. This is a local private gallery, not an authenticated shared online gallery. For remote shared access, make the repository private and implement authenticated storage and deployment protection before uploading any personal media.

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

## Cinema update
Studio can optionally remember media and edits in IndexedDB on the same browser profile; uncheck the option and apply, or use Clear media, to delete the saved library. This is not encrypted storage or hosted authentication. Reorder already-selected media in Studio. Movie mode now includes video-duration-aware scenes, original video audio with background music ducking (subject to browser autoplay), a seek slider, a heart mosaic, a letter and an IST New Year countdown. Filename hints together/hands/ride/close select default chapter titles; other files retain generic labels. Fullscreen is browser-dependent. Video conversion is external; select compatible H.264/AAC MP4 files. No actual beat detection or hosted private gallery is implemented. Browser acceptance tests remain outstanding.
