// Low-Poly-Autos inkl. Fahrschulwagen mit Dachschild
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const geo = {
  body: new RoundedBoxGeometry(1.9, 0.62, 4.1, 3, 0.22),
  cabin: new RoundedBoxGeometry(1.62, 0.56, 2.2, 3, 0.2),
  wheel: new THREE.CylinderGeometry(0.36, 0.36, 0.3, 18).rotateZ(Math.PI / 2),
  light: new THREE.BoxGeometry(0.42, 0.14, 0.06),
  sign: new RoundedBoxGeometry(1.05, 0.36, 0.3, 2, 0.06)
};
const mats = {
  glass: new THREE.MeshStandardMaterial({ color: 0x1b2536, metalness: 0.6, roughness: 0.15 }),
  tyre: new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.8 }),
  head: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 1.6 }),
  tail: new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff2a2a, emissiveIntensity: 1.2 })
};
const bodyMats = new Map();

let signMats = null;
function schoolSignMaterials() {
  if (signMats) return signMats;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "#0A4D96"; g.fillRect(0, 0, 512, 160);
  g.fillStyle = "#FACC15"; g.fillRect(0, 128, 512, 32);
  g.fillStyle = "#ffffff";
  g.font = "800 78px 'Plus Jakarta Sans', Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("FAHRSCHULE", 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const face = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.5 });
  const side = new THREE.MeshStandardMaterial({ color: 0x0A4D96, roughness: 0.5 });
  signMats = [side, side, side, side, face, face];
  return signMats;
}

export function makeCar({ color = 0xffffff, school = false } = {}) {
  if (!bodyMats.has(color)) bodyMats.set(color, new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.35 }));
  const g = new THREE.Group();
  const body = new THREE.Mesh(geo.body, bodyMats.get(color));
  body.position.y = 0.66; body.castShadow = true; g.add(body);
  const cab = new THREE.Mesh(geo.cabin, mats.glass);
  cab.position.set(0, 1.2, -0.25); cab.castShadow = true; g.add(cab);
  for (const [x, z] of [[-0.92, 1.32], [0.92, 1.32], [-0.92, -1.32], [0.92, -1.32]]) {
    const w = new THREE.Mesh(geo.wheel, mats.tyre);
    w.position.set(x, 0.36, z); g.add(w);
  }
  for (const x of [-0.58, 0.58]) {
    const h = new THREE.Mesh(geo.light, mats.head); h.position.set(x, 0.72, 2.06); g.add(h);
    const t = new THREE.Mesh(geo.light, mats.tail); t.position.set(x, 0.76, -2.06); g.add(t);
  }
  if (school) {
    const s = new THREE.Mesh(geo.sign, schoolSignMaterials());
    s.position.set(0, 1.66, -0.2); s.castShadow = true; g.add(s);
  }
  return g;
}
