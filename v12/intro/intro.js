// v12 · Intro: Verkehrszeichen fliegen herein und werden zum Fahrschulescope-Logo
import * as THREE from "three";
import { makeSign } from "../../v10/shared/signs.js";
import { glowTexture } from "../../v11/shared/boot.js";

const box = document.getElementById("v12Intro"), canvas = document.getElementById("introCanvas");
const skip = document.getElementById("introSkip"), replay = document.getElementById("introReplay");
const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function logo() {
  const g = new THREE.Group();
  const S = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));
  const ext = { depth: 1.6, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.3, bevelSegments: 3 };
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x0a4d96, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xf5b800, roughness: 0.25, metalness: 0.2, clearcoat: 1 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const left = new THREE.Mesh(new THREE.ExtrudeGeometry(S([[13, 2], [22, 2], [17, 34], [2, 34]]), ext), blue);
  const right = new THREE.Mesh(new THREE.ExtrudeGeometry(S([[17, 2], [22, 2], [30, 34], [21, 34]]), ext), blue);
  const d1 = new THREE.Mesh(new THREE.ExtrudeGeometry(S([[17.6, 9], [19.2, 9], [18.5, 15], [16.9, 15]]), { depth: 2.2, bevelEnabled: false }), white);
  const d2 = new THREE.Mesh(new THREE.ExtrudeGeometry(S([[16.6, 19], [18.4, 19], [17.6, 26], [15.8, 26]]), { depth: 2.2, bevelEnabled: false }), white);
  d1.position.z = d2.position.z = 0.05;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 1.5, 24, 64), yellow); ring.position.set(29, -11, 0.9);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 6.5, 24), yellow); handle.position.set(35.5, -17.5, 0.9); handle.rotation.z = Math.PI / 4;
  const parts = [left, right, d1, d2, ring, handle];
  g.add(...parts);
  g.position.set(-20, 18, 0);
  const root = new THREE.Group(); root.add(g); root.scale.setScalar(0.085);
  return { root, parts };
}

function run() {
  if (!box) return;
  box.hidden = false; box.classList.remove("out", "brand");
  document.documentElement.classList.add("intro-lock");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200); camera.position.set(0, 0, 14);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8aa0c8, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 8); scene.add(key);
  const keys = ["stop", "yield", "priority", "speed50", "roundabout", "crosswalk", "noentry", "danger", "speed30"];
  const signs = keys.map((k, i) => {
    const s = makeSign(k, { size: 0.7, depth: 0.08, renderer });
    const a = (i / keys.length) * Math.PI * 2;
    s.userData = { from: new THREE.Vector3(Math.cos(a) * 16, Math.sin(a) * 10, -10 - Math.random() * 8), ring: new THREE.Vector3(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0), spin: (Math.random() - 0.5) * 8 };
    scene.add(s); return s;
  });
  const L = logo(); L.root.scale.multiplyScalar(0.0001); scene.add(L.root);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,220,120,1)"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  flash.scale.setScalar(10); scene.add(flash);
  function size() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = w < 700 ? 20 : 14; camera.updateProjectionMatrix(); }
  size(); window.addEventListener("resize", size);
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const back = (x) => { x = Math.min(1, Math.max(0, x)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  let t = reduce ? 3.4 : 0, start = 0, done = false;
  function finish() {
    if (done) return; done = true;
    box.classList.add("out");
    setTimeout(() => { box.hidden = true; document.documentElement.classList.remove("intro-lock"); renderer.dispose(); window.removeEventListener("resize", size); if (replay) replay.hidden = false; }, 700);
  }
  skip && (skip.onclick = finish);
  function frame(now) {
    if (done) return;
    if (!start) start = now - t * 1000; t = (now - start) / 1000;
    signs.forEach((s, i) => {
      const u = s.userData, a1 = ease((t - i * 0.06) / 1.4);
      const p = u.from.clone().lerp(u.ring, a1);
      const ringT = Math.max(0, t - 1.5); const rot = ringT * 1.6;
      if (t > 1.5) p.set(Math.cos(Math.atan2(u.ring.y, u.ring.x) + rot) * 3.2, Math.sin(Math.atan2(u.ring.y, u.ring.x) + rot) * 3.2, 0);
      const shrink = 1 - ease((t - 2.3) / 0.6);
      p.multiplyScalar(Math.max(0.0001, shrink));
      s.position.copy(p); s.scale.setScalar(Math.max(0.0001, shrink));
      s.rotation.set(0, (1 - a1) * u.spin + Math.sin(t * 2 + i) * 0.3, 0);
    });
    flash.material.opacity = Math.max(0, 1 - Math.abs(t - 2.75) * 3) * 0.9;
    const ls = back((t - 2.6) / 0.7);
    L.root.scale.setScalar(Math.max(0.0001, 0.085 * ls));
    L.root.rotation.y = (1 - ease((t - 2.6) / 1.0)) * Math.PI * 1.5 + Math.sin(t * 1.2) * 0.12;
    if (t > 3.2) box.classList.add("brand");
    renderer.render(scene, camera);
    if (t > 4.6) finish(); else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
replay && replay.addEventListener("click", () => { replay.hidden = true; window.scrollTo(0, 0); run(); });
run();
