# Salmon — personal website

Static personal page for GitHub Pages.

## Update the published site
1. Download and extract this archive.
2. Open the repository `Salmon-in-a-bucket.github.io`.
3. Upload the contents of the `salmon-bio` folder to the repository root.
4. Commit the changes to the `main` branch. GitHub Pages will redeploy automatically.

## ASCII background
- `assets/background-source.jpg` — supplied manga illustration.
- `assets/background-mask.png` — foreground mask prepared for the illustration.
- `script.js` converts the masked portrait into dense emerald ASCII glyphs.
- The eye area receives a short blink overlay at irregular intervals.
- The canvas scales to desktop and mobile viewports without stretching the image.

## Editing
- `index.html` — text and links.
- `style.css` — layout, colors, translucent link cards.
- `script.js` — ASCII rendering and blink timing.
- `assets/` — avatar and background source assets.

No external social-platform API is needed for the app logos.
