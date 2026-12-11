/* v19 – Fahrschul-Karten „Aktive Fahrschulen mit Preisen & freien Plätzen“
   Variante A (Collage, body[data-cards=a]) und Variante B (Verkehrsschild, body[data-cards=b]) */
(function () {
  "use strict";
  const IMG = "/fahrschulescope-demo/v15/img/collage-car-m.png";
  const MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const LANG = { Deutsch: "DE", Türkisch: "TR", Englisch: "EN", Französisch: "FR", Arabisch: "AR", Russisch: "RU", Polnisch: "PL", Spanisch: "ES", Italienisch: "IT", Persisch: "FA", Kurdisch: "KU", Ukrainisch: "UK", Griechisch: "EL", Rumänisch: "RO", Kroatisch: "HR", Serbisch: "SR", Albanisch: "SQ", Portugiesisch: "PT", Vietnamesisch: "VI", Chinesisch: "ZH", Bulgarisch: "BG", Farsi: "FA", Dari: "FA" };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const ARR = '<svg class="kc-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15"/><path d="M13 6l6 6-6 6"/></svg>';
  const FLAG = '<svg class="kc-flag" viewBox="0 0 15 10" aria-hidden="true"><rect width="15" height="3.4" fill="#111"/><rect y="3.3" width="15" height="3.4" fill="#DD0000"/><rect y="6.6" width="15" height="3.4" fill="#FFCE00"/></svg>';
  const I = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  const IC = {
    car: I('<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13.5" r=".8"/><circle cx="16.5" cy="13.5" r=".8"/>'),
    moto: I('<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h5l4.5 7.5M12 9l2-3h3"/>'),
    truck: I('<path d="M2 6h12v10H2z"/><path d="M14 9h4l3.5 4v3H14z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>'),
    clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    sim: I('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><circle cx="12" cy="10" r="3"/>'),
    doc: I('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
    euro: I('<path d="M17 6.5A7 7 0 1 0 17 17.5"/><path d="M4 10h9M4 14h9"/>'),
    user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>'),
    home: I('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
    shield: I('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
    pin: I('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
  };
  const SIGN = {
    b: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1.5" y="1.5" width="29" height="29" rx="4" fill="none" stroke="#fff" stroke-width="2"/><path d="M6 27 13 11h2.2L11 27zM26 27 19 11h-2.2L21 27z" fill="#fff"/><path d="M15.2 27v-4.5h1.6V27zM15.4 19.5v-3h1.2v3zM15.6 14v-2.5h.8V14z" fill="#fff"/><path d="M5 10.5h22v2H5z" fill="#fff"/><path d="M7 10.5v-3M25 10.5v-3" stroke="#fff" stroke-width="2"/></svg>',
    y: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="6" width="20" height="20" transform="rotate(45 16 16)" fill="#fff" stroke="#111" stroke-width="1.8"/><rect x="10" y="10" width="12" height="12" transform="rotate(45 16 16)" fill="#FFD400" stroke="#111" stroke-width="1.4"/></svg>',
    g: '<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 22v-5l3-6h12l3 6v5z"/><path d="M2 22h21v3H2z"/><circle cx="7.5" cy="18.5" r="1"/><circle cx="17.5" cy="18.5" r="1"/><path d="M26 6v6a2 2 0 0 1-2 2h-1M24.5 3v3M27.5 3v3M25 6h3"/></svg>',
    gw: '<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.2" aria-hidden="true"><circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="3"/><path d="M5 14c3.5-1.2 7-1.8 11-1.8s7.5.6 11 1.8M13.5 18.5 9 26M18.5 18.5 23 26"/></svg>',
  };
  const TURN = '<svg class="kcb-turn" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 29V4"/><path d="M6 9l5-5 5 5"/><path d="M11 20c0-5 4-8 12-8"/><path d="M19 7l5 5-5 5"/></svg>';

  // ---- Illustrationen (Variante A) ----
  const BR = (fill, d) => '<path filter="url(#kcRough)" fill="' + fill + '" d="' + d + '"/>';
  function artCar() {
    return '<svg class="kca-svg" viewBox="0 0 400 230" aria-hidden="true">' +
      BR("#FFD43B", "M300 18 L372 40 L330 150 L250 214 L96 210 L60 168 Z") + BR("#FFE27A", "M40 150 L170 120 L150 205 L52 200 Z") +
      '<rect x="262" y="12" width="74" height="66" fill="url(#kcHT)"/><rect x="230" y="176" width="96" height="44" fill="url(#kcHT)"/>' +
      '<image href="' + IMG + '" x="62" y="26" width="290" height="165" preserveAspectRatio="xMidYMid meet"/>' +
      '<g fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"><path d="M22 18c8 26 22 44 50 58"/><path d="M58 64l15 13-20 2"/><path d="M380 222c-4-24-14-38-36-48"/><path d="M356 186l-14-12 19-4"/></g></svg>';
  }
  function artSign(city) {
    const t = String(city || "Stadt").toUpperCase();
    const fs = Math.min(34, 190 / Math.max(4, t.length * 0.5));
    return '<svg class="kca-svg" viewBox="0 0 400 230" aria-hidden="true">' +
      BR("#2B57D9", "M110 196 L360 70 L384 110 L140 228 Z") + BR("#4A73E8", "M200 140 L380 60 L392 84 L214 166 Z") +
      '<rect x="40" y="100" width="70" height="100" fill="url(#kcHT)"/><rect x="250" y="8" width="110" height="60" fill="url(#kcHT)"/>' +
      '<rect x="118" y="96" width="9" height="126" fill="#2a2a2a"/><rect x="119.5" y="96" width="2.5" height="126" fill="#777"/>' +
      '<path d="M66 36H300L332 70 300 104H66Q56 104 56 94V46Q56 36 66 36Z" fill="#1b1b1b" stroke="#111" stroke-width="3"/>' +
      '<path d="M70 42H297L322 70 297 98H70Q62 98 62 90V50Q62 42 70 42Z" fill="none" stroke="#fff" stroke-width="2.2"/>' +
      '<g fill="#fff"><path d="M74 92 86 56h5L83 92zM116 92 104 56h-5l8 36z"/><path d="M93 92v-9h4v9zM93.5 78v-7h3v7zM94 66v-5h2v5z"/><path d="M72 52h46v5H72z"/></g>' +
      '<text x="132" y="83" font-family="Anton, Oswald, sans-serif" font-size="' + fs.toFixed(1) + '" fill="#fff">' + esc(t) + "</text>" +
      '<g transform="translate(312 160)"><circle r="8" cy="-52" fill="none" stroke="#111" stroke-width="3.5"/><circle r="48" fill="#F4F1E8" stroke="#111" stroke-width="5"/><circle r="39" fill="none" stroke="#111" stroke-width="1.4"/>' +
      '<g stroke="#111" stroke-width="1.4">' + Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return '<line x1="' + (Math.cos(a) * 35).toFixed(1) + '" y1="' + (Math.sin(a) * 35).toFixed(1) + '" x2="' + (Math.cos(a) * 39).toFixed(1) + '" y2="' + (Math.sin(a) * 39).toFixed(1) + '"/>'; }).join("") + "</g>" +
      '<path d="M0-30 6 0 0 30-6 0Z" fill="#111"/><path d="M-30 0 0-5 30 0 0 5Z" fill="#444"/><path d="M0-30 6 0H-6Z" fill="#E5484D"/><circle r="3" fill="#fff" stroke="#111"/>' +
      '<g font-family="Oswald, sans-serif" font-size="9" font-weight="700" text-anchor="middle" fill="#111"><text y="-18">N</text><text y="25">S</text><text x="21" y="3">O</text><text x="-21" y="3">W</text></g></g></svg>';
  }
  function artWheel() {
    const flag = (x, flip) => '<g transform="translate(' + x + ' 0)' + (flip ? " scale(-1 1)" : "") + '"><path d="M0 200 L-28 26" stroke="#222" stroke-width="5" stroke-linecap="round"/><circle cx="-28" cy="24" r="5" fill="#222"/>' +
      '<path d="M-27 32 C 0 22, 30 40, 62 26 L70 84 C 40 98, 8 80, -18 92 Z" fill="url(#kcCheck)" stroke="#111" stroke-width="2.5"/></g>';
    return '<svg class="kca-svg" viewBox="0 0 400 230" aria-hidden="true">' +
      BR("#E5484D", "M26 120 L360 70 L380 120 L60 196 Z") + BR("#F06A6D", "M40 160 L300 140 L290 186 L48 206 Z") +
      '<rect x="130" y="168" width="70" height="56" fill="url(#kcHT)"/><rect x="40" y="30" width="60" height="50" fill="url(#kcHT)"/>' +
      flag(120, false) + flag(282, true) +
      '<g transform="translate(200 132)"><circle r="64" fill="none" stroke="#1c1c1c" stroke-width="16"/><circle r="64" fill="none" stroke="#555" stroke-width="2" stroke-dasharray="3 7"/><circle r="50" fill="none" stroke="#3a3a3a" stroke-width="3"/>' +
      '<path d="M-56-6 C-30-14 30-14 56-6 L52 10 C 26 4 -26 4 -52 10 Z" fill="#2a2a2a"/><path d="M-12 6 L-22 58 L22 58 L12 6 Z" fill="#2a2a2a"/>' +
      '<path d="M-48-2 C-28-8 -16-8 -14 -6 M48-2 C28-8 16-8 14-6" stroke="#E5484D" stroke-width="4" fill="none"/><circle r="20" fill="#333" stroke="#111" stroke-width="3"/><circle r="9" fill="#555"/></g>' +
      '<g transform="translate(286 172)"><path d="M0-30 26-22V2C26 18 14 28 0 34-14 28-26 18-26 2V-22Z" fill="#F4F1E8" stroke="#111" stroke-width="3.5"/><path d="M-11 0 -2 9 13-8" fill="none" stroke="#111" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<g fill="#111"><circle cx="350" cy="40" r="2.6"/><circle cx="362" cy="62" r="1.6"/><circle cx="342" cy="78" r="1.2"/><circle cx="372" cy="96" r="1"/></g></svg>';
  }
  const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<pattern id="kcHT" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.35" fill="#111" opacity=".6"/></pattern>' +
    '<pattern id="kcCheck" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><rect width="14" height="14" fill="#fff"/><rect width="7" height="7" fill="#111"/><rect x="7" y="7" width="7" height="7" fill="#111"/></pattern>' +
    '<filter id="kcRough" x="-10%" y="-25%" width="120%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="0.04 0.6" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="18" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    "</defs></svg>";

  // ---- Daten ----
  function estimate(s) {
    if (!s.lesson && !s.base) return 0;
    return (s.base || 0) + (s.lesson || 0) * 25 + (s.special || s.lesson || 0) * 12 + (s.theoryExam || 0) + (s.practiceExam || 0) + (s.material || 0);
  }
  function langs(s) { return (s.languages && s.languages.length ? s.languages : ["Deutsch"]).slice(0, 3).map((l) => LANG[l] || l.slice(0, 2).toUpperCase()).join(" · "); }
  function facts(s) {
    const c = s.classes || [], ex = (s.extras || []).join(" | "), out = [];
    if (s.automatic || c.includes("B197")) out.push(["car", "B197 Automatik"]);
    if (/Fahrsimulator/.test(ex)) out.push(["sim", "Fahrsimulator"]);
    if (/Intensiv/.test(ex)) out.push(["clock", "Intensivkurs"]);
    if (c.some((x) => /^A/.test(x) && x !== "AM")) out.push(["moto", "Motorrad (A)"]);
    if (c.includes("C") || c.includes("CE")) out.push(["truck", "LKW (C/CE)"]);
    if (/Code 95/.test(ex)) out.push(["truck", "Code 95"]);
    if (/Online-Theorie/.test(ex)) out.push(["doc", "Online-Theorie"]);
    if (s.profile && s.profile.has_female_instructor) out.push(["user", "Fahrlehrerin"]);
    if (/Abholung/.test(ex)) out.push(["home", "Abholung"]);
    if (/Ratenzahlung/.test(ex)) out.push(["euro", "Ratenzahlung"]);
    return out;
  }
  function startInfo(s) {
    if (!(s.slots > 0)) return { short: "Warteliste", long: "Warteliste" };
    if ((s.start || 9) <= 1) return { short: "Direkt-Start", long: "Sofort-Start" };
    const t = (s.termine || [])[0];
    if (t) { const d = new Date(t.replace(" ", "T")); if (!isNaN(d)) return { short: MON[d.getMonth()], long: "Nächster Termin: " + d.getDate() + ". " + MON[d.getMonth()].slice(0, 3) + "." }; }
    return { short: "Start in " + s.start + " Wo.", long: "Start in ~" + s.start + " Wochen" };
  }
  function rateTxt(s, b) {
    const r = s.rating ? String(s.rating).replace(".", ",") : "";
    if (!r) return "Neu auf Fahrschulescope";
    return "★ " + (b ? "<b>" + r + "</b>" : r) + (s.reviews ? " (" + num(s.reviews) + " Bewertungen)" : " · Neu bewertet");
  }

  // ---- Karten ----
  const A_COL = ["y", "b", "r"], B_COL = ["b", "y", "g"];
  function cardA(s, i) {
    const c = A_COL[i % 3], st = startInfo(s), est = estimate(s), id = esc(s.id);
    const tag = s.slots > 0 ? s.slots + " Plätze frei • " + st.short : "Aktuell voll • Warteliste";
    const art = c === "y" ? artCar() : c === "b" ? artSign(s.city) : artWheel();
    const tags = facts(s).slice(0, 3).map((f) => "<li>" + esc(f[1]) + "</li>").join("") + "<li>" + esc(langs(s)) + "</li>" + (s.verified ? "<li>Geprüfter Partner</li>" : "");
    const btn = c === "y" ? ["Jetzt anfragen", "window.FS.openSingleQuote('" + id + "')"] : c === "b" ? ["Plätze sichern", "window.FS.openSingleQuote('" + id + "')"] : ["Details ansehen", "location.href='/kurs.html?id=" + encodeURIComponent(s.id) + "'"];
    return '<article class="kca kca-' + c + '">' +
      '<span class="kca-tag"><i></i>' + esc(tag) + "</span>" +
      '<div class="kca-art">' + art + "</div>" +
      '<h3 class="kca-name"><a href="/kurs.html?id=' + encodeURIComponent(s.id) + '">' + esc(s.name) + "</a></h3>" +
      '<p class="kca-rate">' + rateTxt(s) + (s.partner ? " <span>•</span> Partner" : "") + "</p>" +
      '<ul class="kca-tags">' + tags + "</ul>" +
      '<div class="kca-price">' + (est ? "<b>ca. " + num(est) + "&nbsp;€</b> <span>geschätzt</span>" : "<b>Preis auf Anfrage</b>") +
      "<small>" + [s.lesson ? "Fahrstunde:&nbsp;" + s.lesson + "&nbsp;€" : "", s.base ? "Grundgebühr:&nbsp;" + s.base + "&nbsp;€" : ""].filter(Boolean).join(" • ") + "</small></div>" +
      '<button type="button" class="kca-btn" onclick="' + btn[1] + '">' + btn[0] + " " + ARR + "</button></article>";
  }
  function cardB(s, i, sel) {
    const c = B_COL[i % 3], st = startInfo(s), est = estimate(s), id = esc(s.id), ex = (s.extras || []).join(" | ");
    const elektro = /Elektro|E-Auto/i.test(ex);
    const lead = c === "g" && elektro ? "E-Auto" : c === "y" ? ((s.start || 9) <= 2 && s.slots > 0 ? "Express" : "Top bewertet") : c === "g" ? "Empfohlen" : (s.verified ? "Geprüft" : "Partner");
    const icon = c === "g" ? (elektro ? SIGN.g : SIGN.gw) : SIGN[c];
    const place = c === "b" ? [s.city, s.district].filter(Boolean).join(" · ") : s.city;
    const chips = facts(s).slice(0, 3).map((f) => "<li>" + IC[f[0]] + esc(f[1]) + "</li>").join("") + "<li>" + FLAG + esc(langs(s)) + "</li>";
    const primary = c === "b" ? "Plätze sichern" : c === "y" ? "Jetzt anfragen" : "Plätze ansehen";
    const second = c === "y" ? '<a class="kcb-out" href="/kurs.html?id=' + encodeURIComponent(s.id) + '">Details ansehen</a>'
      : '<button type="button" class="kcb-out' + (sel ? " on" : "") + '" aria-pressed="' + sel + '" onclick="window.FS.toggleSelect(\'' + id + '\')">' + (sel ? "✓ Im Vergleich" : "Vergleichen") + "</button>";
    const partnerTxt = s.verified ? "Geprüfter Partner" : s.partner ? "Partner" : "Verzeichnis";
    return '<article class="kcb kcb-' + c + '">' +
      '<div class="kcb-sign"><span class="kcb-ic">' + icon + '</span><span class="kcb-lbl">' + (c === "b" ? "" : esc(lead) + " · ") + esc(place) + "</span>" + TURN + "</div>" +
      '<div class="kcb-body"><h3 class="kcb-name"><a href="/kurs.html?id=' + encodeURIComponent(s.id) + '">' + esc(s.name) + "</a></h3>" +
      '<p class="kcb-rate">' + rateTxt(s, true) + " · " + partnerTxt + "</p>" +
      '<span class="kcb-slot' + (s.slots > 0 ? "" : " off") + '"><i></i>' + (s.slots > 0 ? s.slots + " Plätze frei · " + esc(st.long) : "Aktuell voll · Warteliste") + "</span>" +
      '<ul class="kcb-tags">' + chips + "</ul>" +
      '<div class="kcb-price">' + (est ? "<span>ca.</span> <b>" + num(est) + "&nbsp;€</b> <em>Komplettschätzung</em>" : "<b>Preis auf Anfrage</b>") +
      "<small>" + [s.lesson ? "Fahrstunde: " + s.lesson + " €" : "", s.base ? "Grundbetrag: " + s.base + " €" : "", /Ratenzahlung/.test(ex) ? "Ratenzahlung möglich" : ""].filter(Boolean).join(" · ") + "</small></div>" +
      '<div class="kcb-btns"><button type="button" class="kcb-pri" onclick="window.FS.openSingleQuote(\'' + id + '\')">' + primary + " " + ARR + "</button>" + second + "</div></div></article>";
  }

  function mount() {
    const grid = document.getElementById("kcGrid"); if (!grid || !window.FS) return;
    document.body.insertAdjacentHTML("afterbegin", DEFS);
    const variant = document.body.dataset.cards === "b" ? "b" : "a";
    const all = ((window.FS_BOOT && window.FS_BOOT.partners) || []).slice();
    if (window.FS.rememberSchools) window.FS.rememberSchools(all);
    const flt = { b197: false, fast: false }; let sort = "best";
    const sub = document.getElementById("kcSub"), count = document.getElementById("kcCount");
    const free = all.filter((s) => s.slots > 0).length;
    if (sub) sub.textContent = free + " geprüfte Partner-Fahrschulen mit freien Kapazitäten · deutschlandweit";
    function draw() {
      let list = all.filter((s) => (!flt.b197 || (s.classes || []).includes("B197") || s.automatic) && (!flt.fast || (s.slots > 0 && (s.start || 9) <= 2)));
      const score = (s) => (s.featured ? 100 : 0) + (s.slots > 0 ? 50 : 0) + (s.rating || 0) * 10 + Math.min(10, s.slots || 0);
      const by = { best: (a, b) => score(b) - score(a), price: (a, b) => (estimate(a) || 1e9) - (estimate(b) || 1e9), rating: (a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0), start: (a, b) => (a.slots > 0 ? a.start || 9 : 99) - (b.slots > 0 ? b.start || 9 : 99) };
      list.sort(by[sort]);
      const selIds = new Set((window.FS.getSelected ? window.FS.getSelected() : []).map((s) => s.id));
      grid.innerHTML = list.length ? list.slice(0, 6).map((s, i) => variant === "b" ? cardB(s, i, selIds.has(s.id)) : cardA(s, i)).join("") : '<p class="kc-empty">Keine Fahrschule passt zu diesen Filtern. <a href="/suche.html">Alle 8.700+ durchsuchen →</a></p>';
      if (count) count.textContent = list.length + " aktive Fahrschulen gefunden";
      if (window.FS_I18N && window.FS_I18N.translateElement) window.FS_I18N.translateElement(grid);
    }
    document.querySelectorAll("[data-kc]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.kc; flt[k] = !flt[k]; b.setAttribute("aria-pressed", String(flt[k])); b.classList.toggle("on", flt[k]); draw(); }));
    const sel = document.getElementById("kcSort"); if (sel) sel.addEventListener("change", () => { sort = sel.value; draw(); });
    document.addEventListener("fs:selection-changed", draw);
    draw();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
