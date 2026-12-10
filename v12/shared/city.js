// v12 – gemeinsame Stadtkreuzung (aus v11 Miniatur) mit Ampeln, Gebäuden, Laternen
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { glowTexture } from "../../v11/shared/boot.js";
import { prepClone, trafficCone } from "../../v11/shared/kit.js";

export function noiseTex(base, amp, size = 256, repeat = 1) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"), img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const n = (Math.random() - 0.5) * amp; img.data[i * 4] = base[0] + n; img.data[i * 4 + 1] = base[1] + n; img.data[i * 4 + 2] = base[2] + n; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  return t;
}
function facadeTex(tint) {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = tint; g.fillRect(0, 0, 128, 256);
  for (let y = 14; y < 256; y += 28) { g.fillStyle = "rgba(40,70,110,0.55)"; g.fillRect(8, y, 112, 12); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(8, y, 112, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function nightWindows() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256;
  const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 128, 256);
  for (let y = 14; y < 256; y += 28) for (let x = 8; x < 120; x += 16) if (Math.random() < 0.45) { g.fillStyle = Math.random() < 0.75 ? "#ffcf8a" : "#a9c8ff"; g.fillRect(x, y, 12, 12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// Baut die Kreuzung; Rückgabe: Maße, Richtungen, Ampel-Steuerung, Nacht-Materialien
export function buildIntersection(scene, { lampSrc, barrierSrc, W = 10, blocks = 7, seed = 11, flat = null } = {}) {
  const H = W / 2;
  const reg = { lit: [], facades: [], bulbs: [], glows: [] };
  const std = (opts) => { const m = new THREE.MeshStandardMaterial(opts); reg.lit.push(m); return m; };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), std({ color: 0xe9eff5, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const asphalt = std({ map: noiseTex([62, 70, 84], 26, 256, 40), roughness: 0.88, color: 0xffffff });
  for (const rot of [0, Math.PI / 2]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(W, 340), asphalt); r.rotation.set(-Math.PI / 2, 0, rot); r.position.y = 0.02; r.receiveShadow = true; scene.add(r); }
  const paint = std({ color: 0xf8fafc, roughness: 0.55 });
  const mark = (w, l, x, z, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), paint); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.04, z); m.receiveShadow = true; scene.add(m); };
  for (let s = H + 5; s < 170; s += 5.5) { mark(0.16, 3, 0, s); mark(0.16, 3, 0, -s); mark(0.16, 3, s, 0, Math.PI / 2); mark(0.16, 3, -s, 0, Math.PI / 2); }
  const zebra = H + 1.7;
  for (let i = -3; i <= 3; i++) { const o = i * 1.35; mark(0.65, 2.4, o, zebra); mark(0.65, 2.4, o, -zebra); mark(2.4, 0.65, zebra, o); mark(2.4, 0.65, -zebra, o); }
  const stopAt = H + 3.6;
  mark(H, 0.42, -H / 2, -stopAt); mark(H, 0.42, H / 2, stopAt); mark(0.42, H, -stopAt, H / 2); mark(0.42, H, stopAt, -H / 2);

  const walk = std({ map: noiseTex([238, 241, 245], 10, 128, 60), roughness: 0.92 });
  const curbMat = std({ color: 0xd5dce6, roughness: 0.8 });
  const facades = ["#f7f8fa", "#e7eef7", "#dfe7f1", "#f2efe9"].map((tint) => { const m = new THREE.MeshPhysicalMaterial({ map: facadeTex(tint), roughness: 0.55, clearcoat: 0.25, emissive: 0x000000, emissiveMap: nightWindows(), emissiveIntensity: 0 }); reg.lit.push(m); reg.facades.push(m); return m; });
  const roofMat = std({ color: 0xc9d3df, roughness: 0.85 });
  const accent = new THREE.MeshPhysicalMaterial({ color: 0x0a4d96, roughness: 0.35, clearcoat: 0.8 }); reg.lit.push(accent);
  const leafMats = [0x95cda7, 0x7dbf96, 0xadd9b9].map((c) => std({ color: c, roughness: 0.75, flatShading: true }));
  const trunkMat = std({ color: 0x9d8466, roughness: 0.9 });
  const leafGeo = new THREE.IcosahedronGeometry(1.2, 1), trunkGeo = new THREE.CylinderGeometry(0.13, 0.18, 1.6, 7);
  let s0 = seed; const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
  function tree(x, z, s = 1) {
    const g = new THREE.Group();
    const t = new THREE.Mesh(trunkGeo, trunkMat); t.position.y = 0.8; t.castShadow = true; g.add(t);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(leafGeo, leafMats[k % 3]); l.position.set((rnd() - 0.5) * 1.1, 2.2 + k * 0.55, (rnd() - 0.5) * 1.1); l.scale.setScalar(0.75 + rnd() * 0.4); l.castShadow = true; g.add(l); }
    g.position.set(x, 0.3, z); g.scale.setScalar(s); scene.add(g);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const size = 140;
    const lot = new THREE.Mesh(new RoundedBoxGeometry(size, 0.3, size, 2, 0.12), walk); lot.position.set(sx * (H + size / 2), 0.15, sz * (H + size / 2)); lot.receiveShadow = true; scene.add(lot);
    const cx = new THREE.Mesh(new THREE.BoxGeometry(size, 0.34, 0.3), curbMat); cx.position.set(sx * (H + size / 2), 0.17, sz * (H + 0.15)); scene.add(cx);
    const cz = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, size), curbMat); cz.position.set(sx * (H + 0.15), 0.17, sz * (H + size / 2)); scene.add(cz);
    for (let gx = 0; gx < blocks; gx++) for (let gz = 0; gz < blocks; gz++) {
      const x = sx * (H + 8 + gx * 12), z = sz * (H + 8 + gz * 12);
      if (gx === 0 || gz === 0) { if (rnd() < 0.7) tree(x - sx * 2.6, z - sz * 2.6, 0.9 + rnd() * 0.3); continue; }
      const h = 4 + rnd() * (gx + gz < 5 ? 10 : 20), w = 7 + rnd() * 3, d = 7 + rnd() * 3;
      const mat = facades[(gx * 3 + gz) % 4].clone();
      mat.map = mat.map.clone(); mat.map.repeat.set(Math.round(w / 3), Math.round(h / 3)); mat.map.needsUpdate = true;
      mat.emissiveMap = mat.emissiveMap.clone(); mat.emissiveMap.repeat.copy(mat.map.repeat); mat.emissiveMap.needsUpdate = true;
      reg.lit.push(mat); reg.facades.push(mat);
      const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.3), mat); b.position.set(x, 0.3 + h / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b);
      const roof = new THREE.Mesh(new RoundedBoxGeometry(w * 0.92, 0.35, d * 0.92, 2, 0.12), rnd() < 0.2 ? accent : roofMat); roof.position.set(x, 0.3 + h + 0.17, z); roof.castShadow = true; scene.add(roof);
    }
  }
  // Laternen
  const lampGlow = glowTexture("rgba(255,214,150,1)");
  function lamp(x, z, ry) {
    if (!lampSrc) return;
    const l = prepClone(lampSrc); l.position.set(x, 0.3, z); l.rotation.y = ry; l.scale.setScalar(1.25); scene.add(l);
    l.traverse((o) => { if (o.isMesh && /bulb|glass/.test(o.material.name)) { o.material = o.material.clone(); reg.bulbs.push(o.material); } });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    s.position.set(x, 0.3 + 4.65, z); s.scale.setScalar(3.2); scene.add(s); reg.glows.push(s);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32), new THREE.MeshBasicMaterial({ map: lampGlow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.36, z); scene.add(pool); reg.glows.push(pool);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(sx * (H + 1.0), sz * (H + 6.5), sx > 0 ? Math.PI : 0);
  for (let s = 30; s < 120; s += 26) { lamp(H + 1.0, s, Math.PI); lamp(-H - 1.0, -s, 0); lamp(s, -H - 1.0, Math.PI / 2); lamp(-s, H + 1.0, -Math.PI / 2); }
  if (barrierSrc) {
    for (let i = 0; i < 4; i++) { const b = prepClone(barrierSrc, { cast: true, receive: true }); b.position.set(-H - 3.2, 0.3, -H - 9 - i * 1.6); b.rotation.y = Math.PI / 2; b.scale.setScalar(1.15); scene.add(b); }
    for (let i = 0; i < 5; i++) { const c = trafficCone(1.4); c.position.set(-H - 5.2, 0.3, -H - 8 - i * 1.6); scene.add(c); }
  }

  // Ampeln
  const glow = [glowTexture("rgba(255,70,70,1)"), glowTexture("rgba(255,200,40,1)"), glowTexture("rgba(40,230,140,1)")];
  const poleMat = new THREE.MeshPhysicalMaterial({ color: 0x4b5563, metalness: 0.8, roughness: 0.35 });
  const housingMat = new THREE.MeshPhysicalMaterial({ color: 0x111827, roughness: 0.45, clearcoat: 0.7 });
  reg.lit.push(poleMat, housingMat);
  const lampColors = [0xff3b3b, 0xffc21a, 0x22d47e];
  const up = new THREE.Vector3(0, 1, 0);
  const DIRS = [{ id: "S", d: new THREE.Vector3(0, 0, 1), axis: "z" }, { id: "N", d: new THREE.Vector3(0, 0, -1), axis: "z" }, { id: "W", d: new THREE.Vector3(1, 0, 0), axis: "x" }, { id: "E", d: new THREE.Vector3(-1, 0, 0), axis: "x" }];
  const lights = [];
  for (const L of DIRS) {
    L.right = new THREE.Vector3().crossVectors(L.d, up);
    const g = new THREE.Group();
    g.position.copy(L.d.clone().multiplyScalar(-(stopAt + 0.7)).add(L.right.clone().multiplyScalar(H + 1.2)));
    g.rotation.y = Math.atan2(-L.d.x, -L.d.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.8, 12), poleMat); pole.position.y = 2.4; pole.castShadow = true; g.add(pole);
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.58, 1.66, 0.4, 3, 0.1), housingMat); box.position.set(0, 4.45, 0.12); box.castShadow = true; g.add(box);
    const lampsL = lampColors.map((c, i) => {
      const m = new THREE.MeshStandardMaterial({ color: 0x1f2937, emissive: c, emissiveIntensity: 0, roughness: 0.2 });
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), m); lens.position.set(0, 4.98 - i * 0.53, 0.325);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow[i], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
      s.scale.setScalar(1.6); s.position.copy(lens.position).add(new THREE.Vector3(0, 0, 0.08));
      g.add(lens, s); return { m, s };
    });
    L.signalGroup = g;
    scene.add(g); lights.push({ axis: L.axis, lamps: lampsL, group: g });
  }
  function setLights(stateFn) {
    for (const L of lights) {
      const st = stateFn(L.axis);
      L.lamps.forEach((lp, i) => { const on = (i === 0 && st === "r") || (i === 1 && st === "y") || (i === 2 && st === "g"); lp.m.emissiveIntensity = on ? 3 : 0; lp.s.material.opacity = on ? 0.9 : 0; });
    }
  }
  function showSignals(v) { for (const L of lights) L.group.visible = v; }
  return { W, H, zebra, stopAt, DIRS, setLights, showSignals, reg };
}

export const PHASES = [["z", "g", 7], ["z", "y", 2], ["-", "r", 1.2], ["x", "g", 7], ["x", "y", 2], ["-", "r", 1.2]];
export const CYCLE = PHASES.reduce((a, p) => a + p[2], 0);
export function cycleState(axis, t) { let tt = t % CYCLE; for (const [ax, st, dur] of PHASES) { if (tt < dur) return ax === axis ? st : "r"; tt -= dur; } return "r"; }
