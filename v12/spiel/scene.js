// v12 · Probefahrt: kurze Fahrstunde zum Selbersteuern (Gas/Bremse) mit drei Prüfsituationen
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { startScene } from "../../v11/shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, streetLamp, prepClone } from "../../v11/shared/kit.js";
import { makeSign } from "../../v10/shared/signs.js";
import { noiseTex } from "../shared/city.js";
import { setupPlay, toast } from "../shared/play.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const $ = (id) => document.getElementById(id);
const ui = { speed: $("gSpeed"), rule: $("gRule"), toast: $("gToast"), checks: $("gChecks"), result: $("gResult"), resultText: $("gResultText"), again: $("gAgain"), gas: $("gGas"), brake: $("gBrake") };

const ZEBRA = 90, Z30A = 160, Z30B = 250, STOPL = 330, END = 400;

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe9f4);
  scene.fog = new THREE.Fog(0xdfe9f4, 70, 190);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 400);
  const [env, tpl, lampSrc] = await Promise.all([loadHDR("potsdamer_platz"), ferrariTemplate(), streetLamp()]);
  scene.environment = env; scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcad6e4, 0.7));
  const sun = new THREE.DirectionalLight(0xfff1df, 2.4); sun.position.set(-30, 50, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 140 }); sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  // Straße
  const L = 520, RW = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, L + 200), new THREE.MeshStandardMaterial({ color: 0xb9d4a8, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = L / 2 - 60; ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(RW, L), new THREE.MeshStandardMaterial({ map: noiseTex([64, 70, 82], 24, 256, 1), roughness: 0.88 }));
  road.material.map.repeat.set(2, L / 8); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, L / 2 - 60); road.receiveShadow = true; scene.add(road);
  const walkMat = new THREE.MeshStandardMaterial({ map: noiseTex([226, 230, 236], 10, 128, 1), roughness: 0.9 });
  walkMat.map.repeat.set(1, L / 3);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, L), walkMat); w.position.set(s * (RW / 2 + 1.5), 0.1, L / 2 - 60); w.receiveShadow = true; scene.add(w); }
  const paint = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const mark = (w, l, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), paint); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); scene.add(m); };
  for (let z = -60; z < L - 60; z += 6) if (Math.abs(z - ZEBRA) > 6 && Math.abs(z - STOPL - 5) > 8) mark(0.14, 3, 0, z);
  for (let i = -2; i <= 2; i++) mark(0.7, 3.2, i * 1.5, ZEBRA + 1.6);
  mark(RW / 2, 0.45, -RW / 4, STOPL);
  // Querstraße an der Stopp-Kreuzung
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(200, RW), road.material.clone()); cross.material.map = noiseTex([64, 70, 82], 24, 256, 1); cross.material.map.repeat.set(25, 1);
  cross.rotation.x = -Math.PI / 2; cross.position.set(0, 0.03, STOPL + 1 + RW / 2); cross.receiveShadow = true; scene.add(cross);

  // Häuser, Bäume, Laternen
  const wallC = [0xf4efe8, 0xe8eef5, 0xf6f1ea, 0xe9e4dc], roofC = [0x9b4a3a, 0x6b7280, 0x8a5a44];
  const leaf = [0x7fb27a, 0x96c48a, 0x6aa06a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
  const trunk = new THREE.MeshStandardMaterial({ color: 0x8a6c50 });
  const lg = new THREE.IcosahedronGeometry(1.5, 1), tg = new THREE.CylinderGeometry(0.15, 0.2, 2, 7);
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let z = -50; z < L - 70; z += 16) for (const s of [-1, 1]) {
    if (Math.abs(z - (STOPL + 5)) < 14) continue;
    const w = 8 + rnd() * 3, d = 8 + rnd() * 2, h = 5 + rnd() * 3;
    const house = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.15), new THREE.MeshStandardMaterial({ color: wallC[Math.floor(rnd() * 4)], roughness: 0.85 }));
    body.position.y = h / 2; body.castShadow = body.receiveShadow = true; house.add(body);
    const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, w * 0.42)]);
    const rg = new THREE.ExtrudeGeometry(tri, { depth: d + 0.5, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.5) / 2);
    const roof = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: roofC[Math.floor(rnd() * 3)], roughness: 0.7 }));
    roof.position.y = h; roof.castShadow = true; house.add(roof);
    const winMat = new THREE.MeshPhysicalMaterial({ color: 0x8fa9c4, roughness: 0.08, metalness: 0.3, clearcoat: 1 });
    for (let k = 0; k < 2; k++) for (let f = 0; f < 2; f++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), winMat); win.position.set(-s * (w / 2 + 0.01), 1.6 + f * 2.2, -d / 4 + k * (d / 2)); win.rotation.y = -s * Math.PI / 2; house.add(win); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.6 })); door.position.set(-s * (w / 2 + 0.012), 1.05, 0); door.rotation.y = -s * Math.PI / 2; house.add(door);
    house.position.set(s * (RW / 2 + 9 + w / 2), 0, z); house.rotation.y = 0; scene.add(house);
    const tr = new THREE.Group(); const t = new THREE.Mesh(tg, trunk); t.position.y = 1; t.castShadow = true; tr.add(t);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(lg, leaf[k]); l.position.set((rnd() - 0.5) * 1.2, 2.8 + k * 0.6, (rnd() - 0.5) * 1.2); l.castShadow = true; tr.add(l); }
    tr.position.set(s * (RW / 2 + 4.2), 0.2, z + 8); scene.add(tr);
    if ((z / 16) % 2 === 0) { const lp = prepClone(lampSrc); lp.position.set(s * (RW / 2 + 0.8), 0.2, z + 3); lp.rotation.y = s > 0 ? Math.PI : 0; lp.scale.setScalar(1.25); scene.add(lp); }
  }
  // Schilder
  const sign = (key, z, pole = 2.4) => { const s = makeSign(key, { size: 0.55, depth: 0.05, renderer, pole }); s.position.set(RW / 2 + 0.9, pole + 0.2, z); s.rotation.y = Math.PI; scene.add(s); };
  sign("crosswalk", ZEBRA - 14); sign("speed30", Z30A); sign("speed50", Z30B); sign("stop", STOPL - 1.5);

  // Fußgänger
  const ped = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: 0xe5484d, roughness: 0.7 }), skin = new THREE.MeshStandardMaterial({ color: 0xe8c3a0, roughness: 0.6 }), pants = new THREE.MeshStandardMaterial({ color: 0x1f2937 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.62, 6, 12), coat); torso.position.y = 1.25; ped.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin); head.position.y = 1.86; ped.add(head);
  const legs = [-0.12, 0.12].map((x) => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.62, 4, 8), pants); l.position.set(x, 0.45, 0); ped.add(l); return l; });
  ped.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  ped.position.set(-RW / 2 - 1.6, 0.2, ZEBRA + 1.6); ped.rotation.y = Math.PI / 2; scene.add(ped);
  // Querverkehr
  const crossCar = makeFerrari(tpl, { paint: 0xc4161c }); crossCar.rotation.y = -Math.PI / 2; scene.add(crossCar);

  const car = makeFerrari(tpl, { paint: 0xf5f7fa, school: true }); scene.add(car);

  // Zustand
  const S = { z: -40, v: 0, gas: false, brake: false, pedT: -1, inZone30: 0, stopped: false, done: false, checks: { zebra: null, tempo: null, stop: null }, crossT: 0, warned30: false };
  const play = setupPlay({ onEnter: reset, onExit: reset });
  function reset() { Object.assign(S, { z: -40, v: 0, pedT: -1, inZone30: 0, stopped: false, done: false, checks: { zebra: null, tempo: null, stop: null }, warned30: false }); ped.position.x = -RW / 2 - 1.6; ui.result.hidden = true; drawChecks(); }
  function drawChecks() {
    const row = (k, label) => { const v = S.checks[k]; return "<li class='" + (v === true ? "ok" : v === false ? "bad" : "") + "'>" + (v === true ? "✓" : v === false ? "✗" : "○") + " " + label + "</li>"; };
    ui.checks.innerHTML = row("zebra", "Fußgänger durchlassen") + row("tempo", "Tempo 30 einhalten") + row("stop", "Am Stoppschild halten");
  }
  drawChecks();
  ui.again.addEventListener("click", reset);
  const keys = (e, on) => {
    if (!play.on) return;
    if (["ArrowUp", "w", "W"].includes(e.key)) { S.gas = on; e.preventDefault(); }
    if (["ArrowDown", "s", "S", " "].includes(e.key)) { S.brake = on; e.preventDefault(); }
  };
  window.addEventListener("keydown", (e) => keys(e, true)); window.addEventListener("keyup", (e) => keys(e, false));
  for (const [el, k] of [[ui.gas, "gas"], [ui.brake, "brake"]]) {
    el.addEventListener("pointerdown", (e) => { S[k] = true; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointerup", () => (S[k] = false)); el.addEventListener("pointercancel", () => (S[k] = false));
  }

  let W2 = 1, H2 = 1, wide = true, lastPlay = null;
  function resize(w, h) { W2 = w; H2 = h; wide = w >= 1080; camera.aspect = w / h; applyView(); }
  function applyView() {
    if (play.on) { camera.fov = W2 < 720 ? 62 : 52; camera.clearViewOffset(); }
    else { camera.fov = wide ? 44 : 56; if (wide) camera.setViewOffset(W2, H2, -W2 * 0.06, -H2 * 0.2, W2, H2); else camera.setViewOffset(W2, H2, 0, H2 * 0.2, W2, H2); }
    camera.updateProjectionMatrix();
  }
  const camPos = new THREE.Vector3(0, 4, -50), look = new THREE.Vector3();

  function update(dt, t) {
    if (play.on !== lastPlay) { lastPlay = play.on; applyView(); }
    const vmax = 50 / 3.6;
    if (play.on && !S.done) {
      if (S.gas) S.v += 3.2 * dt; else S.v -= 0.5 * dt;
      if (S.brake) S.v -= 7.5 * dt;
      S.v = THREE.MathUtils.clamp(S.v, 0, vmax);
    } else if (!play.on) {
      // Vorführmodus: fährt vorbildlich
      let target = vmax * 0.8;
      if (S.z > Z30A - 15 && S.z < Z30B) target = 28 / 3.6;
      if (S.z > STOPL - 30 && S.z < STOPL - 2.6 && !S.stopped) target = Math.max(0, (STOPL - 2.6 - S.z) * 0.6);
      if (S.pedT >= 0 && S.pedT < 1 && S.z < ZEBRA - 3) target = Math.min(target, Math.max(0, (ZEBRA - 3.5 - S.z) * 0.6));
      S.v += THREE.MathUtils.clamp(target - S.v, -6 * dt, 2.5 * dt);
    }
    const dz = S.v * dt; S.z += dz; spinWheels(car, dz);
    car.position.set(-RW / 4, 0.02, S.z); car.rotation.y = 0;

    // Fußgänger: startet, wenn das Auto 40 m entfernt ist
    if (S.pedT < 0 && S.z > ZEBRA - 42) S.pedT = 0;
    if (S.pedT >= 0 && S.pedT < 1) {
      S.pedT += dt / 6.5; ped.position.x = -RW / 2 - 1.6 + (RW + 3.2) * Math.min(1, S.pedT);
      const sw = Math.sin(t * 9) * 0.35; legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
      const onCross = S.pedT > 0.05 && S.pedT < 0.95;
      if (onCross && S.z + 2.2 > ZEBRA && S.z - 2.2 < ZEBRA + 3.2 && S.checks.zebra === null) { S.checks.zebra = false; drawChecks(); if (play.on) toast(ui.toast, "Fußgänger auf dem Zebrastreifen – du musst anhalten!", "bad"); }
    }
    if (S.checks.zebra === null && S.z > ZEBRA + 4) { S.checks.zebra = true; drawChecks(); if (play.on) toast(ui.toast, "Gut gewartet – Fußgänger haben Vorrang.", "ok"); }

    // Tempo 30
    const kmh = S.v * 3.6;
    if (S.z > Z30A && S.z < Z30B) {
      if (kmh > 34) S.inZone30 += dt; else S.inZone30 = Math.max(0, S.inZone30 - dt * 0.5);
      if (S.inZone30 > 1.2 && S.checks.tempo === null) { S.checks.tempo = false; drawChecks(); if (play.on) toast(ui.toast, "Zu schnell! In der Tempo-30-Zone gilt höchstens 30 km/h.", "bad"); }
    }
    if (S.checks.tempo === null && S.z > Z30B) { S.checks.tempo = true; drawChecks(); if (play.on) toast(ui.toast, "Tempo 30 eingehalten.", "ok"); }

    // Stoppschild
    if (S.z > STOPL - 9 && S.z < STOPL - 2.2 && S.v < 0.3) { if (!S.stopped && play.on) toast(ui.toast, "Vollständig angehalten – jetzt Querverkehr beachten.", "ok"); S.stopped = true; }
    if (S.z > STOPL - 2.2 && S.checks.stop === null) { S.checks.stop = S.stopped; drawChecks(); if (!S.stopped && play.on) toast(ui.toast, "Am Stoppschild immer vollständig anhalten!", "bad"); }

    // Querverkehr fährt regelmäßig vorbei
    S.crossT = (S.crossT + dt) % 9;
    crossCar.position.set(60 - S.crossT * 14, 0.02, STOPL + 1 + RW * 0.75); spinWheels(crossCar, 14 * dt);

    // Regel-Anzeige
    let rule = "Innerorts: 50 km/h";
    if (S.z > ZEBRA - 20 && S.z < ZEBRA + 4) rule = "Zebrastreifen: Fußgänger haben Vorrang";
    else if (S.z > Z30A && S.z < Z30B) rule = "Tempo-30-Zone";
    else if (S.z > STOPL - 30 && S.z < STOPL + 2) rule = "Stoppschild: vollständig anhalten";
    ui.speed.textContent = Math.round(kmh); ui.rule.textContent = rule;
    ui.speed.parentElement.classList.toggle("over", (S.z > Z30A && S.z < Z30B && kmh > 32) || kmh > 52);

    if (S.z > END && !S.done) {
      if (play.on) {
        S.done = true;
        const n = Object.values(S.checks).filter((v) => v === true).length;
        ui.resultText.textContent = n === 3 ? "3 von 3 – sauber gefahren! Bereit für echte Fahrstunden?" : n + " von 3 richtig. Genau dafür gibt es Fahrstunden.";
        ui.result.hidden = false;
      } else reset();
    }
    // Kamera
    const behind = play.on ? new THREE.Vector3(1.2 + pointer.sx * 0.6, 3.0, -8.5) : new THREE.Vector3(7 + pointer.sx * 2, 6, -12);
    const desired = car.position.clone().add(behind);
    camPos.lerp(desired, 1 - Math.exp(-dt * 4));
    look.lerp(car.position.clone().add(new THREE.Vector3(0, 1.1, play.on ? 9 : 4)), 1 - Math.exp(-dt * 5));
    camera.position.copy(camPos); camera.lookAt(look);
    sun.position.set(car.position.x - 30, 50, car.position.z + 20); sun.target.position.copy(car.position);
  }
  return { scene, camera, update, resize };
});
