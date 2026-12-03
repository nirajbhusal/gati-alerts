/* Contact page: the form sends the message to the maintainer's inbox through FormSubmit (formsubmit.co), only when
   the visitor presses Send. Gati has no server of its own to receive it and keeps no copy. */
(function () {
  "use strict";
  const G = window.Gati, f = document.getElementById("ctform"); if (!G || !f) return;
  const URL_ = "https://formsubmit.co/ajax/neerajbhusal@gmail.com", T = (ne, en) => (G.lang === "ne" ? ne : en), $ = (id) => document.getElementById(id);
  const topics = () => { [...$("cttopic").options].forEach((o) => { o.textContent = T(o.dataset.ne, o.dataset.en); }); };
  topics(); G.onLang(topics);
  /* arriving from another page with ?topic=partner picks that subject */
  const want = new URLSearchParams(location.search).get("topic"); if (want && [...$("cttopic").options].some((o) => o.value === want)) $("cttopic").value = want;
  const err = (t) => { $("cterr").textContent = t || ""; $("cterr").hidden = !t; };
  let busy = false;
  f.addEventListener("submit", async (e) => { e.preventDefault(); if (busy) return;
    const msg = $("ctmsg").value.trim(), name = $("ctname").value.trim(), mail = $("ctmail").value.trim(), o = $("cttopic").selectedOptions[0];
    if (f.elements._honey.value) return;   /* a field people never see: only a robot fills it */
    if (!msg) { err(T("कृपया सन्देश लेख्नुहोस्।", "Please write a message first.")); $("ctmsg").focus(); return; }
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { err(T("इमेल ठेगाना मिलेन।", "That email address does not look right.")); $("ctmail").focus(); return; }
    err(""); busy = true; const b = $("ctsend"), old = b.innerHTML; b.disabled = true; b.textContent = T("पठाउँदै…", "Sending…");
    const data = { _subject: "Gati: " + o.dataset.en, _template: "table", _captcha: "false", name: name || "(no name)", topic: o.dataset.en, message: msg, page_language: G.lang }; if (mail) data.email = mail;
    try { const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) }), j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) !== "true") throw new Error("send");
      f.reset(); topics(); $("ctok").hidden = false; $("ctok").scrollIntoView({ block: "center" });
    } catch (x) { err(T("सन्देश पठाउन सकिएन। इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्, वा तलको ठेगानामा इमेल गर्नुहोस्।", "The message could not be sent. Check your connection and try again, or email the address below.")); }
    busy = false; b.disabled = false; b.innerHTML = old; });
  f.addEventListener("input", () => { err(""); $("ctok").hidden = true; });
})();
