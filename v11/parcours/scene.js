// v11 · Übungsplatz: Drohnenblick bei Abendsonne – Slalom durch Leitkegel und Rückwärts einparken
import * as THREE from "three";
import { startScene, makeLabels } from "../shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, streetLamp, roadBarrier, prepClone, trafficCone, makeComposer } from "../shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");

// Platz 64 x 40 m als Textur mit Markierungen
const PW = 64, PD = 40, PX = 24; // Pixel pro Meter
function padTexture() {
  const c = document.createElement("canvas"); c.width = PW * PX; c.height = PD * PX;
  const g = c.getContext("2d");
  g.fillStyle = "#596273"; g.fillRect(0, 0, c.width, c.height);
  const img = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 22; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const m = (x) => x * PX, line = (x1, y1, x2, y2, w = 0.15, col = "#f4f6f8") => { g.strokeStyle = col; g.lineWidth = w * PX; g.beginPath(); g.moveTo(m(x1), m(y1)); g.lineTo(m(x2), m(y2)); g.stroke(); };
  // Rand
  g.strokeStyle = "#f4f6f8"; g.lineWidth = 0.2 * PX; g.strokeRect(m(1), m(1), m(PW - 2), m(PD - 2));
  // Parkbuchten oben rechts (Breite 2.8 m, Tiefe 5.5 m)
  for (let i = 0; i <= 5; i++) line(36 + i * 3.2, 1, 36 + i * 3.2, 7.2);
  g.fillStyle = "#f4f6f8"; g.font = "800 " + 2.2 * PX + "px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i < 5; i++) g.fillText("P", m(37.6 + i * 3.2), m(4.4));
  // Slalomgasse
  line(4, 25, 34, 25, 0.12, "rgba(250,204,21,0.9)"); line(4, 33, 34, 33, 0.12, "rgba(250,204,21,0.9)");
  // Pfeile
  g.fillStyle = "rgba(244,246,248,0.85)";
  for (const x of [40, 48, 56]) { g.beginPath(); g.moveTo(m(x), m(28)); g.lineTo(m(x - 1.6), m(26.6)); g.lineTo(m(x - 1.6), m(29.4)); g.closePath(); g.fill(); g.fillRect(m(x - 4), m(27.6), m(2.4), m(0.8)); }
  // Schriftzug
  g.save(); g.globalAlpha = 0.9; g.font = "800 " + 3.4 * PX + "px Arial"; g.fillStyle = "#FACC15"; g.fillText("ÜBUNGSPLATZ", m(17), m(15)); g.restore();
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.setLineDash([m(1.2), m(1)]); g.lineWidth = 0.12 * PX; g.strokeRect(m(4), m(10), m(26), m(10)); g.setLineDash([]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function grassTexture() {
  const s = 256, c = document.createElement("canvas"); c.width = c.height = s;
  const g = c.getContext("2d"), img = g.createImageData(s, s);
  for (let i = 0; i < s * s; i++) { const n = Math.random(); img.data[i * 4] = 110 + n * 30; img.data[i * 4 + 1] = 150 + n * 35; img.data[i * 4 + 2] = 90 + n * 20; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(80, 80);
  return t;
}

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf3e6d8, 120, 300);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 600);

  const [env, tpl, lampSrc, barrierSrc] = await Promise.all([loadHDR("venice_sunset"), ferrariTemplate(), streetLamp(), roadBarrier()]);
  scene.environment = env; scene.environmentIntensity = 0.75;
  const sun = new THREE.DirectionalLight(0xffd2a1, 3.2);
  sun.position.set(-60, 28, -40); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 40, bottom: -40, near: 10, far: 200 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: padTexture(), roughness: 0.85 }));
  pad.rotation.x = -Math.PI / 2; pad.position.y = 0.045; pad.receiveShadow = true; scene.add(pad);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.6, 0.12, PD + 0.6), new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.9 }));
  curb.position.y = -0.03; curb.receiveShadow = true; scene.add(curb);
  // Umrechnung Platz-Koordinaten (m, oben links) -> Welt
  const W = (x, z) => new THREE.Vector3(x - PW / 2, 0.05, z - PD / 2);

  // Slalom-Kegel
  const slalom = [];
  for (let i = 0; i < 6; i++) { const c = trafficCone(1.0); c.position.copy(W(8 + i * 4.6, 29)); scene.add(c); slalom.push(c); }
  for (let i = 0; i < 7; i++) { const c = trafficCone(0.9); c.position.copy(W(4 + i * 5, 25)); scene.add(c); const d = trafficCone(0.9); d.position.copy(W(4 + i * 5, 33)); scene.add(d); }
  // Betonbarrieren an der Längsseite, Laternen an den Ecken
  for (let i = 0; i < 14; i++) { const b = prepClone(barrierSrc, { cast: true, receive: true }); b.position.copy(W(4 + i * 1.6, PD + 1.4)); b.scale.setScalar(1.05); scene.add(b); }
  for (const [x, z, r] of [[-1.5, -1.5, Math.PI / 4], [PW + 1.5, -1.5, (3 * Math.PI) / 4], [PW + 1.5, PD + 1.5, -(3 * Math.PI) / 4], [-1.5, PD + 1.5, -Math.PI / 4]]) {
    const l = prepClone(lampSrc); l.position.copy(W(x, z)); l.rotation.y = r; l.scale.setScalar(1.5); scene.add(l);
  }
  // Bäume rund um den Platz
  const leaf = [0x6f9e5c, 0x86b06a, 0x5d8a4f].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
  const trunk = new THREE.MeshStandardMaterial({ color: 0x7a5e44, roughness: 0.9 });
  const lg = new THREE.IcosahedronGeometry(1.6, 1), tg = new THREE.CylinderGeometry(0.18, 0.24, 2, 7);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + Math.random() * 0.1, rx = 46 + Math.random() * 14, rz = 32 + Math.random() * 12;
    const g = new THREE.Group();
    const t = new THREE.Mesh(tg, trunk); t.position.y = 1; t.castShadow = true; g.add(t);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(lg, leaf[k % 3]); l.position.set((Math.random() - 0.5) * 1.4, 2.8 + k * 0.7, (Math.random() - 0.5) * 1.4); l.scale.setScalar(0.8 + Math.random() * 0.5); l.castShadow = true; g.add(l); }
    g.position.set(Math.cos(a) * rx, 0, Math.sin(a) * rz); g.scale.setScalar(0.9 + Math.random() * 0.6); scene.add(g);
  }

  // Fahrschulwagen und Übungsablauf
  const car = makeFerrari(tpl, { paint: 0xf5f7fa, school: true });
  scene.add(car);
  const P = (x, z) => W(x, z).setY(0.05);
  const bayX = 37.6 + 2 * 3.2; // mittlere Parkbucht
  const segs = [
    { curve: new THREE.CatmullRomCurve3([P(2.5, 29), P(5.8, 27.2), P(10.3, 30.8), P(14.9, 27.2), P(19.5, 30.8), P(24.1, 27.2), P(28.7, 30.8), P(33.3, 27.2), P(38, 29), P(46, 29)]), dur: 9, label: "Slalom" },
    { curve: new THREE.CatmullRomCurve3([P(46, 29), P(54, 27), P(58, 20), P(54, 13.5), P(bayX + 4, 12.5)]), dur: 5 },
    { curve: new THREE.CatmullRomCurve3([P(bayX + 4, 12.5), P(bayX + 1.2, 10.2), P(bayX, 7.6), P(bayX, 4.4)]), dur: 4.5, reverse: true, label: "Rückwärts einparken" },
    { pause: 1.8 },
    { curve: new THREE.CatmullRomCurve3([P(bayX, 4.4), P(bayX, 9), P(bayX - 5, 13), P(24, 15.5), P(10, 17), P(3, 22), P(2.5, 29)]), dur: 8 }
  ];
  const TOTAL = segs.reduce((a, s) => a + (s.dur || s.pause), 0);
  const ease = (x) => x * x * (3 - 2 * x);
  const last = { pos: P(2.5, 29), yaw: Math.PI / 2 };
  function carAt(t) {
    let tt = t % TOTAL;
    for (const s of segs) {
      const d = s.dur || s.pause;
      if (tt <= d) {
        if (s.pause) return { pos: last.pos, yaw: last.yaw, moving: false };
        const u = ease(tt / d), pos = s.curve.getPointAt(u), tan = s.curve.getTangentAt(u);
        let yaw = Math.atan2(tan.x, tan.z); if (s.reverse) yaw += Math.PI;
        return { pos, yaw, moving: true, label: s.label };
      }
      tt -= d;
      if (!s.pause) { const tan = s.curve.getTangentAt(1); last.pos = s.curve.getPointAt(1); last.yaw = Math.atan2(tan.x, tan.z) + (s.reverse ? Math.PI : 0); }
    }
    return { pos: last.pos, yaw: last.yaw, moving: false };
  }
  let yawS = Math.PI / 2;
  const prev = new THREE.Vector3().copy(P(2.5, 29));

  const labels = makeLabels(host, [
    { text: "Slalom", pos: W(20, 23.2).setY(1.6) },
    { text: "Rückwärts einparken", pos: W(bayX, 1.2).setY(2) },
    { text: "Fahrschulwagen", pos: () => car.position.clone().add(new THREE.Vector3(0, 2.8, 0)) }
  ]);
  const post = makeComposer(renderer, scene, camera, {});

  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 30 : 40;
    if (wide) camera.setViewOffset(w, h, -w * 0.06, -h * 0.2, w, h); else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
    post.setSize(w, h);
  }
  let ang = 0.25;
  function update(dt, t) {
    const s = carAt(t);
    const dist = s.pos.distanceTo(prev);
    car.position.copy(s.pos);
    let dy = s.yaw - yawS; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yawS += dy * Math.min(1, dt * 10);
    car.rotation.y = yawS;
    if (s.moving) spinWheels(car, dist * (segs.find((x) => x.label === "Rückwärts einparken" && s.label === x.label) ? -1 : 1));
    prev.copy(s.pos);
    ang += dt * 0.03;
    const a = ang + pointer.sx * 0.1, r = wide ? 88 : 96;
    camera.position.set(Math.sin(a) * r, (wide ? 58 : 70) + pointer.sy * 4, Math.cos(a) * r);
    camera.lookAt(0, 0, 2);
    labels.update(camera, W2, H2, wide);
  }
  return { scene, camera, update, resize, render: () => post.render() };
});
