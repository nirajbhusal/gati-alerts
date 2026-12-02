/* Sound in Gati, off until a person turns it on (localStorage "gati-sound" = "1").
   Two uses, both made in the browser with Web Audio, so there is no audio file to download:
   - "signal": a soft three-note chime, played with the waves on the Welcome page;
   - "alert": a short two-tone call when a new official alert for the reader arrives while Gati is open.
   Browsers only allow sound after the person has touched the page, so nothing can play on arrival. Quiet hours set
   under notifications are respected. This is a convenience, not a warning channel: it only sounds while a Gati page
   is open and awake. */
(function () {
  "use strict";
  const G = window.Gati; if (!G || G.sound) return;
  const KEY = "gati-sound", HEARD = "gati-sound-heard";
  let ctx = null;
  const on = () => { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } };
  const ac = () => { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; if (!ctx) ctx = new A(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; };
  const tone = (c, f, t0, dur, vol, type) => { const o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.05); };
  function play(kind) { const c = ac(); if (!c || c.state !== "running") return false; const t = c.currentTime + 0.02;
    if (kind === "alert") { [[660, 0], [880, 0.22], [660, 0.5], [880, 0.72]].forEach(([f, d]) => tone(c, f, t + d, 0.2, 0.16, "triangle")); }
    else { [[523.25, 0], [659.25, 0.34], [783.99, 0.68]].forEach(([f, d]) => tone(c, f, t + d, 0.9, 0.05, "sine")); }
    return true; }
  const set = (v) => { try { if (v) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) { /* the choice lasts for this visit only */ } if (v) ac(); document.dispatchEvent(new CustomEvent("gati:sound", { detail: { on: !!v } })); };
  G.sound = { on, set, play: (k) => (on() ? play(k) : false), test: (k) => { ac(); return play(k); } };

  /* a new official alert while Gati is open: sound once. The first look only notes what is already there. */
  const heard = () => { try { return JSON.parse(localStorage.getItem(HEARD) || "null"); } catch (e) { return null; } };
  async function check() { if (!on() || document.hidden || !G.inbox) return;
    try { const p = G.notifPrefs ? G.notifPrefs() : {}, { items } = await G.inbox(), ids = items.map((a) => a.identifier), old = heard();
      if (old && !(G.inQuiet && G.inQuiet(p)) && items.some((a) => a.unread && !old.includes(a.identifier))) play("alert");
      try { localStorage.setItem(HEARD, JSON.stringify(ids.slice(0, 300))); } catch (e) { /* it may sound again next time */ } } catch (e) { /* no data, no sound */ } }
  document.addEventListener("pointerdown", () => { if (on()) ac(); }, { passive: true });   /* the page has been touched: sound may now play */
  setTimeout(check, 4000); setInterval(check, 120000);
})();
