// v12 · Kostenrechner: jeder 50-€-Schritt fällt als Münze ins Glas
import * as THREE from "three";
import { startScene } from "../../v11/shared/boot.js";
import { loadHDR, makeComposer } from "../../v11/shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const $ = (id) => document.getElementById(id);
const F = { stunden: $("cStunden"), preis: $("cPreis"), grund: $("cGrund") };
const out = { total: $("cTotal"), list: $("cList"), sv: $("cStundenV"), pv: $("cPreisV"), gv: $("cGrundV") };
const eur = (n) => Math.round(n).toLocaleString("de-DE") + " €";

function calc() {
  const h = +F.stunden.value, p = +F.preis.value, g = +F.grund.value;
  const items = [
    ["Grundbetrag", g], ["Übungsstunden " + h + " × " + p + " €", h * p], ["12 Sonderfahrten", 12 * Math.round(p * 1.18)],
    ["Vorstellung Theorie + Praxis", 95 + 190], ["TÜV/DEKRA-Gebühren", 25 + 130], ["Lernmaterial & App", 75], ["Sehtest, Erste Hilfe, Antrag", 7 + 55 + 43]
  ];
  return { items, total: items.reduce((a, i) => a + i[1], 0) };
}

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  const env = await loadHDR("studio_small_09");
  scene.environment = env; scene.environmentIntensity = 0.9;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 10, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); key.shadow.radius = 5; scene.add(key);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Glas
  const R = 1.55, HJ = 3.6;
  const prof = [[0, 0], [R - 0.15, 0], [R, 0.12], [R, HJ - 0.5], [R - 0.25, HJ - 0.15], [R - 0.3, HJ], [R - 0.22, HJ + 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), small
    ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })
    : new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 0.15, ior: 1.5, clearcoat: 1, side: THREE.DoubleSide }));
  glass.castShadow = false; scene.add(glass);
  // Deckel-Etikett
  const lc = document.createElement("canvas"); lc.width = 512; lc.height = 160;
  const lg = lc.getContext("2d"); lg.fillStyle = "#0A4D96"; lg.beginPath(); lg.roundRect(0, 0, 512, 160, 30); lg.fill();
  lg.fillStyle = "#FACC15"; lg.font = "800 64px 'Plus Jakarta Sans', Arial"; lg.textAlign = "center"; lg.textBaseline = "middle"; lg.fillText("FÜHRERSCHEIN", 256, 82);
  const labelTex = new THREE.CanvasTexture(lc); labelTex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.01, R + 0.01, 0.62, 64, 1, true, -0.7, 1.4), new THREE.MeshStandardMaterial({ map: labelTex, transparent: true, roughness: 0.5 }));
  label.position.y = 2.6; label.rotation.y = Math.PI / 2 + 0.2; scene.add(label);

  // Münzen
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.09, 40);
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xe1b542, metalness: 1, roughness: 0.28, clearcoat: 0.4 });
  const MAX = 140;
  const coins = new THREE.InstancedMesh(coinGeo, gold, MAX); coins.castShadow = true; coins.frustumCulled = false; coins.count = 0; scene.add(coins);
  // Ziel-Stapelplätze (Schichten von 7)
  const slots = [];
  for (let i = 0; i < MAX; i++) {
    const layer = Math.floor(i / 7), k = i % 7;
    const a = k === 0 ? 0 : ((k - 1) / 6) * Math.PI * 2 + layer * 0.5, rr = k === 0 ? 0 : 0.86;
    slots.push(new THREE.Vector3(Math.cos(a) * rr + Math.sin(i * 7.1) * 0.05, 0.1 + layer * 0.1 + 0.045, Math.sin(a) * rr + Math.cos(i * 3.3) * 0.05));
  }
  const state = [];
  for (let i = 0; i < MAX; i++) state.push({ y: 6, vy: 0, active: false, landed: false, rx: Math.random() * 0.6 - 0.3, rz: Math.random() * 0.6 - 0.3, spin: Math.random() * 6 });
  let want = 0, have = 0, dropT = 0, shownTotal = 0, targetTotal = 0;
  function recompute() {
    const c = calc(); targetTotal = c.total; want = Math.min(MAX, Math.round(c.total / 50));
    out.sv.textContent = F.stunden.value; out.pv.textContent = F.preis.value + " €"; out.gv.textContent = F.grund.value + " €";
    const max = Math.max(...c.items.map((i) => i[1]));
    out.list.innerHTML = c.items.map(([n, v]) => "<li><span>" + n + "</span><b>" + eur(v) + "</b><i style='width:" + Math.max(4, (v / max) * 100) + "%'></i></li>").join("");
  }
  for (const el of Object.values(F)) el.addEventListener("input", recompute);
  recompute();

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const post = makeComposer(renderer, scene, camera, {});
  let wide = true;
  function resize(w, h) {
    wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 26 : 32;
    if (wide) camera.setViewOffset(w, h, w * 0.02, -h * 0.22, w, h); else camera.setViewOffset(w, h, 0, h * 0.16, w, h);
    camera.updateProjectionMatrix(); post.setSize(w, h);
  }
  function update(dt, t) {
    dropT += dt;
    if (have < want && dropT > 0.045) { dropT = 0; const s = state[have]; s.active = true; s.landed = false; s.y = 5.5 + Math.random(); s.vy = 0; have++; }
    if (have > want) { have--; state[have].active = false; }
    coins.count = have;
    for (let i = 0; i < have; i++) {
      const s = state[i], slot = slots[i];
      if (!s.landed) { s.vy -= 22 * dt; s.y += s.vy * dt; s.spin += dt * 10; if (s.y <= slot.y) { s.y = slot.y; s.landed = true; } }
      e.set(s.landed ? s.rx * 0.15 : s.spin, 0, s.landed ? s.rz * 0.15 : s.spin * 0.6); q.setFromEuler(e);
      v.set(slot.x, s.y, slot.z); m4.compose(v, q, one); coins.setMatrixAt(i, m4);
    }
    coins.instanceMatrix.needsUpdate = true;
    shownTotal += (targetTotal - shownTotal) * Math.min(1, dt * 6);
    out.total.textContent = eur(shownTotal);
    const a = 0.55 + pointer.sx * 0.2 + Math.sin(t * 0.2) * 0.08, r = wide ? 23 : 19;
    camera.position.set(Math.sin(a) * r, 7 + pointer.sy, Math.cos(a) * r);
    camera.lookAt(0, 1.7, 0);
  }
  return { scene, camera, update, resize, render: () => post.render() };
});
