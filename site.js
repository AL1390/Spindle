(() => {
  const C = window.SPINDLE;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Loading screen (once per visit) ---------- */
  (function intro() {
    const box = document.getElementById("intro"), v = document.getElementById("introVideo");
    if (!box) return;
    let ended = false;
    const done = () => {
      if (ended) return; ended = true;
      box.classList.add("gone");
      document.dispatchEvent(new Event("spindle:intro-done"));
      setTimeout(() => box.remove(), 900);
    };
    if (((() => { try { return sessionStorage.getItem("spindleIntro"); } catch (e) { return null; } })()) || reduce) { box.remove(); ended = true; queueMicrotask(() => document.dispatchEvent(new Event("spindle:intro-done"))); window.spindleIntroSkipped = true; return; }
    try { sessionStorage.setItem("spindleIntro", "1"); } catch (e) {}
    // Match the loading film to the visitor's light or dark setting when a light version exists.
    v.addEventListener("ended", done);
    v.play().catch(done);
    box.addEventListener("click", done);
    setTimeout(done, 7000);
  })();

  /* ---------- Prices in the visitor's own currency ---------- */
  function currencyForVisitor() {
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "");
    const lang = (navigator.languages && navigator.languages[0]) || navigator.language || "en-US";
    const region = (lang.split("-")[1] || "").toUpperCase();
    const ca = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Whitehorse|Yellowknife|Iqaluit|Glace_Bay|Goose_Bay|Dawson|Dawson_Creek|Fort_Nelson|Creston|Atikokan|Rankin_Inlet|Cambridge_Bay|Inuvik|Swift_Current|Thunder_Bay|Nipigon|Rainy_River|Montreal)$/;
    if (ca.test(tz) || region === "CA") return "CAD";
    if (tz === "Europe/London" || region === "GB") return "GBP";
    if (tz.startsWith("Australia/") || region === "AU") return "AUD";
    const euro = ["DE","FR","ES","IT","NL","BE","AT","IE","PT","FI","GR","LU","SK","SI","EE","LV","LT","MT","CY","HR"];
    if (euro.includes(region)) return "EUR";
    return "USD";
  }
  const cur = currencyForVisitor();
  const p = (C.prices && (C.prices[cur] || C.prices.USD)) || { regular: 9.99, sale: 9.99 };
  // "$9.99" in the US, "$13.99 CAD" in Canada, "9,99 €" in Europe.
  const fmt = (n) => {
    const s = new Intl.NumberFormat(navigator.language || "en-US", { style: "currency", currency: cur, currencyDisplay: "narrowSymbol",
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
    return (cur === "CAD" || cur === "AUD") ? s + " " + cur : s;
  };
  const sale = new Date() < new Date(C.saleEnds);
  document.querySelectorAll('[data-price="sale"]').forEach(el => {
    const t = fmt(sale ? p.sale : p.regular);
    // On the big price, the currency code sits small beside the number.
    if (el.classList.contains("now") && / [A-Z]{3}$/.test(t)) { el.textContent = t.slice(0, -4); const c = document.createElement("small"); c.textContent = t.slice(-3); el.append(c); }
    else el.textContent = t;
  });
  document.querySelectorAll('[data-price="regular"]').forEach(el => { el.textContent = fmt(p.regular); el.hidden = !sale; });
  const names = { USD: "US dollars", CAD: "Canadian dollars", EUR: "euros", GBP: "pounds", AUD: "Australian dollars" };
  const note = document.getElementById("currencyNote");
  if (note) note.textContent = `Shown in ${names[cur]}, the currency you'll pay in. Tax is worked out at checkout.`;
  if (!sale) {
    document.querySelectorAll(".bf, .ends").forEach(el => el.hidden = true);
    document.querySelectorAll(".buy-link").forEach(el => el.firstChild.textContent = "Buy ");
  }

  const cd = document.getElementById("countdown");
  function tick() {
    const ms = new Date(C.saleEnds) - new Date();
    if (!cd || ms <= 0) return;
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
    cd.textContent = d > 0 ? `${d} day${d === 1 ? "" : "s"} and ${h} hour${h === 1 ? "" : "s"} left.` : `${h} h ${m} min left.`;
  }
  tick(); setInterval(tick, 30000);

  /* ---------- Buying, and the printed receipt ---------- */
  const printer = document.getElementById("printer");
  function showReceipt({ email }) {
    const now = new Date();
    document.getElementById("rDate").textContent = now.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    document.getElementById("rEmail").textContent = email || "";
    // The email row is left off rather than printed blank when the store didn't say which email was used.
    document.getElementById("rEmail").parentElement.hidden = !email;
    document.getElementById("rEmail2").textContent = email || "your email";
    printer.hidden = false; printer.classList.remove("go"); void printer.offsetWidth; printer.classList.add("go");
    document.getElementById("rClose").focus();
  }
  // The email the customer typed in Polar's checkout, if Polar's message carries it.
  function emailFrom(detail) {
    const d = detail || {};
    let e = d.customerEmail || d.customer_email || d.email || "";
    if (!e && typeof d.successURL === "string") { try { e = new URL(d.successURL).searchParams.get("customer_email") || ""; } catch (_) {} }
    return typeof e === "string" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : "";
  }
  const closeReceipt = () => { printer.hidden = true; };
  document.getElementById("rClose").addEventListener("click", closeReceipt);
  printer.addEventListener("keydown", e => { if (e.key === "Escape") closeReceipt(); });

  // Polar's checkout opens over the page. If its script didn't load, or the checkout doesn't come up within a few
  // seconds (Polar only shows it on sites added under Settings -> Embedding; elsewhere it stayed a blank white
  // sheet forever), the blank sheet is taken away and Polar's own checkout page opens instead.
  // A creator's code: spindlemac.com/?code=AYIN (or ?ref=AYIN) remembers the code on this browser and adds it to the
  // checkout, where Polar applies the discount and counts the redemption (Polar dashboard -> Discounts).
  const fromLink = new URLSearchParams(location.search).get("code") || new URLSearchParams(location.search).get("ref");
  if (fromLink && /^[A-Za-z0-9_-]{2,24}$/.test(fromLink)) { try { localStorage.setItem("spindleCode", fromLink.toUpperCase()); } catch (_) {} }
  let creatorCode = null;
  try { creatorCode = localStorage.getItem("spindleCode"); } catch (_) {}
  // After the launch price the same link carries the code that comes next (config.js codesAfterSale).
  if (creatorCode && C.codesAfterSale && C.saleEnds && Date.now() >= Date.parse(C.saleEnds) && C.codesAfterSale[creatorCode]) creatorCode = C.codesAfterSale[creatorCode];
  const checkoutLink = () => creatorCode && C.checkoutURL ? C.checkoutURL + (C.checkoutURL.includes("?") ? "&" : "?") + "discount_code=" + encodeURIComponent(creatorCode) : C.checkoutURL;
  if (creatorCode) {
    const note = document.getElementById("currencyNote");
    if (note) { const p = document.createElement("p"); p.className = "acq-note"; p.id = "codeNote"; p.textContent = `Code ${creatorCode} is added at checkout.`; note.after(p); }
  }
  let buying = false;
  function openCheckoutPage() {
    document.querySelectorAll('iframe[src*="polar.sh"]').forEach(f => f.remove());
    document.documentElement.style.overflow = ""; document.body.style.overflow = "";
    location.href = checkoutLink();
  }
  async function buy(e) {
    e.preventDefault();
    if (C.checkoutURL) {
      if (buying) return;
      const Embed = window.Polar && window.Polar.EmbedCheckout;
      if (!Embed) { openCheckoutPage(); return; }
      buying = true;
      const timer = setTimeout(() => { buying = false; openCheckoutPage(); }, 3500);
      try {
        const checkout = await Embed.create(checkoutLink(), { theme: "dark" });
        clearTimeout(timer);
        buying = false;
        checkout.addEventListener("success", (ev) => {
          // The receipt shows here; the license key itself comes by email from Polar.
          ev.preventDefault();
          checkout.close();
          showReceipt({ email: emailFrom(ev.detail) });
        });
      } catch (err) { clearTimeout(timer); buying = false; openCheckoutPage(); }
      return;
    }
    // No store yet: the nav and hero buttons first scroll to the price card; the card's own button shows the demo receipt.
    const card = document.getElementById("get");
    if (!e.currentTarget.closest(".card") && card) { window.spindleScrollTo ? window.spindleScrollTo(card) : card.scrollIntoView({ behavior: "smooth" }); return; }
    showReceipt({ email: "you@example.com" });
  }
  document.querySelectorAll("[data-buy]").forEach(a => a.addEventListener("click", buy));
  document.querySelectorAll("[data-download]").forEach(a => { if (C.downloadURL) a.href = C.downloadURL; });
})();
