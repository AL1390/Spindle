(() => {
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
    try {
      // The old form went to Netlify, which the site no longer uses, so messages were lost without any error. Now the
      // message opens in the visitor's mail app, already addressed to the developer.
      const fields = [...new FormData(form).entries()].filter(([k, v]) => String(v).trim() && !["form-name", "bot-field"].includes(k));
      const text = fields.map(([k, v]) => `${k}: ${String(v).trim()}`).join("\n\n");
      const subject = `Spindle feedback: ${F.title.value.trim()}`;
      if (navigator.clipboard) { try { await navigator.clipboard.writeText(text); } catch (_) {} }
      window.location.href = `mailto:hello@spindlemac.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      form.hidden = true;
      const done = document.getElementById("fbDone");
      document.getElementById("fbDoneText").textContent = "Your mail app should open with the message ready. Press Send there. If it doesn't open, the message is copied: paste it into an email to hello@spindlemac.com.";
      done.hidden = false; done.focus();
      window.Buddies && window.Buddies.cheer();
    } catch (_) {
      err.textContent = "Couldn't open your mail app. Email hello@spindlemac.com instead.";
      err.hidden = false;
    } finally { send.disabled = false; send.textContent = "Send"; }
  });
})();
