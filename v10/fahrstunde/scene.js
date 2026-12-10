// Demo C – Fahrstunde in der Dämmerung: Fahrschulwagen folgt einer kurvigen Landstraße, Kamera fährt mit.
import * as THREE from "three";
import { startScene, glowTexture, toScreen } from "../shared/boot.js";
import { makeCar } from "../shared/car.js";
import { makeSign } from "../shared/signs.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const hud = document.getElementById("v10Hud");
const hudSpeed = document.getElementById("v10Speed");
const hudRule = document.getElementById("v10HudRule");

startScene(canvas, host, ({ renderer, pointer, small }) => {
  const scene = new THREE.Scene();
  const sky = document.createElement("canvas"); sky.width = 4; sky.height = 512;
  const sg = sky.getContext("2d"), grd = sg.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "#0b1430"); grd.addColorStop(0.45, "#2c3470"); grd.addColorStop(0.72, "#8a5a8c"); grd.addColorStop(0.9, "#f29a6b"); grd.addColorStop(1, "#ffd2a0");
  sg.fillStyle = grd; sg.fillRect(0, 0, 4, 512);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.fog = new THREE.Fog(0x6b5583, 60, 260);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 600);
  scene.add(new THREE.HemisphereLight(0xa9bbef, 0x3a3358, 1.6));
  const sun = new THREE.DirectionalLight(0xffb27a, 1.6); sun.position.set(-80, 30, -160); scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x3a3f62, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  // Strecke
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 150 + Math.sin(a * 3) * 38 + Math.cos(a * 2) * 22;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal");
  const LEN = curve.getLength();
  const SEG = 900;
  const frames = [];
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG;
    const p = curve.getPointAt(u % 1), tg = curve.getTangentAt(u % 1);
    const right = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
    frames.push({ p, tg, right });
  }
  function ribbon(off0, off1, y, mat, filter) {
    const posA = [], idx = [];
    let v = 0;
    for (let i = 0; i < SEG; i++) {
      if (filter && !filter(i)) continue;
      const a = frames[i], b = frames[i + 1];
      for (const f of [a, b]) {
        posA.push(f.p.x + f.right.x * off0, y, f.p.z + f.right.z * off0);
        posA.push(f.p.x + f.right.x * off1, y, f.p.z + f.right.z * off1);
      }
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      v += 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(posA, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); scene.add(m); return m;
  }
  const RW = 4.2;
  ribbon(-RW - 1.2, RW + 1.2, 0.02, new THREE.MeshStandardMaterial({ color: 0x4a4f63, roughness: 1, side: THREE.DoubleSide }));
  ribbon(-RW, RW, 0.04, new THREE.MeshStandardMaterial({ color: 0x252a37, roughness: 0.85, side: THREE.DoubleSide }));
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  ribbon(RW - 0.35, RW - 0.15, 0.06, lineMat);
  ribbon(-RW + 0.15, -RW + 0.35, 0.06, lineMat);
  ribbon(-0.09, 0.09, 0.06, lineMat, (i) => i % 6 < 3);

  // Bäume (instanziert) und Laternen
  const near = (x, z, d) => { for (let i = 0; i < SEG; i += 6) { const f = frames[i].p; if ((f.x - x) ** 2 + (f.z - z) ** 2 < d * d) return true; } return false; };
  const treeGeo = new THREE.ConeGeometry(2.2, 7, 6);
  const tMat = new THREE.MeshStandardMaterial({ color: 0x2c5048, roughness: 0.9, flatShading: true });
  const TN = small ? 380 : 800;
  const trees = new THREE.InstancedMesh(treeGeo, tMat, TN);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  let n = 0, guard = 0;
  while (n < TN && guard++ < TN * 20) {
    const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 320;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (near(x, z, 10)) continue;
    const s = 0.7 + Math.random() * 0.9;
    sc.set(s, s * (0.8 + Math.random() * 0.5), s);
    m4.compose(new THREE.Vector3(x, 3.5 * sc.y, z), q, sc);
    trees.setMatrixAt(n++, m4);
  }
  trees.count = n; scene.add(trees);

  const lampGlow = glowTexture("rgba(255,214,150,1)");
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4257, metalness: 0.5, roughness: 0.5 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 2 });
  for (let i = 0; i < SEG; i += 30) {
    const f = frames[i], side = (i / 30) % 2 ? 1 : -1;
    const base = f.p.clone().addScaledVector(f.right, side * (RW + 1.8));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 8), poleMat);
    pole.position.copy(base).setY(3.5); scene.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.4), headMat);
    head.position.copy(base).addScaledVector(f.right, -side * 0.6).setY(7); scene.add(head);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85 }));
    s.position.copy(head.position); s.scale.setScalar(5); scene.add(s);
    const pool = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.18 }));
    pool.position.copy(head.position).setY(0.3); pool.scale.set(14, 14, 1); scene.add(pool);
  }

  // Verkehrszeichen an der Strecke: Zonen mit Regeln
  const ZONES = [
    { u: 0.02, sign: "speed50", v: 50, rule: "Innerorts: 50 km/h" },
    { u: 0.2, sign: "danger", v: 40, rule: "Gefahrstelle – bremsbereit" },
    { u: 0.34, sign: "speed30", v: 30, rule: "Tempo 30 – Schulweg" },
    { u: 0.5, sign: "priority", v: 60, rule: "Vorfahrtstraße" },
    { u: 0.68, sign: "yield", v: 30, rule: "Vorfahrt gewähren" },
    { u: 0.84, sign: "speed50", v: 50, rule: "Wieder 50 km/h" }
  ];
  for (const z of ZONES) {
    const f = frames[Math.floor(z.u * SEG)];
    const s = makeSign(z.sign, { size: 0.75, depth: 0.06, renderer, pole: 2.6 });
    s.position.copy(f.p).addScaledVector(f.right, RW + 1.4).setY(3.2);
    s.rotation.y = Math.atan2(-f.tg.x, -f.tg.z);
    scene.add(s);
  }

  // Fahrschulwagen + Gegenverkehr
  const car = makeCar({ color: 0xffffff, school: true }); scene.add(car);
  const beam = new THREE.SpotLight(0xfff1d0, 120, 60, 0.5, 0.6, 1.4);
  car.add(beam); beam.position.set(0, 1, 2); car.add(beam.target); beam.target.position.set(0, 0, 20);
  const others = [0xe5484d, 0x0a4d96, 0xcbd5e1].map((c, i) => ({ mesh: makeCar({ color: c }), u: 0.15 + i * 0.3, v: 15 }));
  others.forEach((o) => scene.add(o.mesh));
  const tail = glowTexture("rgba(255,60,60,1)");
  [car, ...others.map((o) => o.mesh)].forEach((m) => {
    for (const x of [-0.58, 0.58]) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tail, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 }));
      s.position.set(x, 0.76, -2.15); s.scale.setScalar(0.9); m.add(s);
    }
  });

  function onRoad(u, lane) {
    const uu = ((u % 1) + 1) % 1;
    const p = curve.getPointAt(uu), tg = curve.getTangentAt(uu);
    const right = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
    return { p: p.addScaledVector(right, lane), tg, right };
  }

  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h;
    camera.fov = w < 720 ? 55 : 42;
    if (wide) camera.setViewOffset(w, h, -w * 0.07, -h * 0.08, w, h); else camera.setViewOffset(w, h, 0, h * 0.12, w, h);
    camera.updateProjectionMatrix();
  }

  let u = 0, speed = 50, zone = ZONES[0];
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), camInit = { v: false };
  function update(dt) {
    // aktuelle Zone bestimmen
    for (const z of ZONES) if (u % 1 >= z.u) zone = z;
    speed += (zone.v - speed) * Math.min(1, dt * 0.8);
    u += (speed / 3.6) * 1.8 * dt / LEN;
    const c = onRoad(u, RW / 2);
    car.position.copy(c.p);
    car.rotation.y = Math.atan2(c.tg.x, c.tg.z);

    for (const o of others) {
      o.u -= (o.v * 1.6 * dt) / LEN;
      const r = onRoad(o.u, -RW / 2);
      o.mesh.position.copy(r.p);
      o.mesh.rotation.y = Math.atan2(-r.tg.x, -r.tg.z);
    }

    const ahead = onRoad(u + 6 / LEN, RW / 2);
    const side = pointer.sx * 3;
    const desired = c.p.clone().addScaledVector(c.tg, wide ? -16 : -11).addScaledVector(c.right, (wide ? 5.5 : 4.5) + side).setY((wide ? 5.6 : 4.2) + pointer.sy * 1.2);
    if (!camInit.v) { camPos.copy(desired); look.copy(ahead.p); camInit.v = true; }
    camPos.lerp(desired, 1 - Math.exp(-dt * 2.2));
    look.lerp(ahead.p.clone().setY(1.2), 1 - Math.exp(-dt * 3));
    camera.position.copy(camPos);
    camera.lookAt(look);

    hudSpeed.textContent = Math.round(speed);
    hudRule.textContent = zone.rule;
    if (wide) {
      const s = toScreen(car.position.clone().setY(2.6), camera, W2, H2);
      hud.style.transform = "translate(" + s.x.toFixed(0) + "px," + s.y.toFixed(0) + "px)";
      hud.style.opacity = s.behind ? 0 : 1;
    }
  }

  return { scene, camera, update, resize };
});
