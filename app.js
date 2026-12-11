(() => {
  // Feature tabs: a picture or a short film per tab. Films load only when their tab is opened.
  const tabs = [
    { img: "shots/room-3.jpg?v=4", alt: "The whole listening room in daylight", text: "A deck, a lamp, speakers and a record stand, set up the way you like." },
    { img: "shots/desk-above-3.jpg", alt: "The turntable seen from above", text: "Look straight down on the deck, or step back and take in the room." },
    { img: "film/rope-to-music-4k.jpg", film: "film/rope-to-music-4k.mp4", alt: "Rope lights moving to a song", text: "Wall lights that move with the music: hexagons or a glowing rope." },
    { img: "film/song-change-4k.jpg", film: "film/song-change-4k.mp4", alt: "The cover changing to a new song", text: "Five ways to change songs: watercolour, ink drop, ripple, around the record or brush strokes." },
    { img: "film/blurred-cover-4k.jpg", film: "film/blurred-cover-4k.mp4", alt: "The cover over a soft blurred background", text: "Or keep it simple: just the cover and the record over a soft blur." }
  ];
  const list = document.querySelector(".tablist");
  const btns = [...list.querySelectorAll("[role=tab]")];
  const panel = document.getElementById("p0");
  const img = document.getElementById("stageImg"), vid = document.getElementById("stageVid"), txt = document.getElementById("stageText");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let token = 0, onReady = null;
  function show(i, focus) {
    const t = tabs[i], my = ++token;
    btns.forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    panel.setAttribute("aria-labelledby", "t" + i);
    panel.classList.add("swap");
    // Drop whatever the last tab was still loading, so it can never swap itself in later.
    if (onReady) { vid.removeEventListener("canplay", onReady); onReady = null; }
    // Fade out, load the next picture completely while hidden, then fade in: the old picture can never show again.
    const faded = new Promise(r => setTimeout(r, 180));
    const loaded = new Promise(r => {
      const pre = new Image(); pre.src = t.img;
      const done = () => r();
      (pre.decode ? pre.decode() : Promise.reject()).then(done, done);
      setTimeout(done, 2500);
    });
    Promise.all([faded, loaded]).then(() => {
      if (my !== token) return;
      vid.pause(); vid.hidden = true; vid.removeAttribute("src"); vid.removeAttribute("poster"); vid.load();
      img.hidden = false; img.src = t.img; img.alt = t.alt; txt.textContent = t.text;
      const go = () => {
        if (my !== token) return;
        if (t.film && !reduce) {
          vid.poster = t.img; vid.src = t.film; vid.hidden = false;
          let fb = 0;
          onReady = () => {
            clearTimeout(fb); vid.removeEventListener("canplay", onReady); onReady = null; if (my !== token) return;
            const reveal = () => { if (my === token) img.hidden = true; };
            vid.play().then(() => { vid.requestVideoFrameCallback ? vid.requestVideoFrameCallback(reveal) : setTimeout(reveal, 120); }).catch(reveal);
          };
          vid.addEventListener("canplay", onReady);
          fb = setTimeout(() => { if (onReady && my === token) onReady(); }, 1500);
          vid.load();
        }
        panel.classList.remove("swap");
      };
      (img.decode ? img.decode() : Promise.reject()).then(go, go);
    });
    if (focus) btns[i].focus();
  }
  btns.forEach((b, i) => b.addEventListener("click", () => show(i)));
  list.addEventListener("keydown", e => {
    const cur = btns.findIndex(b => b.getAttribute("aria-selected") === "true");
    const k = e.key === "ArrowRight" ? (cur + 1) % btns.length : e.key === "ArrowLeft" ? (cur + btns.length - 1) % btns.length : -1;
    if (k >= 0) { e.preventDefault(); show(k, true); }
  });
  txt.textContent = tabs[0].text;
  // Hold the film back while the tab strip is off screen.
  new IntersectionObserver(es => es.forEach(e => { if (!vid.hidden) e.isIntersecting ? vid.play().catch(() => {}) : vid.pause(); })).observe(panel);
})();

