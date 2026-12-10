// Demo A – Smarte Kreuzung: Ampeln schalten, Autos halten an der Haltlinie, Fahrschulwagen fährt mit.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { startScene, glowTexture, toScreen } from "../shared/boot.js";
import { makeCar } from "../shared/car.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const labelsHost = document.getElementById("v10Labels");

startScene(canvas, host, ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xeef3f9, 90, 190);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d6e6, 1.35));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-30, 60, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 160 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const W = 9, H = W / 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // Fahrbahnen
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x3a4557, roughness: 0.92 });
  for (const rot of [0, Math.PI / 2]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(W, 300), asphalt);
    r.rotation.set(-Math.PI / 2, 0, rot); r.position.y = 0.02; r.receiveShadow = true; scene.add(r);
  }
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.05 });
  const mark = (w, l, x, z, rot = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), white);
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.04, z); m.receiveShadow = true; scene.add(m);
  };
  for (let s = H + 4.5; s < 150; s += 5) {
    mark(0.18, 2.6, 0, s); mark(0.18, 2.6, 0, -s); mark(0.18, 2.6, s, 0, Math.PI / 2); mark(0.18, 2.6, -s, 0, Math.PI / 2);
  }
  // Zebrastreifen und Haltlinien
  const zebra = H + 1.6;
  for (let i = -3; i <= 3; i++) {
    const o = i * 1.25;
    mark(0.62, 2.2, o, zebra); mark(0.62, 2.2, o, -zebra);
    mark(2.2, 0.62, zebra, o); mark(2.2, 0.62, -zebra, o);
  }
  const stopAt = H + 3.4;
  mark(H, 0.4, -H / 2, -stopAt);  // Richtung +z
  mark(H, 0.4, H / 2, stopAt);    // Richtung -z
  mark(0.4, H, -stopAt, H / 2);   // Richtung +x
  mark(0.4, H, stopAt, -H / 2);   // Richtung -x

  // Blöcke mit Gebäuden und Bäumen
  const walk = new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 0.9 });
  const bMats = [0xffffff, 0xdfe8f3, 0xcfdcec, 0xeef2f7].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
  const accent = new THREE.MeshStandardMaterial({ color: 0x0a4d96, roughness: 0.5 });
  const leaf = [0x9fd3b0, 0x7fc39a, 0xb8e0c4].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
  const trunk = new THREE.MeshStandardMaterial({ color: 0xb59a7a, roughness: 0.9 });
  const treeGeo = new THREE.IcosahedronGeometry(1.4, 0), trunkGeo = new THREE.CylinderGeometry(0.16, 0.2, 1.2, 6);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const size = 120;
    const lot = new THREE.Mesh(new RoundedBoxGeometry(size, 0.35, size, 2, 0.15), walk);
    lot.position.set(sx * (H + size / 2), 0.17, sz * (H + size / 2)); lot.receiveShadow = true; scene.add(lot);
    for (let gx = 0; gx < 7; gx++) for (let gz = 0; gz < 7; gz++) {
      const x = sx * (H + 7 + gx * 11), z = sz * (H + 7 + gz * 11);
      if (gx === 0 || gz === 0) {
        if (rnd() < 0.75) {
          const tr = new THREE.Group();
          const t = new THREE.Mesh(trunkGeo, trunk); t.position.y = 0.9;
          const l = new THREE.Mesh(treeGeo, leaf[(gx + gz) % 3]); l.position.y = 2.3; l.scale.setScalar(0.8 + rnd() * 0.5);
          t.castShadow = l.castShadow = true;
          tr.add(t, l); tr.position.set(x - sx * 2.2, 0.35, z - sz * 2.2); scene.add(tr);
        }
        continue;
      }
      const h = 3 + rnd() * (gx + gz < 5 ? 9 : 16);
      const w = 6 + rnd() * 3, d = 6 + rnd() * 3;
      const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.35), bMats[(gx * 3 + gz) % 4]);
      b.position.set(x, 0.35 + h / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b);
      if (rnd() < 0.22) {
        const roof = new THREE.Mesh(new RoundedBoxGeometry(w * 0.5, 0.5, d * 0.5, 2, 0.15), accent);
        roof.position.set(x, 0.35 + h + 0.25, z); roof.castShadow = true; scene.add(roof);
      }
    }
  }

  // Ampeln
  const glowR = glowTexture("rgba(255,70,70,1)"), glowY = glowTexture("rgba(255,200,40,1)"), glowG = glowTexture("rgba(40,230,140,1)");
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5b6676, metalness: 0.5, roughness: 0.4 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x1f2733, roughness: 0.5 });
  const lampColors = [0xff3b3b, 0xffc21a, 0x22d47e];
  const glows = [glowR, glowY, glowG];
  const DIRS = [
    { d: new THREE.Vector3(0, 0, 1), axis: "z" }, { d: new THREE.Vector3(0, 0, -1), axis: "z" },
    { d: new THREE.Vector3(1, 0, 0), axis: "x" }, { d: new THREE.Vector3(-1, 0, 0), axis: "x" }
  ];
  const up = new THREE.Vector3(0, 1, 0);
  const lights = [];
  for (const L of DIRS) {
    L.right = new THREE.Vector3().crossVectors(L.d, up);
    const g = new THREE.Group();
    const base = L.d.clone().multiplyScalar(-(stopAt + 0.6)).add(L.right.clone().multiplyScalar(H + 1.1));
    g.position.copy(base);
    g.rotation.y = Math.atan2(-L.d.x, -L.d.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.6, 10), poleMat);
    pole.position.y = 2.3; pole.castShadow = true; g.add(pole);
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.62, 1.7, 0.42, 2, 0.12), housingMat);
    box.position.set(0, 4.3, 0.12); box.castShadow = true; g.add(box);
    const lamps = lampColors.map((c, i) => {
      const m = new THREE.MeshStandardMaterial({ color: 0x2b3340, emissive: c, emissiveIntensity: 0 });
      const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.19, 20), m);
      lamp.position.set(0, 4.85 - i * 0.55, 0.335);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glows[i], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
      s.scale.setScalar(1.7); s.position.copy(lamp.position).add(new THREE.Vector3(0, 0, 0.08));
      g.add(lamp, s);
      return { m, s };
    });
    scene.add(g);
    lights.push({ axis: L.axis, lamps });
  }
  const PHASES = [["z", "g", 7], ["z", "y", 2], ["-", "r", 1.2], ["x", "g", 7], ["x", "y", 2], ["-", "r", 1.2]];
  const CYCLE = PHASES.reduce((a, p) => a + p[2], 0);
  function lightState(axis, t) {
    let tt = t % CYCLE;
    for (const [ax, st, dur] of PHASES) {
      if (tt < dur) return ax === axis ? st : "r";
      tt -= dur;
    }
    return "r";
  }

  // Autos
  const palette = [0xffffff, 0x0a4d96, 0xe5484d, 0x1f2937, 0x14b8a6, 0xcbd5e1, 0xf59e0b];
  const cars = [];
  const perLane = small ? 2 : 3;
  DIRS.forEach((L, li) => {
    for (let k = 0; k < perLane; k++) {
      const school = li === 0 && k === 0;
      const mesh = makeCar({ color: school ? 0xffffff : palette[(li * 3 + k) % palette.length], school });
      scene.add(mesh);
      cars.push({ L, li, mesh, s: -80 + k * 24 + li * 7, v: 7, vmax: 8 + ((li + k) % 3) * 1.2, school });
    }
  });
  const sStop = -(stopAt + 2.3);

  function placeCar(c) {
    const p = c.L.d.clone().multiplyScalar(c.s).add(c.L.right.clone().multiplyScalar(H / 2));
    c.mesh.position.set(p.x, 0, p.z);
    c.mesh.rotation.y = Math.atan2(c.L.d.x, c.L.d.z);
  }

  // Beschriftungen im Raum (nur Desktop)
  const labels = [
    { text: "Haltlinie", pos: new THREE.Vector3(H / 2, 0.2, stopAt) },
    { text: "Zebrastreifen: Fußgänger zuerst", pos: new THREE.Vector3(-zebra, 0.2, -3.2) },
    { text: "Fahrschulwagen", follow: () => cars.find((c) => c.school).mesh.position, dy: 3.4 }
  ].map((l) => {
    const el = document.createElement("span");
    el.className = "v10-label";
    el.textContent = l.text;
    labelsHost.appendChild(el);
    return { ...l, el };
  });

  // Bereiche der Oberfläche, über denen keine Beschriftung erscheinen soll
  const uiEls = [...document.querySelectorAll(".hero-metric-strip, .v10-kicker, h1.hero-headline-clean, .hero-sub, .gw-wrap, .hero-search-bezel, .v9-features")];
  const uiRects = () => uiEls.map((e) => e.getBoundingClientRect());
  // Text-Absätze nur so breit wie der Text selbst werten
  const sub = document.querySelector(".hero-sub");
  if (sub) sub.style.width = "fit-content";

  let W2 = 1, H2 = 1, wide = true;
  const target = new THREE.Vector3(0, 0, 0);
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h;
    camera.fov = wide ? 30 : 34;
    // Desktop: Kreuzung zwischen Text und Suchkarte; mobil: im oberen Bereich über der Überschrift
    if (wide) camera.setViewOffset(w, h, -w * 0.06, h * 0.02, w, h); else camera.setViewOffset(w, h, 0, h * 0.24, w, h);
    camera.updateProjectionMatrix();
    labelsHost.hidden = !wide;
  }

  let ang = 0.78;
  function update(dt, t) {
    ang += dt * 0.025;
    const r = wide ? 78 : 104, yy = wide ? 52 : 74;
    const a = ang + pointer.sx * 0.08;
    camera.position.set(Math.sin(a) * r, yy + pointer.sy * 4, Math.cos(a) * r);
    camera.lookAt(target);

    for (const L of lights) {
      const st = lightState(L.axis, t);
      L.lamps.forEach((lp, i) => {
        const on = (i === 0 && st === "r") || (i === 1 && st === "y") || (i === 2 && st === "g");
        lp.m.emissiveIntensity = on ? 2.4 : 0;
        lp.s.material.opacity = on ? 0.9 : 0;
      });
    }

    for (const c of cars) {
      const st = lightState(c.L.axis, t);
      let target = c.vmax;
      const front = c.s;
      if (st !== "g" && front < sStop + 0.5 && front > sStop - 30) {
        const yellowGo = st === "y" && front > sStop - 3.5;
        if (!yellowGo) target = Math.min(target, Math.max(0, (sStop - front) * 0.9));
      }
      let gap = Infinity;
      for (const o of cars) if (o !== c && o.li === c.li && o.s > c.s) gap = Math.min(gap, o.s - c.s);
      if (gap < 14) target = Math.min(target, Math.max(0, (gap - 6.2) * 1.4));
      c.v += THREE.MathUtils.clamp(target - c.v, -14 * dt, 4 * dt);
      c.s += c.v * dt;
      if (c.s > 95) {
        let minS = Infinity;
        for (const o of cars) if (o !== c && o.li === c.li) minS = Math.min(minS, o.s);
        c.s = Math.min(-95, minS - 9);
      }
      placeCar(c);
    }

    if (wide) for (const l of labels) {
      const p = l.follow ? l.follow().clone().add(new THREE.Vector3(0, l.dy, 0)) : l.pos;
      const s = toScreen(p, camera, W2, H2);
      l.el.style.transform = "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px)";
      const lr = l.el.getBoundingClientRect();
      const blocked = uiRects().some((u) => lr.left < u.right + 8 && lr.right > u.left - 8 && lr.top < u.bottom + 8 && lr.bottom > u.top - 8);
      l.el.style.opacity = s.behind || s.x < 0 || s.x > W2 || blocked ? 0 : 1;
    }
  }

  return { scene, camera, update, resize };
});
