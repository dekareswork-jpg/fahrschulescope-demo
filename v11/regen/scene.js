// v11 · Regenfahrt: Fahrschulwagen bei Nacht und Regen – nasse Spiegelung, Regenstreifen, Scheinwerferkegel
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { startScene, glowTexture } from "../shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, streetLamp, prepClone, makeComposer } from "../shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const hud = document.getElementById("v11Hud");

function roadTexture() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#0b0e14"; g.fillRect(0, 0, 512, 1024);
  const img = g.getImageData(0, 0, 512, 1024);
  for (let i = 0; i < img.data.length; i += 4) { const n = Math.random() * 18; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n + 2; }
  g.putImageData(img, 0, 0);
  g.fillStyle = "rgba(230,235,245,0.85)";
  g.fillRect(250, 0, 12, 380); g.fillRect(250, 512, 12, 380);
  g.fillRect(14, 0, 10, 1024); g.fillRect(488, 0, 10, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
// Pfützen: Alpha-Karte (schwarz = Spiegelung sichtbar)
function puddleAlpha() {
  const s = 512, c = document.createElement("canvas"); c.width = c.height = s;
  const g = c.getContext("2d");
  g.fillStyle = "#c8c8c8"; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 20 + Math.random() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(0,0,0,0.95)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.6, Math.random() * 3, 0, 6.28); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b14);
  scene.fog = new THREE.FogExp2(0x0b1220, 0.028);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 300);

  const [env, tpl, lampSrc] = await Promise.all([loadHDR("moonless_golf"), ferrariTemplate(), streetLamp()]);
  scene.environment = env; scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0x5671b0, 0x05070c, 0.35));

  // nasse Fahrbahn: Spiegel darunter, Asphalt mit Pfützen darüber
  const ROAD_W = 9, ROAD_L = 260;
  if (!small) {
    const mirror = new Reflector(new THREE.PlaneGeometry(ROAD_W + 4, ROAD_L), { textureWidth: 640, textureHeight: 640, color: 0x8892a6, clipBias: 0.003 });
    mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, -0.005, -ROAD_L / 2 + 40); scene.add(mirror);
  }
  const roadTex = roadTexture(); roadTex.repeat.set(1, ROAD_L / 18);
  const alpha = puddleAlpha(); alpha.repeat.set(1, ROAD_L / 14);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W + 4, ROAD_L), new THREE.MeshStandardMaterial({
    map: roadTex, roughness: 0.32, metalness: 0.1, transparent: !small, alphaMap: small ? null : alpha, opacity: 1, envMapIntensity: 1.2
  }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, -ROAD_L / 2 + 40); scene.add(road);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(200, ROAD_L), new THREE.MeshStandardMaterial({ color: 0x0a0d13, roughness: 0.6 }));
  side.rotation.x = -Math.PI / 2; side.position.set(0, -0.02, -ROAD_L / 2 + 40); scene.add(side);

  // Wagen
  const car = makeFerrari(tpl, { paint: 0x0a3a78, school: true, metal: 0.8 });
  scene.add(car);
  const headGlow = glowTexture("rgba(255,244,220,1)"), tailGlow = glowTexture("rgba(255,40,40,1)");
  for (const x of [-0.62, 0.62]) {
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: headGlow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    h.position.set(x, 0.72, 2.2); h.scale.setScalar(1.1); car.add(h);
    const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: tailGlow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85 }));
    t.position.set(x * 1.05, 0.78, -2.25); t.scale.setScalar(0.9); car.add(t);
    const beam = new THREE.SpotLight(0xfff1d6, 90, 45, 0.42, 0.55, 1.2);
    beam.position.set(x, 0.72, 2.1); beam.target.position.set(x * 1.5, 0, 18); car.add(beam, beam.target);
  }
  // sichtbare Lichtkegel im Regen
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "varying float vY; void main(){ float a = pow(vY, 2.2) * 0.22; gl_FragColor = vec4(vec3(1.0,0.95,0.85)*a, a); }"
  });
  for (const x of [-0.62, 0.62]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 3.2, 16, 24, 1, true), coneMat);
    cone.rotation.x = Math.PI / 2; cone.position.set(x * 1.2, 0.7, 2.2 + 8); car.add(cone);
  }

  // Laternen + Gebäude, die vorbeiziehen
  const movers = [];
  const bulb = glowTexture("rgba(255,205,140,1)");
  for (let z = -200; z < 40; z += 20) for (const s of [-1, 1]) {
    if ((z / 20 + (s > 0 ? 0 : 1)) % 2) continue;
    const g = new THREE.Group();
    const l = prepClone(lampSrc, { cast: false }); l.scale.setScalar(1.9); l.rotation.y = s > 0 ? Math.PI : 0; g.add(l);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bulb, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    sp.position.set(-s * 0.65, 7.05, 0); sp.scale.setScalar(3.4); g.add(sp);
    const pl = new THREE.PointLight(0xffc98a, 14, 16, 1.6); pl.position.set(-s * 0.6, 6.6, 0); g.add(pl);
    g.position.set(s * (ROAD_W / 2 + 2.2), 0, z); scene.add(g); movers.push(g);
  }
  const winC = document.createElement("canvas"); winC.width = 64; winC.height = 128;
  const wg = winC.getContext("2d"); wg.fillStyle = "#06080e"; wg.fillRect(0, 0, 64, 128);
  for (let y = 3; y < 128; y += 6) for (let x = 3; x < 64; x += 6) if (Math.random() < 0.3) { wg.fillStyle = Math.random() < 0.7 ? "rgba(255,190,120,0.75)" : "rgba(140,180,255,0.65)"; wg.fillRect(x, y, 3, 3); }
  const winTex = new THREE.CanvasTexture(winC); winTex.colorSpace = THREE.SRGBColorSpace; winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping; winTex.repeat.set(3, 4);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.7, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.8 });
  for (let z = -200; z < 40; z += 16) for (const s of [-1, 1]) {
    const h = 10 + Math.random() * 26, w = 10 + Math.random() * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 13), bMat);
    b.position.set(s * (ROAD_W / 2 + 14 + w / 2 + Math.random() * 6), h / 2, z); scene.add(b); movers.push(b);
  }

  // Regen
  const RN = small ? 2500 : 6000;
  const rp = new Float32Array(RN * 6), rv = new Float32Array(RN);
  const box = { x: 30, y: 18, z: 70 };
  for (let i = 0; i < RN; i++) {
    const x = (Math.random() - 0.5) * box.x, y = Math.random() * box.y, z = (Math.random() - 0.7) * box.z;
    rp.set([x, y, z, x + 0.04, y - 0.42, z + 0.08], i * 6); rv[i] = 18 + Math.random() * 8;
  }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fb8e8, transparent: true, opacity: 0.2 }));
  scene.add(rain);

  const post = makeComposer(renderer, scene, camera, { bloom: { strength: small ? 0.7 : 0.9, radius: 0.6, threshold: 0.55 } });

  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 34 : 46;
    if (wide) camera.setViewOffset(w, h, -w * 0.06, -h * 0.25, w, h); else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
    post.setSize(w, h);
  }

  const speed = 14;
  function update(dt, t) {
    const d = speed * dt;
    roadTex.offset.y -= d / 18; alpha.offset.y -= d / 14;
    spinWheels(car, d);
    car.position.x = Math.sin(t * 0.25) * 0.25;
    for (const m of movers) { m.position.z -= d; if (m.position.z < -200) m.position.z += 240; }
    const p = rain.geometry.attributes.position.array;
    for (let i = 0; i < RN; i++) {
      const k = i * 6, dy = rv[i] * dt;
      p[k + 1] -= dy; p[k + 4] -= dy; p[k + 2] -= d * 0.4; p[k + 5] -= d * 0.4;
      if (p[k + 4] < 0) { const y = box.y + Math.random() * 2; p[k + 1] = y; p[k + 4] = y - 0.42; const z = (Math.random() - 0.7) * box.z; p[k + 2] = z; p[k + 5] = z + 0.1; }
    }
    rain.geometry.attributes.position.needsUpdate = true;
    const a = 2.35 + Math.sin(t * 0.08) * 0.18 + pointer.sx * 0.2;
    const r = wide ? 16 : 14;
    camera.position.set(Math.sin(a) * r, 3 + pointer.sy * 0.6, Math.cos(a) * r + 1);
    camera.lookAt(0, 0.8, 1);
    if (hud && wide) hud.style.transform = "translate(" + (W2 * 0.56).toFixed(0) + "px," + (H2 * 0.64).toFixed(0) + "px)";
  }

  return { scene, camera, update, resize, render: () => post.render() };
});
