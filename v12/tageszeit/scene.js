// v12 · Tageszeit: Kreuzung im Tagesverlauf – Morgen, Mittag, Abend, Nacht (nach Uhrzeit oder Auswahl)
import * as THREE from "three";
import { startScene, glowTexture } from "../../v11/shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, streetLamp, roadBarrier, makeComposer } from "../../v11/shared/kit.js";
import { buildIntersection, cycleState } from "../shared/city.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const seg = document.getElementById("tSeg"), msg = document.getElementById("tMsg");

const P = {
  morgen: { sky: [0xf7d9c4, 0xcfe0f3], fog: 0xf1dccb, sun: [-60, 22, -30], sunC: 0xffc89a, sunI: 2.2, hemi: 0.55, env: 0.45, exp: 1.0, night: 0, msg: "Frühaufsteher? Fahrstunden schon ab 7 Uhr." },
  mittag: { sky: [0xdbe8f6, 0xeef3f9], fog: 0xeef3f9, sun: [-30, 80, 25], sunC: 0xfff6ea, sunI: 2.7, hemi: 0.65, env: 0.6, exp: 1.05, night: 0, msg: "Stadtverkehr üben – mitten im Trubel." },
  abend: { sky: [0xf29a6b, 0x6a5a9a], fog: 0xc98d82, sun: [70, 14, 40], sunC: 0xff9a5a, sunI: 1.8, hemi: 0.35, env: 0.35, exp: 1.0, night: 0.45, msg: "Nach Feierabend: Abendstunden buchen." },
  nacht: { sky: [0x0b1430, 0x1c2550], fog: 0x0e1630, sun: [40, 50, -40], sunC: 0x8fa8ff, sunI: 0.35, hemi: 0.12, env: 0.12, exp: 1.15, night: 1, msg: "Pflicht: 3 Nachtfahrten – jetzt rechtzeitig planen." }
};
const ORDER = ["morgen", "mittag", "abend", "nacht"];
function fromClock() { const h = new Date().getHours(); return h >= 5 && h < 10 ? "morgen" : h < 17 ? "mittag" : h < 21 ? "abend" : "nacht"; }

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const skyC = document.createElement("canvas"); skyC.width = 4; skyC.height = 256;
  const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
  scene.fog = new THREE.Fog(0xeef3f9, 150, 320);
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 500);
  const [env, tpl, lampSrc, barrierSrc] = await Promise.all([loadHDR("potsdamer_platz"), ferrariTemplate(), streetLamp(), roadBarrier()]);
  scene.environment = env;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd2dceb, 0.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 }); sun.shadow.bias = -0.0003;
  scene.add(sun);
  const city = buildIntersection(scene, { lampSrc, barrierSrc });

  // Autos mit Scheinwerfern
  const head = glowTexture("rgba(255,244,220,1)"), tail = glowTexture("rgba(255,50,50,1)");
  const sprites = [];
  const palette = [0xf5f7fa, 0x0a4d96, 0xc4161c, 0x1f2937, 0xf2c200, 0x0f766e];
  const cars = [];
  city.DIRS.forEach((L, li) => {
    for (let k = 0; k < (small ? 1 : 2); k++) {
      const mesh = makeFerrari(tpl, { paint: li === 0 && k === 0 ? 0xf5f7fa : palette[(li * 2 + k + 1) % 6], school: li === 0 && k === 0 });
      for (const x of [-0.62, 0.62]) {
        const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: head, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); h.position.set(x, 0.72, 2.25); h.scale.setScalar(1.6); mesh.add(h); sprites.push([h, 1]);
        const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: tail, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); t.position.set(x, 0.78, -2.25); t.scale.setScalar(0.9); mesh.add(t); sprites.push([t, 0.8]);
      }
      scene.add(mesh); cars.push({ L, li, mesh, s: -70 + k * 34 + li * 9, v: 6, vmax: 8.5 + ((li + k) % 3) });
    }
  });
  const sStop = -(city.stopAt + 2.5);

  const post = makeComposer(renderer, scene, camera, small ? {} : { bloom: { strength: 0.0, radius: 0.5, threshold: 0.8 } });
  const cur = { ...P.mittag, skyA: new THREE.Color(P.mittag.sky[0]), skyB: new THREE.Color(P.mittag.sky[1]), fogC: new THREE.Color(P.mittag.fog), sunV: new THREE.Vector3(...P.mittag.sun), sunCol: new THREE.Color(P.mittag.sunC) };
  let target = fromClock();
  function select(k, label) {
    target = k; seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.t === (label || k)));
    msg.textContent = P[k].msg;
  }
  seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; select(b.dataset.t === "jetzt" ? fromClock() : b.dataset.t, b.dataset.t); });
  select(target, "jetzt");
  const tmp = new THREE.Color();
  function blend(dt) {
    const T = P[target], k = Math.min(1, dt * 2.2);
    cur.skyA.lerp(tmp.setHex(T.sky[0]), k); cur.skyB.lerp(tmp.setHex(T.sky[1]), k); cur.fogC.lerp(tmp.setHex(T.fog), k);
    cur.sunV.lerp(new THREE.Vector3(...T.sun), k); cur.sunCol.lerp(tmp.setHex(T.sunC), k);
    for (const n of ["sunI", "hemi", "env", "exp", "night"]) cur[n] += (T[n] - cur[n]) * k;
    const g = skyC.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#" + cur.skyB.getHexString()); gr.addColorStop(1, "#" + cur.skyA.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true;
    scene.fog.color.copy(cur.fogC);
    sun.position.copy(cur.sunV).multiplyScalar(1.6); sun.color.copy(cur.sunCol); sun.intensity = cur.sunI;
    hemi.intensity = cur.hemi; scene.environmentIntensity = cur.env; renderer.toneMappingExposure = cur.exp;
    const n = cur.night;
    for (const m of city.reg.facades) { m.emissive.setRGB(n, n * 0.9, n * 0.75); m.emissiveIntensity = n * 1.1; }
    for (const m of city.reg.bulbs) { if (!m.emissive) continue; m.emissive.setHex(0xffd9a0); m.emissiveIntensity = n * 6; }
    for (const s of city.reg.glows) s.material.opacity = (s.isSprite ? 0.95 : 0.28) * Math.min(1, n * 1.4);
    for (const [s, a] of sprites) s.material.opacity = a * Math.min(1, n * 1.6);
    if (post.bloomPass) post.bloomPass.strength = n * 0.9;
  }

  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 28 : 34;
    if (wide) camera.setViewOffset(w, h, -w * 0.06, -h * 0.16, w, h); else camera.setViewOffset(w, h, 0, h * 0.22, w, h);
    camera.updateProjectionMatrix(); post.setSize(w, h);
  }
  let ang = 0.78;
  function update(dt, t) {
    blend(dt);
    ang += dt * 0.02;
    const r = wide ? 80 : 104, yy = wide ? 50 : 72, a = ang + pointer.sx * 0.08;
    camera.position.set(Math.sin(a) * r, yy + pointer.sy * 4, Math.cos(a) * r); camera.lookAt(0, 0, 0);
    city.setLights((axis) => cycleState(axis, t));
    for (const c of cars) {
      const st = cycleState(c.L.axis, t);
      let tv = c.vmax;
      if (st !== "g" && c.s < sStop + 0.5 && c.s > sStop - 32 && !(st === "y" && c.s > sStop - 3.5)) tv = Math.min(tv, Math.max(0, (sStop - c.s) * 0.9));
      let gap = Infinity; for (const o of cars) if (o !== c && o.li === c.li && o.s > c.s) gap = Math.min(gap, o.s - c.s);
      if (gap < 15) tv = Math.min(tv, Math.max(0, (gap - 7) * 1.4));
      c.v += THREE.MathUtils.clamp(tv - c.v, -14 * dt, 4 * dt); c.s += c.v * dt; spinWheels(c.mesh, c.v * dt);
      if (c.s > 110) { let minS = Infinity; for (const o of cars) if (o !== c && o.li === c.li) minS = Math.min(minS, o.s); c.s = Math.min(-110, minS - 12); }
      const p = c.L.d.clone().multiplyScalar(c.s).add(c.L.right.clone().multiplyScalar(city.H / 2));
      c.mesh.position.set(p.x, 0.02, p.z); c.mesh.rotation.y = Math.atan2(c.L.d.x, c.L.d.z);
    }
  }
  return { scene, camera, update, resize, render: () => post.render() };
});
