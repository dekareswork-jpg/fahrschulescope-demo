/* Demo v9: eigener Header im Referenz-Stil (ersetzt die von app.js gerenderte Navigation) */
(function () {
  "use strict";
  const HOME = (document.currentScript && document.currentScript.dataset.home) || "/";
  const LOGO = '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M13 2h9l-5 32H2z" fill="#0A4D96"/><path d="M17 2h5l8 32h-9z" fill="#0A4D96"/><path d="M17.6 9h1.6l-.7 6h-1.6zM16.6 19h1.8l-.8 7h-1.8z" fill="#fff"/><circle cx="29" cy="11" r="6" fill="none" stroke="#F5B800" stroke-width="3"/><path d="M33.2 15.2l4.3 4.3" stroke="#F5B800" stroke-width="3.2" stroke-linecap="round"/></svg>';
  const USER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.4c1.4-2.2 3.4-3.3 5.8-3.3s4.4 1.1 5.8 3.3"/></svg>';
  const BURGER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  const CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const LINKS = [
    ["/suche.html", "Fahrschulen finden"],
    ["/klassen.html", "Klassen (B197)"],
    ["/kod95.html", "Code 95 &amp; LKW"],
    ["/kosten.html", "Preise &amp; Vergleich"],
    ["/wissen.html", "Ratgeber"],
    ["/fahrschulen.html", "Für Fahrschulen"]
  ];

  function mount() {
    const host = document.getElementById("siteHeader");
    if (!host) return;
    const lang = window.FS_I18N ? window.FS_I18N.getLang() : "de";
    const links = LINKS.map(([h, t]) => '<a href="' + h + '">' + t + "</a>").join("");
    host.className = "navbar v9-nav";
    host.innerHTML =
      '<div class="container nav-inner">' +
        '<a class="v9-brand" href="' + HOME + '" aria-label="Fahrschulescope Startseite">' + LOGO +
          '<span class="v9-brand-name">Fahrschulescope</span><span class="v9-brand-pill">Vergleichsportal</span></a>' +
        '<nav class="v9-links" aria-label="Hauptnavigation">' + links + "</nav>" +
        '<div class="v9-right">' +
          '<div class="v9-lang" role="group" aria-label="Sprache">' +
            '<button type="button" data-v9-lang="de" class="' + (lang === "tr" ? "" : "on") + '">DE</button><i></i>' +
            '<button type="button" data-v9-lang="tr" class="' + (lang === "tr" ? "on" : "") + '">TR</button></div>' +
          '<a class="v9-login" href="/mein-bereich.html">' + USER + "<span>Anmelden</span></a>" +
          '<a class="v9-cta" href="/suche.html">Kostenlos vergleichen</a>' +
          '<button type="button" class="v9-burger" id="v9Burger" aria-label="Menü" aria-expanded="false" aria-controls="v9Drawer">' + BURGER + "</button>" +
        "</div>" +
      "</div>" +
      '<nav class="v9-drawer" id="v9Drawer" aria-label="Mobile Navigation">' + links +
        '<a href="/mein-bereich.html">Anmelden</a><a class="v9-cta" href="/suche.html">Kostenlos vergleichen</a></nav>';

    const burger = document.getElementById("v9Burger");
    const drawer = document.getElementById("v9Drawer");
    burger.addEventListener("click", () => {
      const open = !drawer.classList.contains("open");
      drawer.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.innerHTML = open ? CLOSE : BURGER;
    });
    host.querySelectorAll("[data-v9-lang]").forEach((b) => {
      b.addEventListener("click", () => {
        const code = b.getAttribute("data-v9-lang");
        if (window.FS_I18N) window.FS_I18N.applyLang(code);
        host.querySelectorAll("[data-v9-lang]").forEach((x) => x.classList.toggle("on", x === b));
      });
    });
  }

  // Platzhalter des KI-Felds vollständig zeigen (Höhe an Inhalt anpassen)
  function fitPrompt() {
    const t = document.getElementById("aiPrompt");
    if (!t || t.value) return;
    t.style.height = "auto";
    t.style.height = t.scrollHeight + "px";
  }

  function boot() {
    mount();
    fitPrompt();
    window.addEventListener("resize", fitPrompt);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
