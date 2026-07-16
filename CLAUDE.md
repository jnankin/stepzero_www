# Step Zero — marketing site

Marketing site for Step Zero, an AI lab for mental health ("Building the future
of Mental Health"). Dark theme, Quicksand font, fully static — no build step,
no dependencies, no framework. Deployed on GitHub Pages at https://www.mystepzero.com
(repo: jnankin/stepzero_www, served from `main` branch root; the `CNAME` file
configures the custom domain — do not delete it).

## Files

- `index.html` — the only page. Hero + pinned scroll journey, About (#about),
  Products (#products), CTA (#contact), footer. Nav/footer links to future
  pages (about.html, contact.html, …) currently point at on-page anchors.
- `styles.css` — all styling. CSS custom properties in `:root` define the
  palette (`--accent` teal, `--accent-warm` peach, `--bg` navy-black).
- `script.js` — one IIFE, vanilla JS. Nav/menu behavior, reveal-on-scroll,
  and the entire journey animation (see below).
- `logo.png` / `logoWithText.png` — brand assets (navy on white). The logo
  mark is ALSO recreated as inline SVG in index.html (dot + staircase paths)
  so it can be recolored for the dark theme; edit those paths, not the PNGs,
  when changing logo colors on the site.

## The journey animation (script.js)

A 780vh section (`.journey`) pins a 100svh viewport (`position: sticky`).
Scroll progress p ∈ [0,1] drives everything inside an SVG (viewBox 0 0 1600 900,
`xMidYMax slice`, ground at y=790):

- **World**: total distance `D = 12000` world units. Parallax layers `Z`
  (sky 0.05 / far 0.16 / mid 0.45 / near 1.0) translate by `-p·D·z`.
- **Scenes** (`R`): neon city 0–0.30, desert night 0.30–0.56, jungle
  0.56–0.80, dawn 0.80–1.0. Scenery is generated procedurally at load with a
  seeded PRNG (`rand()`) so it's stable across reloads.
- **Palette** (`PAL`): sky/ground/haze/star colors are anchor points
  interpolated by p. The dawn warm-up starts at the 0.82 anchor; the sun
  rises over p 0.70–0.88; the moon fades out over p 0.56–0.72.
- **Figure**: pictogram-style walker (floating head, slim capsule torso,
  uniform rounded limbs; three tones for depth — front limb midtone
  `FIG.arm` so arms read against the torso). Pose is computed per-frame in
  `poseFigure(phase, amt, baseY, hipX, up)`:
  - `phase` — leg cycle, follows distance at 1 cycle / 280 world units and is
    **rate-capped** (±0.07 rad/frame) so fast scrolling can't spin the legs.
    The user wants the walk SLOW; don't speed it up.
  - `amt` — walk intensity 0–1, eased from actual scroll velocity.
  - `up` — posture: slumped at the start, straightens over p 0.05–0.90.
  - `hipX` — figure starts at the right edge of the *visible* slice
    (aspect-ratio-aware, `figStartX`) and eases to center by p = 0.12.
- **Staircase finale** (`STAIR`): 6 broad steps (echoing the logo) starting at
  near-layer x 11880 with a plateau running off-frame; `riseAt()` lifts the
  figure's ground height as it climbs into the sunrise.
- **Hero overlay** (`#heroOverlay`): lives inside the pinned viewport; fades
  out over the first 5% of scroll. Its readability scrim is a
  `.hero-overlay::before` radial gradient. City street lamps intentionally
  start one screenful in (`xs + 1750`) so their glow isn't behind the hero
  text on load.
- Scroll progress is smoothed (`lerp(p, targetP, 0.085)`); ambience (star
  twinkle, neon flicker, fireflies) is time-based. All motion respects
  `prefers-reduced-motion`. The rAF loop only runs while the journey section
  is on screen (IntersectionObserver).

## Conventions & constraints

- Must stay deployable as plain static files on GitHub Pages: no build
  tools, no npm, no external JS libraries. Google Fonts is the only external
  resource.
- Quicksand is the chosen font (a Quattrocento Sans experiment was reverted).
- Placeholder copy: the stats in #about are illustrative (footnoted as such);
  contact email is hello@mystepzero.com.
- Verify JS changes with `node --check script.js`.
