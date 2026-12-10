// v12 · Wer fährt zuerst? – Vorfahrt-Quiz an einer 3D-Kreuzung
import * as THREE from "three";
import { startScene, glowTexture, toScreen } from "../../v11/shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, streetLamp, roadBarrier } from "../../v11/shared/kit.js";
import { makeSign } from "../../v10/shared/signs.js";
import { buildIntersection } from "../shared/city.js";
import { setupPlay, toast } from "../shared/play.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const ui = {
  title: document.getElementById("qTitle"), text: document.getElementById("qText"), step: document.getElementById("qStep"),
  order: document.getElementById("qOrder"), check: document.getElementById("qCheck"), reset: document.getElementById("qReset"), next: document.getElementById("qNext"),
  badges: document.getElementById("qBadges"), toast: document.getElementById("qToast"), explain: document.getElementById("qExplain")
};

// Richtungen: pz = fährt in +z, nz = -z, px = +x, nx = -x
const SCEN = [
  { title: "Rechts vor links", text: "Keine Schilder, keine Ampel. Beide fahren geradeaus.", cars: [{ id: "A", dir: "pz", move: "straight", color: 0xf5f7fa, school: true }, { id: "B", dir: "px", move: "straight", color: 0xc4161c }],
    ok: [["B", "A"]], why: "B kommt für A von rechts – also hat B Vorfahrt. A wartet." },
  { title: "Drei Autos, keine Schilder", text: "A und B fahren geradeaus, C will links abbiegen.", cars: [{ id: "A", dir: "pz", move: "straight", color: 0xf5f7fa, school: true }, { id: "B", dir: "nx", move: "straight", color: 0x0a4d96 }, { id: "C", dir: "nz", move: "left", color: 0xf2c200 }],
    ok: [["A", "B", "C"]], why: "A hat niemanden rechts → fährt zuerst. B hat A rechts, wartet also auf A. C biegt links ab: wartet auf den Gegenverkehr A und auf B von rechts." },
  { title: "Vorfahrtstraße", text: "A und C sind auf der Vorfahrtstraße, B hat „Vorfahrt gewähren“.", signs: { z: "priority", x: "yield" }, cars: [{ id: "A", dir: "pz", move: "straight", color: 0xf5f7fa, school: true }, { id: "B", dir: "px", move: "straight", color: 0x0f766e }, { id: "C", dir: "nz", move: "right", color: 0xc4161c }],
    ok: [["A", "C", "B"], ["C", "A", "B"]], why: "Auf der Vorfahrtstraße fahren A und C (ihre Wege kreuzen sich nicht). B muss warten, bis beide durch sind." },
  { title: "Linksabbieger", text: "A will links abbiegen, B kommt entgegen und fährt geradeaus.", cars: [{ id: "A", dir: "pz", move: "left", color: 0xf5f7fa, school: true }, { id: "B", dir: "nz", move: "straight", color: 0x1f2937 }],
    ok: [["B", "A"]], why: "Wer links abbiegt, muss den Gegenverkehr durchlassen. Erst B, dann A." },
  { title: "Stoppschild", text: "A steht am Stoppschild. B und C sind auf der Vorfahrtstraße.", signs: { z: "stop", x: "priority" }, cars: [{ id: "A", dir: "pz", move: "straight", color: 0xf5f7fa, school: true }, { id: "B", dir: "px", move: "straight", color: 0x0a4d96 }, { id: "C", dir: "nx", move: "right", color: 0xf2c200 }],
    ok: [["B", "C", "A"], ["C", "B", "A"]], why: "Am Stoppschild vollständig anhalten und alle auf der Vorfahrtstraße durchlassen – B und C fahren zuerst." }
];

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xeef3f9, 150, 320);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 500);
  const [env, tpl, lampSrc, barrierSrc] = await Promise.all([loadHDR("potsdamer_platz"), ferrariTemplate(), streetLamp(), roadBarrier()]);
  scene.environment = env; scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd2dceb, 0.6));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.6); sun.position.set(-40, 70, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 200 }); sun.shadow.bias = -0.0003;
  scene.add(sun);
  const city = buildIntersection(scene, { lampSrc, barrierSrc });
  city.showSignals(false);
  const { H, stopAt } = city;
  const up = new THREE.Vector3(0, 1, 0);
  const DIR = { pz: new THREE.Vector3(0, 0, 1), nz: new THREE.Vector3(0, 0, -1), px: new THREE.Vector3(1, 0, 0), nx: new THREE.Vector3(-1, 0, 0) };
  const rightOf = (d) => new THREE.Vector3().crossVectors(d, up);

  function pathFor(dir, move) {
    const d = DIR[dir], r = rightOf(d);
    const start = r.clone().multiplyScalar(H / 2).addScaledVector(d, -(stopAt + 2.6));
    if (move === "straight") return new THREE.LineCurve3(start, start.clone().addScaledVector(d, 70));
    const dn = move === "right" ? r.clone() : r.clone().negate();
    const rn = rightOf(dn);
    const E = r.clone().multiplyScalar(H / 2).addScaledVector(d, -H);
    const X = rn.clone().multiplyScalar(H / 2).addScaledVector(dn, H);
    const ctrl = E.clone().addScaledVector(d, X.clone().sub(E).dot(d));
    const p = new THREE.CurvePath();
    p.add(new THREE.LineCurve3(start, E)); p.add(new THREE.QuadraticBezierCurve3(E, ctrl, X)); p.add(new THREE.LineCurve3(X, X.clone().addScaledVector(dn, 40)));
    return p;
  }

  const blink = glowTexture("rgba(255,170,30,1)");
  let cars = [], signs = [];
  let sIdx = 0, picked = [], running = null, checked = false;

  function clearScenario() {
    for (const c of cars) { scene.remove(c.mesh); c.badge.remove(); }
    for (const s of signs) scene.remove(s);
    cars = []; signs = []; picked = []; running = null; checked = false;
  }
  function loadScenario(i) {
    clearScenario();
    sIdx = (i + SCEN.length) % SCEN.length;
    const S = SCEN[sIdx];
    ui.step.textContent = "Situation " + (sIdx + 1) + " / " + SCEN.length;
    ui.title.textContent = S.title; ui.text.textContent = S.text; ui.explain.textContent = ""; ui.explain.hidden = true;
    ui.next.hidden = true; ui.check.disabled = true;
    for (const c of S.cars) {
      const mesh = makeFerrari(tpl, { paint: c.color, school: c.school });
      const path = pathFor(c.dir, c.move);
      const p0 = path.getPointAt(0), t0 = path.getTangentAt(0);
      mesh.position.copy(p0).setY(0.02); mesh.rotation.y = Math.atan2(t0.x, t0.z);
      if (c.move !== "straight") {
        const x = c.move === "right" ? -0.86 : 0.86;
        for (const z of [2.12, -2.12]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: blink, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.position.set(x, 0.78, z); s.scale.setScalar(0.9); mesh.add(s); mesh.userData.blinkers = (mesh.userData.blinkers || []).concat(s); }
      }
      scene.add(mesh);
      const badge = document.createElement("button");
      badge.type = "button"; badge.className = "q-badge"; badge.innerHTML = "<b>" + c.id + "</b><span></span>";
      badge.setAttribute("aria-label", "Auto " + c.id + " auswählen");
      badge.addEventListener("click", () => pick(c.id));
      ui.badges.appendChild(badge);
      cars.push({ ...c, mesh, path, badge, u: 0, len: path.getLength(), moving: false });
    }
    const placeSign = (dir, key) => {
      const d = DIR[dir], r = rightOf(d);
      const s = makeSign(key, { size: 0.55, depth: 0.05, renderer, pole: 2.4 });
      s.position.copy(r.clone().multiplyScalar(H + 0.9)).addScaledVector(d, -(stopAt + 1.4)).setY(2.6);
      s.rotation.y = Math.atan2(-d.x, -d.z); scene.add(s); signs.push(s);
    };
    if (S.signs) for (const [axis, key] of Object.entries(S.signs)) for (const dir of axis === "z" ? ["pz", "nz"] : ["px", "nx"]) placeSign(dir, key);
    renderOrder();
  }
  function renderOrder() {
    ui.order.innerHTML = picked.length ? picked.map((id, i) => "<span>" + (i + 1) + ". " + id + "</span>").join("") : "<em>Tippe die Autos in der richtigen Reihenfolge an.</em>";
    for (const c of cars) { const n = picked.indexOf(c.id); c.badge.classList.toggle("on", n >= 0); c.badge.querySelector("span").textContent = n >= 0 ? n + 1 : ""; }
    ui.check.disabled = picked.length !== cars.length || checked;
  }
  function pick(id) {
    if (checked) return;
    const n = picked.indexOf(id);
    if (n >= 0) picked.splice(n, 1); else picked.push(id);
    renderOrder();
  }
  function check() {
    const S = SCEN[sIdx];
    const good = S.ok.some((o) => o.join() === picked.join());
    checked = true; renderOrder();
    ui.explain.hidden = false; ui.explain.textContent = S.why;
    toast(ui.toast, good ? "Richtig! " + picked.join(" → ") : "Nicht ganz – richtig wäre " + S.ok[0].join(" → "), good ? "ok" : "bad", 3200);
    running = { order: S.ok[0].slice(), t: 0, next: 0 };
    ui.next.hidden = false;
  }
  ui.check.addEventListener("click", check);
  ui.reset.addEventListener("click", () => loadScenario(sIdx));
  ui.next.addEventListener("click", () => loadScenario(sIdx + 1));
  const playState = setupPlay({ onEnter: () => loadScenario(sIdx), onExit: () => loadScenario(sIdx) });
  loadScenario(0);

  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h;
    applyView();
  }
  function applyView() {
    if (playState.on) { camera.fov = W2 < 720 ? 46 : 34; camera.clearViewOffset(); }
    else { camera.fov = wide ? 28 : 34; if (wide) camera.setViewOffset(W2, H2, -W2 * 0.06, -H2 * 0.16, W2, H2); else camera.setViewOffset(W2, H2, 0, H2 * 0.22, W2, H2); }
    camera.updateProjectionMatrix();
  }
  let lastPlay = false, ang = 0.7;
  function update(dt, t) {
    if (playState.on !== lastPlay) { lastPlay = playState.on; applyView(); }
    ang += dt * (playState.on ? 0.006 : 0.02);
    const r = playState.on ? (W2 < 720 ? 52 : 40) : (wide ? 80 : 104), yy = playState.on ? (W2 < 720 ? 46 : 32) : (wide ? 50 : 72);
    const a = (playState.on ? 0.62 + Math.sin(t * 0.2) * 0.05 : ang) + pointer.sx * 0.06;
    camera.position.set(Math.sin(a) * r, yy + pointer.sy * 3, Math.cos(a) * r);
    camera.lookAt(0, 0, 0);

    const on = Math.floor(t * 2.6) % 2 === 0;
    for (const c of cars) for (const b of c.mesh.userData.blinkers || []) b.material.opacity = on ? 1 : 0.08;

    if (running) {
      running.t += dt;
      if (running.order.length && running.t >= running.next) {
        const id = running.order.shift(); const c = cars.find((x) => x.id === id); c.moving = true; running.next = running.t + 1.7;
      }
      for (const c of cars) if (c.moving && c.u < 1) {
        const step = (9 * dt) / c.len; c.u = Math.min(1, c.u + step);
        const p = c.path.getPointAt(c.u), tg = c.path.getTangentAt(c.u);
        c.mesh.position.copy(p).setY(0.02); c.mesh.rotation.y = Math.atan2(tg.x, tg.z);
        spinWheels(c.mesh, 9 * dt);
      }
    }
    for (const c of cars) {
      const s = toScreen(c.mesh.position.clone().add(new THREE.Vector3(0, 3.2, 0)), camera, W2, H2);
      c.badge.style.transform = "translate(" + s.x.toFixed(0) + "px," + s.y.toFixed(0) + "px)";
      c.badge.style.display = !playState.on || c.u > 0.35 ? "none" : "";
    }
  }
  return { scene, camera, update, resize };
});
