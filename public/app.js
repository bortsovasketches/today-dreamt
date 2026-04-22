// --- "Today, Dreamt" — Frontend ---
// Fetches today's pre-generated surrealist dream scene from the backend
// and renders it as an interactive parallax experience.

// --- Micro-ASMR Sound Engine (Web Audio API) ---

const SFX = (() => {
  let audioCtx = null;
  let unlocked = false;

  function getCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  // Unlock audio context on first user interaction (mobile requirement)
  function unlock() {
    if (unlocked) return;
    const ctx = getCtx();
    if (ctx.state === "suspended") ctx.resume();
    unlocked = true;
  }

  document.addEventListener("click", unlock, { once: false });
  document.addEventListener("touchstart", unlock, { once: false });

  // --- Sound Recipes ---

  // Soft watery pop — for spawning objects on canvas click
  function pop() {
    const ctx = getCtx();
    if (ctx.state === "suspended") return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sine";
    osc.frequency.setValueAtTime(600 + Math.random() * 200, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.15);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2000, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.15);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Dreamy whoosh — for the "Wake up" reveal
  function whoosh() {
    const ctx = getCtx();
    if (ctx.state === "suspended") return;
    const now = ctx.currentTime;
    const duration = 0.8;

    // White noise burst shaped into a whoosh
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2500, now + 0.3);
    filter.frequency.exponentialRampToValueAtTime(400, now + duration);
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.15);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);

    // Add a soft tonal shimmer on top
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.linearRampToValueAtTime(1200, now + 0.4);
    osc.frequency.linearRampToValueAtTime(600, now + duration);
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.04, now + 0.2);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  // Gentle shimmer — for scene arrival
  function shimmer() {
    const ctx = getCtx();
    if (ctx.state === "suspended") return;
    const now = ctx.currentTime;
    const duration = 1.5;

    // Layer of soft harmonics fading in
    const freqs = [440, 554, 659, 880];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freqs[i] + Math.random() * 8 - 4;
      const onset = i * 0.12;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.001, now + onset);
      gain.gain.linearRampToValueAtTime(0.025, now + onset + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    }
  }

  // Soft slide — for archive panel open/close
  function slide(up) {
    const ctx = getCtx();
    if (ctx.state === "suspended") return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sine";
    const startFreq = up ? 250 : 500;
    const endFreq = up ? 500 : 250;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.2);

    filter.type = "lowpass";
    filter.frequency.value = 1200;

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Subtle click — for copy link
  function click() {
    const ctx = getCtx();
    if (ctx.state === "suspended") return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1800, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.04);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  return { pop, whoosh, shimmer, slide, click };
})();

// Sprite sheet: 2x2 grid
const GRID_COLS = 2;
const GRID_ROWS = 2;
const GRID_MAP = [
  { id: "background", row: 0, col: 0 },
  { id: "midground",  row: 0, col: 1 },
  { id: "foreground", row: 1, col: 0 },
  { id: "object",     row: 1, col: 1 },
];

// --- Particles ---

const PARTICLE_CONFIGS = {
  bubbles: {
    count: 40,
    color: () => `hsla(190, 80%, ${70 + Math.random() * 20}%, ${0.3 + Math.random() * 0.4})`,
    size: () => 2 + Math.random() * 6,
    speedX: () => (Math.random() - 0.5) * 0.3,
    speedY: () => -(0.3 + Math.random() * 0.8),
    wobble: true,
  },
  snow: {
    count: 60,
    color: () => `hsla(210, 20%, ${90 + Math.random() * 10}%, ${0.5 + Math.random() * 0.4})`,
    size: () => 2 + Math.random() * 4,
    speedX: () => (Math.random() - 0.5) * 0.5,
    speedY: () => 0.4 + Math.random() * 0.8,
    wobble: true,
  },
  stars: {
    count: 50,
    color: () => `hsla(${50 + Math.random() * 20}, 90%, ${80 + Math.random() * 20}%, ${0.3 + Math.random() * 0.7})`,
    size: () => 1 + Math.random() * 3,
    speedX: () => 0,
    speedY: () => 0,
    twinkle: true,
  },
  fireflies: {
    count: 30,
    color: () => `hsla(${50 + Math.random() * 30}, 100%, ${60 + Math.random() * 30}%, ${0.4 + Math.random() * 0.5})`,
    size: () => 2 + Math.random() * 3,
    speedX: () => (Math.random() - 0.5) * 0.4,
    speedY: () => (Math.random() - 0.5) * 0.3,
    glow: true,
  },
  dust: {
    count: 35,
    color: () => `hsla(35, 60%, ${60 + Math.random() * 20}%, ${0.2 + Math.random() * 0.3})`,
    size: () => 1 + Math.random() * 3,
    speedX: () => 0.3 + Math.random() * 0.5,
    speedY: () => (Math.random() - 0.5) * 0.2,
    wobble: true,
  },
  rain: {
    count: 80,
    color: () => `hsla(210, 40%, ${70 + Math.random() * 20}%, ${0.2 + Math.random() * 0.3})`,
    size: () => 1 + Math.random() * 1.5,
    speedX: () => -0.5 + Math.random() * 0.3,
    speedY: () => 4 + Math.random() * 4,
    streak: true,
  },
  petals: {
    count: 25,
    color: () => `hsla(${330 + Math.random() * 30}, ${70 + Math.random() * 30}%, ${75 + Math.random() * 15}%, ${0.4 + Math.random() * 0.4})`,
    size: () => 3 + Math.random() * 5,
    speedX: () => 0.2 + Math.random() * 0.5,
    speedY: () => 0.3 + Math.random() * 0.6,
    wobble: true,
    spin: true,
  },
};

