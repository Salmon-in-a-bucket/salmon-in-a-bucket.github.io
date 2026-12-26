(() => {
  const canvas = document.getElementById('glyphs');
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: false });
  const image = new Image();
  const maskImage = new Image();
  image.src = 'assets/background-source.jpg';
  maskImage.src = 'assets/background-mask.png';

  // Dense, high-contrast ASCII ramp: dark manga ink becomes dense glyphs,
  // while lighter areas use small marks. The segmentation mask keeps the
  // white page background from turning into a giant rectangular text field.
  const ramp = "@%#W$8B0Q&Xx*+=-:;,.`'";
  let cellW = 3.4;
  let cellH = 5.1;
  let width = 0, height = 0, dpr = 1;
  let sourceCanvas, sourceCtx, maskCanvas, maskCtx;
  let sourcePixels, maskPixels, ready = false;
  let nextBlink = 0, blinkStart = 0, blinkValue = 0;
  let baseCanvas, baseCtx, renderQueued = false;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function setupSource() {
    const sourceWidth = 1200;
    const sourceHeight = Math.round(sourceWidth * image.height / image.width);

    sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = sourceWidth;
    sourceCanvas.height = sourceHeight;
    sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    sourceCtx.drawImage(image, 0, 0, sourceWidth, sourceHeight);
    sourcePixels = sourceCtx.getImageData(0, 0, sourceWidth, sourceHeight);

    maskCanvas = document.createElement('canvas');
    maskCanvas.width = sourceWidth;
    maskCanvas.height = sourceHeight;
    maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    maskCtx.drawImage(maskImage, 0, 0, sourceWidth, sourceHeight);
    maskPixels = maskCtx.getImageData(0, 0, sourceWidth, sourceHeight);

    ready = true;
    resize();
  }

  function imageRect() {
    // Large enough to read as a portrait, but never stretched or cropped to fill.
    const size = Math.min(height * 0.96, width * 1.55);
    return {
      x: (width - size) / 2,
      y: (height - size) / 2 - height * 0.015,
      w: size,
      h: size
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    cellW = width < 600 ? 3.1 : 3.4;
    cellH = width < 600 ? 4.8 : 5.1;

    canvas.width = Math.ceil(width * dpr);
    canvas.height = Math.ceil(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    baseCanvas = document.createElement('canvas');
    baseCanvas.width = canvas.width;
    baseCanvas.height = canvas.height;
    baseCtx = baseCanvas.getContext('2d', { alpha: false });

    if (ready) renderBase();
    else {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#071b17';
      ctx.fillRect(0, 0, width, height);
    }
  }

  function renderBase() {
    const out = baseCtx;
    out.setTransform(dpr, 0, 0, dpr, 0, 0);
    out.fillStyle = '#071b17';
    out.fillRect(0, 0, width, height);

    const rect = imageRect();
    const data = sourcePixels.data;
    const mask = maskPixels.data;
    const sw = sourcePixels.width;
    const sh = sourcePixels.height;

    out.font = width < 600 ? '5.8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' : '6.2px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    out.textAlign = 'center';
    out.textBaseline = 'middle';

    const cols = Math.ceil(width / cellW);
    const rows = Math.ceil(height / cellH);

    for (let gy = 0; gy < rows; gy++) {
      const cy = gy * cellH + cellH / 2;
      const ny = (cy - rect.y) / rect.h;
      if (ny < 0 || ny >= 1) continue;
      const py = clamp(Math.floor(ny * (sh - 1)), 0, sh - 1);

      for (let gx = 0; gx < cols; gx++) {
        const cx = gx * cellW + cellW / 2;
        const nx = (cx - rect.x) / rect.w;
        if (nx < 0 || nx >= 1) continue;

        const px = clamp(Math.floor(nx * (sw - 1)), 0, sw - 1);
        const index = (py * sw + px) * 4;
        const alpha = mask[index];

        if (alpha < 72) continue;

        const r = data[index];
        const g = data[index + 1];
        const b = data[index + 2];
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

        // A gentle gamma keeps the manga's midtone hatching visible.
        const ink = clamp(Math.pow(1 - luminance, 0.68), 0, 1);
        const charIndex = clamp(
          Math.round((1 - ink) * (ramp.length - 1)),
          0,
          ramp.length - 1
        );
        const glyph = ramp[charIndex];

        // Dark ink is pale and prominent; light paper areas are quieter,
        // but still receive tiny glyphs so the face doesn't disappear.
        const mix = 0.24 + ink * 0.76;
        const red = Math.round(54 + mix * 126);
        const green = Math.round(94 + mix * 145);
        const blue = Math.round(68 + mix * 119);
        const opacity = (0.20 + ink * 0.78) * (alpha / 255);

        out.fillStyle = `rgba(${red},${green},${blue},${opacity})`;
        out.fillText(glyph, cx, cy);
      }
    }

    drawToScreen(0);
  }

  function drawBlinkOverlay(amount) {
    if (amount <= 0) return;
    const rect = imageRect();

    // Coordinates of the two eyes in the supplied square illustration.
    // The short curved strokes sit over the ASCII eyes only while blinking.
    const eyeSpecs = [
      { x: 0.30, y: 0.405, w: 0.19, tilt: 0.010 },
      { x: 0.49, y: 0.360, w: 0.19, tilt: -0.010 }
    ];

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(190, 239, 190, ${0.72 * amount})`;
    ctx.lineWidth = 1.35 + amount * 1.1;

    for (const eye of eyeSpecs) {
      const x1 = rect.x + eye.x * rect.w;
      const x2 = x1 + eye.w * rect.w;
      const y = rect.y + eye.y * rect.h;
      const cx = (x1 + x2) / 2;
      const cy = y - 0.012 * rect.h * amount;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.quadraticCurveTo(cx, cy, x2, y + eye.tilt * rect.h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawToScreen(blinkAmount) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (baseCanvas) ctx.drawImage(baseCanvas, 0, 0);
    if (blinkAmount > 0) drawBlinkOverlay(blinkAmount);
  }

  function updateBlink(now) {
    if (!nextBlink) nextBlink = now + 4800 + Math.random() * 3000;

    if (!blinkStart && now >= nextBlink) {
      blinkStart = now;
      nextBlink = now + 4800 + Math.random() * 4200;
    }

    if (blinkStart) {
      const t = (now - blinkStart) / 190;
      if (t >= 1) {
        blinkStart = 0;
        blinkValue = 0;
      } else {
        blinkValue = t < 0.42
          ? t / 0.42
          : t < 0.58
            ? 1
            : (1 - t) / 0.42;
      }
    }
  }

  function animate(now) {
    updateBlink(now);
    if (blinkStart) drawToScreen(blinkValue);
    else if (blinkValue === 0 && animate.wasBlinking) {
      drawToScreen(0);
    }
    animate.wasBlinking = !!blinkStart;
    requestAnimationFrame(animate);
  }

  image.onload = () => {
    if (maskImage.complete && maskImage.naturalWidth) setupSource();
  };
  maskImage.onload = () => {
    if (image.complete && image.naturalWidth) setupSource();
  };
  image.onerror = () => {
    canvas.style.display = 'none';
  };

  window.addEventListener('resize', resize, { passive: true });
  resize();
  requestAnimationFrame(animate);

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();