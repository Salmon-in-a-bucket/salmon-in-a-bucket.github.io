# Salmon — personal website

## Publish with GitHub Pages
1. Keep this repository public if you want the site publicly accessible.
2. Upload the contents of this folder to the repository root.
3. In Settings → Pages, select `Deploy from a branch`, branch `main`, folder `/ (root)`, then Save.

## Background
The site uses one static ASCII-art image (`assets/background-ascii.png`) taken from the exact version selected by Salmon. It is rendered as one fixed, proportionally scaled image on phones, tablets and desktops. It is never tiled, repeated, or regenerated at different breakpoints.

## Editing
- `index.html`: text, grouping and links.
- `style.css`: layout, colors, translucent cards and responsive sizing.
- `script.js`: year and icon fallback.
- `assets/`: avatar and background images.

Brand icons load from Simple Icons CDN and are tinted to one consistent dark-green accent. Telegram uses the same local SVG mark for every channel.
