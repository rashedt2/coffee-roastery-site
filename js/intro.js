/* ==========================================================================
   Intro — assemble the logo out of its own SVG paths.

   The mark is 65 paths in five contiguous runs. Grouping them by run (rather
   than per letter) matters: DIMITRI'S is drawn as three stacked passes —
   shadow, white outline, black fill — and the apostrophe overlaps the S, so
   re-ordering the paths would break how the letters sit on each other.
   ========================================================================== */

/* Wrapped for the same reason as hero.js — one shared global scope. */
(() => {

const SVG_NS  = 'http://www.w3.org/2000/svg';
const LOGO    = '/assets/brand/dimitris-logo.svg';
const SEEN    = 'dimitris:intro-seen';
const HOLD    = 1600;     // ms before the overlay starts clearing
const SAFETY  = 6000;     // never trap the visitor behind the overlay

// path index ranges, in paint order
const RUNS = [
  { layer: 'badge',    from: 0,  to: 28 },
  { layer: 'swash-r',  from: 29, to: 29 },
  { layer: 'swash-l',  from: 30, to: 30 },
  { letters: true,     from: 31, to: 36 },   // C O F F E E, staggered
  { layer: 'wordmark', from: 37, to: 63 },
  { layer: 'star',     from: 64, to: 64 },
];

const intro = document.querySelector('.intro');

function finish() {
  if (!intro) return;
  intro.classList.add('is-done');
  document.body.classList.remove('is-intro');
  setTimeout(() => intro.remove(), 700);
}

function build(svgText) {
  const holder = intro.querySelector('.intro__logo');
  holder.innerHTML = svgText;

  const svg = holder.querySelector('svg');
  if (!svg) throw new Error('no svg');
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');

  const paths = [...svg.querySelectorAll('path')];
  if (paths.length < 65) throw new Error('unexpected logo structure');

  for (const run of RUNS) {
    const group = document.createElementNS(SVG_NS, 'g');
    if (run.layer) group.dataset.layer = run.layer;
    paths[run.from].before(group);          // keeps the run where it was

    for (let i = run.from; i <= run.to; i++) {
      if (run.letters) {
        const letter = document.createElementNS(SVG_NS, 'g');
        letter.dataset.letter = '';
        letter.style.setProperty('--delay', 480 + (i - run.from) * 45 + 'ms');
        letter.appendChild(paths[i]);
        group.appendChild(letter);
      } else {
        group.appendChild(paths[i]);
      }
    }
  }
}

function play() {
  // one frame so the starting transforms are committed before animating
  requestAnimationFrame(() => {
    intro.classList.add('is-playing');
    if (MODE !== 'hold') setTimeout(finish, HOLD);
  });
}

/* ?intro=1 replays it on a repeat visit, ?intro=hold leaves it on screen —
   both only for previewing the animation. */
const MODE = new URLSearchParams(location.search).get('intro');

(function start() {
  if (!intro) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!MODE && (reduced || sessionStorage.getItem(SEEN))) { finish(); return; }

  if (MODE !== 'hold') setTimeout(finish, SAFETY);   // hard floor, whatever happens
  intro.addEventListener('click', finish);           // let people skip it

  fetch(LOGO)
    .then(r => r.ok ? r.text() : Promise.reject(r.status))
    .then(txt => { build(txt); play(); })
    .catch(() => finish())                          // never block on the logo
    .finally(() => { try { sessionStorage.setItem(SEEN, '1'); } catch {} });
})();

})();