/* ---------- Motion ---------- */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  document.documentElement.classList.add("anim");

  // Split headings into words that rise from a mask.
  document.querySelectorAll("[data-split]").forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute("aria-label", h.textContent.trim());
    h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(" ");
  });
  document.querySelectorAll("[data-stagger]").forEach(p => [...p.children].forEach((c, k) => c.style.setProperty("--k", k)));

  // Reveal when scrolled into view (the hero plays at once).
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .18, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll("[data-split], [data-r], [data-stagger]").forEach(el => io.observe(el));
  // A clipped picture can't be seen by the observer, so its article is watched instead.
  const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.querySelector("[data-wipe]").classList.add("in"); io2.unobserve(e.target); } }), { threshold: .3 });
  document.querySelectorAll(".pick").forEach(p => io2.observe(p));

  // Sliding pill behind the active tab.
  const list = document.querySelector(".tablist"), pill = list.querySelector(".pill");
  function movePill() {
    const b = list.querySelector('[aria-selected="true"]'); if (!b) return;
    pill.style.width = b.offsetWidth + "px"; pill.style.height = b.offsetHeight + "px";
    pill.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
  }
  list.addEventListener("click", () => requestAnimationFrame(movePill));
  list.addEventListener("keydown", () => setTimeout(movePill, 20));
  addEventListener("resize", movePill); document.fonts && document.fonts.ready.then(movePill); movePill();

  // FAQ: animate the height of each answer.
  document.querySelectorAll(".faq details").forEach(d => {
    const s = d.querySelector("summary");
    s.addEventListener("click", e => {
      e.preventDefault();
      const body = [...d.children].filter(c => c !== s);
      const wrap = d._wrap || (d._wrap = Object.assign(document.createElement("div"), { style: "overflow:hidden" }));
      if (!wrap.parentNode) { body.forEach(c => wrap.appendChild(c)); d.appendChild(wrap); }
      if (d._anim) d._anim.cancel();
      if (d.open) {
        const h = wrap.offsetHeight;
        d._anim = wrap.animate({ height: [h + "px", "0px"], opacity: [1, 0] }, { duration: 420, easing: "cubic-bezier(.22,.7,.2,1)" });
        d._anim.onfinish = () => { d.open = false; d._anim = null; };
      } else {
        d.open = true;
        const h = wrap.offsetHeight;
        d._anim = wrap.animate({ height: ["0px", h + "px"], opacity: [0, 1] }, { duration: 520, easing: "cubic-bezier(.22,.7,.2,1)" });
        d._anim.onfinish = () => { d._anim = null; };
      }
    });
  });

  // Pointer light on cards.
  document.querySelectorAll(".good li, .card").forEach(c => c.addEventListener("pointermove", e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px");
  }));

  // One scroll loop: progress bar, header, hero depth, picture drift, big picture opening.
  const top = document.querySelector(".top");
  const heroImg = document.querySelector(".hero-img"), heroBlur = document.querySelector(".hero-blur"), copy = document.querySelector(".hero-copy");
  const frame = document.querySelector("[data-scale]");
  let ticking = false;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  function frameTick() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    top.classList.toggle("stuck", y > 40);
    if (y < vh * 1.2) {
      // The room blurs out and melts into the page as you scroll away from it.
      const p = clamp(y / (vh * .75));
      const tr = `translate3d(0, ${(y * .12).toFixed(1)}px, 0) scale(${(1 + p * .08).toFixed(4)})`;
      heroImg.style.transform = tr; heroBlur.style.transform = tr;
      heroImg.style.opacity = String(clamp(1 - p * 2).toFixed(3));
      heroBlur.style.opacity = String((clamp(p * 2.2) * (1 - clamp((p - .5) / .5))).toFixed(3));
      copy.style.transform = `translate3d(0, ${y * -.18}px, 0)`;
      copy.style.opacity = String(clamp(1 - p * 1.6).toFixed(3));
    }
    if (frame) {
      const f = frame.getBoundingClientRect();
      const t = clamp((vh - f.top) / (vh * .75));
      frame.style.setProperty("--s", (.92 + .08 * t).toFixed(4)); frame.style.setProperty("--s2", t.toFixed(3));
    }
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(frameTick); } }, { passive: true });
  frameTick();
})();

/* ---------- Buttons lean toward the pointer and catch the light ---------- */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;
  document.querySelectorAll(".btn").forEach(b => {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      b.style.setProperty("--bx", x + "px"); b.style.setProperty("--by", y + "px");
      b.style.setProperty("--tx", ((x / r.width - .5) * 8).toFixed(1) + "px");
      b.style.setProperty("--ty", ((y / r.height - .5) * 6).toFixed(1) + "px");
    });
    b.addEventListener("pointerleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
  });
})();

