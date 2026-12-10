// v12 · Dein Weg zum Führerschein: Kamera fährt beim Scrollen eine Landstraße mit sieben Stationen entlang
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { startScene } from "../../v11/shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, trafficCone } from "../../v11/shared/kit.js";
import { storyProgress } from "../shared/story.js";

const section = document.getElementById("v12Story");
const canvas = document.getElementById("v10Scene");
const STATIONS = [
  ["1", "Sehtest", "#0A4D96"], ["2", "Erste Hilfe", "#dc2626"], ["3", "Antrag", "#7c3aed"], ["4", "Theorie", "#0891b2"],
  ["5", "Fahrstunden", "#059669"], ["6", "Prüfung", "#ea580c"], ["7", "Führerschein!", "#ca8a04"]
];

function boardTex(num, title, color) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(0, 0, 1024, 512, 48); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(200, 256, 140, 0, 6.28); g.fill();
  g.fillStyle = "#fff"; g.font = "800 190px 'Plus Jakarta Sans', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(num, 200, 268);
  g.fillStyle = "#0E1A2B"; g.textAlign = "left"; g.font = "800 " + (title.length > 11 ? 92 : 112) + "px 'Plus Jakarta Sans', Arial"; g.fillText(title, 380, 262);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

startScene(canvas, section, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const scene = new THREE.Scene();
  const sky = document.createElement("canvas"); sky.width = 4; sky.height = 256;
  const sg = sky.getContext("2d"), gr = sg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#bcd6f2"); gr.addColorStop(0.7, "#f3e7da"); gr.addColorStop(1, "#f8d9bd");
  sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
  scene.fog = new THREE.Fog(0xf3e7da, 60, 230);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.3, 500);
  const [env, tpl] = await Promise.all([loadHDR("venice_sunset"), ferrariTemplate()]);
  scene.environment = env; scene.environmentIntensity = 0.7;
  const sun = new THREE.DirectionalLight(0xffd8b0, 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xffffff, 0xb7c9a0, 0.6));

  // Strecke mit sanften Hügeln
  const pts = [];
  for (let i = 0; i <= 14; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.9) * 26 + Math.sin(i * 0.37) * 14, Math.sin(i * 0.6) * 2.2, -i * 34));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const SEG = 800, frames = [];
  for (let i = 0; i <= SEG; i++) { const u = i / SEG, p = curve.getPointAt(u), tg = curve.getTangentAt(u); frames.push({ p, tg, right: new THREE.Vector3(-tg.z, 0, tg.x).normalize() }); }
  function ribbon(o0, o1, dy, mat, filter) {
    const pos = [], idx = []; let v = 0;
    for (let i = 0; i < SEG; i++) {
      if (filter && !filter(i)) continue;
      for (const f of [frames[i], frames[i + 1]]) { pos.push(f.p.x + f.right.x * o0, f.p.y + dy, f.p.z + f.right.z * o0, f.p.x + f.right.x * o1, f.p.y + dy, f.p.z + f.right.z * o1); }
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 4;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  const RW = 3.6;
  // Gelände folgt der Straße
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 120, 120), new THREE.MeshStandardMaterial({ color: 0xa9c58c, roughness: 1, flatShading: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -230;
  const gp = ground.geometry.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), y = gp.getY(i), wz = -230 - y;
    let best = 1e9, by = 0; for (let k = 0; k <= SEG; k += 8) { const f = frames[k].p, d = (f.x - x) ** 2 + (f.z - wz) ** 2; if (d < best) { best = d; by = f.y; } }
    const dist = Math.sqrt(best);
    gp.setZ(i, by - 0.12 + Math.max(0, dist - 8) * 0.04 * Math.sin(x * 0.05 + wz * 0.03) * 3);
  }
  ground.geometry.computeVertexNormals(); ground.receiveShadow = true; scene.add(ground);
  ribbon(-RW - 0.6, RW + 0.6, 0.03, new THREE.MeshStandardMaterial({ color: 0xcfc6b5, roughness: 1, side: THREE.DoubleSide }));
  ribbon(-RW, RW, 0.05, new THREE.MeshStandardMaterial({ color: 0x4a5160, roughness: 0.9, side: THREE.DoubleSide }));
  const line = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide });
  ribbon(-0.08, 0.08, 0.07, line, (i) => i % 6 < 3); ribbon(RW - 0.3, RW - 0.15, 0.07, line); ribbon(-RW + 0.15, -RW + 0.3, 0.07, line);

  // Bäume (instanziert)
  const leafG = new THREE.IcosahedronGeometry(1.6, 1), trunkG = new THREE.CylinderGeometry(0.15, 0.22, 2.2, 6);
  const TN = small ? 260 : 520;
  const leaves = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ color: 0x6f9e5c, roughness: 0.85, flatShading: true }), TN);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x7a5e44 }), TN);
  leaves.castShadow = trunks.castShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(); let n = 0;
  for (let t = 0; t < TN * 6 && n < TN; t++) {
    const f = frames[Math.floor(Math.random() * SEG)], side = Math.random() < 0.5 ? -1 : 1, d = 9 + Math.random() * 60;
    const p = f.p.clone().addScaledVector(f.right, side * d);
    const s = 0.7 + Math.random() * 0.8;
    m4.compose(p.clone().setY(f.p.y + 2.2 * s), q, s3.set(s, s * (0.9 + Math.random() * 0.4), s)); leaves.setMatrixAt(n, m4);
    m4.compose(p.clone().setY(f.p.y + 1.0 * s), q, s3.set(s, s, s)); trunks.setMatrixAt(n, m4); n++;
  }
  leaves.count = trunks.count = n; scene.add(leaves, trunks);

  // Stationen
  const U = STATIONS.map((_, i) => 0.1 + i * 0.125);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x9aa5b4, metalness: 0.6, roughness: 0.4 });
  const stationPos = [];
  STATIONS.forEach(([num, title, color], i) => {
    const f = frames[Math.floor(U[i] * SEG)];
    const g = new THREE.Group();
    const board = new THREE.Mesh(new RoundedBoxGeometry(5.2, 2.6, 0.16, 3, 0.08), [postMat, postMat, postMat, postMat, new THREE.MeshStandardMaterial({ map: boardTex(num, title, color), roughness: 0.5 }), postMat]);
    board.position.y = 4.4; board.castShadow = true; g.add(board);
    for (const x of [-2, 2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 10), postMat); p.position.set(x, 2.2, -0.12); p.castShadow = true; g.add(p); }
    const side = i % 2 ? -1 : 1;
    g.position.copy(f.p).addScaledVector(f.right, side * (RW + 3.4));
    g.rotation.y = Math.atan2(-f.tg.x, -f.tg.z) + side * 0.35;
    scene.add(g); stationPos.push(g.position.clone().setY(f.p.y + 3));
    // kleine Requisiten
    const prop = new THREE.Group(); const c = new THREE.Color(color);
    if (i === 0) { for (const x of [-0.45, 0.45]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 12, 32), new THREE.MeshStandardMaterial({ color: 0x111827 })); r.position.x = x; prop.add(r); } const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0x111827 })); prop.add(b); prop.position.y = 1.0; prop.scale.setScalar(1.6); }
    if (i === 1) { const box = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1, 0.6, 3, 0.1), new THREE.MeshStandardMaterial({ color: 0xdc2626 })); box.position.y = 0.5; prop.add(box); for (const [w, h] of [[0.7, 0.2], [0.2, 0.7]]) { const cr = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.62), new THREE.MeshStandardMaterial({ color: 0xffffff })); cr.position.y = 0.5; prop.add(cr); } }
    if (i === 2) { for (let k = 0; k < 3; k++) { const pa = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 1.6), new THREE.MeshStandardMaterial({ color: k ? 0xf8fafc : c })); pa.position.y = 0.4 + k * 0.05; pa.rotation.y = k * 0.2; prop.add(pa); } }
    if (i === 3) { [0x0891b2, 0xf59e0b, 0x7c3aed].forEach((col, k) => { const bk = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.22, 1.7, 2, 0.04), new THREE.MeshStandardMaterial({ color: col })); bk.position.y = 0.12 + k * 0.23; bk.rotation.y = k * 0.25; prop.add(bk); }); }
    if (i === 4) { for (let k = 0; k < 4; k++) { const cone = trafficCone(1.3); cone.position.set(k * 1.4 - 2, 0, 0); prop.add(cone); } }
    if (i === 5) { const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshStandardMaterial({ map: (() => { const cc = document.createElement("canvas"); cc.width = cc.height = 64; const gg = cc.getContext("2d"); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { gg.fillStyle = (x + y) % 2 ? "#111" : "#fff"; gg.fillRect(x * 11, y * 16, 11, 16); } const tt = new THREE.CanvasTexture(cc); tt.magFilter = THREE.NearestFilter; return tt; })(), side: THREE.DoubleSide })); flag.position.set(0.8, 2.4, 0); prop.add(flag); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), postMat); pole.position.y = 1.5; prop.add(pole); prop.userData.flag = flag; }
    if (i === 6) { const card = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.4, 0.05, 3, 0.02), new THREE.MeshPhysicalMaterial({ color: 0xf6b9cd, iridescence: 1, roughness: 0.3, clearcoat: 1 })); card.position.y = 1.6; card.rotation.x = -0.3; prop.add(card); prop.userData.spin = card; }
    prop.position.copy(f.p).addScaledVector(f.right, side * (RW + 3.4)).addScaledVector(f.tg, 3.4);
    prop.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(prop); STATIONS[i].prop = prop;
  });

  const car = makeFerrari(tpl, { paint: 0xf5f7fa, school: true }); scene.add(car);
  const { state } = storyProgress(section);
  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 900;
    camera.aspect = w / h; camera.fov = wide ? 42 : 58;
    if (wide) camera.setViewOffset(w, h, -w * 0.16, 0, w, h); else camera.setViewOffset(w, h, 0, -h * 0.12, w, h);
    camera.updateProjectionMatrix();
  }
  let uCam = 0.02, uCar = 0.04;
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(); let init = false;
  function update(dt, t) {
    const f = state.f; // 0 = Intro, 1..7 = Stationen, letzter Schritt = Ziel
    const idx = Math.min(STATIONS.length - 1, Math.max(0, f - 1));
    const i0 = Math.floor(idx), fr = idx - i0;
    const uTarget = f < 1 ? 0.02 + f * (U[0] - 0.06) : U[i0] + (U[Math.min(i0 + 1, U.length - 1)] - U[i0]) * fr - 0.025;
    uCam += (uTarget - uCam) * Math.min(1, dt * 4);
    const dCar = Math.max(0, (uCam + 0.018 - uCar)) ;
    uCar += dCar * Math.min(1, dt * 2.5); spinWheels(car, dCar * curve.getLength() * Math.min(1, dt * 2.5));
    const c = curve.getPointAt(Math.min(0.999, uCar)), ct = curve.getTangentAt(Math.min(0.999, uCar));
    const cr = new THREE.Vector3(-ct.z, 0, ct.x).normalize();
    car.position.copy(c).addScaledVector(cr, RW / 2); car.rotation.y = Math.atan2(ct.x, ct.z);
    const cp = curve.getPointAt(Math.max(0, uCam)), tg = curve.getTangentAt(Math.max(0, uCam)), rt = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
    const desired = cp.clone().addScaledVector(rt, 2.5 + pointer.sx * 1.5).add(new THREE.Vector3(0, 4.2 + pointer.sy, 0));
    const near = stationPos[Math.min(STATIONS.length - 1, Math.round(Math.max(0, f - 1)))];
    const lookTarget = f < 0.5 ? curve.getPointAt(Math.min(1, uCam + 0.06)).setY(2) : near.clone().lerp(car.position, 0.35);
    if (!init) { camPos.copy(desired); look.copy(lookTarget); init = true; }
    camPos.lerp(desired, 1 - Math.exp(-dt * 3)); look.lerp(lookTarget, 1 - Math.exp(-dt * 3));
    camera.position.copy(camPos); camera.lookAt(look);
    sun.position.copy(cp).add(new THREE.Vector3(-30, 40, 20)); sun.target.position.copy(cp);
    for (const s of STATIONS) { if (s.prop.userData.flag) s.prop.userData.flag.rotation.y = Math.sin(t * 3) * 0.2; if (s.prop.userData.spin) s.prop.userData.spin.rotation.y = t * 0.8; }
  }
  return { scene, camera, update, resize };
});
