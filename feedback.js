(() => {
  // Where feedback goes. FormSubmit emails each message to this address; the first one sends an activation email to click.
  const FEEDBACK_URL = "https://formsubmit.co/ajax/hello@spindlemac.com";
  const form = document.getElementById("fb");
  const F = form.elements;   // (F.title is the form's own title, so fields go through elements)
  const bugOnly = form.querySelector(".bug-only");
  function sync() {
    const kind = F.kind.value;
    bugOnly.hidden = kind !== "Bug";
    form.querySelectorAll("[data-for]").forEach(s => s.hidden = s.dataset.for !== kind);
    F.title.placeholder = { Bug: "The record keeps spinning after I pause", Idea: "A cassette player mode", Other: "Hello" }[kind];
  }
  form.addEventListener("change", e => { if (e.target.name === "kind") sync(); });
  sync();

  // Pressing Return at the end of a step starts the next number.
  F.steps.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.shiftKey) return;
    const lines = F.steps.value.slice(0, F.steps.selectionStart).split("\n");
    const m = lines[lines.length - 1].match(/^(\d+)\.\s/);
    if (!m) return;
    e.preventDefault();
    const add = `\n${Number(m[1]) + 1}. `, at = F.steps.selectionStart;
    F.steps.setRangeText(add, at, at, "end");
  });

  const err = document.getElementById("fbError");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    err.hidden = true;
    if (!F.title.value.trim() || !F.details.value.trim()) {
      err.textContent = "Add a few words and a short description, then send again.";
      err.hidden = false; (F.title.value.trim() ? F.details : F.title).focus(); return;
    }
    if (F.email.value && !F.email.checkValidity()) {
      err.textContent = "That email doesn't look complete. Fix it or leave it empty.";
      err.hidden = false; F.email.focus(); return;
    }
    const send = document.getElementById("send");
    send.disabled = true; send.textContent = "Sending…";
    const fields = [...new FormData(form).entries()].filter(([k, v]) => String(v).trim() && !/^\d+\.$/.test(String(v).trim()) && k !== "company");
    const text = fields.map(([k, v]) => `${k}: ${String(v).trim()}`).join("\n\n");
    const subject = `Spindle feedback: ${F.title.value.trim()}`;
    const done = document.getElementById("fbDone");
    const finish = msg => {
      form.hidden = true;
      if (msg) document.getElementById("fbDoneText").textContent = msg;
      done.hidden = false; done.focus();
      window.Buddies && window.Buddies.cheer();
    };
    // Bots fill the hidden "company" field; act as if it worked and send nothing.
    if (F.company.value) { finish(); send.disabled = false; send.textContent = "Send"; return; }
    try {
      // Sent straight from the page to FormSubmit, which emails it to hello@spindlemac.com. No mail app needed.
      const body = Object.fromEntries(fields);
      body._subject = subject;
      body._template = "box";
      body._captcha = "false";
      if (F.email.value) body._replyto = F.email.value.trim();
      const res = await fetch(FEEDBACK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(body),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) === "false") throw new Error(out.message || res.status);
      finish();
    } catch (_) {
      // Only if the service can't be reached: fall back to the visitor's mail app, with the message copied too.
      if (navigator.clipboard) { try { await navigator.clipboard.writeText(text); } catch (_) {} }
      window.location.href = `mailto:hello@spindlemac.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      finish("It couldn't send from here, so your mail app should open with the message ready. Press Send there. If it doesn't open, the message is copied: paste it into an email to hello@spindlemac.com.");
    } finally { send.disabled = false; send.textContent = "Send"; }
  });
})();
