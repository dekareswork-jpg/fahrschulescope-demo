// v12 · Klassen-Wähler: Clay-Render-Studio – AM, A2, B, B197, BE, C verwandeln sich auf dem Drehteller
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { startScene } from "../../v11/shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, makeComposer } from "../../v11/shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const bar = document.getElementById("kBar"), info = document.getElementById("kInfo");

const CLASSES = [
  { id: "AM", label: "AM", title: "Roller & Moped", color: 0x14b8a6 },
  { id: "A2", label: "A2", title: "Motorrad bis 35 kW", color: 0xf97316 },
  { id: "B", label: "B", title: "Pkw (Schaltwagen)", color: 0x0a4d96 },
  { id: "B197", label: "B197", title: "Automatik + Schaltberechtigung", color: 0x7c3aed },
  { id: "BE", label: "BE", title: "Pkw mit Anhänger", color: 0x0891b2 },
  { id: "C", label: "C", title: "Lkw über 3,5 t", color: 0xdc2626 }
];

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const [env, tpl] = await Promise.all([loadHDR("studio_small_09"), ferrariTemplate()]);
  scene.environment = env; scene.environmentIntensity = 0.85;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(5, 10, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); key.shadow.radius = 6; key.shadow.bias = -0.0003;
  scene.add(key);

  // Studio: weiche Hohlkehle
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf1f3f7, roughness: 0.9 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sweep = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 30, 64, 1, true, Math.PI * 0.75, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0xeef1f6, roughness: 1, side: THREE.BackSide }));
  sweep.position.y = 15; scene.add(sweep);
  const table = new THREE.Group(); scene.add(table);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.3, 0.18, 96), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 0.6 }));
  disc.position.y = 0.09; disc.receiveShadow = true; disc.castShadow = true; table.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.03, 8, 160), new THREE.MeshBasicMaterial({ color: 0x0a4d96 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.19; table.add(ring);

  // Clay-Materialien
  const clay = new THREE.MeshStandardMaterial({ color: 0xf3f1ee, roughness: 0.62 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.55 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.8 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.25 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0x1b2433, roughness: 0.05, metalness: 0.2, clearcoat: 1 });
  const accentM = new THREE.MeshPhysicalMaterial({ color: 0x0a4d96, roughness: 0.35, clearcoat: 1 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  function wheel(r, w, hubR = r * 0.55) {
    const g = new THREE.Group();
    const t = mesh(new THREE.TorusGeometry(r - w * 0.35, w * 0.42, 14, 40), tyre); t.rotation.y = Math.PI / 2; g.add(t);
    const h = mesh(new THREE.CylinderGeometry(hubR, hubR, w * 0.5, 24).rotateZ(Math.PI / 2), chrome); g.add(h);
    return g;
  }
  function scooter() {
    const g = new THREE.Group();
    g.add(mesh(new RoundedBoxGeometry(0.42, 0.16, 1.1, 3, 0.06), clay, 0, 0.42, -0.05));
    const shield = mesh(new RoundedBoxGeometry(0.46, 0.9, 0.16, 3, 0.07), accentM, 0, 0.82, 0.5); shield.rotation.x = -0.32; g.add(shield);
    g.add(mesh(new RoundedBoxGeometry(0.5, 0.42, 0.75, 4, 0.18), clay, 0, 0.66, -0.42));
    g.add(mesh(new RoundedBoxGeometry(0.36, 0.1, 0.62, 3, 0.05), dark, 0, 0.92, -0.38));
    const stem = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 12), chrome, 0, 1.0, 0.66); stem.rotation.x = -0.32; g.add(stem);
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 12).rotateZ(Math.PI / 2), dark, 0, 1.34, 0.78));
    g.add(mesh(new RoundedBoxGeometry(0.22, 0.16, 0.14, 2, 0.05), clay, 0, 1.3, 0.82));
    const wf = wheel(0.27, 0.12); wf.position.set(0, 0.27, 0.72); g.add(wf);
    const wr = wheel(0.27, 0.13); wr.position.set(0, 0.27, -0.62); g.add(wr);
    g.scale.setScalar(2.1); return g;
  }
  function motorbike() {
    const g = new THREE.Group();
    const wf = wheel(0.34, 0.12, 0.12); wf.position.set(0, 0.34, 0.72); g.add(wf);
    const wr = wheel(0.34, 0.16, 0.12); wr.position.set(0, 0.34, -0.72); g.add(wr);
    const frame = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.36, -0.7), new THREE.Vector3(0, 0.62, -0.2), new THREE.Vector3(0, 0.95, 0.38), new THREE.Vector3(0, 0.62, 0.2), new THREE.Vector3(0, 0.36, -0.7)]);
    g.add(mesh(new THREE.TubeGeometry(frame, 40, 0.035, 8, false), dark));
    const tank = mesh(new THREE.SphereGeometry(0.28, 24, 16), accentM, 0, 0.98, 0.12); tank.scale.set(0.85, 0.62, 1.35); g.add(tank);
    g.add(mesh(new RoundedBoxGeometry(0.28, 0.1, 0.55, 3, 0.05), dark, 0, 0.94, -0.36));
    g.add(mesh(new RoundedBoxGeometry(0.3, 0.3, 0.36, 3, 0.08), clay, 0, 0.55, 0.0));
    for (const x of [-0.07, 0.07]) { const f = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 10), chrome, x, 0.72, 0.6); f.rotation.x = -0.42; g.add(f); }
    g.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.7, 10).rotateZ(Math.PI / 2), dark, 0, 1.12, 0.46));
    g.add(mesh(new THREE.SphereGeometry(0.09, 16, 12), clay, 0, 1.0, 0.64));
    const ex = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.6, 14), chrome, 0.16, 0.42, -0.45); ex.rotation.x = Math.PI / 2 - 0.2; g.add(ex);
    g.add(mesh(new RoundedBoxGeometry(0.06, 0.16, 0.34, 2, 0.03), clay, 0, 0.62, 0.7));
    g.scale.setScalar(2.2); return g;
  }
  function clayCar(withSign = true) {
    const car = makeFerrari(tpl, { paint: 0xf3f1ee, school: withSign, shadow: false, metal: 0 });
    car.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      const n = o.material && o.material.name || "";
      if (o.name === "glass" || /Glass/i.test(n)) o.material = glassM;
      else if (/Tires|Carbon|Interior|Carpet|Leather/i.test(n)) o.material = dark;
      else if (/chrome|metal/i.test(n)) o.material = chrome;
      else if (o.geometry && o.geometry.type === "RoundedBoxGeometry") return;
      else o.material = clay;
      o.castShadow = true;
    });
    const body = car.getObjectByName("body"); if (body) body.material = accentM;
    return car;
  }
  function trailer() {
    const g = new THREE.Group();
    g.add(mesh(new RoundedBoxGeometry(1.7, 0.12, 2.4, 3, 0.04), clay, 0, 0.5, 0));
    for (const x of [-0.82, 0.82]) g.add(mesh(new RoundedBoxGeometry(0.06, 0.38, 2.4, 2, 0.02), accentM, x, 0.74, 0));
    g.add(mesh(new RoundedBoxGeometry(1.7, 0.38, 0.06, 2, 0.02), accentM, 0, 0.74, -1.18));
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 10).rotateX(Math.PI / 2), dark, 0, 0.42, 1.75));
    for (const x of [-0.95, 0.95]) { const w = wheel(0.3, 0.18); w.position.set(x, 0.3, 0); g.add(w); }
    return g;
  }
  function truck() {
    const g = new THREE.Group();
    g.add(mesh(new RoundedBoxGeometry(2.3, 2.2, 1.9, 4, 0.22), clay, 0, 2.0, 3.0));
    const ws = mesh(new RoundedBoxGeometry(2.0, 0.95, 0.06, 2, 0.03), glassM, 0, 2.45, 3.96); g.add(ws);
    g.add(mesh(new RoundedBoxGeometry(2.36, 0.24, 0.12, 2, 0.04), accentM, 0, 1.2, 3.97));
    g.add(mesh(new RoundedBoxGeometry(2.0, 0.3, 7.2, 2, 0.06), dark, 0, 0.85, 0.3));
    g.add(mesh(new RoundedBoxGeometry(2.45, 2.6, 5.2, 4, 0.12), clay, 0, 2.35, -0.95));
    g.add(mesh(new RoundedBoxGeometry(2.47, 0.4, 5.22, 2, 0.06), accentM, 0, 1.25, -0.95));
    for (const z of [2.9, -1.4, -2.7]) for (const x of [-1.05, 1.05]) { const w = wheel(0.52, 0.36, 0.26); w.position.set(x, 0.52, z); g.add(w); }
    g.scale.setScalar(0.78); return g;
  }
  const build = {
    AM: scooter, A2: motorbike, B: () => clayCar(true),
    B197: () => { const c = clayCar(true); return c; },
    BE: () => { const g = new THREE.Group(); const c = clayCar(true); c.position.z = 1.6; g.add(c); const t = trailer(); t.position.z = -2.4; g.add(t); g.scale.setScalar(0.88); return g; },
    C: truck
  };

  let current = null, next = null, trans = 1, sel = "B";
  function select(id) {
    if (id === sel && current) return;
    sel = id;
    const C = CLASSES.find((c) => c.id === id);
    accentM.color.setHex(C.color); ring.material.color.setHex(C.color);
    next = build[id](); next.scale.multiplyScalar(0.001); next.userData.target = next.scale.clone().multiplyScalar(1000);
    table.add(next); trans = 0;
    bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.k === id));
    const d = (window.FS_DATA && window.FS_DATA.classes || []).find((c) => c.id === id) || {};
    const hours = d.hours || 0, base = d.avgBase || 0;
    const sp = id === "AM" ? 0 : 12;
    const lo = Math.round((base + hours * 55 + sp * 65 + 380) / 50) * 50, hi = Math.round((base + hours * 80 + sp * 90 + 480) / 50) * 50;
    info.innerHTML = "<small>Klasse " + C.label + "</small><h3>" + C.title + "</h3>" +
      "<dl><div><dt>Mindestalter</dt><dd>" + (d.age || "–") + "</dd></div><div><dt>Übungsstunden ca.</dt><dd>" + (hours ? hours + "+" : "–") + "</dd></div><div><dt>Richtpreis</dt><dd>" + (hours ? lo.toLocaleString("de-DE") + "–" + hi.toLocaleString("de-DE") + " €" : "–") + "</dd></div></dl>" +
      "<a class='v12-btn primary' href='/suche.html?klasse=" + encodeURIComponent(id) + "'>Fahrschulen für " + C.label + " finden →</a>";
  }
  bar.innerHTML = CLASSES.map((c) => "<button type='button' data-k='" + c.id + "'>" + c.label + "</button>").join("");
  bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) select(b.dataset.k); });
  select("B");

  const post = makeComposer(renderer, scene, camera, {});
  let wide = true;
  function resize(w, h) {
    wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 26 : 34;
    if (wide) camera.setViewOffset(w, h, -w * 0.05, -h * 0.25, w, h); else camera.setViewOffset(w, h, 0, h * 0.16, w, h);
    camera.updateProjectionMatrix(); post.setSize(w, h);
  }
  function update(dt, t) {
    table.rotation.y += dt * 0.3;
    if (next) {
      trans = Math.min(1, trans + dt * 2.2);
      const e = 1 - Math.pow(1 - trans, 3);
      if (current) { current.scale.copy(current.userData.target).multiplyScalar(1 - e); current.rotation.y += dt * 6; }
      next.scale.copy(next.userData.target).multiplyScalar(Math.max(0.001, e));
      next.rotation.y = (1 - e) * -2.5;
      if (trans >= 1) { if (current) table.remove(current); current = next; next = null; }
    }
    const a = 0.75 + pointer.sx * 0.2, r = 21;
    camera.position.set(Math.sin(a) * r, 5 + pointer.sy * 1.2, Math.cos(a) * r);
    camera.lookAt(0, 1.0, 0);
  }
  return { scene, camera, update, resize, render: () => post.render() };
});
