// v11 · Showroom: realistischer Fahrschulwagen auf Drehteller, Studiolicht, Lackfarben wählbar
import * as THREE from "three";
import { startScene, glowTexture } from "../shared/boot.js";
import { loadHDR, ferrariTemplate, makeFerrari, makeComposer } from "../shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const swatches = document.getElementById("v11Swatches");

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05080f);
  scene.fog = new THREE.Fog(0x05080f, 14, 34);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  const [env, tpl] = await Promise.all([loadHDR("studio_small_09"), ferrariTemplate()]);
  scene.environment = env;
  scene.environmentIntensity = 0.7;

  // Boden: dunkel glänzend, mit weichem Lichtkegel
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshPhysicalMaterial({ color: 0x06090f, roughness: 0.32, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(6.5, 64), new THREE.MeshBasicMaterial({ map: glowTexture("rgba(60,100,190,0.22)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.005; scene.add(pool);

  // Drehteller
  const turntable = new THREE.Group(); scene.add(turntable);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.5, 0.12, 96), new THREE.MeshPhysicalMaterial({ color: 0x151a24, metalness: 0.6, roughness: 0.28, clearcoat: 1 }));
  disc.position.y = 0.06; disc.receiveShadow = true; turntable.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.025, 8, 160), new THREE.MeshBasicMaterial({ color: 0x5aa2ff }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; turntable.add(ring);

  const car = makeFerrari(tpl, { paint: 0xf5f7fa, school: true, glass: small ? "lite" : "real", metal: 0.6 });
  car.position.y = 0.12; turntable.add(car);

  // Licht: Ringleuchte oben + Akzentstreifen
  const key = new THREE.SpotLight(0xffffff, 110, 30, 0.5, 0.8, 1.6);
  key.position.set(0, 9, 2); key.target.position.set(0, 0, 0); key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); key.shadow.bias = -0.0002;
  scene.add(key, key.target);
  const back = new THREE.Mesh(new THREE.BoxGeometry(14, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  back.position.set(0, 0.03, -6); scene.add(back);

  // Schwebende Partikel im Lichtkegel
  const N = small ? 250 : 600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = Math.random() * 5; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = Math.sin(a) * r; }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: 0xbcd4ff, size: 0.025, transparent: true, opacity: 0.6, depthWrite: false }));
  scene.add(dust);

  const post = makeComposer(renderer, scene, camera, small ? {} : { bloom: { strength: 0.32, radius: 0.5, threshold: 0.96 } });

  // Lackfarben
  const target = new THREE.Color(0xf5f7fa);
  if (swatches) {
    swatches.querySelectorAll("[data-paint]").forEach((b) => {
      b.style.background = b.dataset.paint;
      b.addEventListener("click", () => {
        target.set(b.dataset.paint);
        swatches.querySelectorAll("[data-paint]").forEach((x) => x.classList.toggle("on", x === b));
      });
    });
    swatches.classList.add("ready");
  }

  let wide = true;
  function resize(w, h) {
    wide = w >= 1080;
    camera.aspect = w / h;
    camera.fov = wide ? 30 : 42;
    if (wide) camera.setViewOffset(w, h, -w * 0.07, -h * 0.27, w, h); else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
    post.setSize(w, h);
  }

  function update(dt, t) {
    turntable.rotation.y += dt * 0.22;
    car.userData.body.color.lerp(target, Math.min(1, dt * 4));
    const a = 0.6 + pointer.sx * 0.25, r = wide ? 13 : 13;
    camera.position.set(Math.sin(a) * r, 2.3 + pointer.sy * 0.8, Math.cos(a) * r);
    camera.lookAt(0, 0.7, 0);
    dust.rotation.y = t * 0.03;
    ring.material.color.setHSL(0.6, 1, 0.55 + Math.sin(t * 1.4) * 0.12);
  }

  return { scene, camera, update, resize, render: () => post.render() };
});
