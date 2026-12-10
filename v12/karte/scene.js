// v12 · Deutschlandkarte in 3D: Bundesländer als Glasflächen, Fahrschulen als Lichtpunkte
import * as THREE from "three";
import { startScene, toScreen } from "../../v11/shared/boot.js";
import { loadHDR, makeComposer } from "../../v11/shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");
const tip = document.getElementById("mTip");
const totalEl = document.getElementById("mTotal");

const K = 4, LON0 = 10.45, LAT0 = 51.15, COS = Math.cos((LAT0 * Math.PI) / 180);
const proj = (lon, lat) => new THREE.Vector2((lon - LON0) * COS * K, (lat - LAT0) * K);
function inRing(pt, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  const base = "/fahrschulescope-demo/v12/karte/";
  const [env, states, schools] = await Promise.all([loadHDR("dikhololo_night"), fetch(base + "states.json").then((r) => r.json()), fetch(base + "schools.json").then((r) => r.json())]);
  scene.environment = env; scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x0b1020, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-10, 30, 20); scene.add(key);

  // Bundesländer zählen (Punkt-in-Polygon)
  const counts = {};
  for (const s of schools) {
    let bl = s[2];
    if (!bl) for (const st of states) { if (st.polys.some((p) => inRing([s[1], s[0]], p[0]))) { bl = st.id; break; } }
    s[2] = bl; counts[bl] = (counts[bl] || 0) + 1;
  }
  if (totalEl) totalEl.textContent = schools.length.toLocaleString("de-DE");

  const map = new THREE.Group(); scene.add(map);
  const meshes = [];
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0.55 });
  for (const st of states) {
    const shapes = st.polys.map((poly) => {
      const shape = new THREE.Shape(poly[0].map(([lon, lat]) => proj(lon, lat)));
      for (const hole of poly.slice(1)) shape.holes.push(new THREE.Path(hole.map(([lon, lat]) => proj(lon, lat))));
      return shape;
    });
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    const c = new THREE.Vector3(); geo.boundingBox.getCenter(c);
    geo.translate(-c.x, 0, -c.z);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x15233f, roughness: 0.35, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.2, emissive: 0x0a4d96, emissiveIntensity: 0.0 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(c.x, 0, c.z); m.scale.setScalar(0.992);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeMat); m.add(edges);
    m.userData = { id: st.id, name: st.name, count: counts[st.id] || 0, lift: 0, center: c.clone() };
    map.add(m); meshes.push(m);
  }

  // Fahrschulen als Lichtpunkte
  const N = schools.length;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const warm = new THREE.Color(0xffd27a), cool = new THREE.Color(0x9fd0ff);
  schools.forEach((s, i) => {
    const p = proj(s[1], s[0]);
    pos[i * 3] = p.x; pos[i * 3 + 1] = 0.48; pos[i * 3 + 2] = -p.y;
    const c = Math.random() < 0.8 ? warm : cool; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  });
  const dotTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ size: small ? 0.32 : 0.26, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  map.add(points);
  const pBase = pos.slice();
  const pIdx = schools.map((s) => meshes.findIndex((x) => x.userData.id === s[2]));

  // Sterne / Raster
  const grid = new THREE.GridHelper(120, 60, 0x1e3a66, 0x12223f); grid.position.y = -0.05; grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);

  const post = makeComposer(renderer, scene, camera, { bloom: { strength: small ? 0.8 : 1.0, radius: 0.5, threshold: 0.25 } });
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let hover = null, W2 = 1, H2 = 1, wide = true;
  function resize(w, h) {
    W2 = w; H2 = h; wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 28 : 38;
    if (wide) camera.setViewOffset(w, h, -w * 0.08, -h * 0.12, w, h); else camera.setViewOffset(w, h, 0, h * 0.18, w, h);
    camera.updateProjectionMatrix(); post.setSize(w, h);
  }
  host.addEventListener("click", (e) => {
    if (hover && !e.target.closest("a,button,input,select,textarea,form,aside,.gw-wrap,.v9-feat")) location.href = "/suche.html?bl=" + hover.userData.id;
  });
  function update(dt, t) {
    const a = -0.12 + Math.sin(t * 0.08) * 0.12 + pointer.sx * 0.15;
    const r = wide ? 62 : 72;
    camera.position.set(Math.sin(a) * r, (wide ? 48 : 64) + pointer.sy * 4, Math.cos(a) * r);
    camera.lookAt(0, 0, 1);
    mouse.set(pointer.x, pointer.y); ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(meshes, false);
    const r0 = host.getBoundingClientRect();
    const over = pointer.px >= 0 ? document.elementFromPoint(r0.left + pointer.px, r0.top + pointer.py) : null;
    hover = hits.length && !(over && over.closest(".hero-search-bezel, .gw-wrap, .v9-copy h1, .hero-sub, .hero-metric-strip, .v9-features")) ? hits[0].object : null;
    host.style.cursor = hover ? "pointer" : "";
    for (const m of meshes) {
      const u = m.userData, target = m === hover ? 1 : 0;
      u.lift += (target - u.lift) * Math.min(1, dt * 8);
      m.position.y = u.lift * 0.8;
      m.material.emissiveIntensity = 0.05 + u.lift * 0.6;
    }
    // Punkte heben sich mit ihrem Bundesland
    const p = points.geometry.attributes.position.array;
    for (let i = 0; i < N; i++) { const k = pIdx[i]; p[i * 3 + 1] = pBase[i * 3 + 1] + (k >= 0 ? meshes[k].position.y : 0); }
    points.geometry.attributes.position.needsUpdate = true;
    if (hover && wide) {
      const u = hover.userData, s = toScreen(u.center.clone().setY(1.6), camera, W2, H2);
      tip.innerHTML = "<b>" + u.name + "</b><span>" + u.count.toLocaleString("de-DE") + " Fahrschulen in der Vorschau</span><em>Klicken: Fahrschulen anzeigen →</em>";
      tip.style.transform = "translate(" + s.x.toFixed(0) + "px," + s.y.toFixed(0) + "px)"; tip.style.opacity = 1;
    } else tip.style.opacity = 0;
  }
  return { scene, camera, update, resize, render: () => post.render() };
});
