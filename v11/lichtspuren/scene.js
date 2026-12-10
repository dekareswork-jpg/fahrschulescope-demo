// v11 · Lichtspuren: Nachtautobahn als Langzeitbelichtung – Lichtbänder, Skyline, Bloom
import * as THREE from "three";
import { startScene, glowTexture } from "../shared/boot.js";
import { loadHDR, streetLamp, prepClone, makeComposer } from "../shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");

const trailVS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
const trailFS = [
  "uniform float uTime; uniform float uSpeed; uniform float uRep; uniform float uSeed; uniform vec3 uColA; uniform vec3 uColB;",
  "varying vec2 vUv;",
  "void main(){",
  "  float s = fract(vUv.x * uRep - uTime * uSpeed + uSeed);",
  "  float head = smoothstep(0.0, 0.015, s);",
  "  float tail = 1.0 - smoothstep(0.02, 0.55, s);",
  "  float a = head * tail;",
  "  float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;",
  "  vec3 col = mix(uColB, uColA, pow(tail, 3.0));",
  "  gl_FragColor = vec4(col * a * (0.6 + edge), a);",
  "}"
].join("\n");

function windows(w, h, seed) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#05070d"; g.fillRect(0, 0, 64, 128);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) {
    if (r() < 0.38) { const warm = r() < 0.7; g.fillStyle = warm ? "rgba(255,196,120," + (0.5 + r() * 0.5) + ")" : "rgba(150,190,255," + (0.4 + r() * 0.5) + ")"; g.fillRect(x, y, 5, 4); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w, h);
  return t;
}

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const sky = document.createElement("canvas"); sky.width = 4; sky.height = 256;
  const sg = sky.getContext("2d"), gr = sg.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#02040b"); gr.addColorStop(0.6, "#0b1330"); gr.addColorStop(0.85, "#2a1f4a"); gr.addColorStop(1, "#4a2a52");
  sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.fog = new THREE.FogExp2(0x120f2a, 0.0065);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 900);

  const [env, lampSrc] = await Promise.all([loadHDR("dikhololo_night"), streetLamp()]);
  scene.environment = env; scene.environmentIntensity = 0.35;
  scene.add(new THREE.HemisphereLight(0x4057a8, 0x0a0a14, 0.5));

  // Streckenverlauf: weite S-Kurve
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-260, 0, -260), new THREE.Vector3(-120, 0, -150), new THREE.Vector3(-30, 0, -60),
    new THREE.Vector3(10, 0, 10), new THREE.Vector3(70, 0, 70), new THREE.Vector3(220, 0, 120), new THREE.Vector3(380, 0, 140)
  ], false, "centripetal");
  const SEG = 700, frames = [];
  for (let i = 0; i <= SEG; i++) { const u = i / SEG, p = curve.getPointAt(u), tg = curve.getTangentAt(u); frames.push({ p, tg, right: new THREE.Vector3(-tg.z, 0, tg.x).normalize() }); }
  function ribbon(o0, o1, y, mat) {
    const pos = [], idx = [];
    for (let i = 0; i <= SEG; i++) { const f = frames[i]; pos.push(f.p.x + f.right.x * o0, y, f.p.z + f.right.z * o0, f.p.x + f.right.x * o1, y, f.p.z + f.right.z * o1); }
    for (let i = 0; i < SEG; i++) { const v = i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); scene.add(m); return m;
  }
  const RW = 9;
  ribbon(-RW, RW, 0.02, new THREE.MeshStandardMaterial({ color: 0x0c0f18, roughness: 0.28, metalness: 0.1, side: THREE.DoubleSide }));
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x6b7aa8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 });
  for (const o of [-RW + 0.4, -0.25, 0.25, RW - 0.4]) ribbon(o - 0.08, o + 0.08, 0.04, lineMat);

  // Lichtbänder
  const trails = [];
  const lanes = [
    { off: -6.6, colA: [1.0, 0.95, 0.85], colB: [0.7, 0.8, 1.0], dir: -1 }, { off: -3.2, colA: [1.0, 0.92, 0.78], colB: [0.6, 0.75, 1.0], dir: -1 },
    { off: 3.2, colA: [1.0, 0.2, 0.15], colB: [1.0, 0.45, 0.1], dir: 1 }, { off: 6.6, colA: [1.0, 0.12, 0.1], colB: [0.9, 0.3, 0.2], dir: 1 }
  ];
  for (const L of lanes) for (let k = 0; k < (small ? 2 : 3); k++) for (const side of [-0.55, 0.55]) {
    const pts = frames.filter((_, i) => i % 4 === 0).map((f) => f.p.clone().addScaledVector(f.right, L.off + side + (k - 1) * 0.25).setY(0.55 + k * 0.05));
    const path = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(path, 600, 0.07, 6, false);
    const mat = new THREE.ShaderMaterial({
      vertexShader: trailVS, fragmentShader: trailFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSpeed: { value: L.dir * (0.05 + k * 0.012) }, uRep: { value: 5 + k * 2 }, uSeed: { value: Math.random() }, uColA: { value: new THREE.Vector3(...L.colA) }, uColB: { value: new THREE.Vector3(...L.colB) } }
    });
    const m = new THREE.Mesh(geo, mat); scene.add(m); trails.push(mat);
  }

  // Laternen (Poly Haven) + Lichtkegel
  const bulb = glowTexture("rgba(255,210,150,1)");
  for (let i = 10; i < SEG; i += 22) {
    const f = frames[i];
    for (const side of [-1, 1]) {
      if ((i / 22 + (side > 0 ? 1 : 0)) % 2 < 1) continue;
      const l = prepClone(lampSrc, { cast: false }); l.scale.setScalar(2.4);
      l.position.copy(f.p).addScaledVector(f.right, side * (RW + 1.2));
      l.rotation.y = Math.atan2(f.right.x * -side, f.right.z * -side) - Math.PI / 2;
      scene.add(l);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bulb, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9 }));
      s.position.copy(l.position).setY(8.9).addScaledVector(f.right, -side * 0.9); s.scale.setScalar(4); scene.add(s);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshBasicMaterial({ map: bulb, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.copy(s.position).setY(0.05); scene.add(pool);
    }
  }

  // Skyline (instanziert) mit Fensterlicht
  const N = small ? 110 : 220, box = new THREE.BoxGeometry(1, 1, 1);
  const mats = [1, 2, 3, 4].map((k) => { const t = windows(3, 6, 7 + k * 13); return new THREE.MeshStandardMaterial({ color: 0x0a0d16, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9 }); });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const groups = mats.map((mat) => { const im = new THREE.InstancedMesh(box, mat, N); im.count = 0; scene.add(im); return im; });
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const focus0 = curve.getPointAt(0.42);
  const camNominal = new THREE.Vector3(focus0.x + Math.sin(-0.35) * 80, 0, focus0.z + Math.cos(-0.35) * 80);
  for (let i = 0, tries = 0; i < N * 4 && tries < N * 40; tries++) {
    const f = frames[Math.floor(rnd() * SEG)], side = rnd() < 0.5 ? -1 : 1, dist = 34 + rnd() * 200;
    const p = f.p.clone().addScaledVector(f.right, side * dist);
    if (p.distanceTo(camNominal) < 120) continue;
    i++;
    const w = 10 + rnd() * 18, h = 15 + rnd() * rnd() * 110;
    m4.compose(new THREE.Vector3(p.x, h / 2, p.z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 3), new THREE.Vector3(w, h, w));
    const gIdx = i % 4, im = groups[gIdx];
    if (im.count < N) { im.setMatrixAt(im.count, m4); im.count++; }
  }
  groups.forEach((g) => (g.instanceMatrix.needsUpdate = true));

  // Sterne
  const SN = 900, sp = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { const a = Math.random() * Math.PI * 2, e = 0.15 + Math.random() * 0.8; sp[i * 3] = Math.cos(a) * 600 * Math.cos(e); sp[i * 3 + 1] = 600 * Math.sin(e); sp[i * 3 + 2] = Math.sin(a) * 600 * Math.cos(e); }
  scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: 0xc9d6ff, size: 1.2, sizeAttenuation: false, fog: false })));

  const post = makeComposer(renderer, scene, camera, { bloom: { strength: small ? 0.85 : 1.05, radius: 0.5, threshold: 0.32 } });

  let wide = true;
  function resize(w, h) {
    wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 38 : 50;
    if (wide) camera.setViewOffset(w, h, -w * 0.05, -h * 0.18, w, h); else camera.setViewOffset(w, h, 0, h * 0.22, w, h);
    camera.updateProjectionMatrix();
    post.setSize(w, h);
  }

  const focus = focus0;
  function update(dt, t) {
    for (const m of trails) m.uniforms.uTime.value = t;
    const a = -0.35 + Math.sin(t * 0.05) * 0.12 + pointer.sx * 0.12;
    const r = wide ? 80 : 95;
    camera.position.set(focus.x + Math.sin(a) * r, 34 + pointer.sy * 5, focus.z + Math.cos(a) * r);
    camera.lookAt(focus.x, 2, focus.z);
  }

  return { scene, camera, update, resize, render: () => post.render() };
});
