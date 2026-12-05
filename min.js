(() => {
  "use strict";
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // [category, [[view, [[label, file base]]]]]
  const SHOTS = window.SHOTS;
  let set = 0, view = 0, item = 0, night = false, ticket = 0;
  const items = () => SHOTS[set][1][view][1];
  const mode = () => (night ? "dark" : "light");
  const tabs = $("#tabs"), views = $("#views"), thumbs = $("#thumbs"), stage = $("#stage"), cap = $("#cap"), dn = $("#dn");
  function show() {
    const [label, base] = items()[item], mine = ++ticket;
    const img = new Image();
    img.src = `pics/${base}-${mode()}.jpg`;
    img.alt = `${label}, ${night ? "Dark Mode" : "Light Mode"}`;
    img.decode().catch(() => {}).then(() => {
      if (mine !== ticket) return;
      stage.append(img); stage.dataset.full = img.getAttribute("src");
      requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add("on")));
      setTimeout(() => { if (img.isConnected) while (img.previousElementSibling) img.previousElementSibling.remove(); }, 800);
      cap.textContent = img.alt;
    });
    [...thumbs.children].forEach((b, i) => { b.setAttribute("aria-pressed", i === item); b.firstChild.src = `pics/t/${items()[i][1]}-${mode()}.jpg`; });
  }
  function fill() {
    thumbs.replaceChildren(...items().map(([label], i) => {
      const b = document.createElement("button"), m = new Image();
      b.type = "button"; b.title = label; b.setAttribute("aria-label", label); m.alt = ""; m.loading = "lazy"; b.append(m);
      b.onclick = () => { item = i; show(); };
      return b;
    }));
    thumbs.scrollLeft = 0;
    show();
  }
  function fillViews() {
    const list = SHOTS[set][1];
    views.replaceChildren(...(list.length < 2 ? [] : list.map(([name], i) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = name; b.setAttribute("aria-pressed", i === view);
      b.onclick = () => {
        if (i === view) return;
        // Stay on the same choice when the other view has it.
        const was = items()[item][0]; view = i; item = Math.max(0, items().findIndex(([l]) => l === was));
        [...views.children].forEach((o, k) => o.setAttribute("aria-pressed", k === i));
        swap(fill);
      };
      return b;
    })));
  }
  function swap(then) { thumbs.classList.add("swap"); setTimeout(() => { then(); thumbs.classList.remove("swap"); }, reduce ? 0 : 280); }
  SHOTS.forEach(([name], i) => {
    const b = document.createElement("button");
    b.type = "button"; b.role = "tab"; b.textContent = name; b.setAttribute("aria-selected", i === 0);
    b.onclick = () => { if (i === set) return; set = i; view = 0; item = 0; [...tabs.children].forEach((o, k) => o.setAttribute("aria-selected", k === i)); fillViews(); swap(fill); };
    tabs.append(b);
  });
  dn.onclick = () => { night = !night; dn.setAttribute("aria-pressed", night); show(); };
  fillViews(); fill();

  if (reduce) $(".flower").removeAttribute("autoplay"), $(".flower").pause();

  const seen = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause();
    if (!v.getAttribute("src")) v.src = v.dataset.src;
    if (reduce) v.controls = true; else v.play().catch(() => { v.controls = true; });
  }), { threshold: .25 });
  $$("video[data-src]").forEach((v) => seen.observe(v));

  const light = $("#light"), big = light.querySelector("img"), close = light.querySelector("button");
  let from = null;
  const shut = () => { light.classList.remove("on"); setTimeout(() => { light.hidden = true; document.body.style.overflow = ""; from && from.focus(); }, reduce ? 0 : 350); };
  $$(".zoom").forEach((z) => z.addEventListener("click", () => {
    from = z; big.src = z.dataset.full; big.alt = z.getAttribute("aria-label");
    big.decode().catch(() => {}).then(() => { light.hidden = false; document.body.style.overflow = "hidden"; requestAnimationFrame(() => requestAnimationFrame(() => light.classList.add("on"))); close.focus(); });
  }));
  light.addEventListener("click", shut);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !light.hidden) shut(); });
})();
