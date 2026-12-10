// v12 · Von der Theorie in die Praxis: Prüfungsskizze wird beim Scrollen zur echten 3D-Kreuzung
import * as THREE from "three";
import { startScene } from "../../v11/shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, spinWheels, streetLamp } from "../../v11/shared/kit.js";
import { buildIntersection } from "../shared/city.js";
import { storyProgress, smooth } from "../shared/story.js";

const section = document.getElementById("v12Story");
const canvas = document.getElementById("v10Scene");
const sketch = document.getElementById("tSketch");

startScene(canvas, section, async ({ renderer, pointer, small }) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef3f9);
  scene.fog = new THREE.Fog(0xeef3f9, 160, 320);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 600);
  const [env, tpl, lampSrc] = await Promise.all([loadHDR("potsdamer_platz"), ferrariTemplate(), streetLamp()]);
  scene.environment = env; scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd2dceb, 0.6));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.6); sun.position.set(-40, 70, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 200 }); scene.add(sun);
  const city = buildIntersection(scene, { lampSrc, blocks: 6 });
  city.showSignals(false);
  const { H, stopAt } = city;

  // Rechts vor links: B (von rechts) fährt zuerst, dann A
  const A = makeFerrari(tpl, { paint: 0x0a4d96, school: true }), B = makeFerrari(tpl, { paint: 0xc4161c });
  scene.add(A, B);
  const startA = new THREE.Vector3(-H / 2, 0.02, -(stopAt + 2.6)), startB = new THREE.Vector3(-(stopAt + 2.6), 0.02, H / 2);
  A.rotation.y = 0; B.rotation.y = Math.PI / 2;
  // Pfeile wie im Fragebogen
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.9, depthWrite: false });
  function arrow(from, dir, len) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.7, len), arrowMat); shaft.rotation.x = -Math.PI / 2; shaft.position.z = len / 2; g.add(shaft);
    const head = new THREE.Mesh(new THREE.CircleGeometry(1.2, 3), arrowMat); head.rotation.set(-Math.PI / 2, 0, Math.PI / 2); head.position.z = len + 0.4; g.add(head);
    g.position.copy(from).setY(0.12); g.rotation.y = Math.atan2(dir.x, dir.z); scene.add(g); return g;
  }
  arrow(startA.clone().add(new THREE.Vector3(0, 0, 3)), new THREE.Vector3(0, 0, 1), 12);
  arrow(startB.clone().add(new THREE.Vector3(3, 0, 0)), new THREE.Vector3(1, 0, 0), 12);

  const { state } = storyProgress(section);
  let W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 900;
    camera.aspect = w / h;
    if (wide) camera.setViewOffset(w, h, -w * 0.18, 0, w, h); else camera.setViewOffset(w, h, 0, -h * 0.14, w, h);
    camera.updateProjectionMatrix();
  }
  let clock = 0;
  const top = new THREE.Vector3(0, 115, 0.01), side = new THREE.Vector3();
  function update(dt, t) {
    const p = state.p;
    const k = smooth(0.22, 0.7, p);
    // Kamera: von senkrecht oben (Skizze) zur schrägen Straßenansicht
    const a = 0.75 + pointer.sx * 0.08 + k * Math.sin(t * 0.1) * 0.05;
    side.set(Math.sin(a) * 46, 24 + pointer.sy * 2, Math.cos(a) * 46);
    camera.position.lerpVectors(top, side, k);
    camera.fov = THREE.MathUtils.lerp(wide ? 22 : 34, wide ? 36 : 50, k);
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, 0);
    if (sketch) sketch.style.opacity = String(1 - smooth(0.18, 0.42, p));
    arrowMat.opacity = 0.9 * (1 - smooth(0.55, 0.8, p));
    // ab „Praxis“: Autos fahren nach der Regel
    const play = p > 0.55;
    clock = play ? clock + dt : 0;
    const tt = clock % 9;
    const sB = tt < 0.6 ? 0 : Math.min(60, (tt - 0.6) ** 1.6 * 4);
    const sA = tt < 3 ? 0 : Math.min(60, (tt - 3) ** 1.6 * 4);
    const pb = B.position.x; B.position.copy(startB).add(new THREE.Vector3(sB, 0, 0)); spinWheels(B, B.position.x - pb);
    const pa = A.position.z; A.position.copy(startA).add(new THREE.Vector3(0, 0, sA)); spinWheels(A, A.position.z - pa);
  }
  return { scene, camera, update, resize };
});
