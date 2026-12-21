// "And so much more": the other features come at you all at once, from everywhere, and loop. No controls.
(function () {
  var stage = document.getElementById("flyStage");
  if (!stage) return;
  var names = Array.prototype.map.call(document.querySelectorAll("#more .more dt"), function (d) { return d.textContent; });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { stage.classList.add("still"); return; }
  var COLS = innerWidth < 700 ? 2 : 4, ROWS = innerWidth < 700 ? 7 : 4;
  var cells = [];
  for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) cells.push([c, r]);
  for (var i = cells.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
  cells.forEach(function (cell, k) {
    var s = document.createElement("span");
    s.textContent = names[k % names.length];
    s.style.left = ((cell[0] + 0.3 + Math.random() * 0.4) / COLS * 100) + "%";
    s.style.top = ((cell[1] + 0.2 + Math.random() * 0.6) / ROWS * 100) + "%";
    var d = 7 + Math.random() * 3;
    s.style.setProperty("--d", d.toFixed(2) + "s");
    s.style.setProperty("--w", (-Math.random() * d).toFixed(2) + "s");
    stage.appendChild(s);
  });
  new IntersectionObserver(function (e) { stage.classList.toggle("off", !e[0].isIntersecting); }).observe(stage);
})();
