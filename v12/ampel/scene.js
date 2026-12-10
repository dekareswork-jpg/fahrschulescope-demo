// v12 · Ampel-Thema: eine Ampel in Nahaufnahme schaltet beim Scrollen – Rot, Gelb, Grün färben die Seite
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { startScene, glowTexture } from "../../v11/shared/boot.js";
import { loadHDR, makeComposer } from "../../v11/shared/kit.js";
import { storyProgress } from "../shared/story.js";

const section = document.getElementById("v12Story");
const canvas = document.getElementById("v10Scene");
const COLORS = ["#ef4444", "#f59e0b", "#10b981", "#10b981"];

function ledTex(hex) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256);
  for (let y = 10; y < 256; y += 18) for (let x = 10; x < 256; x += 18) {
    const dx = x - 128, dy = y - 128; if (dx * dx + dy * dy > 118 * 118) continue;
    const gr = g.createRadialGradient(x, y, 0, x, y, 8); gr.addColorStop(0, "#fff"); gr.addColorStop(0.4, hex); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 8, 0, 6.28); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

startScene(canvas, section, async ({ renderer, pointer, small }) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a14);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const env = await loadHDR("dikhololo_night");
  scene.environment = env; scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight(0xbcd0ff, 1.2); key.position.set(-4, 6, 8); scene.add(key);

  const light = new THREE.Group(); scene.add(light);
  const housing = new THREE.MeshPhysicalMaterial({ color: 0x1b1f26, roughness: 0.45, metalness: 0.3, clearcoat: 0.6 });
  light.add(new THREE.Mesh(new RoundedBoxGeometry(1.5, 4.2, 0.8, 4, 0.18), housing));
  const plateC = document.createElement("canvas"); plateC.width = 256; plateC.height = 640;
  const pg = plateC.getContext("2d"); pg.fillStyle = "#0b0d11"; pg.fillRect(0, 0, 256, 640); pg.strokeStyle = "#f5f5f5"; pg.lineWidth = 18; pg.beginPath(); pg.roundRect(14, 14, 228, 612, 26); pg.stroke();
  const plateT = new THREE.CanvasTexture(plateC); plateT.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new RoundedBoxGeometry(2.2, 5.0, 0.06, 3, 0.03), [housing, housing, housing, housing, new THREE.MeshStandardMaterial({ map: plateT, roughness: 0.6 }), housing]);
  plate.position.z = -0.45; light.add(plate);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 12, 20), new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.8, roughness: 0.35 })); pole.position.set(0, -8, -0.7); light.add(pole);
  const hexes = ["#ff3b30", "#ffb020", "#1fe08a"], cols = [0xff3b30, 0xffb020, 0x1fe08a];
  const glows = hexes.map((h) => glowTexture(h));
  const lamps = [0, 1, 2].map((i) => {
    const y = 1.35 - i * 1.35;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.7, 32, 1, true, -Math.PI / 2, Math.PI), housing);
    visor.rotation.x = Math.PI / 2; visor.position.set(0, y + 0.02, 0.75); light.add(visor);
    const tex = ledTex(hexes[i]);
    const mat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: cols[i], emissiveMap: tex, emissiveIntensity: 0.05, roughness: 0.25 });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), mat); lens.position.set(0, y, 0.41); light.add(lens);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.52, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.12, clearcoat: 1 }));
    glass.rotation.x = Math.PI / 2; glass.scale.z = 0.25; glass.position.set(0, y, 0.41); light.add(glass);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glows[i], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    halo.scale.setScalar(3.6); halo.position.set(0, y, 0.6); light.add(halo);
    return { mat, halo, v: 0 };
  });

  // Bokeh-Stadtlichter
  const bok = new THREE.Group(); scene.add(bok);
  const bTex = glowTexture("rgba(255,255,255,1)");
  const bc = [0xffc27a, 0xff6b6b, 0x7ab8ff, 0xffe2a8];
  for (let i = 0; i < (small ? 40 : 90); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex, color: bc[i % 4], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.18 + Math.random() * 0.3 }));
    s.position.set((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 30, -18 - Math.random() * 30); s.scale.setScalar(1.5 + Math.random() * 4);
    s.userData.ph = Math.random() * 6; bok.add(s);
  }
  const post = makeComposer(renderer, scene, camera, { bloom: { strength: small ? 0.8 : 1.0, radius: 0.55, threshold: 0.5 } });
  const { state } = storyProgress(section);
  let step = -1;
  section.addEventListener("step", (e) => applyStep(e.detail));
  function applyStep(i) {
    step = Math.min(2, i);
    document.documentElement.style.setProperty("--accent", COLORS[i] || COLORS[2]);
    section.dataset.light = ["rot", "gelb", "gruen", "gruen"][i] || "gruen";
  }
  applyStep(state.i);
  let wide = true;
  function resize(w, h) {
    wide = w >= 900;
    camera.aspect = w / h; camera.fov = wide ? 30 : 42;
    if (wide) camera.setViewOffset(w, h, -w * 0.22, 0, w, h); else camera.setViewOffset(w, h, 0, -h * 0.16, w, h);
    camera.updateProjectionMatrix(); post.setSize(w, h);
  }
  function update(dt, t) {
    lamps.forEach((l, i) => {
      const on = i === step ? 1 : 0; l.v += (on - l.v) * Math.min(1, dt * 6);
      const k = [3.0, 2.2, 1.3][i]; l.mat.emissiveIntensity = 0.05 + l.v * k; l.halo.material.opacity = l.v * [0.8, 0.6, 0.4][i];
    });
    light.rotation.y = -0.35 + pointer.sx * 0.25 + Math.sin(t * 0.4) * 0.05 + state.p * 0.5;
    light.rotation.x = pointer.sy * -0.08;
    camera.position.set(0, 0.2, 13 - state.p * 2); camera.lookAt(0, 0, 0);
    bok.children.forEach((s) => { s.position.x += Math.sin(t * 0.2 + s.userData.ph) * 0.003; });
  }
  return { scene, camera, update, resize, render: () => post.render() };
});
