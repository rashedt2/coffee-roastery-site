/* ==========================================================================
   Magnetic carousel — thin bars that magnify toward the cursor, macOS-dock
   style. Click a bar to open it large; the rest blur back.

   Ported from the Framer/Originkit React component to plain DOM:
     · magnify factor = smoothstep(1 - distance / influence)
     · distances are measured against the COLLAPSED slot centres, so the peak
       tracks the cursor instead of chasing its own growth
     · a lerp loop eases current -> target each frame (hover has no CSS
       transition); open/close is a normal CSS transition
   ========================================================================== */

const LERP = 0.2;          // how fast the magnify catches up, per frame
const MOBILE_MAX = 760;    // below this the dock becomes a scroll strip

class MagneticCarousel {
  constructor(root) {
    this.root = root;
    this.bars = [...root.querySelectorAll('.bar')];
    this.backdrop = root.querySelector('.bars__backdrop');
    this.n = this.bars.length;

    const d = root.dataset;
    this.base = {
      collapsedW: +d.collapsedWidth  || 92,
      hoverW:     +d.hoverWidth      || 190,
      collapsedH: +d.collapsedHeight || 380,
      hoverH:     +d.hoverHeight     || 440,
      openSize:   +d.openSize        || 560,
      gap:        +d.gap             || 14,
      influence:  +d.influence       || 210,
    };

    this.cur = new Array(this.n).fill(0);
    this.target = new Array(this.n).fill(0);
    this.raf = 0;
    this.open = null;
    this.mobile = false;

    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.measure();
    this.bind();
    this.paint();
  }

  /* --- fit the dock to the container so an open bar never overflows ------- */
  measure() {
    const avail = this.root.clientWidth;
    this.mobile = avail < MOBILE_MAX;
    this.root.classList.toggle('is-strip', this.mobile);

    const b = this.base;
    if (this.mobile) {
      this.m = { ...b, collapsedW: 150, hoverW: 150, collapsedH: 300, hoverH: 300 };
      return;
    }

    // room left for the open bar once the others sit collapsed beside it
    const others = (this.n - 1) * (b.collapsedW + b.gap);
    const openSize = Math.min(b.openSize, avail - others, this.root.clientHeight || b.openSize);

    // if that squeezed too far, shrink the collapsed bars instead
    if (openSize < b.openSize * 0.75) {
      const shrink = Math.max(0.55, (avail - b.openSize) / others);
      this.m = { ...b, collapsedW: Math.round(b.collapsedW * shrink), openSize: b.openSize };
    } else {
      this.m = { ...b, openSize: Math.round(openSize) };
    }
  }

  bind() {
    this.root.addEventListener('mousemove', e => {
      if (this.open !== null || this.mobile || this.reduced) return;
      this.aim(e.clientX);
    });

    this.root.addEventListener('mouseleave', () => {
      if (this.open !== null) return;
      this.target.fill(0);
      this.loop();
    });

    this.bars.forEach((bar, i) => {
      bar.addEventListener('click', e => {
        e.stopPropagation();
        this.open === i ? this.close() : this.openAt(i);
      });
      // keyboard users get the same magnify as the cursor
      bar.addEventListener('focus', () => {
        if (this.open !== null || this.mobile || this.reduced) return;
        const r = bar.getBoundingClientRect();
        this.aim(r.left + r.width / 2);
      });
    });

    this.backdrop.addEventListener('click', () => this.close());
    addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });
    addEventListener('resize', () => { this.measure(); this.paint(); }, { passive: true });
  }

  /* --- magnify ----------------------------------------------------------- */
  aim(clientX) {
    const rect = this.root.getBoundingClientRect();
    const cx = clientX - rect.left;
    const { collapsedW, gap, influence } = this.m;

    // slot centres from the collapsed layout — stable, so no feedback jitter
    const totalBase = this.n * collapsedW + (this.n - 1) * gap;
    const startX = (rect.width - totalBase) / 2;

    for (let i = 0; i < this.n; i++) {
      const centre = startX + i * (collapsedW + gap) + collapsedW / 2;
      const f = Math.max(0, 1 - Math.abs(cx - centre) / influence);
      this.target[i] = f * f * (3 - 2 * f);   // smoothstep falloff
    }
    this.loop();
  }

  loop() {
    if (this.raf) return;
    const step = () => {
      let moving = false;
      for (let i = 0; i < this.n; i++) {
        const d = this.target[i] - this.cur[i];
        if (Math.abs(d) > 0.001) { this.cur[i] += d * LERP; moving = true; }
        else this.cur[i] = this.target[i];
      }
      this.paint();
      this.raf = moving ? requestAnimationFrame(step) : 0;
    };
    this.raf = requestAnimationFrame(step);
  }

  /* --- open / close ------------------------------------------------------ */
  openAt(i) {
    this.open = i;
    this.target.fill(0);
    this.cur.fill(0);
    this.root.classList.add('is-open');
    this.bars.forEach((b, j) => {
      b.classList.toggle('is-active', j === i);
      b.setAttribute('aria-expanded', String(j === i));
    });
    this.paint();
    this.bars[i].focus({ preventScroll: true });
  }

  close() {
    if (this.open === null) return;
    this.open = null;
    this.target.fill(0);
    this.cur.fill(0);
    this.root.classList.remove('is-open');
    this.bars.forEach(b => {
      b.classList.remove('is-active');
      b.setAttribute('aria-expanded', 'false');
    });
    this.paint();
  }

  /* --- write sizes ------------------------------------------------------- */
  paint() {
    const { collapsedW, hoverW, collapsedH, hoverH, openSize, gap } = this.m;
    this.root.style.gap = gap + 'px';

    this.bars.forEach((bar, i) => {
      let w, h;
      if (this.mobile) {
        w = collapsedW; h = collapsedH;
      } else if (this.open !== null) {
        const active = i === this.open;
        w = active ? openSize : collapsedW;
        h = active ? openSize : collapsedH;
      } else {
        const f = this.cur[i];
        w = collapsedW + (hoverW - collapsedW) * f;
        h = collapsedH + (hoverH - collapsedH) * f;
      }
      bar.style.width  = Math.round(w) + 'px';
      bar.style.height = Math.round(h) + 'px';
    });
  }
}

document.querySelectorAll('.bars').forEach(el => new MagneticCarousel(el));
