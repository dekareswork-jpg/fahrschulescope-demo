// Demo B – Verkehrszeichen im Raum: schwebende 3D-Schilder, Hover zeigt die Regel.
import * as THREE from "three";
import { startScene, glowTexture, toScreen } from "../shared/boot.js";
import { makeSign, SIGNS } from "../shared/signs.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const tip = document.getElementById("v10Tip");
const ruleBox = document.getElementById("v10Rule");

startScene(canvas, host, ({ renderer, pointer, small }) => {
  const scene = new THREE.Scene();
  const bg = document.createElement("canvas"); bg.width = bg.height = 512;
  const bgc = bg.getContext("2d"), rg = bgc.createRadialGradient(330, 170, 10, 300, 230, 420);
  rg.addColorStop(0, "#173062"); rg.addColorStop(0.5, "#0b1630"); rg.addColorStop(1, "#050a15");
  bgc.fillStyle = rg; bgc.fillRect(0, 0, 512, 512);
  const bgTex = new THREE.CanvasTexture(bg); bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;
  scene.fog = new THREE.Fog(0x081226, 24, 70);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  camera.position.set(0, 0, 22);

  scene.add(new THREE.HemisphereLight(0xbcd3ff, 0x0b1222, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(6, 8, 12); scene.add(key);
  const rimL = new THREE.PointLight(0x3b82f6, 60, 40); rimL.position.set(-10, 2, -4); scene.add(rimL);
  const rimR = new THREE.PointLight(0xfacc15, 40, 40); rimR.position.set(10, -4, -2); scene.add(rimR);

  // Sternenstaub / Lichtpunkte
  const N = small ? 500 : 1200;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = (Math.random() - 0.5) * 50; pos[i * 3 + 2] = -10 - Math.random() * 50; }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)),
    new THREE.PointsMaterial({ color: 0x9cc2ff, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(dust);

  // Fahrbahn-Linien in der Tiefe
  const laneMat = new THREE.MeshBasicMaterial({ color: 0x1e3a66, transparent: true, opacity: 0.55 });
  const lanes = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.2), laneMat);
    m.position.set(0, -6.5, -i * 4); m.rotation.x = -Math.PI / 2; lanes.add(m);
  }
  for (const x of [-5.5, 5.5]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 110), laneMat);
    m.position.set(x, -6.5, -50); m.rotation.x = -Math.PI / 2; lanes.add(m);
  }
  scene.add(lanes);

  const glow = glowTexture("rgba(120,170,255,0.9)");
  const keys = ["stop", "yield", "priority", "speed50", "roundabout", "crosswalk", "noentry", "danger", "speed30"];
  // Positionen: Desktop rund um die Bildmitte, mobil oben neben der Überschrift
  const LAYOUT_WIDE = [[1.05, 1.9, 0, 0.95], [1.0, -2.8, -1, 0.8], [4.2, 5.0, -4, 0.8], [1.2, -3.6, 1, 0.9], [10.6, 3.2, -3, 0.9], [11.2, -2.0, -2, 0.9], [6.5, -6.2, -6, 0.8], [-8.5, 5.4, -14, 0.9], [14, 6, -14, 0.9]];
  const LAYOUT_SMALL = [[0.6, 9.8, 0, 1.0], [-4.4, 11.6, -2, 0.75], [4.6, 12.0, -2, 0.75], [-4.0, 8.0, -1, 0.7], [4.4, 7.6, -1, 0.7], [-1.8, 13.2, -5, 0.65], [6.6, 14.4, -9, 0.8], [-7.2, 14.6, -9, 0.8], [0.4, 6.2, -6, 0.6]];
  const items = keys.map((k, i) => {
    const g = new THREE.Group();
    const sign = makeSign(k, { size: 1.0, depth: 0.08, renderer });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.25 }));
    halo.scale.setScalar(3.6); halo.position.z = -0.4;
    g.add(halo, sign);
    scene.add(g);
    return { k, g, sign, halo, phase: i * 1.7, spin: (i % 2 ? -1 : 1) * (0.25 + (i % 3) * 0.08), hover: 0, base: new THREE.Vector3(), s: 1 };
  });

  let W2 = 1, H2 = 1, isSmall = small;
  function resize(w, h) {
    W2 = w; H2 = h; isSmall = w < 1080;
    camera.aspect = w / h;
    camera.position.z = isSmall ? 34 : 22;
    camera.updateProjectionMatrix();
    const L = isSmall ? LAYOUT_SMALL : LAYOUT_WIDE;
    // Desktop: Mittelpunkt leicht rechts der Bildmitte (zwischen Text und Suchkarte)
    const ox = 0;
    items.forEach((it, i) => { const p = L[i]; it.base.set(p[0] + ox, p[1], p[2]); it.s = p[3]; });
  }

  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let hovered = null, featured = 0, featuredT = 0;
  function showRule(it) {
    const s = SIGNS[it.k];
    ruleBox.querySelector("b").textContent = s.title;
    ruleBox.querySelector("span").textContent = s.rule;
  }
  showRule(items[0]);

  host.addEventListener("click", (e) => {
    if (hovered && !e.target.closest("a,button,input,select,textarea,form,aside")) showRule(hovered);
  });

  function update(dt, t) {
    camera.position.x = pointer.sx * 1.2;
    camera.position.y = pointer.sy * 0.8;
    camera.lookAt(0, isSmall ? 4 : 0.4, 0);
    dust.rotation.y = t * 0.01;
    lanes.position.z = (t * 6) % 4;

    mouse.set(pointer.x, pointer.y);
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(items.map((i) => i.sign), true);
    let h = null;
    if (hits.length) { let o = hits[0].object; while (o && !o.userData.key) o = o.parent; h = items.find((i) => i.sign === o) || null; }
    const overUi = document.elementFromPoint && pointer.px >= 0 ? document.elementFromPoint(host.getBoundingClientRect().left + pointer.px, host.getBoundingClientRect().top + pointer.py) : null;
    if (overUi && overUi.closest(".v9-copy .gw-wrap, aside, .v9-features, .v10-rule")) h = null;
    hovered = h;
    host.style.cursor = h ? "pointer" : "";

    featuredT += dt;
    if (featuredT > 4.5) { featuredT = 0; featured = (featured + 1) % items.length; if (!hovered) showRule(items[featured]); }

    for (const it of items) {
      const target = it === hovered ? 1 : 0;
      it.hover += (target - it.hover) * Math.min(1, dt * 8);
      const bob = Math.sin(t * 0.9 + it.phase) * 0.35;
      it.g.position.set(it.base.x, it.base.y + bob, it.base.z + it.hover * 1.5);
      it.g.scale.setScalar(it.s * (1 + it.hover * 0.12));
      it.sign.rotation.y = Math.sin(t * it.spin + it.phase) * 0.55 * (1 - it.hover) + it.hover * 0;
      it.sign.rotation.x = Math.sin(t * 0.6 + it.phase) * 0.12;
      it.halo.material.opacity = 0.12 + it.hover * 0.35 + (items[featured] === it ? 0.2 : 0);
    }

    if (hovered && !isSmall) {
      const p = toScreen(hovered.g.position.clone().add(new THREE.Vector3(0, -2.2 * hovered.s, 0)), camera, W2, H2);
      tip.textContent = SIGNS[hovered.k].title;
      tip.style.transform = "translate(" + p.x.toFixed(0) + "px," + p.y.toFixed(0) + "px)";
      tip.style.opacity = 1;
    } else tip.style.opacity = 0;
  }

  return { scene, camera, update, resize };
});
