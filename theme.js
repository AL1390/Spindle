// The dial in the bottom right corner turns the page between sunset (0) and afternoon (1). The dial moves like a
// real knob (dial.js); every frame it moves, paint() sets --p and the page colours. The room pictures that follow the
// theme have a day twin that fades in with --p (next.css).
(function () {
  "use strict";
  var root = document.documentElement, KEY = "spindleTheme";
  var DUSK = { wall: "#140b09", cream: "#f1e9df", dim: "#b2a093", lamp: "#e9a557" };
  var DAY = { wall: "#ece6dd", cream: "#2a1913", dim: "#6f5a4c", lamp: "#a8521f" };
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return "rgb(" + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(",") + ")"; }
  var current = 0;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }

  function paint(p) {
    current = p;
    var s = root.style;
    s.setProperty("--p", p.toFixed(4));
    ["wall", "cream", "dim", "lamp"].forEach(function (k) { s.setProperty("--" + k, mix(DUSK[k], DAY[k], p)); });
    s.setProperty("--ink-rgb", [241, 233, 223].map(function (v, i) { return Math.round(v + ([42, 25, 19][i] - v) * p); }).join(", "));
    meta.content = mix(DUSK.wall, DAY.wall, p);
    root.classList.toggle("day", p > 0.5);
    document.dispatchEvent(new Event("spindle:theme"));
  }
  window.spindleTheme = { day: function () { return current > 0.5; }, p: function () { return current; }, paint: paint };

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var host = document.getElementById("themeDial");
  if (!host || !window.SpindleDial) return;
  paint(saved === "day" ? 1 : 0);
  SpindleDial(host, {
    value: saved === "day" ? "light" : "dark",
    label: "Afternoon theme",
    onProgress: paint,
    onChange: function (v) { try { localStorage.setItem(KEY, v === "light" ? "day" : "dusk"); } catch (e) {} }
  });
  if (window.anime && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    anime.animate(host, { opacity: [0, 1], scale: [0.55, 1], duration: 1000, delay: 1800, ease: "outExpo" });
  } else host.style.opacity = 1;
})();