function createParticles(type, W, H) {
  const config = PARTICLE_CONFIGS[type] || PARTICLE_CONFIGS.fireflies;
  const particles = [];
  for (let i = 0; i < config.count; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      size: config.size(),
      color: config.color(),
      vx: config.speedX(),
      vy: config.speedY(),
      phase: Math.random() * Math.PI * 2,
    });
  }
  return { particles, config, type };
}

function updateAndDrawParticles(ctx, particleSystem, W, H, t) {
  if (!particleSystem) return;
  const { particles, config } = particleSystem;

  for (const p of particles) {
    let dx = p.vx;
    let dy = p.vy;
    if (config.wobble) {
      dx += Math.sin(t * 2 + p.phase) * 0.3;
      dy += Math.cos(t * 1.5 + p.phase) * 0.15;
    }
    p.x += dx;
    p.y += dy;
    if (p.x > W + 10) p.x = -10;
    if (p.x < -10) p.x = W + 10;
    if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
    if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }

    ctx.save();
    if (config.glow) {
      const gi = 0.5 + 0.5 * Math.sin(t * 3 + p.phase);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8 + gi * 8;
      ctx.globalAlpha = 0.4 + gi * 0.6;
    }
    if (config.twinkle) {
      ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + p.phase));
    }
    if (config.streak) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 0.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.vx * 3, p.y + p.vy * 3);
      ctx.stroke();
    } else if (config.spin) {
      ctx.translate(p.x, p.y);
      ctx.rotate(t * 1.5 + p.phase);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// --- Image Processing ---

function removeGreenBackground(canvas) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Pass 1: remove green pixels
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    // Pure green background
    if (g > 80 && g > r * 1.2 && g > b * 1.2) {
      d[i + 3] = 0;
    }
    // Near-black pixels (often at edges of green screen)
    else if (r < 35 && g < 35 && b < 35) {
      d[i + 3] = 0;
    }
    // Green-tinted edges — semi-transparent
    else if (g > 60 && g > r * 1.08 && g > b * 1.08) {
      d[i + 3] = Math.floor(d[i + 3] * 0.3);
    }
  }

  // Pass 2: erode edges — if a pixel borders transparency, soften it
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < alpha.length; i++) alpha[i] = d[i * 4 + 3];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (alpha[idx] === 0) continue;
      // Count transparent neighbors
      let transparent = 0;
      for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        if (alpha[(y+dy) * w + (x+dx)] === 0) transparent++;
      }
      if (transparent >= 2) {
        d[idx * 4 + 3] = 0; // Remove edge pixels with 2+ transparent neighbors
      } else if (transparent === 1) {
        d[idx * 4 + 3] = Math.floor(d[idx * 4 + 3] * 0.5);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function trimTransparent(canvas) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const d = ctx.getImageData(0, 0, w, h).data;
  let top = h, left = w, bottom = 0, right = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 10) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }
  if (top > bottom || left > right) return canvas;
  const pad = 2;
  top = Math.max(0, top - pad); left = Math.max(0, left - pad);
  bottom = Math.min(h - 1, bottom + pad); right = Math.min(w - 1, right + pad);
  const tw = right - left + 1, th = bottom - top + 1;
  const out = document.createElement("canvas");
  out.width = tw; out.height = th;
  out.getContext("2d").drawImage(canvas, left, top, tw, th, 0, 0, tw, th);
  return out;
}

