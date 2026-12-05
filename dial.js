// Daylight Dial, ported to plain JavaScript from "Daylight Dial" by Louis Studios (21st.dev), with the pixel moon
// swapped for a pixel sunset. Turn it clockwise: evening becomes day. Canvas 2D, no dependencies.
//
//   const dial = SpindleDial(element, { value: "light", onChange(v) {}, onProgress(p) {} })
//   p goes from 0 (evening) to 1 (day) every frame the knob moves.
(function () {
  "use strict";
  var STAGE = 580, CY_OFF = 24.5, R_BEZEL = 178, R_FACE = 151, R_TICK_IN = 127, R_TICK_OUT = 146.5, TICKS = 96;
  var R_BAR_IN = 79, R_BAR_OUT = 126, BAR_W = 13, R_DOTS = 213, DOT_R = 6.4, DOT_COUNT = 15, DOT_STEP = 9.2;
  var A_DARK = -55.5, A_LIGHT = 55.5, CELL = 11.2, CELL_SIZE = 10.6;

  var NIGHT_ACCENT = "#ff9a63", DAY_ACCENT = "#f0c875", NIGHT_BG = "#17121c", DAY_BG = "#d3d0c9";
  var NIGHT_FACE_TOP = "#4d474f", NIGHT_FACE_BOTTOM = "#2b2630", DAY_FACE_TOP = "#f6f5f1", DAY_FACE_BOTTOM = "#e6e0d3";
  var NIGHT_BEZEL = "#060507", DAY_BEZEL = "#c4c3bf", NIGHT_TICK = "#716c73", DAY_TICK = "#c6c3bc";
  var NIGHT_DOT = "#241d27", DAY_DOT = "#bbb6ad", NIGHT_SHADOW = "#000000", DAY_SHADOW = "#8f8b82";
  // Pixel sunset tones: pale peach, orange, rose, dusk purple, horizon glow.
  var EVENING_COLORS = ["#ffd9a8", "#ff9a5a", "#e8566c", "#6b4fa8", "#fff2d6"];
  // Pixel sun tones: highlight, yellow, orange, red, shade, ray light, ray dark.
  var SUN_COLORS = ["#f9f0b6", "#f0ca66", "#e49e4a", "#d0754c", "#a9574e", "#e69c4e", "#cf7349"];

  // The sunset: a half sun on a flat horizon, its reflection in bars below, a couple of clouds.
  function eveningCells() {
    var c = [], x, y;
    for (y = -2; y <= 2; y++) {
      var half = Math.floor(Math.sqrt(29 - (y - 3) * (y - 3)));
      for (x = -half; x <= half; x++) c.push({ x: x, y: y, t: y <= -1 ? 0 : y <= 1 ? 1 : 2 });
    }
    // The horizon: one clean line under the sun.
    for (x = -7; x <= 7; x++) c.push({ x: x, y: 3, t: 4 });
    // The sun's little rays on top, as on the day sun.
    [[0, -6], [0, -5], [-4, -4], [-3, -3], [4, -4], [3, -3], [-7, 0], [-6, 0], [7, 0], [6, 0]].forEach(function (p) { c.push({ x: p[0], y: p[1], t: 0 }); });
    return c;
  }
  var SUN_ROWS = [
    [-8, "0k"], [-7, "0k"], [-6, "-6k 6k"], [-5, "-5k -1y 0y 1o 5k"], [-4, "-3y -2y -1y 0y 1o 2o 3o"],
    [-3, "-4y -3y -2w -1w 0y 1o 2o 3o 4r"], [-2, "-4y -3y -2w -1y 0y 1o 2o 3o 4r"],
    [-1, "-5y -4y -3y -2y -1o 0o 1o 2o 3o 4r 5r"],
    [0, "-8k -7k -5y -4y -3o -2o -1o 0o 1o 2o 3r 4r 5d 7q 8q"], [1, "-5o -4o -3o -2o -1o 0o 1o 2r 3r 4r 5d"],
    [2, "-4o -3o -2o -1o 0o 1r 2r 3r 4d"], [3, "-4o -3o -2o -1r 0r 1r 2r 3d 4d"], [4, "-3r -2r -1r 0r 1r 2d 3d"],
    [5, "-5k -1r 0d 1d 5q"], [6, "-6k 6q"], [7, "0q"], [8, "0q"]
  ];
  var SUN_TONE = { w: 0, y: 1, o: 2, r: 3, d: 4, k: 5, q: 6 };
  function sunCells() {
    var out = [];
    SUN_ROWS.forEach(function (r) {
      r[1].split(" ").forEach(function (tok) { out.push({ x: parseInt(tok, 10), y: r[0], t: SUN_TONE[tok.slice(-1)] }); });
    });
    return out;
  }
  // Each particle starts on a sunset cell and ends on a sun cell; pairs matched shortest first.
  var PARTICLES = (function () {
    var moon = eveningCells(), sun = sunCells(), pairs = [];
    moon.forEach(function (m, i) { sun.forEach(function (s, j) { pairs.push([(m.x - s.x) * (m.x - s.x) + (m.y - s.y) * (m.y - s.y) + 0.001 * (i + j), i, j]); }); });
    pairs.sort(function (a, b) { return a[0] - b[0]; });
    var usedM = {}, usedS = {}, out = [];
    pairs.forEach(function (p) {
      var i = p[1], j = p[2];
      if (usedM[i] || usedS[j]) return;
      usedM[i] = usedS[j] = true;
      out.push({ mx: moon[i].x, my: moon[i].y, mt: moon[i].t, sx: sun[j].x, sy: sun[j].y, st: sun[j].t });
    });
    sun.forEach(function (s, j) {
      if (usedS[j]) return;
      var best = 0, bd = Infinity;
      moon.forEach(function (m, i) { var d = (m.x - s.x) * (m.x - s.x) + (m.y - s.y) * (m.y - s.y); if (d < bd) { bd = d; best = i; } });
      out.push({ mx: moon[best].x, my: moon[best].y, mt: moon[best].t, sx: s.x, sy: s.y, st: s.t });
    });
    // Evening cells that found no partner stay behind as extra pixels that fade into the sun's rays.
    moon.forEach(function (m, i) {
      if (usedM[i]) return;
      var best = 0, bd = Infinity;
      sun.forEach(function (s, j) { var d = (m.x - s.x) * (m.x - s.x) + (m.y - s.y) * (m.y - s.y); if (d < bd) { bd = d; best = j; } });
      out.push({ mx: m.x, my: m.y, mt: m.t, sx: sun[best].x, sy: sun[best].y, st: sun[best].t });
    });
    return out;
  })();

  var colourCache = {}, probe = null;
  function rgba(c) {
    if (colourCache[c]) return colourCache[c];
    var v = [0, 0, 0, 1], s = c.trim(), hex = /^#([0-9a-f]{3,8})$/i.exec(s), fn = /^rgba?\(([^)]+)\)$/i.exec(s);
    if (hex) {
      var h = hex[1];
      if (h.length <= 4) h = h.split("").map(function (x) { return x + x; }).join("");
      v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    } else if (fn) {
      var p = fn[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      v = [p[0], p[1], p[2], p[3] == null ? 1 : p[3]];
    } else {
      if (!probe) probe = document.createElement("canvas").getContext("2d");
      probe.fillStyle = "#000000"; probe.fillStyle = s;
      var n = String(probe.fillStyle);
      if (n !== s) v = rgba(n);
    }
    colourCache[c] = v;
    return v;
  }
  function mix(a, b, t, alpha) {
    if (alpha === undefined) alpha = 1;
    var A = rgba(a), B = rgba(b), k = Math.min(1, Math.max(0, t));
    return "rgba(" + Math.round(A[0] + (B[0] - A[0]) * k) + "," + Math.round(A[1] + (B[1] - A[1]) * k) + "," + Math.round(A[2] + (B[2] - A[2]) * k) + "," + ((A[3] + (B[3] - A[3]) * k) * alpha).toFixed(3) + ")";
  }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function rad(d) { return d * Math.PI / 180; }
  function pOf(a) { return (a - A_DARK) / (A_LIGHT - A_DARK); }
  function angleOf(p) { return A_DARK + (A_LIGHT - A_DARK) * p; }
  function morphTarget(p, dir) { var s = 0.06 * dir; return smooth(0.35 - s, 0.65 - s, p); }
  function dotTarget(i, angle) {
    var a = -((DOT_COUNT - 1) / 2) * DOT_STEP + i * DOT_STEP, d = Math.abs(a - angle) / DOT_STEP;
    return d < 1 ? 1 - 0.62 * d * d * (3 - 2 * d) : Math.max(0, 0.38 * (1.6 - d) / 0.6);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
    ctx.fill();
  }

  var SPRING_HELD = [26, 0.5], SPRING_FREE = [17, 0.6];
  var PIXEL_FAST = 50, PIXEL_SLOW = 8.5, PIXEL_HOP = 30, PIXEL_DAMP = 0.72, DOT_FADE = 0.12, TINT_LAG = 0.045, STEP = 1 / 240;

  window.SpindleDial = function (root, opts) {
    opts = opts || {};
    var nightColor = opts.nightColor || NIGHT_ACCENT, dayColor = opts.dayColor || DAY_ACCENT;
    var start = opts.value === "dark" ? 0 : 1;
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;left:-60%;top:-60%;width:220%;height:220%;display:block;pointer-events:none";   // bigger than the knob, so its glow is never cut off
    var knob = document.createElement("div");
    knob.setAttribute("role", "switch");
    knob.setAttribute("aria-label", opts.label || "Light theme");
    knob.setAttribute("aria-checked", start === 1 ? "true" : "false");
    knob.tabIndex = 0;
    knob.style.cssText = "position:absolute;border-radius:50%;outline:none;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab";
    if (getComputedStyle(root).position === "static") root.style.position = "relative";   // a fixed or absolute host keeps its own
    root.appendChild(canvas); root.appendChild(knob);
    var ctx = canvas.getContext("2d");

    var N = PARTICLES.length;
    var s = {
      angle: angleOf(start), vel: 0, target: angleOf(start), held: false, tint: start, dir: 0,
      m: new Float32Array(N).fill(smooth(0.35, 0.65, start)), mv: new Float32Array(N),
      g: new Float32Array(N).fill(smooth(0.35, 0.65, start)), gv: new Float32Array(N),
      heat: new Float32Array(DOT_COUNT), settleAt: 0, committed: start === 1 ? "light" : "dark"
    };
    var W = 0, H = 0, raf = 0, running = false, last = 0, acc = 0, lastP = -1, focusRing = false, grabbing = false, visible = true;
    var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    function layout() {
      W = root.offsetWidth; H = root.offsetHeight;      // layout size: a scale animation on the host must not shrink the knob
      var k = Math.min(W, H) / STAGE, d = 2 * R_BEZEL * k;
      knob.style.width = knob.style.height = d + "px";
      knob.style.left = (W / 2 - d / 2) + "px";
      knob.style.top = (H / 2 + CY_OFF * k - d / 2) + "px";
      kick();
    }
    new ResizeObserver(layout).observe(root);

    function step(dt) {
      if (reduced) {
        s.angle = s.target; s.vel = 0;
        var Mr = smooth(0.35, 0.65, clamp01(pOf(s.angle)));
        s.m.fill(Mr); s.mv.fill(0); s.g.fill(Mr); s.gv.fill(0);
        for (var q = 0; q < DOT_COUNT; q++) s.heat[q] = dotTarget(q, s.angle);
        s.tint = clamp01(pOf(s.angle)); s.dir = 0;
        return;
      }
      if (s.settleAt && performance.now() >= s.settleAt && !s.held) { s.settleAt = 0; s.target = angleOf(pOf(s.target) >= 0.5 ? 1 : 0); }
      var sp = s.held ? SPRING_HELD : SPRING_FREE, w0 = sp[0], z = sp[1];
      s.vel += (-w0 * w0 * (s.angle - s.target) - 2 * z * w0 * s.vel) * dt;
      s.angle += s.vel * dt;
      var p = clamp01(pOf(s.angle));
      var want = s.vel > 40 ? 1 : s.vel < -40 ? -1 : 0;
      s.dir += (want - s.dir) * (1 - Math.exp(-dt / 0.05));
      var M = morphTarget(p, s.dir), tip = rad(s.angle), tx = Math.sin(tip) * 9, ty = -Math.cos(tip) * 9;
      for (var i = 0; i < N; i++) {
        var pq = PARTICLES[i], m = s.m[i];
        var px = pq.mx + (pq.sx - pq.mx) * m, py = pq.my + (pq.sy - pq.my) * m;
        var dist = Math.min(1, Math.hypot(px - tx, py - ty) / 17);
        var w = PIXEL_FAST + (PIXEL_SLOW - PIXEL_FAST) * dist;
        s.gv[i] += (-w * w * (s.g[i] - M) - 2 * w * s.gv[i]) * dt;
        s.g[i] += s.gv[i] * dt;
        var a2 = -PIXEL_HOP * PIXEL_HOP * (m - s.g[i]) - 2 * PIXEL_DAMP * PIXEL_HOP * s.mv[i];
        s.mv[i] += a2 * dt;
        s.m[i] += s.mv[i] * dt;
      }
      s.tint += (p - s.tint) * (1 - Math.exp(-dt / TINT_LAG));
      var fade = Math.exp(-dt / DOT_FADE);
      for (var d = 0; d < DOT_COUNT; d++) s.heat[d] = Math.max(dotTarget(d, s.angle), s.heat[d] * fade);
    }

    function commitIfResting() {
      if (s.held || s.settleAt) return;
      if (Math.abs(s.vel) > 2 || Math.abs(s.angle - s.target) > 0.4) return;
      var end = s.target >= 0 ? "light" : "dark";
      if (end !== s.committed) {
        s.committed = end;
        knob.setAttribute("aria-checked", end === "light" ? "true" : "false");
        if (opts.onChange) opts.onChange(end);
      }
    }
    function isSettled() {
      if (s.held || s.settleAt) return false;
      if (Math.abs(s.vel) > 0.02 || Math.abs(s.angle - s.target) > 0.01) return false;
      var M = morphTarget(clamp01(pOf(s.angle)), s.dir);
      if (Math.abs(s.dir) > 0.001) return false;
      for (var i = 0; i < N; i++) if (Math.abs(s.m[i] - M) > 0.0005 || Math.abs(s.mv[i]) > 0.002 || Math.abs(s.g[i] - M) > 0.0005) return false;
      for (var d = 0; d < DOT_COUNT; d++) if (Math.abs(s.heat[d] - dotTarget(d, s.angle)) > 0.002) return false;
      return Math.abs(s.tint - clamp01(pOf(s.angle))) <= 0.0005;
    }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now; acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
      commitIfResting();
      var p = clamp01(pOf(s.angle));
      if (Math.abs(p - lastP) > 1e-5) { lastP = p; if (opts.onProgress) opts.onProgress(p); }
      draw();
      if (!isSettled() && visible) raf = requestAnimationFrame(frame);
      else { running = false; last = 0; acc = 0; }
    }
    function kick() { if (!running) draw(); if (running || !visible) return; running = true; raf = requestAnimationFrame(frame); }
    document.addEventListener("visibilitychange", function () { visible = !document.hidden; if (visible) kick(); });

    function draw() {
      if (!W || !H) return;
      var dpr = Math.min(3, window.devicePixelRatio || 1), bw = Math.round(W * 2.2 * dpr), bh = Math.round(H * 2.2 * dpr);
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
      var u = Math.min(W, H) / STAGE * dpr, ox = bw / 2, oy = bh / 2 + CY_OFF * u;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, bw, bh); ctx.setTransform(u, 0, 0, u, ox, oy);
      var p = clamp01(pOf(s.angle)), accent = mix(nightColor, dayColor, p), ang = rad(s.angle), sinA = Math.sin(ang), cosA = Math.cos(ang);
      var gx = sinA * R_DOTS, gy = -cosA * R_DOTS, reach = 85 - 15 * p, gr = reach * 3, gs = 0.62 + 0.38 * p, f, i;
      var glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      [0, 0.06, 0.14, 0.25, 0.38, 0.52, 0.68, 0.84].forEach(function (f) { glow.addColorStop(f, mix(nightColor, dayColor, p, gs * Math.exp(-f * 3))); });
      glow.addColorStop(1, mix(nightColor, dayColor, p, 0));
      ctx.fillStyle = glow; ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      var coreR = 26 + 6 * p, core = ctx.createRadialGradient(gx, gy, 0, gx, gy, coreR);
      core.addColorStop(0, mix(nightColor, dayColor, p, 0.55 + 0.35 * p));
      core.addColorStop(0.5, mix(nightColor, dayColor, p, 0.2 + 0.25 * p));
      core.addColorStop(1, mix(nightColor, dayColor, p, 0));
      ctx.fillStyle = core; ctx.fillRect(gx - coreR, gy - coreR, coreR * 2, coreR * 2);

      var sf = s.tint, dotBase = mix(NIGHT_DOT, DAY_DOT, sf);
      for (i = 0; i < DOT_COUNT; i++) {
        var a = rad(-((DOT_COUNT - 1) / 2) * DOT_STEP + i * DOT_STEP), x = Math.sin(a) * R_DOTS, y = -Math.cos(a) * R_DOTS, h = s.heat[i];
        if (h > 0.02) {
          var halo = ctx.createRadialGradient(x, y, 0, x, y, DOT_R * 3.2);
          halo.addColorStop(0, mix(nightColor, dayColor, p, 0.55 * h)); halo.addColorStop(1, mix(nightColor, dayColor, p, 0));
          ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, DOT_R * 3.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = mix(dotBase, accent, h * h * (3 - 2 * h));
        ctx.beginPath(); ctx.arc(x, y, DOT_R, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save();
      ctx.shadowColor = mix(NIGHT_SHADOW, DAY_SHADOW, sf, 0.55 - 0.2 * sf); ctx.shadowBlur = (22 - 8 * sf) * u; ctx.shadowOffsetY = 3 * u;
      var bez = ctx.createRadialGradient(0, 0, R_FACE, 0, 0, R_BEZEL);
      bez.addColorStop(0, mix(NIGHT_BEZEL, DAY_BEZEL, sf)); bez.addColorStop(0.75, mix(NIGHT_BEZEL, DAY_BEZEL, sf)); bez.addColorStop(1, mix(NIGHT_BEZEL, DAY_BG, sf, 1));
      ctx.fillStyle = bez; ctx.beginPath(); ctx.arc(0, 0, R_BEZEL, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      var lip = ctx.createLinearGradient(0, -R_BEZEL, 0, R_BEZEL);
      lip.addColorStop(0, mix(NIGHT_BEZEL, "#eeede9", sf, 0.9 * sf)); lip.addColorStop(0.5, mix(NIGHT_BEZEL, "#eeede9", sf, 0));
      ctx.strokeStyle = lip; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, R_BEZEL - 0.8, 0, Math.PI * 2); ctx.stroke();
      var face = ctx.createLinearGradient(0, -R_FACE, 0, R_FACE);
      face.addColorStop(0, mix(NIGHT_FACE_TOP, DAY_FACE_TOP, sf)); face.addColorStop(1, mix(NIGHT_FACE_BOTTOM, DAY_FACE_BOTTOM, sf));
      ctx.fillStyle = face; ctx.beginPath(); ctx.arc(0, 0, R_FACE, 0, Math.PI * 2); ctx.fill();
      var sheen = ctx.createRadialGradient(-10, -40, 0, 0, -10, R_FACE);
      sheen.addColorStop(0, mix(NIGHT_FACE_TOP, "#ffffff", sf, 0.1 + 0.55 * sf)); sheen.addColorStop(1, mix(NIGHT_FACE_TOP, "#ffffff", sf, 0));
      ctx.fillStyle = sheen; ctx.beginPath(); ctx.arc(0, 0, R_FACE, 0, Math.PI * 2); ctx.fill();
      var tg = ctx.createLinearGradient(0, -R_FACE, 0, R_FACE);
      tg.addColorStop(0, mix(NIGHT_TICK, DAY_TICK, sf, 0.95)); tg.addColorStop(1, mix(NIGHT_TICK, DAY_TICK, sf, 0.5 + 0.4 * sf));
      ctx.strokeStyle = tg; ctx.lineWidth = 2.3; ctx.lineCap = "butt"; ctx.beginPath();
      for (i = 0; i < TICKS; i++) { var t = ang + i / TICKS * Math.PI * 2, tsx = Math.sin(t), tcy = -Math.cos(t); ctx.moveTo(tsx * R_TICK_IN, tcy * R_TICK_IN); ctx.lineTo(tsx * R_TICK_OUT, tcy * R_TICK_OUT); }
      ctx.stroke();
      if (sf > 0.02) {
        ctx.strokeStyle = mix(DAY_FACE_TOP, "#ffffff", sf, 0.85 * sf); ctx.lineWidth = 1.3; ctx.beginPath();
        for (i = 0; i < TICKS; i++) { var t2 = ang + (i + 0.42) / TICKS * Math.PI * 2, s2 = Math.sin(t2), c2 = -Math.cos(t2); ctx.moveTo(s2 * R_TICK_IN, c2 * R_TICK_IN); ctx.lineTo(s2 * R_TICK_OUT, c2 * R_TICK_OUT); }
        ctx.stroke();
      }
      ctx.strokeStyle = mix("#000000", "#b9b6ae", sf, 0.45); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R_FACE - 0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = BAR_W; ctx.lineCap = "round"; ctx.beginPath();
      ctx.moveTo(sinA * (R_BAR_IN + BAR_W / 2), -cosA * (R_BAR_IN + BAR_W / 2)); ctx.lineTo(sinA * (R_BAR_OUT - BAR_W / 2), -cosA * (R_BAR_OUT - BAR_W / 2)); ctx.stroke();
      for (i = 0; i < N; i++) {
        var q = PARTICLES[i], m = s.m[i], mc = clamp01(m);
        var px = (q.mx + (q.sx - q.mx) * m) * CELL, py = (q.my + (q.sy - q.my) * m) * CELL, sz = CELL_SIZE * (1 - 0.1 * Math.sin(Math.PI * mc));
        ctx.fillStyle = mix(EVENING_COLORS[q.mt], SUN_COLORS[q.st], smooth(0.3, 0.7, s.g[i]));
        roundRect(ctx, px - sz / 2, py - sz / 2, sz, sz, 1.5);
      }
      if (focusRing) { ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R_BEZEL + 7, 0, Math.PI * 2); ctx.stroke(); }
    }

    // Input: drag round, click to flip, wheel and arrow keys nudge, then it springs to the nearer end.
    var drag = null;
    function pointerAngle(e) {
      var r = root.getBoundingClientRect(), k = Math.min(W, H) / STAGE, sc = r.width / (W || 1);
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2 + CY_OFF * k * sc);
      return { a: Math.atan2(dx, -dy) * 180 / Math.PI, d: Math.hypot(dx, dy) };
    }
    function rubber(a) {
      if (a > A_LIGHT) return A_LIGHT + Math.min(14, (a - A_LIGHT) * 0.22);
      if (a < A_DARK) return A_DARK - Math.min(14, (A_DARK - a) * 0.22);
      return a;
    }
    function toggle() { s.settleAt = 0; s.held = false; s.target = angleOf(pOf(s.target) >= 0.5 ? 0 : 1); kick(); }
    function nudge(dp) { s.held = false; s.target = angleOf(Math.min(1.08, Math.max(-0.08, pOf(s.target) + dp))); s.settleAt = performance.now() + 380; kick(); }
    knob.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      var a = pointerAngle(e).a;
      drag = { id: e.pointerId, last: a, raw: s.angle, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false };
      try { knob.setPointerCapture(e.pointerId); } catch (x) {}
      s.settleAt = 0; grabbing = true; knob.style.cursor = "grabbing";
    });
    knob.addEventListener("pointermove", function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return;
      drag.moved = true;
      var pa = pointerAngle(e), k = Math.min(W, H) / STAGE;
      if (pa.d < 14 * k) return;
      var delta = pa.a - drag.last;
      if (delta > 180) delta -= 360; if (delta < -180) delta += 360;
      drag.last = pa.a; drag.raw += delta; s.held = true; s.target = rubber(drag.raw); kick();
    });
    function endDrag(e) {
      if (!drag || drag.id !== e.pointerId) return;
      var d = drag; drag = null; grabbing = false; knob.style.cursor = "grab"; s.held = false;
      if (!d.moved && performance.now() - d.t0 < 600 && e.type === "pointerup") { toggle(); return; }
      var proj = pOf(s.angle) + s.vel / (A_LIGHT - A_DARK) * 0.12;
      s.target = angleOf(proj >= 0.5 ? 1 : 0); kick();
    }
    knob.addEventListener("pointerup", endDrag); knob.addEventListener("pointercancel", endDrag);
    knob.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === " " || k === "Enter") { e.preventDefault(); if (!e.repeat) toggle(); }
      else if (k === "ArrowRight" || k === "ArrowUp") { e.preventDefault(); nudge(0.34); }
      else if (k === "ArrowLeft" || k === "ArrowDown") { e.preventDefault(); nudge(-0.34); }
      else if (k === "Home" || k === "End") { e.preventDefault(); s.settleAt = 0; s.held = false; s.target = angleOf(k === "End" ? 1 : 0); kick(); }
    });
    knob.addEventListener("focus", function () { try { focusRing = knob.matches(":focus-visible"); } catch (x) { focusRing = true; } kick(); });
    knob.addEventListener("blur", function () { focusRing = false; kick(); });
    knob.addEventListener("wheel", function (e) {
      e.preventDefault();
      var unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, dy = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : -e.deltaX) * unit;
      nudge(Math.max(-0.3, Math.min(0.3, -dy / 420)));
    }, { passive: false });

    layout();
    if (opts.onProgress) opts.onProgress(start);
    return {
      set: function (v) { s.settleAt = 0; s.held = false; s.target = angleOf(v === "light" ? 1 : 0); kick(); },
      progress: function () { return clamp01(pOf(s.angle)); }
    };
  };
})();
