/* ==========================================================================
   Hero — scroll-driven image sequence.

   120 WebP frames cropped out of the Veo render. Scrolling through .hero
   picks the frame; the canvas never animates on its own, so the motion is
   always exactly where the user left it.
   ========================================================================== */

/* Wrapped: these are classic scripts sharing one global scope, so a bare
   `const intro` here would collide with the one in intro.js and take the
   whole file down with a redeclaration error. */
(() => {

const FRAME_COUNT = 120;
const FRAME_PATH  = i => `assets/frames/f_${String(i + 1).padStart(3, '0')}.webp`;

const hero    = document.querySelector('.hero');
const canvas  = document.querySelector('.hero__canvas');
const ctx     = canvas.getContext('2d', { alpha: false });
const intro   = document.querySelector('.hero__intro');
const cue     = document.querySelector('.cue');
const loader  = document.querySelector('.loader');
const fill    = document.querySelector('.loader__fill');
const pct     = document.querySelector('.loader__pct');
const anns    = [...document.querySelectorAll('.ann')];
const dots    = [...document.querySelectorAll('.rail__dot')];

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const frames = [];
let loaded = 0;
let current = -1;
let ticking = false;

/* ---------- preload ------------------------------------------------------- */

function preload() {
  for (let i = 0; i < FRAME_COUNT; i++) {
    const img = new Image();
    img.decoding = 'async';
    img.src = FRAME_PATH(i);
    img.onload = img.onerror = () => {
      loaded++;
      const p = Math.round((loaded / FRAME_COUNT) * 100);
      fill.style.width = p + '%';
      pct.textContent = String(p).padStart(3, '0') + '%';

      // Reveal as soon as the opening frames are in — the rest keep streaming.
      if (loaded === 12 || loaded === FRAME_COUNT) reveal();
    };
    frames.push(img);
  }
}

let revealed = false;
function reveal() {
  if (revealed) return;
  revealed = true;
  loader.classList.add('is-done');
  draw(reduced ? FRAME_COUNT - 1 : 0);
  if (!reduced) update();
}

/* ---------- canvas -------------------------------------------------------- */

function size() {
  const dpr  = Math.min(devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width  = Math.round(rect.width  * dpr);
  canvas.height = Math.round(rect.height * dpr);
  current = -1;                       // force a repaint at the new size
  draw(reduced ? FRAME_COUNT - 1 : frameFromScroll());
}

function draw(i) {
  if (i === current) return;
  const img = frames[i];
  if (!img || !img.complete || !img.naturalWidth) return;
  current = i;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
}

/* ---------- scroll -------------------------------------------------------- */

function progress() {
  const rect     = hero.getBoundingClientRect();
  const distance = rect.height - innerHeight;
  if (distance <= 0) return 0;
  return Math.min(Math.max(-rect.top / distance, 0), 1);
}

const frameFromScroll = () => Math.round(progress() * (FRAME_COUNT - 1));

function update() {
  const p = progress();
  draw(Math.round(p * (FRAME_COUNT - 1)));

  // headline and scroll cue clear out once the cup starts opening
  const fade = Math.min(Math.max((p - 0.04) / 0.14, 0), 1);
  intro.style.opacity = String(1 - fade);
  cue.style.opacity   = String(1 - Math.min(p / 0.06, 1));

  // each annotation latches on at its own point and stays on
  anns.forEach(el => el.classList.toggle('is-on', p >= Number(el.dataset.at)));
  dots.forEach((d, i) => d.classList.toggle('is-on', p >= Number(dots[i].dataset.at)));

  ticking = false;
}

function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(update);
}

/* ---------- boot ---------------------------------------------------------- */

preload();
size();
addEventListener('resize', size, { passive: true });

if (reduced) {
  anns.forEach(el => el.classList.add('is-on'));
} else {
  addEventListener('scroll', onScroll, { passive: true });
}

})();