function applyTopFade(canvas, fadeRatio) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const fadeH = Math.floor(h * fadeRatio);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;
  for (let y = 0; y < fadeH; y++) {
    const alpha = y / fadeH;
    for (let x = 0; x < w; x++) {
      d[(y * w + x) * 4 + 3] = Math.floor(d[(y * w + x) * 4 + 3] * alpha);
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

function applyBottomFade(canvas, fadeRatio) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const fadeH = Math.floor(h * fadeRatio);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;
  for (let y = h - fadeH; y < h; y++) {
    const alpha = (h - y) / fadeH;
    for (let x = 0; x < w; x++) {
      d[(y * w + x) * 4 + 3] = Math.floor(d[(y * w + x) * 4 + 3] * alpha);
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

function makeSeamlessTile(sourceCanvas) {
  const w = sourceCanvas.width, h = sourceCanvas.height;
  const halfW = Math.floor(w / 2);
  const blendZone = Math.floor(w * 0.15);

  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const ctx = out.getContext("2d");

  ctx.drawImage(sourceCanvas, halfW, 0, w - halfW, h, 0, 0, w - halfW, h);
  ctx.drawImage(sourceCanvas, 0, 0, halfW, h, w - halfW, 0, halfW, h);

  const swappedData = ctx.getImageData(0, 0, w, h);
  const sd = swappedData.data;
  const seamX = w - halfW;
  const blendStart = seamX - blendZone;
  const blendEnd = seamX + blendZone;

  for (let y = 0; y < h; y++) {
    for (let x = blendStart; x < blendEnd; x++) {
      if (x < 0 || x >= w) continue;
      const t = (x - blendStart) / (blendEnd - blendStart);
      const blend = t * t * (3 - 2 * t);
      const idx = (y * w + x) * 4;
      sd[idx]     = Math.round(sd[idx]     * (1 - 0.3 * (1 - Math.abs(2 * blend - 1))));
      sd[idx + 1] = Math.round(sd[idx + 1] * (1 - 0.15 * (1 - Math.abs(2 * blend - 1))));
      sd[idx + 2] = Math.round(sd[idx + 2] * (1 - 0.15 * (1 - Math.abs(2 * blend - 1))));
    }
  }
  ctx.putImageData(swappedData, 0, 0);

  ctx.globalAlpha = 0.4;
  const stripW = Math.floor(blendZone * 0.5);
  ctx.drawImage(out, seamX - stripW, 0, stripW, h, seamX - Math.floor(stripW * 0.3), 0, stripW, h);
  ctx.drawImage(out, seamX, 0, stripW, h, seamX - Math.floor(stripW * 0.7), 0, stripW, h);
  ctx.globalAlpha = 1;

  return out;
}

function sliceSpriteSheet(imageElement) {
  const imgW = imageElement.naturalWidth || imageElement.width;
  const imgH = imageElement.naturalHeight || imageElement.height;
  const cellW = Math.floor(imgW / GRID_COLS);
  const cellH = Math.floor(imgH / GRID_ROWS);
  const inset = Math.max(4, Math.floor(cellW * 0.02));
  const layers = {};

  for (const entry of GRID_MAP) {
    const sx = entry.col * cellW + inset;
    const sy = entry.row * cellH + inset;
    const cw = cellW - inset * 2;
    const ch = cellH - inset * 2;
    const cellCanvas = document.createElement("canvas");
    cellCanvas.width = cw; cellCanvas.height = ch;
    cellCanvas.getContext("2d").drawImage(imageElement, sx, sy, cw, ch, 0, 0, cw, ch);

    if (entry.id === "background") {
      layers[entry.id] = cellCanvas;
    } else if (entry.id === "object") {
      removeGreenBackground(cellCanvas);
      layers[entry.id] = trimTransparent(cellCanvas);
    } else {
      removeGreenBackground(cellCanvas);
      const topFade = entry.id === "midground" ? 0.35 : 0.25;
      applyTopFade(cellCanvas, topFade);
      // Bottom fade on midground so it blends into foreground
      if (entry.id === "midground") {
        applyBottomFade(cellCanvas, 0.2);
      }
      layers[entry.id] = makeSeamlessTile(cellCanvas);
    }
  }
  return layers;
}

// --- Parallax Animation ---

const canvas = document.getElementById("scene-canvas");
const ctx = canvas.getContext("2d");

let animationId = null;
let layers = null;
let particleSystem = null;
let dayNightEnabled = true;

// Multiple objects — each click spawns a new one (up to 50)
const MAX_OBJECTS = 50;
let objectInstances = [
  { speedMult: 1, yOffset: 0, phaseOffset: 0, scaleMult: 1 }
];

// Mouse tracking
let mouseX = 0.5, mouseY = 0.5;
let smoothMouseX = 0.5, smoothMouseY = 0.5;

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (e.clientX - rect.left) / rect.width;
  mouseY = (e.clientY - rect.top) / rect.height;
});
canvas.addEventListener("mouseleave", () => { mouseX = 0.5; mouseY = 0.5; });

canvas.addEventListener("click", (e) => {
  // Don't spawn if clicking on UI elements
  if (e.target !== canvas) return;
  if (objectInstances.length >= MAX_OBJECTS) return;
  objectInstances.push({
    speedMult: 0.6 + Math.random() * 0.8,
    yOffset: (Math.random() - 0.5) * 0.3,
    phaseOffset: Math.random() * Math.PI * 2,
    scaleMult: 0.6 + Math.random() * 0.5,
  });
  SFX.pop();
});

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  if (particleSystem) {
    particleSystem = createParticles(particleSystem.type, canvas.width, canvas.height);
  }
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function getDayNightOverlay(t) {
  const cycleT = (t % 120) / 120;
  let r, g, b, a;
  if (cycleT < 0.25) {
    const p = cycleT / 0.25;
    r = 255; g = 220; b = 150;
    a = 0.02 + 0.03 * Math.sin(p * Math.PI);
  } else if (cycleT < 0.5) {
    const p = (cycleT - 0.25) / 0.25;
    r = 255 - p * 50; g = 120 - p * 60; b = 50 + p * 80;
    a = 0.05 + p * 0.12;
  } else if (cycleT < 0.75) {
    const p = (cycleT - 0.5) / 0.25;
    r = 20; g = 30; b = 80 + p * 40;
    a = 0.17 - p * 0.05;
  } else {
    const p = (cycleT - 0.75) / 0.25;
    r = 80 + p * 175; g = 50 + p * 170; b = 120 + p * 30;
    a = 0.12 - p * 0.10;
  }
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a.toFixed(3)})`;
}

function drawScene(targetCtx, sceneLayers, W, H, t, alpha) {
  if (alpha < 1) targetCtx.globalAlpha = alpha;

  const bg = sceneLayers.background;
  if (bg) {
    const px = (smoothMouseX - 0.5) * -20;
    const py = (smoothMouseY - 0.5) * -10;
    // Cover-fit: maintain aspect ratio, crop to fill
    const bgAspect = bg.width / bg.height;
    const canvasAspect = W / H;
    let drawW, drawH;
    if (canvasAspect > bgAspect) {
      // Canvas is wider — fit to width, crop height
      drawW = W + 40;
      drawH = drawW / bgAspect;
    } else {
      // Canvas is taller — fit to height, crop width
      drawH = H + 20;
      drawW = drawH * bgAspect;
    }
    const drawX = (W - drawW) / 2 + px;
    const drawY = (H - drawH) / 2 + py;
    targetCtx.drawImage(bg, drawX, drawY, drawW, drawH);
  }

  const mg = sceneLayers.midground;
  if (mg) {
    const mgH = H * 0.5, mgY = H * 0.3;
    const mgDrawW = Math.round(mgH * (mg.width / mg.height));
    const mgPX = (smoothMouseX - 0.5) * -40;
    const mgPY = (smoothMouseY - 0.5) * -15;
    const mgStep = mgDrawW - 2;
    const mgOffset = -(t * 15) % mgStep;
    let x = Math.round(mgOffset + mgPX - mgStep);
    while (x > -mgDrawW) x -= mgStep;
    for (; x < W + mgDrawW; x += mgStep) {
      targetCtx.drawImage(mg, Math.round(x), Math.round(mgY + mgPY), mgDrawW, mgH);
    }
  }

  const fg = sceneLayers.foreground;
  if (fg) {
    const fgH = H * 0.33, fgY = H - fgH + 5;
    const fgDrawW = Math.round(fgH * (fg.width / fg.height));
    const fgPX = (smoothMouseX - 0.5) * -70;
    const fgPY = (smoothMouseY - 0.5) * -8;
    const fgStep = fgDrawW - 2;
    const fgOffset = -(t * 35) % fgStep;
    let x = Math.round(fgOffset + fgPX);
    while (x > -fgDrawW) x -= fgStep;
    for (; x < W + fgDrawW; x += fgStep) {
      targetCtx.drawImage(fg, Math.round(x), Math.round(fgY + fgPY), fgDrawW, fgH);
    }
  }

  const obj = sceneLayers.object;
  if (obj) {
    const baseScale = Math.min(W * 0.18, H * 0.22) / Math.max(obj.width, obj.height);
    const mousePxX = smoothMouseX * W;
    const mousePxY = smoothMouseY * H;
    const repelRadius = Math.min(W, H) * 0.3;

    for (const inst of objectInstances) {
      const objScale = baseScale * inst.scaleMult;
      const objW = obj.width * objScale, objH = obj.height * objScale;
      const objPX = (smoothMouseX - 0.5) * -50;
      const objPY = (smoothMouseY - 0.5) * -20;
      const speed = 25 * inst.speedMult;
      const objBaseX = ((t * speed + inst.phaseOffset * 200) % (W + objW)) - objW + objPX;
      const objBaseY = H * (0.32 + inst.yOffset) + Math.sin(t * 0.5 * Math.PI * 2 + inst.phaseOffset) * H * 0.025 + objPY;

      // Mouse repulsion
      const objCenterX = objBaseX + objW / 2;
      const objCenterY = objBaseY + objH / 2;
      const dx = objCenterX - mousePxX;
      const dy = objCenterY - mousePxY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let repelX = 0, repelY = 0;
      if (dist < repelRadius && dist > 1) {
        const strength = (1 - dist / repelRadius) * 60;
        repelX = (dx / dist) * strength;
        repelY = (dy / dist) * strength;
      }

      const objX = objBaseX + repelX;
      const objY = objBaseY + repelY;
      const rot = Math.sin(t * 0.4 * Math.PI * 2 + inst.phaseOffset) * 0.08 + repelX * 0.002;
      targetCtx.save();
      targetCtx.translate(objX + objW / 2, objY + objH / 2);
      targetCtx.rotate(rot);
      targetCtx.drawImage(obj, -objW / 2, -objH / 2, objW, objH);
      targetCtx.restore();
    }
  }

  if (alpha < 1) targetCtx.globalAlpha = 1;
}

function startAnimation(layerImages) {
  if (animationId) cancelAnimationFrame(animationId);
  layers = layerImages;
  const startTime = performance.now();

  function draw(now) {
    const t = (now - startTime) / 1000;
    const W = canvas.width, H = canvas.height;
    smoothMouseX += (mouseX - smoothMouseX) * 0.05;
    smoothMouseY += (mouseY - smoothMouseY) * 0.05;
    ctx.clearRect(0, 0, W, H);
    drawScene(ctx, layers, W, H, t, 1);
    updateAndDrawParticles(ctx, particleSystem, W, H, t);
    if (dayNightEnabled) {
      ctx.fillStyle = getDayNightOverlay(t);
      ctx.fillRect(0, 0, W, H);
    }
    animationId = requestAnimationFrame(draw);
  }
  animationId = requestAnimationFrame(draw);
}

// --- Dream Soundscape Audio ---

const soundToggle = document.getElementById("sound-toggle");
const soundIcon = document.getElementById("sound-icon");
let dreamAudio = null;
let audioFadingIn = false;

function initDreamAudio(audioUrl) {
  if (!audioUrl || dreamAudio) return;

  dreamAudio = new Audio(audioUrl);
  dreamAudio.loop = true;
  dreamAudio.volume = 0;
  dreamAudio.preload = "auto";

  // Show the toggle and auto-play once audio is ready
  dreamAudio.addEventListener("canplaythrough", () => {
    if (soundToggle) soundToggle.style.display = "flex";
    fadeAudioIn(2500);
  }, { once: true });

  // Handle load errors gracefully
  dreamAudio.addEventListener("error", () => {
    console.warn("Dream soundscape failed to load");
    if (soundToggle) soundToggle.style.display = "none";
  });
}

function fadeAudioIn(duration) {
  if (!dreamAudio || audioFadingIn) return;
  audioFadingIn = true;
  dreamAudio.volume = 0;
  dreamAudio.play().then(() => {
    soundToggle?.classList.add("playing");
    soundToggle?.classList.remove("muted");
    const targetVol = 0.35;
    const steps = 30;
    const stepTime = duration / steps;
    let step = 0;
    const fade = setInterval(() => {
      step++;
      dreamAudio.volume = Math.min(targetVol, (step / steps) * targetVol);
      if (step >= steps) {
        clearInterval(fade);
        audioFadingIn = false;
      }
    }, stepTime);
  }).catch(() => {
    audioFadingIn = false;
    // Autoplay blocked — user will click the toggle
  });
}

function fadeAudioOut(duration) {
  if (!dreamAudio || dreamAudio.paused) return;
  const startVol = dreamAudio.volume;
  const steps = 20;
  const stepTime = duration / steps;
  let step = 0;
  const fade = setInterval(() => {
    step++;
    dreamAudio.volume = Math.max(0, startVol * (1 - step / steps));
    if (step >= steps) {
      clearInterval(fade);
      dreamAudio.pause();
      soundToggle?.classList.remove("playing");
      soundToggle?.classList.add("muted");
    }
  }, stepTime);
}

if (soundToggle) {
  soundToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!dreamAudio) return;
    SFX.click();
    if (dreamAudio.paused) {
      fadeAudioIn(1500);
    } else {
      fadeAudioOut(800);
    }
  });
}

// --- Reveal Mechanic ---

const revealOverlay = document.getElementById("reveal-overlay");
const revealBtn = document.getElementById("reveal-btn");
const headlineEl = document.getElementById("headline-text");
const sourceEl = document.getElementById("source-link");
const brandingEl = document.getElementById("branding-date");
const countdownEl = document.getElementById("dream-countdown");
const loadingEl = document.getElementById("loading");

let sceneMeta = null;
let isRevealed = false;

function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch { return false; }
}

revealBtn.addEventListener("click", () => {
  if (!sceneMeta || isRevealed) return;

  SFX.whoosh();
  headlineEl.textContent = sceneMeta.headline;
  sourceEl.href = isSafeUrl(sceneMeta.sourceUrl) ? sceneMeta.sourceUrl : "#";
  sourceEl.textContent = `Read on ${sceneMeta.source}`;
  sourceEl.style.display = "inline";
  revealBtn.style.display = "none";
  revealOverlay.classList.add("revealed");
  isRevealed = true;
  updateShareLinks(sceneMeta);
});

// --- Share ---

function updateShareLinks(meta) {
  const shareRow = document.getElementById("share-row");
  if (!shareRow) return;

  const dreamUrl = `${window.location.origin}/dream/${meta.date}`;
  const text = `Today, Dreamt: "${meta.headline}"`;
  const encoded = encodeURIComponent(text + "\n" + dreamUrl);

  const xLink = document.getElementById("share-x");
  if (xLink) xLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(dreamUrl)}`;

  const bskyLink = document.getElementById("share-bsky");
  if (bskyLink) bskyLink.href = `https://bsky.app/intent/compose?text=${encoded}`;

  const copyBtn = document.getElementById("copy-link-btn");
  if (copyBtn) {
    copyBtn.onclick = () => {
      SFX.click();
      navigator.clipboard.writeText(dreamUrl).then(() => {
        copyBtn.textContent = "Copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "Copy link";
          copyBtn.classList.remove("copied");
        }, 2000);
      });
    };
  }

  shareRow.style.display = "flex";
}

