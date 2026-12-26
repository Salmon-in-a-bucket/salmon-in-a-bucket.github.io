(() => {
  const canvas = document.getElementById('glyphs');
  const ctx = canvas.getContext('2d', { alpha: true });
  const image = new Image();
  image.src = 'assets/background-source.jpg';

  // ASCII halftone: darker image areas use sparse glyphs; highlights use dense ones.
  const pools = [" ", " .,:", ":-_~=", "+*xX", "0123456789", "abcdefghkmnpqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "#%&@$"];
  const cellW = 4.7, cellH = 6.7;
  let width = 0, height = 0, dpr = 1, cols = 0, rows = 0;
  let sourceCanvas, sourceCtx, ready = false;

  function glyphFor(value, x, y) {
    const band = Math.max(0, Math.min(pools.length - 1, Math.floor(value * pools.length)));
    const pool = pools[band];
    const seed = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
    return pool[Math.floor(seed * pool.length)];
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.ceil(width * dpr);
    canvas.height = Math.ceil(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(width / cellW);
    rows = Math.ceil(height / cellH);
    render();
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    if (!ready) return;
    const imageRatio = sourceCanvas.width / sourceCanvas.height;
    const viewRatio = width / height;
    let sx = 0, sy = 0, sw = sourceCanvas.width, sh = sourceCanvas.height;
    if (imageRatio > viewRatio) {
      sw = sourceCanvas.height * viewRatio;
      sx = (sourceCanvas.width - sw) / 2;
    } else {
      sh = sourceCanvas.width / viewRatio;
      sy = (sourceCanvas.height - sh) / 2;
    }
    const px0 = Math.max(0, Math.floor(sx)), py0 = Math.max(0, Math.floor(sy));
    const pixels = sourceCtx.getImageData(px0, py0, Math.max(1, Math.floor(sw)), Math.max(1, Math.floor(sh)));
    const data = pixels.data, pw = pixels.width, ph = pixels.height;
    ctx.font = '6px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let gy = 0; gy < rows; gy++) {
      const py = Math.min(ph - 1, Math.floor((gy / rows) * ph));
      for (let gx = 0; gx < cols; gx++) {
        const px = Math.min(pw - 1, Math.floor((gx / cols) * pw));
        const i = (py * pw + px) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const raw = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const tone = Math.max(0, Math.min(1, (raw - 0.09) * 1.45));
        const ch = glyphFor(tone, gx, gy);
        if (ch === ' ') continue;
        const rr = Math.round(r * 0.35 + 55);
        const gg = Math.round(g * 0.52 + 78);
        const bb = Math.round(b * 0.35 + 58);
        ctx.fillStyle = `rgba(${rr},${gg},${bb},${0.28 + tone * 0.48})`;
        ctx.fillText(ch, gx * cellW + cellW / 2, gy * cellH + cellH / 2);
      }
    }
  }

  image.onload = () => {
    sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = 1000;
    sourceCanvas.height = Math.round(1000 * image.height / image.width);
    sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    sourceCtx.drawImage(image, 0, 0, sourceCanvas.width, sourceCanvas.height);
    ready = true;
    render();
  };
  image.onerror = () => { canvas.style.display = 'none'; };
  window.addEventListener('resize', resize, { passive: true });
  resize();
  document.getElementById('year').textContent = new Date().getFullYear();
})();