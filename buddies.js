// Spindle buddies: little characters from the room who watch what you do. They look at your pointer, blink, hop
// when you click, and politely close their eyes (turning toward where you type) while you fill in a field.
window.Buddies = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EYES = '<rect class="eye" x="-9" y="-6" width="6" height="12" rx="3" fill="#1b1416"/><rect class="eye" x="3" y="-6" width="6" height="12" rx="3" fill="#1b1416"/>';
  const looks = {
    // The record: black disc, the eyes on its warm label.
    record: `<svg viewBox="-40 -40 80 80"><circle r="36" fill="#171213"/><circle r="30" fill="none" stroke="#2a2124" stroke-width="1.2"/><circle r="24" fill="none" stroke="#2a2124" stroke-width="1"/>
             <circle r="15" fill="#e0874a"/><g class="face" transform="translate(0 0)">${EYES.replaceAll("#1b1416", "#fff3e6")}</g></svg>`,
    // The speaker: an oak box with one big cone.
    speaker: `<svg viewBox="-40 -40 80 80"><rect x="-26" y="-36" width="52" height="72" rx="9" fill="#c99b67"/><rect x="-21" y="-31" width="42" height="62" rx="6" fill="#1d1719"/>
              <circle cy="12" r="13" fill="#2c2427"/><circle cy="12" r="5" fill="#3c3236"/><g class="face" transform="translate(0 -14)">${EYES.replaceAll("#1b1416", "#efe4d6")}</g></svg>`,
    // The lamp: an amber dome on a brass stem.
    lamp: `<svg viewBox="-40 -40 80 80"><rect x="-2.5" y="6" width="5" height="26" fill="#b88a3f"/><ellipse cy="34" rx="16" ry="4" fill="#b88a3f"/>
           <path d="M-26 10 Q-28 -34 0 -36 Q28 -34 26 10 Z" fill="#f3b562"/><path d="M-26 10 Q0 16 26 10" fill="none" stroke="#e0874a" stroke-width="3"/><g class="face" transform="translate(0 -10)">${EYES}</g></svg>`,
    // The sleeve: a square card with a tiny record peeking out.
    sleeve: `<svg viewBox="-40 -40 80 80"><circle cx="14" cy="-4" r="26" fill="#171213"/><rect x="-34" y="-30" width="58" height="58" rx="5" fill="#efe4d6"/>
             <rect x="-34" y="-30" width="58" height="58" rx="5" fill="none" stroke="#d8c6b1"/><g class="face" transform="translate(-5 -2)">${EYES}</g></svg>`
  };
  const all = [];

  function place(kind, anchor, css) {
    const host = typeof anchor === "string" ? document.querySelector(anchor) : anchor;
    if (!host) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const b = document.createElement("div");
    b.className = "buddy buddy-" + kind;
    b.setAttribute("aria-hidden", "true");
    Object.assign(b.style, css);
    b.innerHTML = looks[kind];
    host.appendChild(b);
    all.push({ el: b, face: b.querySelector(".face"), base: b.querySelector(".face").getAttribute("transform") });
  }

  let shut = false, caret = null, px = innerWidth / 2, py = innerHeight / 2;
  function update() {
    for (const b of all) {
      const r = b.el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const tx = caret ? caret.x : px, ty = caret ? caret.y : py;
      const dx = tx - cx, dy = ty - cy, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260) * 4.5;
      b.face.setAttribute("transform", `${b.base} translate(${(dx / d * k).toFixed(2)} ${(dy / d * k).toFixed(2)})`);
      // While you type, the whole buddy turns toward the letters, eyes shut.
      b.el.style.rotate = caret ? `${Math.max(-12, Math.min(12, dx / 40)).toFixed(1)}deg` : "0deg";
      b.el.classList.toggle("shut", shut);
    }
  }
  addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; if (!caret) update(); }, { passive: true });
  addEventListener("scroll", () => update(), { passive: true });

  // Where the text cursor is inside a field, roughly: the field's left edge plus the width of what's typed.
  const measure = document.createElement("canvas").getContext("2d");
  function caretPoint(el) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    measure.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const text = (el.value || "").slice(0, el.selectionStart ?? (el.value || "").length).split("\n").pop();
    const w = Math.min(r.width - 12, measure.measureText(text).width);
    return { x: r.left + parseFloat(cs.paddingLeft || 0) + w, y: r.top + r.height / 2 };
  }
  function typing(e) {
    const el = e.target;
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || el.type === "checkbox" || el.type === "radio") return;
    shut = true; caret = caretPoint(el); update();
  }
  document.addEventListener("focusin", typing);
  document.addEventListener("input", typing);
  document.addEventListener("keyup", typing);
  document.addEventListener("focusout", () => { shut = false; caret = null; setTimeout(update, 120); });

  // Blinking, now and then, each on its own clock.
  if (!reduce) {
    for (const b of all) blinkLoop(b);
  }
  function blinkLoop(b) {
    setTimeout(() => { if (!shut) { b.el.classList.add("shut"); setTimeout(() => { if (!shut) b.el.classList.remove("shut"); }, 140); } blinkLoop(b); }, 2600 + Math.random() * 4200);
  }

  // A click makes the nearest one hop.
  addEventListener("click", e => {
    let best = null, bd = 1e9;
    for (const b of all) { const r = b.el.getBoundingClientRect(); const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); if (d < bd) { bd = d; best = b; } }
    if (best && bd < 520) hop(best);
  });
  function hop(b) { if (reduce) return; b.el.classList.add("hop"); setTimeout(() => b.el.classList.remove("hop"), 360); }

  function init(spots) { spots.forEach(s => place(...s)); if (!reduce) all.forEach(blinkLoop); update(); }
  return {
    init,
    cheer() { all.forEach((b, i) => setTimeout(() => hop(b), i * 90)); }
  };
})();

document.addEventListener("DOMContentLoaded", () => {
  const spots = [];
  if (document.querySelector(".deck")) spots.push(["record", ".deck", { left: "-30px", top: "-34px" }]);
  if (document.querySelector(".sleeve-back")) spots.push(["speaker", ".sleeve-back", { right: "clamp(8px, 4vw, 40px)", top: "56px" }]);
  if (document.querySelector(".lamp-row")) spots.push(["lamp", ".lamp-row", { right: "0", top: "-86px" }]);
  if (document.querySelector(".ticket")) spots.push(["sleeve", ".ticket", { left: "-38px", bottom: "-26px" }]);
  if (document.querySelector(".fb-card")) spots.push(["record", ".fb-card", { right: "-28px", top: "-40px" }], ["lamp", ".fb-card", { left: "-34px", bottom: "40px" }]);
  window.Buddies.init(spots);
});