// --- Load Today's Dream ---

async function loadTodaysDream() {
  loadingEl.style.display = "flex";
  revealOverlay.style.display = "none";

  try {
    const res = await fetch("/api/scene/today");
    if (!res.ok) {
      const err = await res.json();
      loadingEl.querySelector("p").textContent = err.error || "The dream is still forming...";
      // Retry in 10 seconds
      setTimeout(loadTodaysDream, 10000);
      return;
    }

    sceneMeta = await res.json();
    if (brandingEl) brandingEl.textContent = formatBrandingDate(sceneMeta.date);
    startCountdown();

    // Load the sprite image
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const layerImages = sliceSpriteSheet(img);
      particleSystem = createParticles(sceneMeta.particleType || "fireflies", canvas.width, canvas.height);
      startAnimation(layerImages);

      // Initialize dream soundscape
      if (sceneMeta.audioUrl) {
        initDreamAudio(sceneMeta.audioUrl);
      }

      // Show the reveal overlay
      loadingEl.style.display = "none";
      revealOverlay.style.display = "flex";
      SFX.shimmer();
    };
    img.onerror = () => {
      loadingEl.querySelector("p").textContent = "Failed to load the dream image...";
    };
    img.src = sceneMeta.spriteUrl;
  } catch (err) {
    loadingEl.querySelector("p").textContent = "Cannot reach the dream server...";
    setTimeout(loadTodaysDream, 10000);
  }
}

