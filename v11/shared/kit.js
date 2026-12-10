// v11 – realistische Bausteine: HDR-Umgebung, Ferrari-Modell (Draco), Poly-Haven-Modelle, Post-Processing
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export const ASSETS = "/fahrschulescope-demo/v11/assets/";
const draco = new DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/");
const gltfLoader = new GLTFLoader().setDRACOLoader(draco);
const cache = new Map();
const once = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

export function loadHDR(name) {
  return once("hdr:" + name, () => new RGBELoader().loadAsync(ASSETS + "hdr/" + name + "_1k.hdr").then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }));
}
export function loadGLTF(path) { return once("gltf:" + path, () => gltfLoader.loadAsync(ASSETS + path)); }

// ---------- Ferrari 458 (three.js-Beispielmodell) ----------
let signMats = null;
function schoolSign() {
  if (!signMats) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 150;
    const g = c.getContext("2d");
    g.fillStyle = "#0A4D96"; g.fillRect(0, 0, 512, 150);
    g.fillStyle = "#FACC15"; g.fillRect(0, 122, 512, 28);
    g.fillStyle = "#fff"; g.font = "800 76px 'Plus Jakarta Sans', Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FAHRSCHULE", 256, 62);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const face = new THREE.MeshPhysicalMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25, roughness: 0.35, clearcoat: 1 });
    const side = new THREE.MeshPhysicalMaterial({ color: 0x0A4D96, roughness: 0.4, clearcoat: 1 });
    signMats = [side, side, side, side, face, face];
  }
  const m = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.3, 0.28, 3, 0.06), signMats);
  m.castShadow = true;
  return m;
}

export async function ferrariTemplate() {
  const [g, ao] = await Promise.all([
    loadGLTF("models/ferrari.glb"),
    once("ao", () => new THREE.TextureLoader().loadAsync(ASSETS + "models/ferrari_ao.png"))
  ]);
  return { model: g.scene.children[0], ao };
}

const shared = {
  details: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.45 }),
  glassLite: new THREE.MeshPhysicalMaterial({ color: 0x111827, metalness: 0.3, roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 1.5 }),
  glassReal: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.25, roughness: 0, transmission: 1.0 })
};

// Kopie mit eigener Lackierung; school = Dachschild, glass: "real" (Transmission) oder "lite"
export function makeFerrari(tpl, { paint = 0xffffff, school = false, glass = "lite", shadow = true, metal = 1.0 } = {}) {
  const car = tpl.model.clone(true);
  const body = new THREE.MeshPhysicalMaterial({ color: paint, metalness: metal, roughness: 0.42, clearcoat: 1.0, clearcoatRoughness: 0.03 });
  car.getObjectByName("body").material = body;
  for (const n of ["rim_fl", "rim_fr", "rim_rr", "rim_rl", "trim"]) { const o = car.getObjectByName(n); if (o) o.material = shared.details; }
  const gl = car.getObjectByName("glass"); if (gl) gl.material = glass === "real" ? shared.glassReal : shared.glassLite;
  car.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  const wheels = ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"].map((n) => car.getObjectByName(n)).filter(Boolean);
  if (shadow) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4), new THREE.MeshBasicMaterial({ map: tpl.ao, blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.position.y = 0.01;
    car.add(m);
  }
  if (school) { const s = schoolSign(); s.position.set(0, 1.27, -0.35); car.add(s); }
  // Das Modell schaut nach -z; gedreht, damit „vorne“ überall +z ist
  car.rotation.y = Math.PI;
  const root = new THREE.Group(); root.add(car);
  root.userData = { wheels, body };
  return root;
}
export function spinWheels(car, dist) { for (const w of car.userData.wheels) w.rotation.x -= dist / 0.34; }

// ---------- Poly-Haven-Modelle (CC0) ----------
export async function streetLamp() { const g = await loadGLTF("models/street_lamp_01/street_lamp_01_1k.gltf"); return g.scene; }
export async function roadBarrier() { const g = await loadGLTF("models/concrete_road_barrier/concrete_road_barrier_1k.gltf"); return g.scene; }
export function prepClone(src, { cast = true, receive = false } = {}) {
  const o = src.clone(true);
  o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return o;
}

// ---------- Leitkegel (Lathe, reflektierende Streifen) ----------
let coneParts = null;
export function trafficCone(scale = 1) {
  if (!coneParts) {
    const pts = [[0.0, 0.72], [0.035, 0.72], [0.05, 0.7], [0.17, 0.06], [0.2, 0.05], [0.2, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const c = document.createElement("canvas"); c.width = 8; c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#ff5a1f"; g.fillRect(0, 0, 8, 256);
    g.fillStyle = "#f4f6f8"; g.fillRect(0, 60, 8, 34); g.fillRect(0, 124, 8, 30);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    coneParts = {
      body: new THREE.LatheGeometry(pts, 32),
      mat: new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.2 }),
      base: new RoundedBoxGeometry(0.46, 0.05, 0.46, 2, 0.02),
      baseMat: new THREE.MeshStandardMaterial({ color: 0x1f2329, roughness: 0.8 })
    };
  }
  const g = new THREE.Group();
  const b = new THREE.Mesh(coneParts.body, coneParts.mat); b.castShadow = true;
  const base = new THREE.Mesh(coneParts.base, coneParts.baseMat); base.position.y = 0.025; base.castShadow = base.receiveShadow = true;
  g.add(base, b); g.scale.setScalar(scale);
  return g;
}

// ---------- Post-Processing ----------
export function makeComposer(renderer, scene, camera, { bloom = null, bokeh = null } = {}) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  let bloomPass = null, bokehPass = null;
  if (bokeh) { bokehPass = new BokehPass(scene, camera, bokeh); composer.addPass(bokehPass); }
  if (bloom) { bloomPass = new UnrealBloomPass(new THREE.Vector2(512, 512), bloom.strength ?? 0.8, bloom.radius ?? 0.5, bloom.threshold ?? 0.85); composer.addPass(bloomPass); }
  composer.addPass(new OutputPass());
  return {
    composer, bloomPass, bokehPass,
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); },
    render() { composer.render(); }
  };
}
