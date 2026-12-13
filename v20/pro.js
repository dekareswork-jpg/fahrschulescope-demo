/* Demo v20 – Profi-Fahrer: Daten (BEISPIELDATEN!) + Rendering */
(function () {
  "use strict";
  const TRUCK = '<svg viewBox="0 0 220 90" aria-hidden="true"><rect x="4" y="14" width="130" height="56" rx="4" fill="#fff" stroke="#0B1220" stroke-width="3"/><text x="18" y="50" font-family="Anton,Impact" font-size="22" fill="#1B4FD8">FAHRSCHULE</text><path d="M138 30h40l22 22v18h-62z" fill="#FFD21F" stroke="#0B1220" stroke-width="3"/><path d="M150 36h24l14 14h-38z" fill="#9CC3FF" stroke="#0B1220" stroke-width="2"/><rect x="186" y="58" width="10" height="5" fill="#fff"/><g fill="#0B1220"><circle cx="34" cy="74" r="11"/><circle cx="62" cy="74" r="11"/><circle cx="168" cy="74" r="11"/></g><g fill="#c9ced8"><circle cx="34" cy="74" r="4"/><circle cx="62" cy="74" r="4"/><circle cx="168" cy="74" r="4"/></g><rect x="112" y="18" width="18" height="12" rx="2" fill="#E8512A"/><text x="116" y="28" font-family="Arial" font-weight="700" font-size="10" fill="#fff">L</text></svg>';
  window.FS_TRUCK = TRUCK;
  document.querySelectorAll("[data-truck]").forEach((el) => { el.innerHTML = TRUCK; });

  const pad = (n) => String(n).padStart(2, "0");
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const toWeekday = (d) => { const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; };
  const fmt = (d) => pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear();
  const daysBetween = (a, b) => Math.round((b - a) / 86400000);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Echte IHK-Namen und Websites – Termine, Fristen und Gebühren sind Beispielwerte (Demo)
  const IHKS = [
    ["IHK Niederrhein", "Duisburg", "NRW", "https://www.ihk-niederrhein.de"],
    ["IHK Köln", "Köln", "NRW", "https://www.ihk-koeln.de"],
    ["IHK Nord Westfalen", "Münster", "NRW", "https://www.ihk-nordwestfalen.de"],
    ["IHK zu Dortmund", "Dortmund", "NRW", "https://www.ihk-dortmund.de"],
    ["IHK Berlin", "Berlin", "Berlin", "https://www.ihk-berlin.de"],
    ["Handelskammer Hamburg", "Hamburg", "Hamburg", "https://www.hk24.de"],
    ["IHK für München und Oberbayern", "München", "Bayern", "https://www.ihk-muenchen.de"],
    ["IHK Nürnberg für Mittelfranken", "Nürnberg", "Bayern", "https://www.ihk-nuernberg.de"],
    ["IHK Frankfurt am Main", "Frankfurt", "Hessen", "https://www.frankfurt-main.ihk.de"],
    ["IHK Region Stuttgart", "Stuttgart", "Baden-Württemberg", "https://www.ihk.de/stuttgart"],
    ["IHK Hannover", "Hannover", "Niedersachsen", "https://www.ihk.de/hannover"],
    ["IHK Dresden", "Dresden", "Sachsen", "https://www.ihk.de/dresden"]
  ];
  const TYPES = {
    beschl: { label: "Beschleunigte Grundqualifikation", short: "Beschl. GQ · Theorie 90 Min.", fee: [135, 165, 149, 158, 142] },
    gq: { label: "Grundqualifikation", short: "GQ · Theorie 240 Min. + Praxis", fee: [389, 420, 405, 398, 445] }
  };
  const EXAMS = [];
  IHKS.forEach(([ihk, city, bl, url], i) => {
    [[9 + i * 3, "beschl", "Lkw"], [30 + i * 5, "beschl", i % 3 === 0 ? "Bus" : "Lkw"], [58 + i * 4, i % 2 ? "gq" : "beschl", i % 4 === 1 ? "Lkw & Bus" : "Lkw"]].forEach(([off, type, veh], k) => {
      const date = toWeekday(addDays(today, off));
      const deadline = addDays(date, -28);
      EXAMS.push({
        ihk, city, bl, url, type, veh, date, deadline,
        time: k === 1 ? "13:00" : "09:00",
        fee: TYPES[type].fee[(i + k) % 5],
        langs: ["Deutsch"],
        seats: (i * 7 + k * 3) % 11
      });
    });
  });
  EXAMS.sort((a, b) => a.date - b.date);

  const CENTERS = [
    { name: "Westermann Berufskraftfahrerschule", city: "Leverkusen", img: "truck", start: 12, mode: "Vollzeit · 4 Wochen", price: 3290, veh: "Lkw", langs: ["Deutsch", "Türkisch"], gutschein: true },
    { name: "Rheinfahrt Duisburg – BKF-Akademie", city: "Duisburg", img: "actros", start: 19, mode: "Teilzeit · 8 Wochen (abends)", price: 3150, veh: "Lkw", langs: ["Deutsch", "Türkisch", "Arabisch"], gutschein: true },
    { name: "Elbwelle Profi-Fahrschule", city: "Hamburg", img: "fsbus", start: 26, mode: "Vollzeit · 4 Wochen", price: 3490, veh: "Bus", langs: ["Deutsch", "Englisch"], gutschein: true },
    { name: "Spree BKF-Zentrum", city: "Berlin", img: "cab", start: 8, mode: "Vollzeit · 4 Wochen", price: 3380, veh: "Lkw & Bus", langs: ["Deutsch", "Türkisch", "Polnisch"], gutschein: true },
    { name: "Isar Logistik-Akademie", city: "München", img: "autobahn", start: 33, mode: "Wochenende · 10 Wochen", price: 3590, veh: "Lkw", langs: ["Deutsch", "Kroatisch"], gutschein: false },
    { name: "Main Bus & Truck Schule", city: "Frankfurt", img: "bus", start: 15, mode: "Vollzeit · 4 Wochen", price: 3260, veh: "Bus", langs: ["Deutsch", "Rumänisch"], gutschein: true }
  ];
  const TR = [
    { name: "IHK-Hazırlık Akşam Kursu", by: "Rheinfahrt Duisburg", city: "Duisburg", img: "actros", fmt: "Präsenz · Di + Do 18–21 Uhr", price: 290, text: "Prüfungsfragen auf Deutsch, Erklärungen auf Türkisch. Fachbegriffe-Heft DE/TR inklusive." },
    { name: "Online-Prüfungstrainer DE/TR", by: "Fahrschulescope", city: "Online", img: "tacho", fmt: "jederzeit, auch am Handy", price: 39, text: "Übungsbögen im Original-Format mit türkischer Erklärung zu jeder Antwort und Zeitmodus 90 Min." },
    { name: "Wochenend-Crashkurs Fachdeutsch", by: "Spree BKF-Zentrum", city: "Berlin", img: "cab", fmt: "Sa + So · 2 Wochenenden", price: 249, text: "Lenk- und Ruhezeiten, Ladungssicherung, Sozialvorschriften – gezielt auf die 90-Minuten-Prüfung." },
    { name: "Einzelcoaching mit Lernplan", by: "Westermann Leverkusen", city: "Leverkusen", img: "truck", fmt: "Präsenz oder Video · 5 × 90 Min.", price: 349, text: "Persönlicher Lernplan bis zum Prüfungstermin, Probeprüfung unter Echtbedingungen." }
  ];
  const IMG = (k) => "img/" + k + ".webp";

  // ---------- IHK-Seite ----------
  const page = document.body.dataset.page;
  if (page === "ihk") {
    const st = { q: "", type: "", veh: "", open: true };
    const nextOpen = EXAMS.find((e) => e.deadline >= today);
    const cd = document.getElementById("heroNext");
    if (cd && nextOpen) cd.innerHTML = "Nächste offene Prüfung: <b>" + WD[nextOpen.date.getDay()] + ", " + fmt(nextOpen.date) + "</b> · " + esc(nextOpen.ihk) + " · Anmeldeschluss in <b>" + (daysBetween(today, nextOpen.deadline) === 1 ? "1 Tag" : daysBetween(today, nextOpen.deadline) + " Tagen") + "</b>";

    function ticket(e, i) {
      const left = daysBetween(today, e.deadline);
      const closed = left < 0;
      const urgent = !closed && left <= 7;
      const pct = closed ? 100 : Math.max(6, Math.min(100, Math.round((left / 42) * 100)));
      const col = closed ? "#94A3B8" : left <= 7 ? "var(--crit)" : left <= 14 ? "var(--amb)" : "var(--grn)";
      return '<article class="ticket' + (closed ? " closed" : "") + (urgent ? " urgent" : "") + '" style="animation-delay:' + Math.min(i, 10) * 40 + 'ms">' +
        '<div class="date"><span>' + MON[e.date.getMonth()] + "</span><b>" + pad(e.date.getDate()) + "</b><small>" + WD[e.date.getDay()] + " · " + e.time + " Uhr</small></div>" +
        '<div class="mid"><h3>' + esc(e.ihk) + '</h3><div class="where">Prüfungsort ' + esc(e.city) + " · " + esc(e.bl) + (e.seats ? " · noch " + e.seats + " Plätze" : " · Warteliste") + "</div>" +
        '<div class="tags"><span class="tag t-type">' + TYPES[e.type].short + '</span><span class="tag">' + esc(e.veh) + '</span><span class="tag t-fee">Gebühr ' + e.fee + ' €</span><span class="tag t-lang">Prüfungssprache: ' + e.langs.join(", ") + "</span></div></div>" +
        '<div class="side"><div class="ring" style="--p:' + pct + ";--c:" + col + '"><div><span><b>' + (closed ? "✕" : left) + "</b><small>" + (closed ? "zu" : left === 1 ? "Tag" : "Tage") + "</small></span></div></div>" +
        '<div class="dl">' + (closed ? "Anmeldung geschlossen" : "Anmeldeschluss " + fmt(e.deadline)) + "</div>" +
        (closed ? '<a class="btn-x btn-ink btn-sm" href="#" onclick="return false">🔔 Nächsten Termin melden</a>'
                : '<a class="btn-x btn-yel btn-sm" href="' + e.url + '" target="_blank" rel="noopener">Online anmelden <span class="arr">↗</span></a>') +
        "</div></article>";
    }
    function render() {
      const q = st.q.trim().toLowerCase();
      let list = EXAMS.filter((e) => (!st.type || e.type === st.type) && (!st.veh || e.veh.includes(st.veh)) && (!st.open || e.deadline >= today));
      if (q) {
        const hit = list.filter((e) => (e.city + " " + e.bl + " " + e.ihk).toLowerCase().includes(q));
        list = hit.length ? hit : list;
        document.getElementById("resInfo").textContent = hit.length ? "Treffer für „" + st.q + "“" : "Keine IHK in „" + st.q + "“ – alle Termine bundesweit";
      } else document.getElementById("resInfo").textContent = "Bundesweit · sortiert nach Datum";
      document.getElementById("resCount").textContent = list.length + " Prüfungstermine";
      document.getElementById("tickets").innerHTML = list.map(ticket).join("") || '<p>Keine Termine mit diesen Filtern.</p>';
      document.getElementById("nExams").textContent = list.length;
    }
    document.getElementById("fQ").addEventListener("input", (e) => { st.q = e.target.value; render(); });
    document.getElementById("fVeh").addEventListener("change", (e) => { st.veh = e.target.value; render(); });
    document.getElementById("fOpen").addEventListener("change", (e) => { st.open = e.target.checked; render(); });
    document.querySelectorAll("#fType button").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll("#fType button").forEach((x) => x.classList.toggle("on", x === b));
      st.type = b.dataset.v; render();
    }));
    document.getElementById("finder").addEventListener("submit", (e) => { e.preventDefault(); render(); document.getElementById("tabsBar").scrollIntoView({ behavior: "smooth" }); });
    render();

    document.getElementById("centers").innerHTML = CENTERS.map((c) => {
      const s = toWeekday(addDays(today, c.start));
      return '<article class="card"><div class="ph"><img src="' + IMG(c.img) + '" alt="" loading="lazy"><span class="flag">140 Std. · inkl. 10 Std. Fahrpraxis</span></div><div class="bd"><h3>' + esc(c.name) + '</h3><div class="meta">' + esc(c.city) + " · " + esc(c.veh) + " · " + esc(c.mode) + '</div><div class="tags"><span class="tag t-type">Start ' + fmt(s) + "</span>" + (c.gutschein ? '<span class="tag t-fee">Bildungsgutschein / AZAV</span>' : "") + c.langs.map((l) => '<span class="tag t-lang">' + l + "</span>").join("") + '</div><div class="row"><span class="price">' + c.price.toLocaleString("de-DE") + ' €</span><a class="btn-x btn-ink btn-sm" href="#">Platz anfragen <span class="arr">→</span></a></div></div></article>';
    }).join("");
    document.getElementById("trList").innerHTML = TR.map((c) => '<article class="card"><div class="ph"><img src="' + IMG(c.img) + '" alt="" loading="lazy"><span class="flag" style="background:#E30A17;color:#fff">🇹🇷 Türkçe Hazırlık</span></div><div class="bd"><h3>' + esc(c.name) + '</h3><div class="meta">' + esc(c.by) + " · " + esc(c.city) + " · " + esc(c.fmt) + "</div><p style=\"margin:0;font-size:14px\">" + esc(c.text) + '</p><div class="row"><span class="price">' + c.price + ' €</span><a class="btn-x btn-yel btn-sm" href="#">Kayıt ol <span class="arr">→</span></a></div></div></article>').join("");

    document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
      document.querySelectorAll(".pane").forEach((p) => p.classList.toggle("on", p.id === b.dataset.p));
      const bar = document.getElementById("tabsBar");
      if (bar.getBoundingClientRect().top < 70) window.scrollTo({ top: bar.offsetTop - 64, behavior: "smooth" });
    }));
  }

  // ---------- Code-95-Seite ----------
  if (page === "c95") {
    const inp = document.getElementById("expiry");
    const out = document.getElementById("calcOut");
    const def = addDays(today, 300);
    inp.value = def.getFullYear() + "-" + pad(def.getMonth() + 1) + "-" + pad(def.getDate());
    function calc() {
      const d = new Date(inp.value + "T00:00:00");
      if (isNaN(d)) { out.innerHTML = "Bitte Datum wählen."; return; }
      const left = daysBetween(today, d);
      const latest = addDays(d, -70);
      const used = Math.max(0, Math.min(100, 100 - Math.round((left / 1825) * 100)));
      let msg;
      if (left < 0) msg = "<b>Abgelaufen</b>Ohne gültigen Code 95 darfst du gewerblich nicht fahren. Weiterbildung jetzt nachholen.";
      else if (left < 120) msg = "<b>" + left + " Tage</b>Jetzt buchen! Spätestens ab " + fmt(latest) + " solltest du alle 5 Module abgeschlossen haben, damit die Fahrerlaubnisbehörde rechtzeitig einträgt.";
      else msg = "<b>" + left + " Tage</b>Noch Zeit – plane die 5 Module (35 Std.) bis spätestens " + fmt(latest) + ". Wir erinnern dich per E-Mail.";
      out.innerHTML = msg + '<div class="bar"><i style="width:' + used + '%"></i></div><small>5-Jahres-Zeitraum zu ' + used + " % verstrichen</small>";
    }
    inp.addEventListener("input", calc); calc();
  }
})();