function formatBrandingDate(dateStr) {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Countdown to next dream (midnight UK time)
let countdownInterval = null;

function startCountdown() {
  if (countdownInterval) clearInterval(countdownInterval);

  function update() {
    const now = new Date();
    // Next midnight in Europe/London
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const get = (type) => parts.find(p => p.type === type).value;
    const londonNow = new Date(`${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`);
    const londonMidnight = new Date(londonNow);
    londonMidnight.setDate(londonMidnight.getDate() + 1);
    londonMidnight.setHours(0, 0, 0, 0);

    const diffMs = londonMidnight - londonNow;
    const hours = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    const secs = Math.floor((diffMs % 60000) / 1000);

    const pad = (n) => String(n).padStart(2, "0");
    if (countdownEl) {
      countdownEl.textContent = `next dream in ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
    }
  }

  update();
  countdownInterval = setInterval(update, 1000);
}

// --- Archive Side Panel ---

const archivePanel = document.getElementById("archive-panel");
const archiveList = document.getElementById("archive-list");
const archiveToggle = document.getElementById("archive-toggle");
const closeArchiveBtn = document.getElementById("close-archive");

let archiveLoaded = false;

async function loadArchiveList() {
  if (archiveLoaded || !archiveList) return;
  archiveLoaded = true;

  try {
    const res = await fetch("/api/scenes");
    const dates = await res.json();

    // Dedupe by headline — if the same story was picked on multiple days,
    // only show the most recent one in the archive.
    const seenHeadlines = new Set();

    for (const date of dates) {
      const metaRes = await fetch(`/api/scene/${date}`);
      if (!metaRes.ok) continue;
      const meta = await metaRes.json();

      const key = (meta.headline || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 50);
      if (key && seenHeadlines.has(key)) continue;
      seenHeadlines.add(key);

      const item = document.createElement("a");
      item.className = "archive-item";
      item.href = `/dream/${date}`;

      const dateDiv = document.createElement("div");
      dateDiv.className = "archive-item-date";
      dateDiv.textContent = new Date(date + "T12:00:00").toLocaleDateString("en-GB", {
        weekday: "short", day: "numeric", month: "short", year: "numeric",
      });

      const headlineDiv = document.createElement("div");
      headlineDiv.className = "archive-item-headline";
      headlineDiv.textContent = meta.headline;

      item.appendChild(dateDiv);
      item.appendChild(headlineDiv);
      archiveList.appendChild(item);
    }
  } catch {
    archiveList.textContent = "Could not load archive.";
  }
}

function openArchivePanel() {
  if (!archivePanel) return;
  archivePanel.classList.add("open");
  if (archiveToggle) archiveToggle.classList.add("panel-open");
  SFX.slide(true);
  loadArchiveList();
}

function closeArchivePanel() {
  if (!archivePanel) return;
  archivePanel.classList.remove("open");
  if (archiveToggle) archiveToggle.classList.remove("panel-open");
  SFX.slide(false);
}

if (archiveToggle && archivePanel) {
  archiveToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (archivePanel.classList.contains("open")) {
      closeArchivePanel();
    } else {
      openArchivePanel();
    }
  });
}

if (closeArchiveBtn) {
  closeArchiveBtn.addEventListener("click", () => closeArchivePanel());
}

// Close panel when clicking outside
document.addEventListener("click", (e) => {
  if (archivePanel && archivePanel.classList.contains("open")) {
    if (!archivePanel.contains(e.target) && e.target !== archiveToggle && !archiveToggle.contains(e.target)) {
      closeArchivePanel();
    }
  }
});

// Start — only auto-load on the main page, not on /dream/:date permalinks
// (dream.html has its own inline script to load the specific date's scene)
if (!window.location.pathname.startsWith("/dream/")) {
  loadTodaysDream();
}
