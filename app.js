/**
 * Starfield Countdown Gate + Full-Screen 4-Slide Scroll Binary Story
 * Slide 1: picture-binary.png (Right) + Caption (Left Top)
 * Slide 2: pic2.jpeg in binary (Left)  + Caption (Right Top)
 * Slide 3: pic3.jpeg in binary (Right) + Caption (Left Top)
 * Slide 4: pic4.jpeg in binary (Left)  + Caption (Right Top)
 */

const UNLOCK_TARGET_MS = new Date('2026-12-22T23:00:00+05:30').getTime();

// Reference pitch from picture-binary.png (738x690 -> 8px col, 14px row)
const REF_W = 738;
const REF_H = 690;
const PITCH_X_RATIO = 8 / REF_W;
const PITCH_Y_RATIO = 14 / REF_H;
const BINARY_COLS = 92;

const els = {
  lockGate: document.getElementById('lock-gate'),
  starCanvas: document.getElementById('star-canvas'),
  cdDays: document.getElementById('cd-days'),
  cdHours: document.getElementById('cd-hours'),
  cdMinutes: document.getElementById('cd-minutes'),
  cdSeconds: document.getElementById('cd-seconds'),
  gateSub: document.getElementById('gate-sub'),
  gateMadMsg: document.getElementById('gate-mad-msg'),
  gateActions: document.getElementById('gate-actions'),
  gateClearedActions: document.getElementById('gate-cleared-actions'),
  btnFinishedEarly: document.getElementById('btn-finished-early'),
  btnStillMad: document.getElementById('btn-still-mad'),
  btnOpenReveal: document.getElementById('btn-open-reveal'),

  scroller: document.getElementById('slides-scroller'),
  slides: Array.from(document.querySelectorAll('.slide')),
  scrollCue: document.getElementById('scroll-cue'),
  fileNotice: document.getElementById('file-notice'),
};

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const state = {
  unlocked: false,
  reducedMotion: motionQuery.matches,
  activeSlideIndex: 0,
  pointerX: -9999,
  pointerY: -9999,
  pointerActive: false,
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function seeded(i, salt) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function enhancePixel(rawR, rawG, rawB, focus) {
  // Gamma lift so deep colors (like purple saree) glow vividly, plus saturation boost
  const gR = Math.pow(rawR / 255, 0.84) * 255;
  const gG = Math.pow(rawG / 255, 0.84) * 255;
  const gB = Math.pow(rawB / 255, 0.84) * 255;

  const avg = (gR + gG + gB) / 3;
  const sat = 1.42;
  const sR = avg + (gR - avg) * sat;
  const sG = avg + (gG - avg) * sat;
  const sB = avg + (gB - avg) * sat;

  const cr = clamp(Math.round(((sR - 128) * 1.18 + 128) * focus), 22, 250);
  const cg = clamp(Math.round(((sG - 128) * 1.18 + 128) * focus), 24, 250);
  const cb = clamp(Math.round(((sB - 128) * 1.18 + 128) * focus), 30, 252);
  return [cr, cg, cb];
}

/* ==========================================================================
   Starfield Countdown Gate
   ========================================================================== */

let starRaf = 0;
let countdownTimer = 0;

function initStarfield() {
  const ctx = els.starCanvas.getContext('2d');
  let stars = [];

  const setup = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    els.starCanvas.width = Math.round(w * dpr);
    els.starCanvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(340, Math.round((w * h) / 4200));
    stars = Array.from({ length: count }, (_, i) => ({
      x: seeded(i, 11) * w,
      y: seeded(i, 12) * h,
      r: 0.4 + seeded(i, 13) * 1.25,
      baseAlpha: 0.15 + seeded(i, 14) * 0.65,
      speed: 0.4 + seeded(i, 15) * 1.6,
      phase: seeded(i, 16) * Math.PI * 2,
      driftY: -(0.04 + seeded(i, 17) * 0.12),
    }));
  };

  setup();
  window.addEventListener('resize', () => {
    if (!state.unlocked) setup();
  });

  const draw = (now) => {
    if (state.unlocked) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    const t = now * 0.001;
    for (const s of stars) {
      if (!state.reducedMotion) {
        s.y += s.driftY;
        if (s.y < -2) s.y = h + 2;
      }
      const twinkle = state.reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);
      ctx.fillStyle = `rgba(225, 236, 255, ${(s.baseAlpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!state.reducedMotion) {
      starRaf = requestAnimationFrame(draw);
    }
  };

  starRaf = requestAnimationFrame(draw);
}

function updateCountdown() {
  const remaining = UNLOCK_TARGET_MS - Date.now();
  if (remaining <= 0) {
    els.cdDays.textContent = '00';
    els.cdHours.textContent = '00';
    els.cdMinutes.textContent = '00';
    els.cdSeconds.textContent = '00';
    els.gateSub.textContent = 'Exam protocol cleared. Access granted.';
    els.gateActions.hidden = true;
    els.gateClearedActions.hidden = false;
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = 0;
    }
    return;
  }

  const totalSec = Math.floor(remaining / 1000);
  els.cdDays.textContent = String(Math.floor(totalSec / 86400)).padStart(2, '0');
  els.cdHours.textContent = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, '0');
  els.cdMinutes.textContent = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  els.cdSeconds.textContent = String(totalSec % 60).padStart(2, '0');
}

function unlockExperience() {
  if (state.unlocked) return;
  state.unlocked = true;

  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = 0;
  }
  if (starRaf) {
    cancelAnimationFrame(starRaf);
    starRaf = 0;
  }

  els.scroller.removeAttribute('inert');
  els.lockGate.classList.add('is-fading');

  window.setTimeout(() => {
    els.lockGate.hidden = true;
  }, state.reducedMotion ? 50 : 720);

  startSlides();
}

function initGate() {
  initStarfield();
  updateCountdown();
  if (UNLOCK_TARGET_MS - Date.now() > 0) {
    countdownTimer = window.setInterval(updateCountdown, 1000);
  }

  els.btnFinishedEarly.addEventListener('click', unlockExperience);
  els.btnOpenReveal.addEventListener('click', unlockExperience);

  els.btnStillMad.addEventListener('click', () => {
    els.btnFinishedEarly.disabled = true;
    els.btnStillMad.disabled = true;
    els.gateMadMsg.hidden = false;
    window.setTimeout(unlockExperience, state.reducedMotion ? 300 : 1200);
  });
}

/* ==========================================================================
   Slide Controllers
   - Slide 1: picture-binary.png (Right) + seamless bg-matrix-canvas
   - Slides 2..4: single unified pixel-aligned binary canvas per slide (zero seam!)
   ========================================================================== */

const slideControllers = [];

function samplePortraitGrid(img) {
  const aspect = img.naturalWidth / img.naturalHeight;
  const cols = BINARY_COLS;
  const rows = Math.round((cols / aspect) * (8 / 14));

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const sctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(img, 0, 0, cols, rows);

  const { data } = sctx.getImageData(0, 0, cols, rows);
  const pixels = new Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) * 4;
      const nx = (c + 0.5) / cols - 0.5;
      const ny = (r + 0.5) / rows - 0.5;
      const radial = Math.sqrt(nx * nx * 1.45 + ny * ny * 1.15);
      // Soft subject vignette so outdoor walls recede gently into the continuous binary field
      const focus = clamp(1.12 - Math.pow(clamp(radial - 0.18, 0, 1), 1.45) * 0.65, 0.28, 1.08);
      const [cr, cg, cb] = enhancePixel(data[idx], data[idx + 1], data[idx + 2], focus);
      const lum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
      pixels[r * cols + c] = {
        r: cr,
        g: cg,
        b: cb,
        bit: lum > 118 ? '0' : '1',
      };
    }
  }

  return { cols, rows, aspect, pixels };
}

function extractImageEdgeColors(img, side) {
  try {
    const rows = 49;
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = rows;
    const cctx = c.getContext('2d', { willReadFrequently: true });
    cctx.drawImage(img, 0, 0, 16, rows);
    const { data } = cctx.getImageData(0, 0, 16, rows);
    const col = side === 'right' ? 3 : 12;
    const palette = [];
    for (let r = 0; r < rows; r++) {
      const idx = (r * 16 + col) * 4;
      palette.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
    return palette;
  } catch {
    return null;
  }
}

function buildSlideController(slideEl, index) {
  const bgCanvas = slideEl.querySelector('.bg-matrix-canvas');
  const mediaEl = slideEl.querySelector('.binary-media');
  const slotEl = slideEl.querySelector('.portrait-slot');
  const side = slideEl.dataset.side;
  const src = slideEl.dataset.src;
  const isFinale = slideEl.dataset.finale === 'true';

  const ctrl = {
    index,
    slideEl,
    bgCanvas,
    mediaEl,
    side,
    edgePalette: null,
    sampled: null,
    grid: null,
  };

  if (src && slotEl) {
    // Slides 2, 3, 4: render everything into bgCanvas as one unified seamless binary grid!
    slotEl.hidden = true;
  }

  const rebuild = () => {
    const w = slideEl.clientWidth || window.innerWidth;
    const h = slideEl.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    bgCanvas.width = Math.round(w * dpr);
    bgCanvas.height = Math.round(h * dpr);
    const ctx = bgCanvas.getContext('2d', { alpha: false });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Slide 5 finale: full-screen binary matrix with subtle warm sunflower-gold center glow
    if (isFinale) {
      const cellH = Math.max(13, Math.round(h / 49));
      const cellW = cellH * (8 / 14);
      const cols = Math.ceil(w / cellW) + 1;
      const rows = Math.ceil(h / cellH) + 1;
      const cells = [];

      for (let r = 0; r < rows; r++) {
        const y = (r + 0.5) * cellH;
        const ny = y / h - 0.5;
        for (let c = 0; c < cols; c++) {
          const x = (c + 0.5) * cellW;
          const nx = x / w - 0.5;
          const hashIdx = (r + 701) * 409 + c;
          const dist = Math.hypot(nx * 1.4, ny);
          const warm = Math.pow(Math.max(0, 1 - dist * 1.5), 2) * 0.45;
          const baseLum = 24 + seeded(hashIdx, 2) * 14;
          cells.push({
            x,
            y,
            bit: seeded(hashIdx, 1) > 0.36 ? '1' : '0',
            r: Math.round(baseLum * 0.9 * (1 - warm) + 235 * warm),
            g: Math.round(baseLum * 0.95 * (1 - warm) + 185 * warm),
            b: Math.round(baseLum * 1.1 * (1 - warm) + 60 * warm),
            phase: seeded(hashIdx, 3) * Math.PI * 2,
            speed: 0.6 + seeded(hashIdx, 4) * 1.2,
            isPortrait: false,
          });
        }
      }

      ctrl.grid = { w, h, cellH, cells, ctx };
      drawSlideMatrix(ctrl, performance.now());
      return;
    }

    // Unified grid for Slides 2, 3, 4
    if (src) {
      const isMobile = w <= 760;
      const pAspect = ctrl.sampled ? ctrl.sampled.aspect : 0.94;
      const pCols = BINARY_COLS;
      const pRows = ctrl.sampled ? ctrl.sampled.rows : 52;

      let portraitW;
      let portraitH;
      let originX;
      let originY;

      if (isMobile) {
        portraitW = w;
        portraitH = Math.min(h * 0.74, portraitW / pAspect);
        portraitW = portraitH * pAspect;
        originX = (w - portraitW) * 0.5;
        originY = h - portraitH;
      } else {
        portraitH = h;
        portraitW = Math.min(w * 0.62, portraitH * pAspect);
        portraitH = portraitW / pAspect;
        originY = (h - portraitH) * 0.5;
        originX = side === 'right' ? w - portraitW : 0;
      }

      const cellW = portraitW / pCols;
      const cellH = portraitH / pRows;
      const startCol = Math.floor(-originX / cellW);
      const startRow = Math.floor(-originY / cellH);
      const totalCols = Math.ceil(w / cellW) + 2;
      const totalRows = Math.ceil(h / cellH) + 2;

      const cells = [];
      for (let r = 0; r < totalRows; r++) {
        const gr = startRow + r;
        const y = originY + (gr + 0.5) * cellH;
        const inRow = gr >= 0 && gr < pRows;

        for (let c = 0; c < totalCols; c++) {
          const gc = startCol + c;
          const x = originX + (gc + 0.5) * cellW;
          const inCol = gc >= 0 && gc < pCols;
          const hashIdx = (gr + index * 131) * 409 + gc;

          if (ctrl.sampled && inRow && inCol) {
            const px = ctrl.sampled.pixels[gr * pCols + gc];
            // Soft feather blend on inner boundary into background matrix
            let edgeBlend = 1;
            if (isMobile) {
              edgeBlend = clamp(gr / 8, 0, 1);
            } else if (side === 'right') {
              edgeBlend = clamp(gc / 12, 0, 1);
            } else {
              edgeBlend = clamp((pCols - 1 - gc) / 12, 0, 1);
            }

            const baseLum = 24 + seeded(hashIdx, 2) * 12;
            const cr = Math.round(baseLum * 0.85 * (1 - edgeBlend) + px.r * edgeBlend);
            const cg = Math.round(baseLum * 0.95 * (1 - edgeBlend) + px.g * edgeBlend);
            const cb = Math.round(baseLum * 1.15 * (1 - edgeBlend) + px.b * edgeBlend);

            cells.push({
              x,
              y,
              bit: edgeBlend > 0.35 ? px.bit : (seeded(hashIdx, 1) > 0.36 ? '1' : '0'),
              r: cr,
              g: cg,
              b: cb,
              phase: seeded(hashIdx, 3) * Math.PI * 2,
              speed: 0.6 + seeded(hashIdx, 4) * 1.2,
              isPortrait: true,
            });
          } else {
            const baseLum = 24 + seeded(hashIdx, 2) * 12;
            cells.push({
              x,
              y,
              bit: seeded(hashIdx, 1) > 0.36 ? '1' : '0',
              r: Math.round(baseLum * 0.85),
              g: Math.round(baseLum * 0.95),
              b: Math.round(baseLum * 1.15),
              phase: seeded(hashIdx, 3) * Math.PI * 2,
              speed: 0.6 + seeded(hashIdx, 4) * 1.2,
              isPortrait: false,
            });
          }
        }
      }

      ctrl.grid = { w, h, cellH, cells, ctx };
      drawSlideMatrix(ctrl, performance.now());
      return;
    }

    // Slide 1: picture-binary.png on right + grid-matched bg-matrix-canvas
    const mediaRect = mediaEl.getBoundingClientRect();
    const slideRect = slideEl.getBoundingClientRect();
    const renderedH = mediaRect.height || h;
    const renderedW = mediaRect.width || renderedH * (REF_W / REF_H);

    const cellW = Math.max(6.5, renderedW * PITCH_X_RATIO);
    const cellH = Math.max(11, renderedH * PITCH_Y_RATIO);
    const cols = Math.ceil(w / cellW) + 2;
    const rows = Math.ceil(h / cellH) + 2;

    const originX = mediaRect.left - slideRect.left;
    const originY = mediaRect.top - slideRect.top;
    const startCol = Math.floor(-originX / cellW);
    const startRow = Math.floor(-originY / cellH);

    const cells = [];
    for (let r = 0; r < rows; r++) {
      const gr = startRow + r;
      const y = originY + (gr + 0.5) * cellH;
      const rowNorm = clamp(y / h, 0, 1);
      const pal = ctrl.edgePalette
        ? ctrl.edgePalette[Math.min(ctrl.edgePalette.length - 1, Math.floor(rowNorm * ctrl.edgePalette.length))]
        : [36, 46, 62];

      for (let c = 0; c < cols; c++) {
        const gc = startCol + c;
        const x = originX + (gc + 0.5) * cellW;
        const hashIdx = gr * 409 + gc;
        const bit = seeded(hashIdx, 1) > 0.36 ? '1' : '0';

        const distRatio = Math.max(0, (originX - x) / Math.max(1, originX));
        const bleed = Math.pow(1 - Math.min(1, distRatio), 1.8) * 0.45;
        const baseLum = 26 + seeded(hashIdx, 2) * 14;
        const cr = Math.round(baseLum * 0.85 * (1 - bleed) + pal[0] * bleed);
        const cg = Math.round(baseLum * 0.95 * (1 - bleed) + pal[1] * bleed);
        const cb = Math.round(baseLum * 1.15 * (1 - bleed) + pal[2] * bleed);

        cells.push({
          x,
          y,
          bit,
          r: cr,
          g: cg,
          b: cb,
          phase: seeded(hashIdx, 3) * Math.PI * 2,
          speed: 0.6 + seeded(hashIdx, 4) * 1.2,
          isPortrait: false,
        });
      }
    }

    ctrl.grid = { w, h, cellH, cells, ctx };
    drawSlideMatrix(ctrl, performance.now());
  };

  if (src) {
    const img = new Image();
    img.onload = () => {
      try {
        ctrl.sampled = samplePortraitGrid(img);
        rebuild();
      } catch (err) {
        if (err && err.name === 'SecurityError') {
          els.fileNotice.hidden = false;
        }
        console.error(`Failed processing ${src}:`, err);
      }
    };
    img.src = src;
  } else if (mediaEl) {
    if (mediaEl.complete && mediaEl.naturalWidth > 0) {
      ctrl.edgePalette = extractImageEdgeColors(mediaEl, side);
      rebuild();
    } else {
      mediaEl.addEventListener('load', () => {
        ctrl.edgePalette = extractImageEdgeColors(mediaEl, side);
        rebuild();
      });
    }
  }

  ctrl.rebuild = rebuild;
  return ctrl;
}

function drawSlideMatrix(ctrl, now) {
  if (!ctrl.grid) return;
  const { w, h, cellH, cells, ctx } = ctrl.grid;
  ctx.fillStyle = '#0e1218';
  ctx.fillRect(0, 0, w, h);

  ctx.font = `600 ${Math.round(cellH * 0.84)}px 'JetBrains Mono', monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const t = now * 0.001;
  const px = state.pointerX;
  const py = state.pointerY;
  const glowRadius = 150;

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    let boost = 0;
    if (!state.reducedMotion) {
      boost = (0.5 + 0.5 * Math.sin(t * cell.speed + cell.phase)) * (cell.isPortrait ? 6 : 10);
      if (state.pointerActive) {
        const dx = cell.x - px;
        const dy = cell.y - py;
        const dSq = dx * dx + dy * dy;
        if (dSq < glowRadius * glowRadius) {
          const falloff = 1 - Math.sqrt(dSq) / glowRadius;
          boost += falloff * falloff * (cell.isPortrait ? 55 : 105);
        }
      }
    }

    const r = Math.min(255, Math.round(cell.r + boost * 0.72));
    const g = Math.min(255, Math.round(cell.g + boost * 0.85));
    const b = Math.min(255, Math.round(cell.b + boost));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillText(cell.bit, cell.x, cell.y);
  }
}

