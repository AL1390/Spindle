// Light/dark button and the flower for the pages that are not the front page (same rules as min.js).
(() => {
  const root = document.documentElement, look = document.getElementById("look"), system = matchMedia("(prefers-color-scheme: dark)");
  const kept = () => { try { return localStorage.getItem("spindleLook"); } catch (_) { return null; } };
  const paint = (dark) => { root.classList.toggle("dark", dark); look.setAttribute("aria-pressed", dark); document.querySelector('meta[name="theme-color"]').content = dark ? "#0e0e0d" : "#fbfbfa"; };
  let wanted = root.classList.contains("dark");
  const turn = (dark) => {
    wanted = dark;
    document.querySelectorAll(".flower").forEach((f) => f.play().catch(() => {}));
    if (document.startViewTransition) return document.startViewTransition(() => paint(dark)).ready.catch(() => {});
    paint(dark);
  };
  paint(wanted);
  look.onclick = () => { const dark = !wanted; try { dark === system.matches ? localStorage.removeItem("spindleLook") : localStorage.setItem("spindleLook", dark ? "dark" : "light"); } catch (_) {} turn(dark); };
  system.addEventListener("change", (e) => { if (!kept()) turn(e.matches); });
})();