/* ---------- Pictures open up under the pointer (transform only, one smooth loop) ---------- */
(() => {
  if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const clamp1 = v => Math.max(-1, Math.min(1, v));
  document.querySelectorAll(".ph").forEach(p => {
    const img = p.querySelector("img");
    let w = 0, h = 0, tx = 0, ty = 0, x = 0, y = 0, s = 1, ts = 1, raf = 0, last = 0, over = false;
    const step = now => {
      const dt = Math.min(48, now - (last || now)); last = now;
      const k = 1 - Math.exp(-dt / 130);
      x += (tx - x) * k; y += (ty - y) * k; s += (ts - s) * k;
      const mx = (s - 1) * w / 2, my = (s - 1) * h / 2;
      img.style.transform = `translate3d(${(-x * mx).toFixed(2)}px, ${(-y * my).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(ts - s) > .0015) raf = requestAnimationFrame(step);
      else { raf = 0; last = 0; if (!over) { img.style.transform = ""; img.style.willChange = ""; } }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    let L = 0, T = 0;
    const measure = () => { const r = p.getBoundingClientRect(); w = r.width; h = r.height; L = r.left; T = r.top; };
    p.addEventListener("pointerenter", () => { measure(); over = true; ts = 1.3; img.style.willChange = "transform"; kick(); });
    p.addEventListener("pointermove", e => {
      if (e.target.closest && e.target.closest(".pager")) { tx = 0; ty = 0; kick(); return; }
      tx = clamp1((e.clientX - L) / w * 2 - 1); ty = clamp1((e.clientY - T) / h * 2 - 1); kick();
    });
    const rest = () => { over = false; tx = 0; ty = 0; ts = 1; kick(); };
    p.addEventListener("pointerleave", rest);
    addEventListener("scroll", () => { if (over) measure(); }, { passive: true });
    addEventListener("resize", () => { if (over) measure(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden && over) rest(); });
  });
})();

/* ---------- Pictures with variations: dots under each one ---------- */
(() => {
  document.querySelectorAll(".ph[data-v]").forEach(p => {
    const img = p.querySelector("img");
    const list = [img.getAttribute("src"), ...p.dataset.v.split(",")];
    const alt0 = img.alt;
    let warmed = false; const warm = () => { if (warmed) return; warmed = true; list.slice(1).forEach(u => { const i = new Image(); i.decoding = "async"; i.src = u; }); };
    p.addEventListener("pointerenter", warm, { once: true }); p.addEventListener("focusin", warm, { once: true }); p.addEventListener("touchstart", warm, { once: true, passive: true });
    const box = document.createElement("div"); box.className = "dots"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "More pictures");
    let cur = 0, t;
    const btns = list.map((src, i) => {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Picture " + (i + 1) + " of " + list.length);
      b.setAttribute("aria-current", String(i === 0));
      b.addEventListener("click", () => {
        if (i === cur) return; cur = i;
        btns.forEach((x, k) => x.setAttribute("aria-current", String(k === i)));
        clearTimeout(t); img.style.opacity = "0";
        const wait = new Promise(r => { t = setTimeout(r, 300); });
        // Swap the source only once the picture has faded out, and fade back in only once the new one is decoded.
        wait.then(() => {
          if (cur !== i) return;
          img.src = src; img.alt = i === 0 ? alt0 : alt0 + " (variation " + (i + 1) + ")";
          const show = () => { if (cur === i) img.style.opacity = "1"; };
          (img.decode ? img.decode() : Promise.reject()).then(show, show);
        });
      });
      box.appendChild(b); return b;
    });
    const pager = document.createElement("div"); pager.className = "pager";
    const arrow = (dir) => { const b = document.createElement("button"); b.type = "button"; b.className = "arrow"; b.setAttribute("aria-label", dir < 0 ? "Previous picture" : "Next picture");
      b.innerHTML = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (dir < 0 ? "M9 2 4 7l5 5" : "M5 2l5 5-5 5") + '"/></svg>';
      b.addEventListener("click", () => btns[(cur + dir + btns.length) % btns.length].click()); return b; };
    pager.append(arrow(-1), box, arrow(1)); p.appendChild(pager);
  });
})();

/* ---------- Good to know: tilt and float toward the pointer ---------- */
(() => {
  const items = [...document.querySelectorAll(".good li")];
  items.forEach(li => { const d = document.createElement("div"); d.className = "tilt"; while (li.firstChild) d.appendChild(li.firstChild);
    const b = d.querySelector("b"); if (b) { const rest = [...d.childNodes].filter(n => n !== b); const sp = document.createElement("span"); rest.forEach(n => sp.appendChild(n)); d.appendChild(sp); }
    li.appendChild(d); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;
  document.querySelectorAll(".good .tilt").forEach(c => {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const step = () => {
      x += (tx - x) * .12; y += (ty - y) * .12;
      c.style.setProperty("--rx", (-y * 7).toFixed(2) + "deg"); c.style.setProperty("--ry", (x * 9).toFixed(2) + "deg");
      c.style.setProperty("--px", x.toFixed(3)); c.style.setProperty("--py", y.toFixed(3));
      raf = (Math.abs(tx - x) + Math.abs(ty - y) > .002) ? requestAnimationFrame(step) : 0;
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(step); };
    c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
      c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); go(); });
    c.addEventListener("pointerleave", () => { tx = 0; ty = 0; go(); });
  });
})();

/* ---------- Light / dark switch ---------- */
(() => {
  const root = document.documentElement, b = document.querySelector(".theme");
  const heroes = [...document.querySelectorAll(".hero-img, .hero-blur")];
  const meta = document.querySelector('meta[name="theme-color"]');
  const altNight = "The Spindle listening room at night: a wooden slat wall, a shelf and albums on the wall, a record stand, a turntable, a lamp and speakers";
  const altDay = "The Spindle listening room in daylight: a wooden slat wall, a shelf and albums on the wall, a record stand, a turntable, a lamp and speakers";
  let swapId = 0, swapTimer = 0;
  function swapHero(light) {
    const mine = ++swapId;
    heroes.forEach(el => {
      const want = light ? el.dataset.day : el.dataset.night;
      if (el.getAttribute("src") === want) return;
      const pre = new Image(); pre.src = want;
      (pre.decode ? pre.decode().catch(() => {}) : Promise.resolve()).then(() => {
        if (mine !== swapId) return;
        if (!el.classList.contains("hero-img")) { el.setAttribute("src", want); return; }
        const old = el.cloneNode(); old.removeAttribute("fetchpriority"); old.classList.add("hero-old"); old.setAttribute("aria-hidden", "true"); old.alt = "";
        el.parentNode.insertBefore(old, el.nextSibling);
        el.setAttribute("src", want); el.alt = light ? altDay : altNight;
        requestAnimationFrame(() => requestAnimationFrame(() => { old.style.opacity = "0"; }));
        setTimeout(() => old.remove(), 1000);
      });
    });
  }
  function apply(t, swap) {
    if (swap) { root.classList.add("swapping"); clearTimeout(swapTimer); swapTimer = setTimeout(() => root.classList.remove("swapping"), 700); }
    root.setAttribute("data-theme", t);
    b.setAttribute("aria-pressed", String(t === "light")); b.setAttribute("aria-label", "Light mode");
    meta.setAttribute("content", t === "light" ? "#f5f5f3" : "#0a0a0a");
    if (swap) swapHero(t === "light"); else { const h = document.querySelector(".hero-img"); if (h) h.alt = t === "light" ? altDay : altNight; }
  }
  apply(root.getAttribute("data-theme"), false);
  b.addEventListener("click", () => { const t = root.getAttribute("data-theme") === "light" ? "dark" : "light"; try { localStorage.setItem("theme", t); } catch (e) {} apply(t, true); });
})();

/* ---------- Light protections: no right-click saving, no dragging, no long-press saving ---------- */
(() => {
  const guarded = "img, video, .ph, .frame";
  document.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest(guarded)) e.preventDefault(); });
  document.addEventListener("dragstart", e => { if (e.target.closest && e.target.closest("img, video")) e.preventDefault(); });
  document.querySelectorAll("img").forEach(i => i.setAttribute("draggable", "false"));
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.tagName === "IMG") n.setAttribute("draggable", "false"); }))).observe(document.body, { childList: true, subtree: true });
})();
