# Coffee Roastery Site

A product site for a specialty coffee roaster in Amman. The hero is a
scroll-scrubbed 120-frame sequence: as you scroll, a latte comes apart into its
layers, with annotations latching on at the point each layer appears.

**No framework, no build step, no dependencies.** Plain HTML, CSS and three
vanilla JavaScript files. ~1,300 lines total.

---

## Why no framework

The site is one page of mostly static content with two pieces of real
interaction: a canvas scrubber and a carousel. React would have added a
toolchain and a hydration cost to a page whose entire job is to load fast and
paint a product. The interesting engineering here is in the scroll handling and
the asset pipeline, and neither gets easier with a framework.

The trade-off it does cost: the three JS files are classic scripts sharing one
global scope, so each is wrapped in an IIFE to avoid collisions. That's noted
in the source where it bites.

---

## The hero

`js/hero.js` drives a `<canvas>` from scroll position:

- **120 WebP frames**, ~17 KB each, preloaded in parallel with a live progress
  readout.
- **Reveals at 12 frames**, not 120 — the opening frames are enough to paint,
  and the rest keep streaming while the visitor reads the headline.
- **The canvas never animates on its own.** The frame is a pure function of
  scroll position, so the motion is always exactly where the user left it —
  scroll up and it runs backwards, precisely.
- **`requestAnimationFrame` gate** on the scroll listener, `{ passive: true }`,
  and a repaint guard that no-ops when the frame index hasn't changed.
- **DPR-aware sizing** capped at 2× — beyond that you pay for pixels nobody
  can see.
- **Reduced motion** pins the last frame and turns every annotation on at once.
  No listener is attached at all.

The first frame doubles as the `<link rel="preload">` poster, so the hero is
never an empty box.

---

## Structure

```
index.html          the page
coffee.html         product detail
css/
  tokens.css        design tokens — colour, type scale, spacing
  main.css          layout and components
  intro.css         cover animation
  carousel.css      product carousel
js/
  intro.js          cover: the mark assembles, click to skip
  hero.js           scroll-driven frame sequence
  carousel.js       product carousel
assets/
  brand/  frames/  img/  products/  video/
dev-server.py       static server for local development
```

---

## Running it

Any static server works. There's a small one included:

```bash
python dev-server.py
```

Then open `http://localhost:8000`.

---

## Notes

- Brand assets and product photography in `assets/` belong to the client and
  are included here only to show the work in context.
- Fonts load from Google Fonts with `preconnect`; everything else is local.

## License

MIT for the code — see [LICENSE](LICENSE). Brand assets are excluded.
