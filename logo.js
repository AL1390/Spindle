// The logo in the corner: the idle animation with its black background taken out, frame by frame (a video can't
// be blended into the page reliably in every browser, so each frame is drawn on a canvas with the black made clear).
document.querySelectorAll(".logo").forEach(a => {
  const v = a.querySelector(".logo-src"), cv = a.querySelector(".logo-canvas");
  if (!v || !cv) return;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const still = new Image(); still.src = "assets/logo-dark.png";
  function key() {
    const img = ctx.getImageData(0, 0, cv.width, cv.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const m = Math.max(d[i], d[i + 1], d[i + 2]);
      const a = Math.max(0, Math.min(255, (m - 20) * 1.18));       // video black isn't quite 0: lift it out
      if (a > 0) { const k = 255 / Math.max(1, m); d[i] = Math.min(255, d[i] * k); d[i + 1] = Math.min(255, d[i + 1] * k); d[i + 2] = Math.min(255, d[i + 2] * k); }
      d[i + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
  }
  function drawStill() { if (!still.complete) return; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(still, 0, 0, cv.width, cv.height); key(); }
  still.onload = drawStill;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.remove(); return; }
  let last = -1;
  function frame() {
    if (v.readyState >= 2 && v.currentTime !== last) { last = v.currentTime; ctx.drawImage(v, 0, 0, cv.width, cv.height); key(); }
    (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(frame) : requestAnimationFrame(frame));
  }
  v.play().then(frame).catch(drawStill);
});
