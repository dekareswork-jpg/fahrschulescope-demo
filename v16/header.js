/* v14 – Collage-Header (ersetzt die Navigation aus app.js) */
(function () {
  "use strict";
  const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c8 4 17 4 26 1 2 12 2 23-1 33-4 11-13 18-25 22C20 56 11 49 7 38 4 28 4 17 6 5c9 3 18 3 26-1Z" fill="#1B4FD8" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M8.5 8c8 2.4 16 2 23.5-1.6C39.5 10 47.5 10.4 55.5 8l.2 9H8.3Z" fill="#E8512A"/><path d="M26 54 31 22h2.5L38 54Z" fill="#111" opacity=".85"/><path d="M30 54 32.6 22" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 4"/><path d="M14 52c6-10 11-20 16-30M50 52c-6-10-10-20-14-30" stroke="#fff" stroke-width="2.4" fill="none"/></svg>';
  const SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const L = [["/suche.html", "Fahrschulen finden"], ["/klassen.html", "Führerschein-Klassen (B197)"], ["/kod95.html", "Code 95 &amp; LKW"], ["/wissen.html", "Ratgeber"], ["/fahrschulen.html", "Für Fahrschulen"]];
  function mount() {
    const host = document.getElementById("siteHeader"); if (!host) return;
    const lang = window.FS_I18N ? window.FS_I18N.getLang() : "de";
    const links = L.map(([h, t]) => '<a href="' + h + '">' + t + "</a>").join("");
    host.className = "navbar c-nav";
    host.innerHTML = '<div class="container c-nav-in">' +
      '<a class="c-brand" href="/fahrschulescope-demo/v16/">' + LOGO + '<span><b>Fahrschulescope</b><em>Vergleichsportal • DE</em></span></a>' +
      '<nav class="c-links" aria-label="Hauptnavigation">' + links + '</nav>' +
      '<div class="c-right"><span class="c-lang"><button type="button" data-l="de" class="' + (lang === "tr" ? "" : "on") + '">DE</button><i></i><button type="button" data-l="tr" class="' + (lang === "tr" ? "on" : "") + '">TR</button></span>' +
      '<a class="c-icon" href="/suche.html" aria-label="Suche">' + SEARCH + '</a><a class="c-login" href="/mein-bereich.html">Anmelden</a>' +
      '<a class="c-cta" href="/suche.html">Kostenlos vergleichen →</a><button type="button" class="c-burger" id="cBurger" aria-label="Menü" aria-expanded="false">☰</button></div></div>' +
      '<nav class="k-chips" aria-label="Schnellnavigation"><a class="on" href="#tarife">✦ Preise</a><a href="#bereiche">Services</a><a href="/suche.html">Fahrschule finden</a><a href="#faq">Fragen</a></nav>' + '<nav class="c-drawer" id="cDrawer">' + links + '<a href="/mein-bereich.html">Anmelden</a></nav><div class="c-torn" aria-hidden="true"></div>';
    const b = document.getElementById("cBurger"), d = document.getElementById("cDrawer");
    b.addEventListener("click", () => { const o = !d.classList.contains("open"); d.classList.toggle("open", o); b.setAttribute("aria-expanded", String(o)); b.textContent = o ? "✕" : "☰"; });
    host.querySelectorAll("[data-l]").forEach((x) => x.addEventListener("click", () => { if (window.FS_I18N) window.FS_I18N.applyLang(x.dataset.l); host.querySelectorAll("[data-l]").forEach((y) => y.classList.toggle("on", y === x)); }));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
