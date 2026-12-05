// The page's own movement: the lamp coming on, the day passing with the scroll, the walls, the films.
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---- 1. the lamp comes on ---- */
  const open = $(".open"), art = $("#openArt");
  function lightUp() {
    if (reduce || !window.anime) { open.classList.add("lit"); $$(".open-words > *, .open-words h1 span").forEach(e => e.style.opacity = 1); return; }
    const o = { r: 0 };
    anime.animate(o, { r: 120, duration: 2600, ease: "inOutSine", onUpdate: () => art.style.setProperty("--r", o.r.toFixed(2)), onComplete: () => open.classList.add("lit") });
    anime.animate(art, { scale: [1.09, 1], duration: 4200, ease: "outCubic" });
    anime.animate(".open-words h1 span", { opacity: [0, 1], translateY: [34, 0], delay: anime.stagger(140, { start: 900 }), duration: 1100, ease: "outExpo" });
    anime.animate(".open-words > p, .open-words > .cta", { opacity: [0, 1], translateY: [18, 0], delay: anime.stagger(130, { start: 1450 }), duration: 900, ease: "outExpo" });
  }
  // site.js says when the loading film is over (at once when it is skipped).
  let lit = false;
  const start = () => { if (!lit) { lit = true; lightUp(); } };
  document.addEventListener("spindle:intro-done", start);
  if (window.spindleIntroSkipped) start();
  setTimeout(start, 7600);

  /* ---- 3. the walls ---- */
  // [id, name, swatch colour]
  const WALLS = [
    ["original", "Original paint", "#cdb9a6"],
    ["acoustic-walnut", "Walnut slat panels", "#5d3a27"],
    ["acoustic-smokedoak", "Smoked oak slat panels", "#6e5a47"],
    ["limewash-rose", "Rose clay limewash", "#b98a78"],
    ["venetian-verde", "Antico verde plaster", "#4f6556"],
    ["vintage-claret", "Claret trellis paper", "#6b2c2e"],
    ["grasscloth-ink", "Ink seagrass", "#33475a"],
    ["linen-oat", "Oat linen", "#c9b89c"],
    ["stone-travertine", "Roman travertine", "#c8b394"]
  ];
  const wallArt = $("#wallArt"), rail = $("#swatches"), wallName = $("#wallName"), walls = $(".walls");
  let wallAt = -1, shots = [];
  const wallSrc = (id) => `pics/wall-${id}-${window.spindleTheme && spindleTheme.day() ? "day" : "night"}.jpg`;
  WALLS.forEach(([id, name, colour], i) => {
    const img = new Image();
    img.className = "layer"; img.alt = ""; img.dataset.id = id; img.decoding = "async";
    wallArt.append(img); shots.push(img);
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-label", name); b.title = name;
    b.style.setProperty("--c", colour);
    b.addEventListener("click", () => {
      // Clicking scrolls to that wall, so the scroll and the swatches never disagree.
      const span = walls.offsetHeight - innerHeight;
      scrollTo({ top: walls.offsetTop + span * ((i + .5) / WALLS.length), behavior: reduce ? "auto" : "smooth" });
    });
    rail.append(b);
  });
  function loadWall(i) {
    const img = shots[i];
    if (!img) return Promise.resolve();
    const src = wallSrc(img.dataset.id);
    if (img.getAttribute("src") !== src) img.src = src;
    return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  }
  function showWall(i) {
    if (i === wallAt) return;
    wallAt = i;
    loadWall(i).then(() => {
      if (wallAt !== i) return;
      shots.forEach((s, k) => { s.classList.toggle("on", k === i); s.style.zIndex = k === i ? 1 : 0; });
    });
    loadWall(i + 1);
    $$("button", rail).forEach((b, k) => b.setAttribute("aria-checked", k === i));
    const on = rail.children[i];
    if (on) rail.scrollTo({ left: on.offsetLeft - rail.clientWidth / 2 + 19, behavior: "smooth" });
    wallName.classList.add("swap");
    setTimeout(() => { wallName.textContent = WALLS[wallAt][1]; wallName.classList.remove("swap"); }, 260);
  }
  let wasDay = null;
  document.addEventListener("spindle:theme", () => {
    const d = spindleTheme.day();
    if (d === wasDay) return;
    wasDay = d;
    if (wallAt >= 0) { const i = wallAt; wallAt = -1; showWall(i); }
  });

  /* ---- scroll ---- */
  const hours = $(".hours"), dusk = $("#hDusk"), night = $("#hNight"), clock = $("#clock"), fill = $("#dayFill"), says = $$(".says p");
  const screen = $("#screen"), top = $(".top");
  const photos = $$(".open, .hours, .walls, .acquire");
  const through = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
  const near = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -innerHeight && r.top < innerHeight * 2; };
  let lastY = scrollY, queued = false;
  function frame() {
    queued = false;
    if (near(hours)) {
      const t = through(hours);
      dusk.style.opacity = smooth(.16, .5, t).toFixed(3);
      night.style.opacity = smooth(.56, .86, t).toFixed(3);
      // 2:10 in the afternoon to 11:48 at night.
      const mins = Math.round(850 + t * (1428 - 850)), h = Math.floor(mins / 60), m = mins % 60;
      clock.textContent = `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
      fill.style.transform = `scaleX(${t.toFixed(4)})`;
      const k = t < .3 ? 0 : t < .68 ? 1 : 2;
      says.forEach((p, i) => p.classList.toggle("on", i === k));
    }
    if (near(walls)) showWall(Math.min(WALLS.length - 1, Math.floor(through(walls) * WALLS.length)));
    if (!reduce) {
      const r = screen.getBoundingClientRect();
      screen.style.setProperty("--s", (0.86 + 0.14 * smooth(innerHeight, innerHeight * .2, r.top)).toFixed(4));
    }
    // The bar is light over the room's pictures and takes the page's own colours between them.
    top.classList.toggle("plain", !photos.some(el => { const b = el.getBoundingClientRect(); return b.top <= 40 && b.bottom > 40; }));
    const y = scrollY;
    if (Math.abs(y - lastY) > 6) { top.classList.toggle("tuck", y > lastY && y > innerHeight * .6); lastY = y; }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  top.addEventListener("focusin", () => top.classList.remove("tuck"));
  frame();

  /* ---- films: loaded when near, played only while seen ---- */
  const seen = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) {
      if (!v.getAttribute("src") && v.dataset.src) v.src = v.dataset.src;
      if (!reduce) v.play().catch(() => {});
      else v.controls = true;
    } else v.pause();
  }), { threshold: .2 });
  $$("#screen video").forEach(v => seen.observe(v));

  const moreScreen = $("#moreScreen"), items = $$("#does li");
  const films = items.map((li) => {
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
    v.poster = `film/${li.dataset.film}.jpg`; v.dataset.src = `film/${li.dataset.film}.mp4`;
    v.setAttribute("aria-label", li.querySelector("b").textContent);
    moreScreen.append(v);
    return v;
  });
  let filmAt = 0, moreSeen = false;
  function showFilm(i) {
    filmAt = i;
    items.forEach((li, k) => li.classList.toggle("on", k === i));
    films.forEach((v, k) => {
      v.classList.toggle("on", k === i);
      if (k === i && moreSeen) {
        if (!v.getAttribute("src")) v.src = v.dataset.src;
        if (!reduce) v.play().catch(() => {}); else v.controls = true;
      } else setTimeout(() => { if (filmAt !== k) v.pause(); }, 700);
    });
  }
  items.forEach((li, i) => ["click", "focus", "pointerenter"].forEach(e => li.addEventListener(e, () => showFilm(i))));
  new IntersectionObserver(([e]) => { moreSeen = e.isIntersecting; if (moreSeen) showFilm(filmAt); else films.forEach(v => v.pause()); }, { threshold: .2 }).observe(moreScreen);
  showFilm(0);

  /* ---- three views ---- */
  const leaves = $$("#fan .leaf");
  const openLeaf = (l) => leaves.forEach(o => { o.classList.toggle("on", o === l); o.setAttribute("aria-pressed", o === l); });
  leaves.forEach(l => ["click", "focus", "pointerenter"].forEach(e => l.addEventListener(e, () => openLeaf(l))));
  openLeaf(leaves[0]);

  /* ---- the frames: pick a hanging ---- */
  const sets = $$("#hang .set"), picks = $$("#hangPick button");
  picks.forEach((b, i) => b.addEventListener("click", () => {
    // Show it only once its pictures are ready, so the change is always a fade between two whole rooms.
    picks.forEach((o, k) => o.setAttribute("aria-checked", k === i));
    const imgs = $$("img", sets[i]);
    imgs.forEach(m => m.loading = "eager");
    Promise.all(imgs.map(m => m.decode().catch(() => {}))).then(() => {
      if (b.getAttribute("aria-checked") === "true") sets.forEach((s, k) => s.classList.toggle("on", k === i));
    });
  }));

  const hang = $("#hang"), nightBtn = $("#hangNight");
  nightBtn.addEventListener("click", () => {
    const on = nightBtn.getAttribute("aria-pressed") !== "true";
    nightBtn.setAttribute("aria-pressed", on);
    nightBtn.textContent = on ? "Back to the afternoon" : "See it at night";
    const shown = $(".set.on .twin", hang);
    $$(".twin", hang).forEach(m => m.loading = "eager");
    shown.decode().catch(() => {}).then(() => hang.classList.toggle("night", nightBtn.getAttribute("aria-pressed") === "true"));
  });

  /* ---- headings rise once ---- */
  const rise = $$(".play-head, .hang, .views h2, .fan, .more h2, .more-cols");
  const once = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); once.unobserve(e.target); } }), { threshold: .12 });
  rise.forEach(el => { el.classList.add("rise"); once.observe(el); });
})();
