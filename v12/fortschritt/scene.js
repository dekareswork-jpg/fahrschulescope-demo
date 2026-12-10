// v12 · Fortschritts-Straße: kleine 3D-Straße am Rand, der Fahrschulwagen fährt beim Scrollen mit
import * as THREE from "three";
import { ferrariTemplate, makeFerrari, spinWheels, loadHDR } from "../../v11/shared/kit.js";

const wrap = document.getElementById("pRoad"), canvas = document.getElementById("v10Scene"), marks = document.getElementById("pMarks");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
camera.position.set(0, 40, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-6, 20, 4); scene.add(sun);

// Straßentextur (Asphalt, Mittellinie gestrichelt, Randlinien)
const c = document.createElement("canvas"); c.width = 128; c.height = 256;
const g = c.getContext("2d"); g.fillStyle = "#4a5263"; g.fillRect(0, 0, 128, 256);
const img = g.getImageData(0, 0, 128, 256); for (let i = 0; i < img.data.length; i += 4) { const n = Math.random() * 14; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; } g.putImageData(img, 0, 0);
g.fillStyle = "#f8fafc"; g.fillRect(60, 0, 8, 120); g.fillRect(6, 0, 5, 256); g.fillRect(117, 0, 5, 256);
const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
const road = new THREE.Mesh(new THREE.PlaneGeometry(6, 200), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
road.rotation.x = -Math.PI / 2; scene.add(road);
const verge = new THREE.Mesh(new THREE.PlaneGeometry(40, 200), new THREE.MeshStandardMaterial({ color: 0xdfe8d6, roughness: 1 }));
verge.rotation.x = -Math.PI / 2; verge.position.y = -0.01; scene.add(verge);

let car = null, horiz = false, W = 1, H = 1, view = { w: 7, h: 30 };
(async () => {
  const [env, tpl] = await Promise.all([loadHDR("potsdamer_platz"), ferrariTemplate()]);
  scene.environment = env; scene.environmentIntensity = 0.6;
  car = makeFerrari(tpl, { paint: 0xf5f7fa, school: true }); car.scale.setScalar(0.62); scene.add(car);
  wrap.classList.add("ready");
})();

// Abschnittsmarken aus den Überschriften der Seite
const sections = [...document.querySelectorAll("main > section, main > .stage-wrap")];
const labels = sections.map((s) => (s.querySelector(".sec-kicker, h2, h1") || {}).textContent || "").map((t) => t.trim().slice(0, 40));
marks.innerHTML = sections.map((s, i) => "<button type='button' data-i='" + i + "' title='" + labels[i].replace(/'/g, "") + "'><span>" + labels[i] + "</span></button>").join("");
marks.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) sections[+b.dataset.i].scrollIntoView({ behavior: "smooth" }); });

function layout() {
  horiz = window.innerWidth < 900;
  W = wrap.clientWidth; H = wrap.clientHeight;
  renderer.setSize(W, H, false);
  if (horiz) { view = { w: (W / H) * 6, h: 6 }; road.rotation.z = Math.PI / 2; verge.rotation.z = Math.PI / 2; }
  else { view = { w: 7, h: (H / W) * 7 }; road.rotation.z = 0; verge.rotation.z = 0; }
  Object.assign(camera, { left: -view.w / 2, right: view.w / 2, top: view.h / 2, bottom: -view.h / 2 }); camera.updateProjectionMatrix();
}
new ResizeObserver(layout).observe(wrap); layout();

let lastY = window.scrollY, speed = 0, shown = 0;
function frame() {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const y = window.scrollY, p = Math.min(1, Math.max(0, y / max));
  const dy = y - lastY; lastY = y;
  speed += (dy - speed) * 0.2;
  shown += (p - shown) * 0.12;
  const span = (horiz ? view.w : view.h) - 3;
  if (horiz) tex.offset.y = -y / 140; else tex.offset.y = y / 140;
  if (car) {
    const pos = -span / 2 + shown * span;
    if (horiz) { car.position.set(pos, 0.02, 0.8); car.rotation.y = Math.PI / 2; }
    else { car.position.set(-0.8, 0.02, pos); car.rotation.y = 0; }
    spinWheels(car, speed * 0.02);
  }
  // Marken positionieren und aktiven Abschnitt hervorheben
  const btns = marks.children;
  sections.forEach((s, i) => {
    const sp = Math.min(1, Math.max(0, (s.offsetTop - 80) / max));
    const px = 1.5 / (horiz ? view.w : view.h) + sp * (span / (horiz ? view.w : view.h));
    btns[i].style[horiz ? "left" : "top"] = (px * 100).toFixed(2) + "%";
    btns[i].style[horiz ? "top" : "left"] = "";
    btns[i].classList.toggle("on", shown >= sp - 0.002);
  });
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
