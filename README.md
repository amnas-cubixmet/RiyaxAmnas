# RIYA × AMNAS — 2026 Our Story
A single fullscreen portrait with restrained gold typography. No header, footer, extra sections, gallery, movie player, navigation or scrolling. The previous version remains in Git history.

## Run
Static HTML/CSS/JavaScript. No dependencies or compilation required.
```sh
node --check app.js
python -m http.server 8000
```
Open localhost:8000 or the Vercel site. Choose the supplied photograph of linked arms using **Choose our photo**. It is stored in this browser's IndexedDB and will reappear on subsequent visits in the same browser profile. Double-click the screen or focus the photo control to replace it. Clear browser site data to remove the locally saved image. Image stays on the device; there is no server upload.

The public repository and deployment do not include the personal photo. The public shell is not authenticated and noindex is not access control. Do not place private photographs in the public repository. Portrait displays cover the viewport; landscape displays preserve the entire portrait over a blurred backdrop. No artificial enlargement is applied to the source. Browser testing and Vercel deployment verification are separate acceptance steps.
