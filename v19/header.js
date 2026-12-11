/* v18 – Collage-Header (Desktop + Mobil 1:1 nach Referenz) */
(function () {
  "use strict";
  const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c8 4 17 4 26 1 2 12 2 23-1 33-4 11-13 18-25 22C20 56 11 49 7 38 4 28 4 17 6 5c9 3 18 3 26-1Z" fill="#1B4FD8" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M8.5 8c8 2.4 16 2 23.5-1.6C39.5 10 47.5 10.4 55.5 8l.2 9H8.3Z" fill="#E8512A"/><path d="M26 54 31 22h2.5L38 54Z" fill="#111" opacity=".85"/><path d="M30 54 32.6 22" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 4"/><path d="M14 52c6-10 11-20 16-30M50 52c-6-10-10-20-14-30" stroke="#fff" stroke-width="2.4" fill="none"/></svg>';
  const SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const L = [["/suche.html", "Fahrschulen finden"], ["/klassen.html", "Klassen (B197)"], ["/kod95.html", "Code 95 &amp; LKW"], ["/wissen.html", "Ratgeber"]];
  const SPARK = '<svg class="k-spark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8z"/><path d="M18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>';
  const BURGER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  const ARROW = '<svg class="k-carr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15"/><path d="M13 6l6 6-6 6"/></svg>';
  const ORIG = new WeakMap();
  // TR-Texte der Referenz: Elemente mit data-tr werden hier selbst umgeschaltet (i18n.js lässt sie aus)
  function swap(lang) {
    document.querySelectorAll("[data-tr],[data-trh]").forEach((el) => {
      if (!ORIG.has(el)) { ORIG.set(el, el.innerHTML); el.setAttribute("data-no-i18n", ""); }
      if (lang === "tr") { if (el.hasAttribute("data-trh")) el.innerHTML = el.getAttribute("data-trh"); else el.textContent = el.getAttribute("data-tr"); return; }
      el.innerHTML = ORIG.get(el);
      // andere Sprachen: Originaltext durch i18n.js übersetzen lassen
      if (lang && lang !== "de" && window.FS_I18N && window.FS_I18N.translateElement) { el.removeAttribute("data-no-i18n"); window.FS_I18N.translateElement(el); el.setAttribute("data-no-i18n", ""); }
    });
  }
  window.addEventListener("fs:langchange", (e) => swap(e.detail && e.detail.lang));
  const LANGS = (window.FS_I18N && window.FS_I18N.LANGS) || [["de", "DE", "Deutsch"], ["tr", "TR", "Türkçe"]];
  const short = (code) => { const l = LANGS.find((x) => x[0] === code); return l ? l[1] : "DE"; };
  function langMenu(cur) {
    return '<div class="c-lang lang-wrap" id="cLangWrap" data-no-i18n><button type="button" class="c-lang-btn" id="cLangBtn" aria-haspopup="true" aria-expanded="false" aria-label="Sprache wählen">' + short(cur) + ' <span aria-hidden="true">▾</span></button>' +
      '<div class="lang-pop" id="cLangPop" hidden><div class="lang-grid">' +
      LANGS.map(([code, sh, label]) => '<button type="button" class="lang-opt' + (code === cur ? " on" : "") + '" data-lang="' + code + '" lang="' + code + '"><span>' + sh + "</span> " + label + "</button>").join("") +
      "</div></div></div>";
  }
  function mount() {
    const host = document.getElementById("siteHeader"); if (!host) return;
    const lang = window.FS_I18N ? window.FS_I18N.getLang() : "de";
    const links = L.map(([h, t]) => '<a href="' + h + '">' + t + "</a>").join("");
    const navLinks = L.map(([h, t]) => '<a href="' + h + '">' + t + "</a>").join('<i class="k-sep" aria-hidden="true">•</i>');
    host.className = "navbar c-nav";
    host.innerHTML = '<div class="container c-nav-in">' +
      '<a class="c-brand" href="/fahrschulescope-demo/v19/">' + LOGO + '<span><b>Fahrschulescope</b><em>Vergleichsportal • DE</em></span></a>' +
      '<nav class="c-links" aria-label="Hauptnavigation">' + navLinks + '</nav>' +
      '<div class="c-right">' + langMenu(lang) +
      '<a class="c-icon" href="/suche.html" aria-label="Suche">' + SEARCH + '</a><a class="c-login" href="/mein-bereich.html">Anmelden</a>' +
      '<a class="c-cta" href="/suche.html">Kostenlos vergleichen ' + ARROW + '</a><button type="button" class="c-burger" id="cBurger" aria-label="Menü" aria-expanded="false">' + BURGER + '</button></div></div>' +
      '<nav class="k-chips" aria-label="Schnellnavigation"><a class="on" href="#tarife">' + SPARK + '<span data-no-i18n data-tr="Fiyatlar">Preise</span></a><a href="#bereiche"><span data-no-i18n data-tr="Hizmetler">Leistungen</span></a><a href="/suche.html"><span data-no-i18n data-tr="Kurs Bul">Kurs finden</span></a><a href="#bewertungen"><span data-no-i18n data-tr="Yorumlar">Bewertungen</span></a></nav>' + '<nav class="c-drawer" id="cDrawer">' + links + '<a href="/mein-bereich.html">Anmelden</a></nav><div class="c-torn" aria-hidden="true"></div>';
    const b = document.getElementById("cBurger"), d = document.getElementById("cDrawer");
    b.addEventListener("click", () => { const o = !d.classList.contains("open"); d.classList.toggle("open", o); b.setAttribute("aria-expanded", String(o)); b.innerHTML = o ? "✕" : BURGER; });
    const lb = document.getElementById("cLangBtn"), lp = document.getElementById("cLangPop");
    const closeLang = () => { lp.hidden = true; lb.setAttribute("aria-expanded", "false"); };
    lb.addEventListener("click", (e) => { e.stopPropagation(); lp.hidden = !lp.hidden; lb.setAttribute("aria-expanded", String(!lp.hidden)); });
    document.addEventListener("click", (e) => { if (!lp.hidden && !e.target.closest("#cLangWrap")) closeLang(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLang(); });
    lp.querySelectorAll("[data-lang]").forEach((x) => x.addEventListener("click", () => {
      const code = x.dataset.lang;
      if (window.FS_I18N) window.FS_I18N.applyLang(code);
      swap(code);
      lp.querySelectorAll("[data-lang]").forEach((y) => y.classList.toggle("on", y === x));
      lb.firstChild.textContent = short(code) + " ";
      closeLang();
    }));
    swap(lang);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