function startSlides() {
  for (let i = 0; i < els.slides.length; i++) {
    const ctrl = buildSlideController(els.slides[i], i);
    slideControllers.push(ctrl);
    ctrl.rebuild();
  }

  window.addEventListener('resize', () => {
    for (const ctrl of slideControllers) ctrl.rebuild();
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const idx = Number(entry.target.dataset.slide);
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          entry.target.classList.add('is-visible');
          state.activeSlideIndex = idx;
          if (idx > 0 && els.scrollCue) {
            els.scrollCue.classList.add('is-hidden');
          }
        }
      }
    },
    { root: els.scroller, threshold: [0.45] }
  );

  for (const slide of els.slides) {
    observer.observe(slide);
  }

  els.scroller.addEventListener('pointermove', (e) => {
    state.pointerX = e.clientX;
    state.pointerY = e.clientY;
    state.pointerActive = true;
  });

  els.scroller.addEventListener('pointerleave', () => {
    state.pointerActive = false;
  });

  window.addEventListener('keydown', (e) => {
    if (!state.unlocked) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      const next = Math.min(els.slides.length - 1, state.activeSlideIndex + 1);
      els.slides[next].scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth' });
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      const prev = Math.max(0, state.activeSlideIndex - 1);
      els.slides[prev].scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth' });
    }
  });

  const animateActive = (now) => {
    if (!state.unlocked) return;
    const active = slideControllers[state.activeSlideIndex];
    if (active) {
      drawSlideMatrix(active, now);
    }
    if (!state.reducedMotion) {
      requestAnimationFrame(animateActive);
    }
  };

  requestAnimationFrame(animateActive);
}

function boot() {
  initGate();
  motionQuery.addEventListener('change', (e) => {
    state.reducedMotion = e.matches;
  });
}

boot();
