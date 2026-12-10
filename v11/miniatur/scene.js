// v11 · Miniatur-Kreuzung: realistische Autos, Poly-Haven-Laternen und -Barrieren, HDR-Licht, Tilt-Shift-Unschärfe
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { startScene, glowTexture, makeLabels } from "../shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, streetLamp, roadBarrier, prepClone, trafficCone, makeComposer } from "../shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");

function noiseTex(base, amp, size = 256, repeat = 1) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"), img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const n = (Math.random() - 0.5) * amp;
    img.data[i * 4] = base[0] + n; img.data[i * 4 + 1] = base[1] + n; img.data[i * 4 + 2] = base[2] + n; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  return t;
}
function windowTex(tint) {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = tint; g.fillRect(0, 0, 128, 256);
  for (let y = 14; y < 256; y += 28) { g.fillStyle = "rgba(40,70,110,0.55)"; g.fillRect(8, y, 112, 12); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(8, y, 112, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xeef3f9, 150, 320);
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 500);

  const [env, tpl, lampSrc, barrierSrc] = await Promise.all([loadHDR("potsdamer_platz"), ferrariTemplate(), streetLamp(), roadBarrier()]);
  scene.environment = env;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd2dceb, 0.6));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
  sun.position.set(-40, 70, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 200 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const W = 10, H = W / 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ color: 0xe9eff5, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const asphalt = new THREE.MeshStandardMaterial({ map: noiseTex([62, 70, 84], 26, 256, 40), roughness: 0.88 });
  for (const rot of [0, Math.PI / 2]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(W, 340), asphalt);
    r.rotation.set(-Math.PI / 2, 0, rot); r.position.y = 0.02; r.receiveShadow = true; scene.add(r);
  }
  const paint = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const mark = (w, l, x, z, rot = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), paint);
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.04, z); m.receiveShadow = true; scene.add(m);
  };
  for (let s = H + 5; s < 170; s += 5.5) { mark(0.16, 3, 0, s); mark(0.16, 3, 0, -s); mark(0.16, 3, s, 0, Math.PI / 2); mark(0.16, 3, -s, 0, Math.PI / 2); }
  const zebra = H + 1.7;
  for (let i = -3; i <= 3; i++) { const o = i * 1.35; mark(0.65, 2.4, o, zebra); mark(0.65, 2.4, o, -zebra); mark(2.4, 0.65, zebra, o); mark(2.4, 0.65, -zebra, o); }
  const stopAt = H + 3.6;
  mark(H, 0.42, -H / 2, -stopAt); mark(H, 0.42, H / 2, stopAt); mark(0.42, H, -stopAt, H / 2); mark(0.42, H, stopAt, -H / 2);

  // Gehwege, Gebäude, Bäume
  const walk = new THREE.MeshStandardMaterial({ map: noiseTex([238, 241, 245], 10, 128, 60), roughness: 0.92 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd5dce6, roughness: 0.8 });
  const facades = ["#f7f8fa", "#e7eef7", "#dfe7f1", "#f2efe9"].map((tint) => {
    const t = windowTex(tint);
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc9d3df, roughness: 0.85 });
  const accent = new THREE.MeshPhysicalMaterial({ color: 0x0a4d96, roughness: 0.35, clearcoat: 0.8 });
  const leafMats = [0x95cda7, 0x7dbf96, 0xadd9b9].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }));
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x9d8466, roughness: 0.9 });
  const leafGeo = new THREE.IcosahedronGeometry(1.2, 1), trunkGeo = new THREE.CylinderGeometry(0.13, 0.18, 1.6, 7);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function tree(x, z, s = 1) {
    const g = new THREE.Group();
    const t = new THREE.Mesh(trunkGeo, trunkMat); t.position.y = 0.8; t.castShadow = true; g.add(t);
    for (let k = 0; k < 3; k++) {
      const l = new THREE.Mesh(leafGeo, leafMats[k % 3]);
      l.position.set((rnd() - 0.5) * 1.1, 2.2 + k * 0.55, (rnd() - 0.5) * 1.1); l.scale.setScalar(0.75 + rnd() * 0.4); l.castShadow = true; g.add(l);
    }
    g.position.set(x, 0.3, z); g.scale.setScalar(s); scene.add(g);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const size = 140;
    const lot = new THREE.Mesh(new RoundedBoxGeometry(size, 0.3, size, 2, 0.12), walk);
    lot.position.set(sx * (H + size / 2), 0.15, sz * (H + size / 2)); lot.receiveShadow = true; scene.add(lot);
    const curbX = new THREE.Mesh(new THREE.BoxGeometry(size, 0.34, 0.3), curbMat); curbX.position.set(sx * (H + size / 2), 0.17, sz * (H + 0.15)); curbX.receiveShadow = true; scene.add(curbX);
    const curbZ = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, size), curbMat); curbZ.position.set(sx * (H + 0.15), 0.17, sz * (H + size / 2)); curbZ.receiveShadow = true; scene.add(curbZ);
    for (let gx = 0; gx < 7; gx++) for (let gz = 0; gz < 7; gz++) {
      const x = sx * (H + 8 + gx * 12), z = sz * (H + 8 + gz * 12);
      if (gx === 0 || gz === 0) { if (rnd() < 0.7) tree(x - sx * 2.6, z - sz * 2.6, 0.9 + rnd() * 0.3); continue; }
      const h = 4 + rnd() * (gx + gz < 5 ? 10 : 20), w = 7 + rnd() * 3, d = 7 + rnd() * 3;
      const geo = new RoundedBoxGeometry(w, h, d, 2, 0.3);
      const mat = facades[(gx * 3 + gz) % 4].clone(); mat.map = mat.map.clone(); mat.map.repeat.set(Math.round(w / 3), Math.round(h / 3)); mat.map.needsUpdate = true;
      const b = new THREE.Mesh(geo, mat); b.position.set(x, 0.3 + h / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b);
      const roof = new THREE.Mesh(new RoundedBoxGeometry(w * 0.92, 0.35, d * 0.92, 2, 0.12), rnd() < 0.2 ? accent : roofMat);
      roof.position.set(x, 0.3 + h + 0.17, z); roof.castShadow = true; scene.add(roof);
    }
  }

  // Laternen (Poly Haven) an den Ecken und entlang der Straßen
  const lamps = [];
  const bulbGlow = glowTexture("rgba(255,236,200,1)");
  function lamp(x, z, ry) {
    const l = prepClone(lampSrc); l.position.set(x, 0.3, z); l.rotation.y = ry; l.scale.setScalar(1.25); scene.add(l); lamps.push(l);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(sx * (H + 1.0), sz * (H + 6.5), sx > 0 ? Math.PI : 0);
  for (let s = 30; s < 120; s += 26) { lamp(H + 1.0, s, Math.PI); lamp(-H - 1.0, -s, 0); lamp(s, -H - 1.0, Math.PI / 2); lamp(-s, H + 1.0, -Math.PI / 2); }

  // Baustelle: Betonbarrieren + Leitkegel
  for (let i = 0; i < 4; i++) { const b = prepClone(barrierSrc, { cast: true, receive: true }); b.position.set(-H - 3.2, 0.3, -H - 9 - i * 1.6); b.rotation.y = Math.PI / 2; b.scale.setScalar(1.15); scene.add(b); }
  for (let i = 0; i < 5; i++) { const c = trafficCone(1.4); c.position.set(-H - 5.2, 0.3, -H - 8 - i * 1.6); scene.add(c); }

  // Ampeln
  const glow = [glowTexture("rgba(255,70,70,1)"), glowTexture("rgba(255,200,40,1)"), glowTexture("rgba(40,230,140,1)")];
  const poleMat = new THREE.MeshPhysicalMaterial({ color: 0x4b5563, metalness: 0.8, roughness: 0.35 });
  const housingMat = new THREE.MeshPhysicalMaterial({ color: 0x111827, roughness: 0.45, clearcoat: 0.7 });
  const lampColors = [0xff3b3b, 0xffc21a, 0x22d47e];
  const DIRS = [{ d: new THREE.Vector3(0, 0, 1), axis: "z" }, { d: new THREE.Vector3(0, 0, -1), axis: "z" }, { d: new THREE.Vector3(1, 0, 0), axis: "x" }, { d: new THREE.Vector3(-1, 0, 0), axis: "x" }];
  const up = new THREE.Vector3(0, 1, 0);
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
    scene.add(g); lights.push({ axis: L.axis, lamps: lampsL });
  }
  const PHASES = [["z", "g", 7], ["z", "y", 2], ["-", "r", 1.2], ["x", "g", 7], ["x", "y", 2], ["-", "r", 1.2]];
  const CYCLE = PHASES.reduce((a, p) => a + p[2], 0);
  const lightState = (axis, t) => { let tt = t % CYCLE; for (const [ax, st, dur] of PHASES) { if (tt < dur) return ax === axis ? st : "r"; tt -= dur; } return "r"; };

  // Autos
  const palette = [0xf5f7fa, 0x0a4d96, 0xc4161c, 0x1f2937, 0x8a9bb0, 0xf2c200, 0x0f766e];
  const cars = [];
  const perLane = small ? 1 : 2;
  DIRS.forEach((L, li) => {
    for (let k = 0; k < perLane; k++) {
      const school = li === 0 && k === 0;
      const mesh = makeFerrari(tpl, { paint: school ? 0xf5f7fa : palette[(li * 2 + k + 1) % palette.length], school });
      scene.add(mesh);
      cars.push({ L, li, mesh, s: -70 + k * 34 + li * 9, v: 6, vmax: 8.5 + ((li + k) % 3), school });
    }
  });
  const sStop = -(stopAt + 2.5);
  function placeCar(c) {
    const p = c.L.d.clone().multiplyScalar(c.s).add(c.L.right.clone().multiplyScalar(H / 2));
    c.mesh.position.set(p.x, 0.02, p.z);
    c.mesh.rotation.y = Math.atan2(c.L.d.x, c.L.d.z);
  }
  const schoolCar = cars.find((c) => c.school);

  const labels = makeLabels(host, [
    { text: "Haltlinie", pos: new THREE.Vector3(H / 2, 0.3, stopAt) },
    { text: "Zebrastreifen", pos: new THREE.Vector3(zebra, 0.3, -3.5) },
    { text: "Baustelle", pos: new THREE.Vector3(-H - 4, 2.2, -H - 12) },
    { text: "Fahrschulwagen", pos: () => schoolCar.mesh.position.clone().add(new THREE.Vector3(0, 2.8, 0)) }
  ]);

  const target = new THREE.Vector3(0, 0, 0);
  const post = makeComposer(renderer, scene, camera, small ? {} : { bokeh: { focus: 90, aperture: 0.00055, maxblur: 0.006 } });

  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h;
    camera.fov = wide ? 28 : 34;
    if (wide) camera.setViewOffset(w, h, -w * 0.06, -h * 0.16, w, h); else camera.setViewOffset(w, h, 0, h * 0.22, w, h);
    camera.updateProjectionMatrix();
    post.setSize(w, h);
  }

  let ang = 0.78;
  function update(dt, t) {
    ang += dt * 0.02;
    const r = wide ? 80 : 104, yy = wide ? 50 : 72, a = ang + pointer.sx * 0.08;
    camera.position.set(Math.sin(a) * r, yy + pointer.sy * 4, Math.cos(a) * r);
    camera.lookAt(target);
    if (post.bokehPass) post.bokehPass.uniforms.focus.value = camera.position.length();

    for (const L of lights) {
      const st = lightState(L.axis, t);
      L.lamps.forEach((lp, i) => {
        const on = (i === 0 && st === "r") || (i === 1 && st === "y") || (i === 2 && st === "g");
        lp.m.emissiveIntensity = on ? 3 : 0; lp.s.material.opacity = on ? 0.9 : 0;
      });
    }
    for (const c of cars) {
      const st = lightState(c.L.axis, t);
      let tv = c.vmax;
      if (st !== "g" && c.s < sStop + 0.5 && c.s > sStop - 32 && !(st === "y" && c.s > sStop - 3.5)) tv = Math.min(tv, Math.max(0, (sStop - c.s) * 0.9));
      let gap = Infinity;
      for (const o of cars) if (o !== c && o.li === c.li && o.s > c.s) gap = Math.min(gap, o.s - c.s);
      if (gap < 15) tv = Math.min(tv, Math.max(0, (gap - 7) * 1.4));
      c.v += THREE.MathUtils.clamp(tv - c.v, -14 * dt, 4 * dt);
      c.s += c.v * dt;
      spinWheels(c.mesh, c.v * dt);
      if (c.s > 110) { let minS = Infinity; for (const o of cars) if (o !== c && o.li === c.li) minS = Math.min(minS, o.s); c.s = Math.min(-110, minS - 12); }
      placeCar(c);
    }
    labels.update(camera, W2, H2, wide);
  }

  return { scene, camera, update, resize, render: () => post.render() };
});
