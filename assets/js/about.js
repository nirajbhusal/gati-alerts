/* About page: the group bar marks the group being read. */
(function () {
  "use strict";
  const bar = document.getElementById("abbar"); if (!bar || !window.IntersectionObserver) return;
  /* the bar sticks just under the site header, whatever its height */
  const hdr = document.querySelector("header"), place = () => { if (!hdr) return; const st = getComputedStyle(hdr).position; const h = st === "sticky" || st === "fixed" ? Math.round(hdr.getBoundingClientRect().bottom) : 0; bar.style.top = Math.max(0, h) + "px"; document.documentElement.style.setProperty("--abtop", h + 64 + "px"); };
  place(); addEventListener("resize", place); setTimeout(place, 600);
  const links = [...bar.querySelectorAll("a")], by = {}; links.forEach((a) => { by[a.getAttribute("href").slice(1)] = a; });
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (!e.isIntersecting) return; links.forEach((a) => a.classList.remove("on")); const a = by[e.target.id]; if (a) { a.classList.add("on"); if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - 16, behavior: "smooth" }); } }); }, { rootMargin: "-30% 0px -60% 0px" });
  document.querySelectorAll(".abgrp").forEach((g) => io.observe(g));
})();
