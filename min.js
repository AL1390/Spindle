(() => {
  "use strict";
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Chromium can bend what is behind the glass buttons (the #lg filter); other browsers get frosted glass.
  if (navigator.userAgentData) document.documentElement.classList.add("refract");

  // Light or dark: follows the Mac until the button is used, then keeps the choice (until it matches the Mac again).
  const root = document.documentElement, look = $("#look"), system = matchMedia("(prefers-color-scheme: dark)");
  const kept = () => { try { return localStorage.getItem("spindleLook"); } catch (_) { return null; } };
  const paint = (dark) => { root.classList.toggle("dark", dark); look.setAttribute("aria-pressed", dark); $('meta[name="theme-color"]').content = dark ? "#0e0e0d" : "#fbfbfa"; };
  let wanted = root.classList.contains("dark");
  const turn = (dark) => {
    wanted = dark;
    if (reduce) return paint(dark);
    // The logo film that was hidden may be paused: set it going again.
    $$(".flower").forEach((f) => f.play().catch(() => {}));
    // A second press mid-fade cuts the first fade short, which the browser reports as an error: nothing is wrong.
    if (document.startViewTransition) return document.startViewTransition(() => paint(dark)).ready.catch(() => {});
    root.classList.add("easing"); paint(dark); setTimeout(() => root.classList.remove("easing"), 600);
  };
  paint(root.classList.contains("dark"));
  look.onclick = () => {
    const dark = !wanted;
    try { dark === system.matches ? localStorage.removeItem("spindleLook") : localStorage.setItem("spindleLook", dark ? "dark" : "light"); } catch (_) {}
    turn(dark);
  };
  system.addEventListener("change", (e) => { if (!kept()) turn(e.matches); });

  if (reduce) $$(".flower").forEach((f) => { f.removeAttribute("autoplay"); f.pause(); });

  // The loading screen (the flower, and a line that fills) stays until the opening film can play, so the page
  // never shows an empty picture while it waits. The film starts as the screen melts away.
  let loading = root.classList.contains("loading"), inView = false;
  const seen = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    inView = isIntersecting;
    if (!isIntersecting) return v.pause();
    if (!v.getAttribute("src")) v.src = v.dataset.src;
    if (v.ended || loading) return;   // the opening film stays finished until asked for again
    if (reduce) v.controls = true; else v.play().catch(() => { v.controls = true; });
  }), { threshold: .25 });
  seen.observe($("#reel video"));

  // The opening film ends by crumbling into dust, which uncovers the ways to get Spindle.
  const reel = $("#reel"), film = reel.querySelector("video"), sheet = reel.querySelector("canvas"), end = $("#end");
  let blowing = 0;
  const reveal = () => { reel.classList.add("show"); end.inert = false; };
  function crumble() {
    const w = film.clientWidth, h = film.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    const left = 30, right = Math.max(0, Math.min(140, (root.clientWidth - w) / 2)), top = 90;
    sheet.width = (w + left + right) * dpr; sheet.height = (h + top) * dpr;
    Object.assign(sheet.style, { left: -left + "px", top: -top + "px", width: w + left + right + "px", height: h + top + "px", display: "block" });
    const g = sheet.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, left * dpr, top * dpr);
    // The last frame as shown (on a phone it sits letterboxed inside the box).
    const k = getComputedStyle(film).objectFit === "contain" ? Math.min(w / film.videoWidth, h / film.videoHeight) : Math.max(w / film.videoWidth, h / film.videoHeight);
    const still = document.createElement("canvas"); still.width = w * dpr; still.height = h * dpr;
    const s = still.getContext("2d"); s.scale(dpr, dpr);
    s.beginPath(); s.roundRect ? s.roundRect(0, 0, w, h, 8) : s.rect(0, 0, w, h); s.clip();
    s.drawImage(film, (w - film.videoWidth * k) / 2, (h - film.videoHeight * k) / 2, film.videoWidth * k, film.videoHeight * k);
    const size = Math.max(4, w / 190), cols = Math.ceil(w / size), rows = Math.ceil(h / size);
    const tiny = document.createElement("canvas"); tiny.width = cols; tiny.height = rows;
    const t = tiny.getContext("2d", { willReadFrequently: true }); t.drawImage(still, 0, 0, cols, rows);
    const px = t.getImageData(0, 0, cols, rows).data, grains = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      if (px[i + 3] < 20) continue;
      grains.push({ x: x * size, y: y * size, c: `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`,
        at: .08 + (x / cols) * 1.15 + (y / rows) * .2 + Math.random() * .38, life: .65 + Math.random() * .7,
        dx: 18 + Math.random() * 90, dy: -(8 + Math.random() * 95), sway: Math.random() * 6.3 });
    }
    reel.classList.add("done");
    let from = null;
    const mine = ++blowing;
    const step = (now) => {
      if (mine !== blowing) return;
      from ??= now;
      const time = (now - from) / 1000;
      g.clearRect(-left, -top, w + left + right, h + top);
      g.globalAlpha = 1; g.drawImage(still, 0, 0, w, h);
      let busy = false;
      for (const p of grains) { if (time < p.at) busy = true; else g.clearRect(p.x, p.y, size + .6, size + .6); }
      for (const p of grains) {
        const u = (time - p.at) / p.life;
        if (u < 0 || u >= 1) continue;
        busy = true;
        const d = size * (1 - .75 * u);
        g.globalAlpha = (1 - u) * (1 - u * .3); g.fillStyle = p.c;
        g.fillRect(p.x + p.dx * u * u + Math.sin(p.sway + u * 7) * 4 * u, p.y + p.dy * u * u, d, d);
      }
      if (time > .9) reveal();
      if (busy) requestAnimationFrame(step); else sheet.style.display = "none";
    };
    step(performance.now());
    requestAnimationFrame(step);
  }
  if (loading) {
    // The loading screen: the word on paper, then watercolour washes bloom across the whole page and open onto it.
    const cv = $("#loader"), cx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 1.5);
    const dark = root.classList.contains("dark");
    const paper = dark ? "#0e0e0d" : "#fbfbfa", ink = dark ? "#f1f1ee" : "#111";
    const pig = dark ? ["#ff5a45", "#5b7cff", "#ffc247"] : ["#c9553d", "#3c5a8a", "#d9a441"];
    let w = 0, h = 0, blobs = [];
    const seed = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const build = () => {
      w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = 5, rows = 4, cd = Math.hypot(w / cols, h / rows), far = Math.hypot(w / 2, h / 2), F = [2, 3, 4, 5, 7, 9, 12];
      blobs = [];
      for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
        const x = (i + .5 + (seed() - .5) * .9) * w / cols, y = (k + .5 + (seed() - .5) * .9) * h / rows;
        blobs.push({ x, y, max: cd * (1.15 + seed() * .6), delay: Math.hypot(x - w / 2, y - h / 2) / far * .38 + seed() * .1,
          sx: .8 + seed() * .55, rot: seed() * 3.14, c: pig[(i + k * 2) % 3],
          amp: F.map((f) => (.62 / Math.pow(f, 1.2)) * (.5 + seed() * .8)), ph: F.map(() => seed() * 6.3), spd: F.map(() => (seed() - .5) * 1.4), F });
      }
    };
    // A paint edge: many bumps of different sizes, an oval that is slowly drifting, never a circle.
    const shape = (b, r, t) => {
      cx.beginPath();
      const c = Math.cos(b.rot), s = Math.sin(b.rot);
      for (let n = 0; n <= 160; n++) {
        const a = n / 160 * Math.PI * 2; let k = 1;
        for (let m = 0; m < b.F.length; m++) k += b.amp[m] * Math.cos(b.F[m] * a + b.ph[m] + b.spd[m] * t);
        k = Math.max(.25, k);
        const dx = Math.cos(a) * r * k * b.sx, dy = Math.sin(a) * r * k / b.sx;
        const px = b.x + dx * c - dy * s, py = b.y + dx * s + dy * c;
        n ? cx.lineTo(px, py) : cx.moveTo(px, py);
      }
      cx.closePath();
    };
    const fs = () => Math.min(w * .125, 120);
    const word = (alpha) => {
      cx.globalAlpha = alpha; cx.fillStyle = ink; cx.textAlign = "center"; cx.textBaseline = "middle";
      cx.font = `900 ${fs()}px -apple-system, "SF Pro Display", system-ui, sans-serif`;
      if ("fontStretch" in cx) cx.fontStretch = "expanded";
      if ("letterSpacing" in cx) cx.letterSpacing = (-.02 * fs()) + "px";
      cx.fillText("Spindle", w / 2, h / 2); cx.globalAlpha = 1;
    };
    const draw = (p, t0) => {
      cx.globalCompositeOperation = "source-over"; cx.clearRect(0, 0, w, h);
      cx.fillStyle = paper; cx.fillRect(0, 0, w, h);
      word(Math.min(1, t0 / 800));
      const rs = blobs.map((b) => { const q = Math.max(0, Math.min(1, (p - b.delay) / .55)); return 1 - Math.pow(1 - q, 2.4); });
      const soft = "filter" in cx;
      blobs.forEach((b, i) => { if (rs[i] <= 0) return; const r = rs[i] * b.max, t = p * 2.5;
        if (soft) cx.filter = "blur(5px)";
        cx.globalAlpha = .2 * (1 - rs[i] * .5); cx.fillStyle = b.c; shape(b, r * 1.14, t); cx.fill();
        if (soft) cx.filter = "blur(1.2px)";
        cx.globalAlpha = .55 * (1 - rs[i] * .6); shape(b, r * 1.035, t); cx.fill();
        if (soft) cx.filter = "none"; });
      cx.globalAlpha = 1; cx.globalCompositeOperation = "destination-out"; cx.fillStyle = "#000";
      blobs.forEach((b, i) => { if (rs[i] > 0) { shape(b, rs[i] * b.max, p * 2.5); cx.fill(); } });
    };
    const done = () => {
      root.classList.remove("loading"); loading = false;
    };
    const start = () => {
      loading = false;
      if (inView && !film.ended) { if (reduce) film.controls = true; else film.play().catch(() => { film.controls = true; }); }
    };
    const frame = new Promise((go) => {
      film.preload = "auto";
      if (!film.getAttribute("src")) film.src = film.dataset.src;
      if (film.readyState >= 3 || location.hash) return go();
      film.addEventListener("canplay", go, { once: true });
      film.addEventListener("error", go, { once: true });
    });
    const wait = (ms) => new Promise((go) => setTimeout(go, ms));
    // On a phone (small or touch screen) the page opens after a short fade: the watercolour wash is too heavy there.
    const phone = matchMedia("(max-width: 700px), (pointer: coarse)").matches;
    // Whatever happens (a stalled animation, a slow video), the page is never held back for long.
    setTimeout(() => { if (root.classList.contains("loading")) { cv.style.display = "none"; start(); done(); } }, 6000);
    if (reduce || phone || location.hash) {
      Promise.race([Promise.all([frame, wait(reduce ? 250 : 0)]), wait(phone ? 1200 : 3000)]).then(() => {
        cv.style.transition = "opacity .5s"; cv.style.opacity = 0; start(); setTimeout(done, reduce ? 0 : 500);
      });
    } else {
      build(); addEventListener("resize", build);
      let ready = false, t0 = performance.now(), t1 = 0;
      Promise.race([Promise.all([frame, wait(1800)]), wait(3000)]).then(() => { ready = true; });
      const DUR = 2800;
      const tick = (now) => {
        if (!ready) { draw(0, now - t0); return requestAnimationFrame(tick); }
        if (!t1) { t1 = now; start(); }
        const p = (now - t1) / DUR;
        if (p >= 1) { removeEventListener("resize", build); return done(); }
        cv.style.opacity = p > .86 ? Math.max(0, 1 - (p - .86) / .14) : 1;
        draw(p, 9999); requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }
  film.addEventListener("ended", () => {
    if (reduce || !film.videoWidth) { reel.classList.add("done"); return reveal(); }
    try { crumble(); } catch (_) { sheet.style.display = "none"; reel.classList.add("done"); reveal(); }
  });
  $("#again").addEventListener("click", () => {
    blowing++; sheet.style.display = "none";
    reel.classList.remove("show"); end.inert = true;
    reel.classList.remove("done");
    film.currentTime = 0; film.play().catch(() => { film.controls = true; });
  });

  const light = $("#light"), big = light.querySelector("img"), close = light.querySelector("button");
  let from = null;
  const shut = () => { light.classList.remove("on"); setTimeout(() => { light.hidden = true; document.body.style.overflow = ""; from && from.focus({ preventScroll: true }); }, reduce ? 0 : 350); };
  const enlarge = (src, label, back) => {
    from = back; big.src = src; big.alt = label;
    big.decode().catch(() => {}).then(() => { light.hidden = false; document.body.style.overflow = "hidden"; requestAnimationFrame(() => requestAnimationFrame(() => light.classList.add("on"))); close.focus(); });
  };
  light.addEventListener("click", shut);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !light.hidden) shut(); });

  // Record crates. Nothing moves unless asked: arrows, a swipe or drag, the arrow keys, a sleeve poking out behind,
  // or the small picture of exactly the one wanted. Clicking the front sleeve enlarges it (a video stops and starts).
  $$(".crate").forEach((crate) => {
    const box = crate.querySelector(".box"), strip = crate.querySelector(".strip"), name = crate.querySelector(".crate-name b");
    const prev = crate.querySelector(".prev"), next = crate.querySelector(".next"), dividers = [...crate.querySelectorAll(".dividers button")];
    const cards = [...box.querySelectorAll(".card")];
    const thumbs = cards.map((c, i) => {
      const b = document.createElement("button"), img = document.createElement("img");
      b.type = "button"; b.title = c.dataset.title; b.setAttribute("aria-label", c.dataset.title);
      img.src = c.dataset.thumb; img.alt = ""; img.loading = "lazy"; b.append(img); strip.append(b);
      b.onclick = () => go(i);
      if (c.querySelector("video")) { const p = document.createElement("span"); p.className = "play"; c.append(p); }
      return b;
    });
    let at = 0, shown = null, near = false, inView = false, swapping = 0;

    const load = (c) => {
      const m = c.querySelector("img, video");
      if (m.tagName === "IMG") { if (!m.getAttribute("src")) m.src = m.dataset.src; }
      else if (!m.poster) m.poster = m.dataset.poster;
    };
    function films() {
      cards.forEach((c, i) => {
        const v = c.querySelector("video");
        if (!v) return;
        if (i !== at || !inView) return v.pause();
        if (!v.getAttribute("src")) v.src = v.dataset.src;
        if (reduce || c.dataset.stopped) { c.classList.add("stopped"); return v.pause(); }
        c.classList.remove("stopped");
        v.play().catch(() => c.classList.add("stopped"));
      });
    }
    function lay() {
      const group = cards[at].dataset.group, mine = cards.map((c, i) => i).filter((i) => cards[i].dataset.group === group), here = mine.indexOf(at);
      cards.forEach((c, i) => {
        const k = c.dataset.group === group ? mine.indexOf(i) - here : null, deep = Math.min(k ?? 0, 3);
        const visible = k !== null && k >= 0 && k <= 3;
        c.classList.toggle("front", k === 0); c.classList.toggle("behind", visible && k > 0); c.classList.toggle("gone", k !== null && k < 0);
        c.style.display = k === null ? "none" : "";
        if (k === null) return;
        c.style.zIndex = k < 0 ? 100 + mine.indexOf(i) : 90 - k;
        c.style.transitionDelay = k > 0 && !reduce ? (k * 45) + "ms" : "0ms";
        c.style.transform = k < 0 ? "translateY(38%) rotateX(-62deg) scale(.96)" : `translateY(${deep * -(box.clientWidth < 560 ? 17 : 27)}px) scale(${1 - deep * .045})`;
        c.style.opacity = visible ? 1 : 0;
        c.style.visibility = visible ? "visible" : "hidden";
        c.style.filter = `brightness(${k > 0 ? 1 - deep * .2 : 1})`;
        c.title = visible && k > 0 ? c.dataset.title : "";
        if (near && k >= -1 && k <= 6) load(c);
      });
      thumbs.forEach((b, i) => { b.hidden = cards[i].dataset.group !== group; b.setAttribute("aria-current", i === at); });
      dividers.forEach((d) => d.setAttribute("aria-pressed", d.dataset.group === group));
      prev.disabled = at === 0; next.disabled = at === cards.length - 1;
      const t = thumbs[at];
      strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: reduce || shown !== group ? "auto" : "smooth" });
      shown = group;
      films();
    }
    function say() {
      const title = cards[at].dataset.title;
      if (!name.textContent) return (name.textContent = title);
      name.style.opacity = 0;
      setTimeout(() => { name.textContent = cards[at].dataset.title; name.style.opacity = 1; }, 160);
    }
    function go(n) {
      n = Math.max(0, Math.min(cards.length - 1, n));
      if (n === at) return lay();
      const newCrate = cards[n].dataset.group !== (shown ?? cards[at].dataset.group);
      if (cards[at].dataset.stopped) delete cards[at].dataset.stopped;
      at = n; say();
      const mine = ++swapping;
      if (!newCrate || reduce) { box.classList.remove("swap"); strip.classList.remove("swap"); return lay(); }
      // Another divider: fade out, restack out of sight, fade back in.
      box.classList.add("swap"); strip.classList.add("swap");
      setTimeout(() => {
        if (mine !== swapping) return;
        box.classList.add("now"); lay(); void box.offsetWidth;
        box.classList.remove("now", "swap"); strip.classList.remove("swap");
      }, 260);
    }
    prev.onclick = () => go(at - 1);
    next.onclick = () => go(at + 1);
    dividers.forEach((d) => d.onclick = () => go(cards.findIndex((c) => c.dataset.group === d.dataset.group)));
    crate.addEventListener("keydown", (e) => {
      const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: cards.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); go(to); }
      else if ((e.key === "Enter" || e.key === " ") && e.target === box) { e.preventDefault(); use(cards[at]); }
    });
    function use(c) {
      if (c.dataset.full) return enlarge(c.dataset.full, c.dataset.title, box);
      const v = c.querySelector("video");
      if (!v.getAttribute("src")) v.src = v.dataset.src;
      if (v.paused) { delete c.dataset.stopped; c.classList.remove("stopped"); v.play().catch(() => c.classList.add("stopped")); }
      else { c.dataset.stopped = 1; c.classList.add("stopped"); v.pause(); }
    }
    // One drag or swipe turns one sleeve; the front one follows the finger until let go.
    let start = null, moved = 0;
    box.addEventListener("pointerdown", (e) => { if (e.button) return; start = e.clientX; moved = 0; });
    box.addEventListener("pointermove", (e) => {
      if (start === null) return;
      if (e.pointerType === "mouse" && !(e.buttons & 1)) { start = null; return; }
      moved = e.clientX - start;
      if (Math.abs(moved) < 8) return;
      if (!box.classList.contains("held")) { box.classList.add("held"); box.setPointerCapture(e.pointerId); }
      cards[at].style.transform = `translateX(${moved * .55}px) rotate(${moved * .012}deg)`;
    });
    const drop = (e) => {
      if (start === null) return;
      const held = box.classList.contains("held"), d = moved, tapped = !held && e.type === "pointerup";
      start = null; box.classList.remove("held");
      if (held) return go(at + (d < -45 ? 1 : d > 45 ? -1 : 0));
      if (!tapped) return;
      const c = e.target.closest(".card");
      if (!c) return;
      if (c === cards[at]) use(c); else go(cards.indexOf(c));
    };
    box.addEventListener("pointerup", drop);
    box.addEventListener("pointercancel", drop);
    // A sideways swipe on a trackpad turns one sleeve; up and down still scrolls the page.
    let pull = 0, spent = false, quiet = 0;
    box.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      clearTimeout(quiet); quiet = setTimeout(() => { pull = 0; spent = false; }, 180);
      if (spent) return;
      pull += e.deltaX;
      if (Math.abs(pull) > 50) { spent = true; go(at + Math.sign(pull)); }
    }, { passive: false });

    // Every picture is fetched and decoded ahead of the page being scrolled to it, nearest sleeves first.
    const warm = () => {
      const order = cards.map((c, i) => i).sort((a, b) => Math.abs(a - at) - Math.abs(b - at));
      let n = 0;
      const nextOne = () => {
        const c = cards[order[n++]]; if (!c) return;
        const m = c.querySelector("img"); if (!m) return nextOne();
        if (!m.getAttribute("src")) m.src = m.dataset.src;
        (m.decode ? m.decode() : Promise.resolve()).catch(() => {}).then(() => setTimeout(nextOne, 40));
      };
      nextOne();
    };
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !near) { near = true; lay(); setTimeout(warm, 300); } }, { rootMargin: "1200px" }).observe(crate);
    new IntersectionObserver(([e]) => { inView = e.intersectionRatio >= .35; films(); }, { threshold: [0, .35] }).observe(box);
    box.addEventListener("pointerenter", () => { const f = cards[at].dataset.full; if (f) new Image().src = f; });
    addEventListener("resize", lay);
    lay(); say();
  });
})();
