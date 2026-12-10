// v14 – Fahrschulwagen als Halbton-Druck (Schwarz-Weiß-Raster) für die Collage
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { HalftonePass } from "three/addons/postprocessing/HalftonePass.js";
import { ferrariTemplate, makeFerrari, loadHDR } from "../v11/shared/kit.js";

const canvas = document.getElementById("cCar");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setClearColor(0xffffff, 1); // weiß = durch multiply unsichtbar
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 1.4));
const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-4, 6, 5); scene.add(key);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const half = new HalftonePass(1, 1, { shape: 1, radius: 3.2, rotateR: Math.PI / 12, rotateG: Math.PI / 12 * 2, rotateB: Math.PI / 12 * 3, scatter: 0, blending: 1, blendingMode: 1, greyscale: true, disable: false });
composer.addPass(half);

let car = null;
(async () => {
  const [env, tpl] = await Promise.all([loadHDR("studio_small_09"), ferrariTemplate()]);
  scene.environment = env; scene.environmentIntensity = 1.0;
  car = makeFerrari(tpl, { paint: 0xdddddd, school: true, glass: "lite", metal: 0.4 });
  scene.add(car);
  canvas.classList.add("ready");
})();

function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  half.uniforms.width.value = w * renderer.getPixelRatio(); half.uniforms.height.value = h * renderer.getPixelRatio();
  half.uniforms.radius.value = Math.max(2.2, w / 260) * renderer.getPixelRatio() * 0.6;
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(size).observe(canvas); size();
const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let t0 = 0, mx = 0;
window.addEventListener("pointermove", (e) => { mx = (e.clientX / window.innerWidth) * 2 - 1; }, { passive: true });
let visible = true;
new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible || !car) return;
  const t = reduce ? 0 : now / 1000;
  car.rotation.y = -0.65 + Math.sin(t * 0.35) * 0.22 + mx * 0.12;
  camera.position.set(0, 1.9, 8.6); camera.lookAt(0, 0.55, 0);
  composer.render();
}
requestAnimationFrame(frame);
