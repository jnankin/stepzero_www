/* ============================================================
   STEP ZERO — scroll-driven journey + site interactions
   Vanilla JS, no dependencies. GitHub Pages friendly.
   ============================================================ */

(() => {
  "use strict";

  /* ---------------- utilities ---------------- */

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // deterministic pseudo-random (stable scenery between reloads)
  let _seed = 987654321;
  const rand = () => {
    _seed = (_seed * 1103515245 + 12345) & 0x7fffffff;
    return _seed / 0x7fffffff;
  };
  const randIn = (a, b) => a + rand() * (b - a);

  const hexToRgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const mixHex = (h1, h2, t) => {
    const a = hexToRgb(h1), b = hexToRgb(h2);
    return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
  };

  const SVGNS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent = null) => {
    const node = document.createElementNS(SVGNS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- nav / menu ---------------- */

  const nav = document.getElementById("nav");
  const burger = document.getElementById("burger");
  const mobileMenu = document.getElementById("mobileMenu");

  const onNavScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onNavScroll, { passive: true });
  onNavScroll();

  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.setAttribute("aria-hidden", String(!open));
  };
  burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  mobileMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------------- reveal on scroll ---------------- */

  const revealObserver = new IntersectionObserver(
    (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); revealObserver.unobserve(en.target); } }),
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((n) => revealObserver.observe(n));

  /* ---------------- card cursor glow ---------------- */

  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* ---------------- footer year ---------------- */

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ============================================================
     THE JOURNEY
     A pinned SVG world. Scroll progress p ∈ [0,1] moves the
     world past a walking figure through four scenes:
     neon city → desert night → jungle → dawn horizon.
     ============================================================ */

  const svg = document.getElementById("scene");
  const journey = document.getElementById("journey");
  if (!svg || !journey) return;

  const W = 1600, H = 900, GROUND = 790;
  const D = 12000;                       // total world distance
  const FIG_X = 800;                     // figure screen x (viewBox units)

  // staircase finale (near-layer coords) — the figure climbs into the dawn,
  // echoing the logo mark: a few broad steps rather than a long flight
  const STAIR = { start: 11880, w: 210, h: 60, n: 6 };
  const riseAt = (nearX) => clamp((nearX - STAIR.start) / STAIR.w, 0, STAIR.n) * STAIR.h;

  // parallax factors per layer
  const Z = { sky: 0.05, far: 0.16, mid: 0.45, near: 1.0 };

  // scene progress ranges
  const R = {
    city:   [0.00, 0.30],
    desert: [0.30, 0.56],
    jungle: [0.56, 0.80],
    dawn:   [0.80, 1.00],
  };

  // palette anchors (interpolated by progress)
  const PAL = [
    { at: 0.00, skyTop: "#040712", skyBot: "#221a4a", ground: "#0a0d1c", haze: "#ff5f9e", hazeA: 0.16, stars: 0.35 },
    { at: 0.13, skyTop: "#040714", skyBot: "#2a1c55", ground: "#0a0d1c", haze: "#ff5f9e", hazeA: 0.20, stars: 0.25 },
    { at: 0.42, skyTop: "#0a0a20", skyBot: "#55284a", ground: "#231732", haze: "#f4a26b", hazeA: 0.22, stars: 1.00 },
    { at: 0.66, skyTop: "#031210", skyBot: "#155045", ground: "#062019", haze: "#54e0a4", hazeA: 0.16, stars: 0.30 },
    { at: 0.82, skyTop: "#12204a", skyBot: "#c26b3f", ground: "#241a26", haze: "#ffb677", hazeA: 0.42, stars: 0.05 },
    { at: 1.00, skyTop: "#1a2c5e", skyBot: "#e08a4e", ground: "#2a1f2a", haze: "#ffc890", hazeA: 0.50, stars: 0.00 },
  ];

  const palette = (p) => {
    let i = 0;
    while (i < PAL.length - 2 && p > PAL[i + 1].at) i++;
    const a = PAL[i], b = PAL[i + 1];
    const t = smooth((p - a.at) / (b.at - a.at));
    return {
      skyTop: mixHex(a.skyTop, b.skyTop, t),
      skyBot: mixHex(a.skyBot, b.skyBot, t),
      ground: mixHex(a.ground, b.ground, t),
      haze: mixHex(a.haze, b.haze, t),
      hazeA: lerp(a.hazeA, b.hazeA, t),
      stars: lerp(a.stars, b.stars, t),
    };
  };

  // layer-coordinate span for a scene at parallax z (with margins so
  // scenery fills the screen before/after the figure "arrives")
  const span = (range, z) => [range[0] * D * z - 600, range[1] * D * z + W + 600];

  /* ---------------- static structure ---------------- */

  const defs = el("defs", {}, svg);

  const skyGrad = el("linearGradient", { id: "skyGrad", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  const skyStopTop = el("stop", { offset: "0%", "stop-color": "#04070f" }, skyGrad);
  const skyStopBot = el("stop", { offset: "100%", "stop-color": "#221a4a" }, skyGrad);

  const hazeGrad = el("radialGradient", { id: "hazeGrad", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
  const hazeStopIn = el("stop", { offset: "0%", "stop-color": "#ff5f9e", "stop-opacity": 0.8 }, hazeGrad);
  el("stop", { offset: "100%", "stop-color": "#000000", "stop-opacity": 0 }, hazeGrad);

  const sunGrad = el("radialGradient", { id: "sunGrad", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
  el("stop", { offset: "0%", "stop-color": "#ffd9a0", "stop-opacity": 0.9 }, sunGrad);
  el("stop", { offset: "45%", "stop-color": "#ffb677", "stop-opacity": 0.28 }, sunGrad);
  el("stop", { offset: "100%", "stop-color": "#ffb677", "stop-opacity": 0 }, sunGrad);

  const lampGrad = el("radialGradient", { id: "lampGrad", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
  el("stop", { offset: "0%", "stop-color": "#ffe9b0", "stop-opacity": 0.9 }, lampGrad);
  el("stop", { offset: "100%", "stop-color": "#ffe9b0", "stop-opacity": 0 }, lampGrad);

  // sky + horizon haze (screen space)
  el("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#skyGrad)" }, svg);
  const hazeEllipse = el("ellipse", { cx: W / 2, cy: GROUND + 40, rx: 1050, ry: 330, fill: "url(#hazeGrad)", opacity: 0.2 }, svg);

  // parallax layers
  const gSky = el("g", {}, svg);   // stars, moon, sun
  const gFar = el("g", {}, svg);
  const gMid = el("g", {}, svg);

  // ground (screen space, under near layer)
  const groundRect = el("rect", { x: 0, y: GROUND, width: W, height: H - GROUND, fill: "#0a0d1c" }, svg);

  const gNear = el("g", {}, svg);

  // figure (screen space) — drawn after near layer, before foreground
  const gFigure = el("g", {}, svg);
  gFigure.style.filter = "drop-shadow(0 0 14px rgba(140, 190, 230, 0.35))";

  /* ---------------- scenery builders ---------------- */

  const twinkles = [];   // {node, base, speed, off}
  const flickers = [];   // neon windows/signs
  const fireflies = [];  // {node, x, y, speed, off, ampX, ampY}
  let moonG = null;      // set by the desert scene; faded out before sunrise

  // ---- stars (whole sky) ----
  const gStars = el("g", {}, gSky);
  {
    const [xs, xe] = [-200, D * Z.sky + W + 200];
    const count = 150;
    for (let i = 0; i < count; i++) {
      const s = el("circle", {
        cx: randIn(xs, xe).toFixed(1),
        cy: randIn(20, GROUND - 240).toFixed(1),
        r: (rand() < 0.85 ? randIn(0.7, 1.5) : randIn(1.6, 2.4)).toFixed(2),
        fill: "#dfe8ff",
      }, gStars);
      const base = randIn(0.35, 0.95);
      s.setAttribute("opacity", base.toFixed(2));
      if (rand() < 0.4) twinkles.push({ node: s, base, speed: randIn(0.8, 2.2), off: rand() * 6.28 });
    }
  }

  // ---- scene 1: neon city ----
  {
    const NEON = ["#ff5f9e", "#6fe3d2", "#f4b183", "#9d8cff"];

    // far skyline
    {
      const [xs, xe] = span(R.city, Z.far);
      let x = xs;
      while (x < xe) {
        const w = randIn(60, 130), h = randIn(150, 360);
        el("rect", { x: x.toFixed(0), y: (GROUND - h).toFixed(0), width: w.toFixed(0), height: h.toFixed(0), fill: "#0c1226", rx: 2 }, gFar);
        if (rand() < 0.3) { // rooftop beacon
          const b = el("circle", { cx: (x + w / 2).toFixed(0), cy: (GROUND - h - 6).toFixed(0), r: 2.6, fill: "#ff5f7e" }, gFar);
          twinkles.push({ node: b, base: 0.8, speed: 2.6, off: rand() * 6.28 });
        }
        x += w + randIn(8, 60);
      }
    }

    // mid buildings with lit windows + neon signs
    {
      const [xs, xe] = span(R.city, Z.mid);
      let x = xs;
      while (x < xe) {
        const w = randIn(110, 190), h = randIn(240, 470);
        const bx = x, by = GROUND - h;
        el("rect", { x: bx.toFixed(0), y: by.toFixed(0), width: w.toFixed(0), height: h.toFixed(0), fill: "#111a33", rx: 3 }, gMid);
        // windows
        const cols = Math.floor(w / 34), rows = Math.floor(h / 52);
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rows; r++) {
            if (rand() < 0.55) continue;
            const lit = rand() < 0.3;
            const win = el("rect", {
              x: (bx + 14 + c * 34).toFixed(0), y: (by + 18 + r * 52).toFixed(0),
              width: 13, height: 20, rx: 1.5,
              fill: lit ? NEON[(rand() * NEON.length) | 0] : "#3d4a70",
              opacity: lit ? 0.85 : 0.5,
            }, gMid);
            if (lit && rand() < 0.35) flickers.push({ node: win, base: 0.85, speed: randIn(2, 5), off: rand() * 6.28 });
          }
        }
        // neon sign
        if (rand() < 0.45) {
          const color = NEON[(rand() * NEON.length) | 0];
          const sw = randIn(40, 70), sy = by + randIn(40, h * 0.4);
          const sign = el("rect", {
            x: (bx + w / 2 - sw / 2).toFixed(0), y: sy.toFixed(0),
            width: sw.toFixed(0), height: 16, rx: 8,
            fill: "none", stroke: color, "stroke-width": 3, opacity: 0.9,
          }, gMid);
          sign.style.filter = `drop-shadow(0 0 6px ${color})`;
          flickers.push({ node: sign, base: 0.9, speed: randIn(3, 7), off: rand() * 6.28 });
        }
        x += w + randIn(26, 90);
      }
    }

    // near: street lamps (start past the first screenful so their glow
    // doesn't sit behind the hero text on load)
    {
      const [xs, xe] = span(R.city, Z.near);
      for (let x = xs + 1750; x < xe; x += randIn(380, 520)) {
        const g = el("g", {}, gNear);
        el("rect", { x: (x - 3).toFixed(0), y: (GROUND - 250).toFixed(0), width: 6, height: 250, fill: "#141c33", rx: 3 }, g);
        el("rect", { x: x.toFixed(0), y: (GROUND - 252).toFixed(0), width: 56, height: 6, fill: "#141c33", rx: 3 }, g);
        el("circle", { cx: (x + 52).toFixed(0), cy: (GROUND - 240).toFixed(0), r: 9, fill: "#ffe9b0", opacity: 0.95 }, g);
        el("circle", { cx: (x + 52).toFixed(0), cy: (GROUND - 240).toFixed(0), r: 56, fill: "url(#lampGrad)", opacity: 0.5 }, g);
      }
    }
  }

  // ---- scene 2: desert night ----
  {
    // moon (sky layer, positioned over desert; fades out before the sun rises)
    const moonX = FIG_X + (R.desert[0] + R.desert[1]) / 2 * D * Z.sky;
    const moon = el("g", {}, gSky);
    moonG = moon;
    el("circle", { cx: moonX, cy: 210, r: 64, fill: "#e8ecf8", opacity: 0.95 }, moon);
    el("circle", { cx: moonX - 18, cy: 195, r: 13, fill: "#c9d2e6", opacity: 0.8 }, moon);
    el("circle", { cx: moonX + 22, cy: 232, r: 9, fill: "#c9d2e6", opacity: 0.7 }, moon);
    el("circle", { cx: moonX + 6, cy: 172, r: 6, fill: "#c9d2e6", opacity: 0.6 }, moon);
    moon.style.filter = "drop-shadow(0 0 34px rgba(226, 234, 255, 0.5))";

    // far dunes
    const dunePath = (range, z, yBase, amp, fill, parent) => {
      const [xs, xe] = span(range, z);
      let d = `M ${xs} ${GROUND + 10} L ${xs} ${yBase}`;
      for (let x = xs; x < xe; x += randIn(260, 420)) {
        const peak = yBase - randIn(amp * 0.5, amp);
        const nx = Math.min(x + randIn(260, 420), xe);
        d += ` Q ${(x + nx) / 2} ${peak} ${nx} ${yBase - randIn(0, amp * 0.25)}`;
      }
      d += ` L ${xe} ${GROUND + 10} Z`;
      el("path", { d, fill }, parent);
    };
    dunePath(R.desert, Z.far, GROUND - 70, 130, "#191234", gFar);
    dunePath(R.desert, Z.mid, GROUND - 20, 90, "#241a3e", gMid);

    // near: cacti + rocks
    {
      const [xs, xe] = span(R.desert, Z.near);
      for (let x = xs + 200; x < xe; x += randIn(420, 700)) {
        const s = randIn(0.75, 1.25);
        const g = el("g", { transform: `translate(${x.toFixed(0)} ${GROUND}) scale(${s.toFixed(2)})`, fill: "#1c2b28" }, gNear);
        el("rect", { x: -13, y: -170, width: 26, height: 172, rx: 13 }, g);
        el("path", { d: "M -13 -95 H -46 V -140 ", fill: "none", stroke: "#1c2b28", "stroke-width": 24, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        el("path", { d: "M 13 -70 H 44 V -115", fill: "none", stroke: "#1c2b28", "stroke-width": 24, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        if (rand() < 0.7) el("ellipse", { cx: randIn(60, 160).toFixed(0), cy: -10, rx: randIn(16, 34).toFixed(0), ry: randIn(8, 14).toFixed(0), fill: "#221a36" }, g);
      }
    }
  }

  // ---- scene 3: jungle ----
  {
    // far canopy band
    {
      const [xs, xe] = span(R.jungle, Z.far);
      for (let x = xs; x < xe; x += randIn(70, 130)) {
        el("ellipse", {
          cx: x.toFixed(0), cy: randIn(GROUND - 300, GROUND - 170).toFixed(0),
          rx: randIn(80, 150).toFixed(0), ry: randIn(60, 110).toFixed(0),
          fill: "#07231d", opacity: 0.9,
        }, gFar);
      }
    }

    // mid trees + vines
    {
      const [xs, xe] = span(R.jungle, Z.mid);
      for (let x = xs; x < xe; x += randIn(180, 300)) {
        const th = randIn(300, 480);
        const g = el("g", {}, gMid);
        el("path", {
          d: `M ${x - 11} ${GROUND} C ${x - 14} ${GROUND - th * 0.5} ${x + 8} ${GROUND - th * 0.6} ${x + 3} ${GROUND - th} L ${x + 17} ${GROUND - th} C ${x + 20} ${GROUND - th * 0.5} ${x + 12} ${GROUND - th * 0.4} ${x + 15} ${GROUND} Z`,
          fill: "#0a2e26",
        }, g);
        for (let k = 0; k < 4; k++) {
          el("ellipse", {
            cx: (x + randIn(-90, 100)).toFixed(0), cy: (GROUND - th + randIn(-60, 40)).toFixed(0),
            rx: randIn(60, 120).toFixed(0), ry: randIn(40, 80).toFixed(0),
            fill: "#0c3a2e", opacity: 0.95,
          }, g);
        }
        if (rand() < 0.6) { // hanging vine
          const vx = x + randIn(-60, 80), vl = randIn(90, 220);
          el("path", {
            d: `M ${vx} ${GROUND - th + 30} q 14 ${vl * 0.55} 2 ${vl}`,
            fill: "none", stroke: "#0e4434", "stroke-width": 4, "stroke-linecap": "round",
          }, g);
          el("circle", { cx: (vx + 4).toFixed(0), cy: (GROUND - th + 30 + vl).toFixed(0), r: 7, fill: "#0e4434" }, g);
        }
      }
    }

    // near: ferns
    {
      const [xs, xe] = span(R.jungle, Z.near);
      for (let x = xs + 100; x < xe; x += randIn(320, 560)) {
        const g = el("g", {}, gNear);
        for (let k = 0; k < 5; k++) {
          const ang = -80 + k * 22 + randIn(-6, 6);
          const len = randIn(80, 150);
          const rad = (ang * Math.PI) / 180;
          const ex = x + Math.cos(rad) * len, ey = GROUND + Math.sin(rad) * len;
          el("path", {
            d: `M ${x} ${GROUND} Q ${x + Math.cos(rad) * len * 0.5} ${GROUND + Math.sin(rad) * len * 0.72} ${ex.toFixed(0)} ${ey.toFixed(0)}`,
            fill: "none", stroke: "#0d3d2c", "stroke-width": randIn(5, 9).toFixed(0), "stroke-linecap": "round",
          }, g);
        }
      }
    }

    // fireflies (screen-space drift handled in tick via layer coords)
    {
      const [xs, xe] = span(R.jungle, Z.near);
      for (let i = 0; i < 26; i++) {
        const x = randIn(xs + 300, xe - 300), y = randIn(320, GROUND - 60);
        const node = el("circle", { cx: x.toFixed(0), cy: y.toFixed(0), r: randIn(2, 3.4).toFixed(1), fill: "#c6ffb3" }, gNear);
        node.style.filter = "drop-shadow(0 0 5px rgba(190, 255, 170, 0.9))";
        fireflies.push({ node, x, y, speed: randIn(0.5, 1.4), off: rand() * 6.28, ampX: randIn(10, 30), ampY: randIn(8, 20) });
      }
    }
  }

  // ---- scene 4: dawn horizon ----
  const sun = { glow: null, disc: null, x: FIG_X + 0.85 * D * Z.sky };
  {
    // sun in sky layer (y animated with progress)
    sun.glow = el("circle", { cx: sun.x, cy: GROUND + 80, r: 300, fill: "url(#sunGrad)", opacity: 0 }, gSky);
    sun.disc = el("circle", { cx: sun.x, cy: GROUND + 80, r: 58, fill: "#ffd9a0", opacity: 0 }, gSky);
    sun.disc.style.filter = "drop-shadow(0 0 30px rgba(255, 200, 140, 0.8))";

    // gentle hills
    const hills = (range, z, yBase, amp, fill, parent) => {
      const [xs, xe] = span(range, z);
      let d = `M ${xs} ${GROUND + 10} L ${xs} ${yBase}`;
      for (let x = xs; x < xe; x += randIn(500, 800)) {
        const nx = Math.min(x + randIn(500, 800), xe);
        d += ` Q ${(x + nx) / 2} ${yBase - randIn(amp * 0.4, amp)} ${nx} ${yBase}`;
      }
      d += ` L ${xe} ${GROUND + 10} Z`;
      el("path", { d, fill }, parent);
    };
    hills(R.dawn, Z.far, GROUND - 40, 110, "#221838", gFar);
    hills(R.dawn, Z.mid, GROUND - 6, 60, "#2c2036", gMid);

    // birds
    {
      const [xs, xe] = span(R.dawn, Z.mid);
      for (let i = 0; i < 7; i++) {
        const x = randIn(xs + 400, xe - 200), y = randIn(160, 420), s = randIn(0.7, 1.3);
        el("path", {
          d: `M ${x - 14 * s} ${y} Q ${x - 5 * s} ${y - 9 * s} ${x} ${y} Q ${x + 5 * s} ${y - 9 * s} ${x + 14 * s} ${y}`,
          fill: "none", stroke: "#2e3550", "stroke-width": (3 * s).toFixed(1), "stroke-linecap": "round",
        }, gMid);
      }
    }
  }

  // ---- ground pebbles / motion texture (near layer) ----
  {
    for (let x = -600; x < STAIR.start - 60; x += randIn(110, 220)) {
      el("ellipse", {
        cx: x.toFixed(0), cy: randIn(GROUND + 18, H - 16).toFixed(0),
        rx: randIn(8, 26).toFixed(0), ry: randIn(2, 4.5).toFixed(1),
        fill: "#ffffff", opacity: 0.045,
      }, gNear);
    }
  }

  // ---- the final staircase (echoes the logo mark) ----
  {
    let d = `M ${STAIR.start} ${H + 20} L ${STAIR.start} ${GROUND}`;
    for (let i = 0; i < STAIR.n; i++) {
      const x = STAIR.start + i * STAIR.w, y = GROUND - (i + 1) * STAIR.h;
      d += ` L ${x} ${y} L ${x + STAIR.w} ${y}`;
    }
    // plateau at the top, running off past the edge of the frame
    const topX = STAIR.start + STAIR.n * STAIR.w, topY = GROUND - STAIR.n * STAIR.h;
    d += ` L ${topX + 2600} ${topY} L ${topX + 2600} ${H + 20} Z`;
    el("path", { d, fill: "#1f1822" }, gNear);
    // sun catches the edge of each tread
    for (let i = 0; i < STAIR.n; i++) {
      const x = STAIR.start + i * STAIR.w, y = GROUND - (i + 1) * STAIR.h;
      el("path", {
        d: `M ${x + 4} ${y} L ${x + STAIR.w - 4} ${y}`,
        stroke: "#ffb677", "stroke-width": 3.5, opacity: 0.45,
        "stroke-linecap": "round", fill: "none",
      }, gNear);
    }
  }

  /* ---------------- the walking figure ---------------- */

  // Pictogram-style figure (like a classic walk-cycle icon): floating head,
  // one softly curved capsule torso, uniform rounded limbs. No neck, no
  // hand/foot blobs — the foot is just the last segment of the leg polyline.
  const FIG = {
    thigh: 76, shin: 74, torso: 88, headR: 25,
    upperArm: 54, forearm: 48,
    front: "#e9eef8", arm: "#c3cfe2", back: "#8c9ab5",
  };

  const CAPS = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
  const mkPath = (color, w) => el("path", Object.assign({ stroke: color, "stroke-width": w }, CAPS), gFigure);

  const shadow = el("ellipse", { cx: FIG_X, cy: GROUND + 8, rx: 52, ry: 9, fill: "#000", opacity: 0.4 }, gFigure);
  const backArm = mkPath(FIG.back, 13);
  const backLeg = mkPath(FIG.back, 16);
  const torso = mkPath(FIG.front, 30);   // slim capsule so the arms read against it
  const head = el("circle", { r: FIG.headR, fill: FIG.front }, gFigure);
  const frontLeg = mkPath(FIG.front, 16);
  const frontArm = mkPath(FIG.arm, 13);  // midtone: visible over the torso, still "front"

  // hip → knee → ankle → toe as one polyline. ph = this leg's phase, amt = walk intensity 0..1
  const legD = (hx, hy, ph, amt) => {
    const swing = 0.55 * amt * Math.sin(ph);
    const bend = 0.06 + amt * (0.1 + 0.85 * Math.max(0, Math.sin(ph - 0.9)));
    const kx = hx + Math.sin(swing) * FIG.thigh;
    const ky = hy + Math.cos(swing) * FIG.thigh;
    const sa = swing - bend;
    const ax = kx + Math.sin(sa) * FIG.shin;
    const ay = ky + Math.cos(sa) * FIG.shin;
    const f = clamp(swing * 0.5, -0.3, 0.45);
    const tx = ax + 17 * Math.cos(f);
    const ty = ay - 7 * Math.sin(f);
    return `M ${hx.toFixed(1)} ${hy.toFixed(1)} L ${kx.toFixed(1)} ${ky.toFixed(1)} L ${ax.toFixed(1)} ${ay.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`;
  };

  // shoulder → elbow → wrist
  const armD = (sx, sy, ph, amt) => {
    const swing = 0.45 * amt * Math.sin(ph);
    const ex = sx + Math.sin(swing) * FIG.upperArm;
    const ey = sy + Math.cos(swing) * FIG.upperArm;
    const fa = swing + 0.28 + 0.22 * amt;
    const wx = ex + Math.sin(fa) * FIG.forearm;
    const wy = ey + Math.cos(fa) * FIG.forearm;
    return `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)} L ${wx.toFixed(1)} ${wy.toFixed(1)}`;
  };

  // up ∈ [0,1]: 0 = slumped/hunched (story start), 1 = tall and open (the dawn)
  const poseFigure = (phase, amt, baseY, hipX, up) => {
    const slump = 1 - up;
    const bob = 4 * amt * Math.abs(Math.cos(phase));
    const hipY = baseY - 150 + bob;
    const lean = 0.02 + 0.07 * amt + 0.19 * slump;
    const tl = FIG.torso * (1 - 0.06 * slump);
    const shX = hipX + Math.sin(lean) * tl;
    const shY = hipY - Math.cos(lean) * tl;

    backLeg.setAttribute("d", legD(hipX, hipY, phase + Math.PI, amt));
    frontLeg.setAttribute("d", legD(hipX, hipY, phase, amt));
    backArm.setAttribute("d", armD(shX, shY, phase, amt));          // opposite of front leg
    frontArm.setAttribute("d", armD(shX, shY, phase + Math.PI, amt));

    // capsule torso — the backward bow deepens into a hunch when slumped
    torso.setAttribute("d", `M ${hipX.toFixed(1)} ${hipY.toFixed(1)} Q ${((hipX + shX) / 2 - 6 - 24 * slump).toFixed(1)} ${((hipY + shY) / 2).toFixed(1)} ${shX.toFixed(1)} ${shY.toFixed(1)}`);

    // floating head: hangs low and forward when slumped, lifts as the figure straightens
    head.setAttribute("cx", (shX + 4 + 4 * amt + 15 * slump).toFixed(1));
    head.setAttribute("cy", (shY - FIG.headR - (26 - 15 * slump)).toFixed(1));

    shadow.setAttribute("cx", (hipX + 4).toFixed(1));
    shadow.setAttribute("cy", (baseY + 8).toFixed(1));
    shadow.setAttribute("rx", (46 + 16 * amt * Math.abs(Math.sin(phase))).toFixed(1));
    shadow.setAttribute("opacity", (0.42 - bob * 0.02).toFixed(2));
  };

  /* ---------------- captions + rail ---------------- */

  const captions = [...document.querySelectorAll(".caption")].map((node) => {
    const [a, b] = node.dataset.range.split(",").map(Number);
    return { node, a, b };
  });
  const railDots = [...document.querySelectorAll(".rail li")];
  const SCENE_MID = [0.14, 0.43, 0.68, 0.92];

  /* ---------------- hero overlay ---------------- */

  const heroOverlay = document.getElementById("heroOverlay");
  const nudge = (e) => {
    e.preventDefault();
    window.scrollBy({ top: window.innerHeight * 0.9, behavior: reducedMotion ? "auto" : "smooth" });
  };
  document.getElementById("beginBtn").addEventListener("click", nudge);
  document.getElementById("cueBtn").addEventListener("click", nudge);

  /* ---------------- main loop ---------------- */

  let targetP = 0, p = 0, lastActive = -1;
  let phase = 0, moveAmt = 0, prevP = 0;
  let running = false, rafId = 0;

  const readScroll = () => {
    const rect = journey.getBoundingClientRect();
    const total = rect.height - window.innerHeight;
    targetP = clamp(-rect.top / Math.max(total, 1), 0, 1);
  };

  // the figure starts near the right edge of the *visible* slice of the
  // viewBox (which depends on aspect ratio) and eases to center as the walk begins
  let figStartX = 1240;
  const measureFig = () => {
    const r = svg.getBoundingClientRect();
    const halfW = Math.min(800, (r.width / Math.max(r.height, 1)) * 450);
    figStartX = FIG_X + halfW * 0.72;
  };
  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("resize", () => { readScroll(); measureFig(); });
  readScroll();
  measureFig();

  const tick = (now) => {
    const t = now / 1000;
    p = reducedMotion ? targetP : lerp(p, targetP, 0.085);
    if (Math.abs(p - targetP) < 0.0004) p = targetP;

    const worldX = p * D;

    // layers
    gSky.setAttribute("transform", `translate(${(-worldX * Z.sky).toFixed(1)} 0)`);
    gFar.setAttribute("transform", `translate(${(-worldX * Z.far).toFixed(1)} 0)`);
    gMid.setAttribute("transform", `translate(${(-worldX * Z.mid).toFixed(1)} 0)`);
    gNear.setAttribute("transform", `translate(${(-worldX * Z.near).toFixed(1)} 0)`);

    // palette
    const pal = palette(p);
    skyStopTop.setAttribute("stop-color", pal.skyTop);
    skyStopBot.setAttribute("stop-color", pal.skyBot);
    groundRect.setAttribute("fill", pal.ground);
    hazeStopIn.setAttribute("stop-color", pal.haze);
    hazeEllipse.setAttribute("opacity", pal.hazeA.toFixed(3));
    gStars.setAttribute("opacity", pal.stars.toFixed(3));

    // sun rise — starts as the jungle gives way to the dawn
    const rise = smooth((p - 0.7) / 0.18);
    // the moon sets before the sun is up: fades out through the jungle
    moonG.setAttribute("opacity", (1 - smooth((p - 0.56) / 0.16)).toFixed(2));
    sun.glow.setAttribute("opacity", (rise * 0.95).toFixed(2));
    sun.disc.setAttribute("opacity", rise.toFixed(2));
    const sunY = lerp(GROUND + 90, 330, rise);
    sun.glow.setAttribute("cy", sunY.toFixed(0));
    sun.disc.setAttribute("cy", sunY.toFixed(0));

    // figure — leg cadence follows distance travelled, but is rate-capped so
    // fast scrolling can't spin the legs at light speed; walk intensity eases
    // in and out with actual scroll velocity
    const phTarget = worldX / 280;
    if (reducedMotion) phase = phTarget;
    else phase += clamp((phTarget - phase) * 0.1, -0.07, 0.07);
    moveAmt = lerp(moveAmt, clamp(Math.abs(p - prevP) * 900, 0, 1), 0.08);
    prevP = p;
    const figX = lerp(figStartX, FIG_X, smooth(p / 0.12));
    const up = smooth(clamp((p - 0.05) / 0.85, 0, 1)); // slumped → standing tall by the stairs
    poseFigure(phase, moveAmt, GROUND - riseAt(figX + worldX), figX, up);

    // hero overlay fades out as the journey begins
    const heroA = 1 - smooth(p / 0.05);
    heroOverlay.style.opacity = heroA.toFixed(3);
    heroOverlay.style.pointerEvents = heroA > 0.4 ? "auto" : "none";
    heroOverlay.style.transform = `translateY(${(-36 * (1 - heroA)).toFixed(1)}px)`;

    // time-based ambience (skipped for reduced motion)
    if (!reducedMotion) {
      for (const tw of twinkles) tw.node.setAttribute("opacity", (tw.base * (0.55 + 0.45 * Math.sin(t * tw.speed + tw.off))).toFixed(2));
      for (const fl of flickers) {
        const v = Math.sin(t * fl.speed + fl.off);
        fl.node.setAttribute("opacity", (v > -0.85 ? fl.base : fl.base * 0.25).toFixed(2));
      }
      for (const ff of fireflies) {
        ff.node.setAttribute("cx", (ff.x + Math.sin(t * ff.speed + ff.off) * ff.ampX).toFixed(1));
        ff.node.setAttribute("cy", (ff.y + Math.cos(t * ff.speed * 0.8 + ff.off) * ff.ampY).toFixed(1));
        ff.node.setAttribute("opacity", (0.35 + 0.65 * Math.abs(Math.sin(t * ff.speed + ff.off * 2))).toFixed(2));
      }
    }

    // captions
    const fade = 0.045;
    for (const c of captions) {
      const inA = smooth((p - c.a) / fade);
      const outA = 1 - smooth((p - (c.b - fade)) / fade);
      const alpha = clamp(Math.min(inA, outA), 0, 1);
      c.node.style.opacity = alpha.toFixed(3);
      c.node.style.transform = `translateY(${((1 - alpha) * 26).toFixed(1)}px)`;
    }

    // rail
    let active = 0, best = 1e9;
    SCENE_MID.forEach((m, i) => { const d = Math.abs(p - m); if (d < best) { best = d; active = i; } });
    if (active !== lastActive) {
      railDots.forEach((li, i) => li.classList.toggle("active", i === active));
      lastActive = active;
    }

    if (running) rafId = requestAnimationFrame(tick);
  };

  // only animate while the journey is on screen
  const journeyObserver = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.isIntersecting && !running) {
        running = true;
        readScroll();
        rafId = requestAnimationFrame(tick);
      } else if (!en.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(rafId);
      }
    }
  }, { rootMargin: "20% 0px" });
  journeyObserver.observe(journey);

  // initial paint (even if journey starts off screen)
  requestAnimationFrame((now) => tick(now));
})();
