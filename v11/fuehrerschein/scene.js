// v11 · Führerschein: schwebende Musterkarte mit Hologramm (Iridescence), gläserne Klassen-Chips
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { startScene } from "../shared/boot.js";
import { loadHDR, makeComposer } from "../shared/kit.js";

const host = document.getElementById("heroStageWrap");
const canvas = document.getElementById("v10Scene");

const CW = 8.56, CH = 5.4, CR = 0.38;
function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function faceGeometry() {
  const g = new THREE.ShapeGeometry(roundedShape(CW, CH, CR), 12);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + CW / 2) / CW, (p.getY(i) + CH / 2) / CH);
  return g;
}

function stars(g, cx, cy, r, n = 12, size = 9) {
  g.fillStyle = "#FFD400";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    g.beginPath();
    for (let k = 0; k < 10; k++) { const rr = k % 2 ? size * 0.42 : size, aa = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); }
    g.closePath(); g.fill();
  }
}
function guilloche(g, w, h, color, alpha) {
  g.save(); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = 1.4;
  for (let k = 0; k < 26; k++) {
    g.beginPath();
    for (let x = 0; x <= w; x += 6) { const y = h * 0.5 + Math.sin(x * 0.012 + k * 0.42) * (h * 0.38) * Math.sin(k * 0.21 + x * 0.002); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  g.restore();
}
function frontTexture() {
  const w = 2048, h = Math.round((2048 * CH) / CW), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#f6b9cd"); bg.addColorStop(0.5, "#fbd6bf"); bg.addColorStop(1, "#bfe5cb");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  guilloche(g, w, h, "#c2416b", 0.18); guilloche(g, w, h, "#2f855a", 0.1);
  // EU-Feld
  g.fillStyle = "#1e3a8a"; g.beginPath(); g.roundRect(70, 70, 230, 300, 18); g.fill();
  stars(g, 185, 185, 78, 12, 13);
  g.fillStyle = "#fff"; g.font = "800 92px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("D", 185, 320);
  // Titel
  g.textAlign = "left"; g.fillStyle = "#1f2937";
  g.font = "800 112px 'Plus Jakarta Sans', Arial"; g.fillText("FÜHRERSCHEIN", 350, 140);
  g.font = "600 46px 'Plus Jakarta Sans', Arial"; g.fillStyle = "#4b5563"; g.fillText("Bundesrepublik Deutschland · MUSTER", 354, 230);
  // Foto
  const px = 90, py = 430, pw = 420, ph = 520;
  const pg = g.createLinearGradient(0, py, 0, py + ph); pg.addColorStop(0, "#e5e7eb"); pg.addColorStop(1, "#cbd5e1");
  g.fillStyle = pg; g.beginPath(); g.roundRect(px, py, pw, ph, 22); g.fill();
  g.fillStyle = "#94a3b8"; g.beginPath(); g.arc(px + pw / 2, py + 200, 100, 0, 6.28); g.fill();
  g.beginPath(); g.ellipse(px + pw / 2, py + ph + 20, 190, 210, 0, Math.PI, 0); g.fill();
  // Felder
  const fields = [["1.", "MUSTERMANN"], ["2.", "ERIKA"], ["3.", "01.01.2008  BERLIN"], ["4a.", "10.12.2026   4b. 09.12.2041"], ["4c.", "Fahrschulescope · Prüfstelle"], ["5.", "B197-0000-MUSTER"]];
  fields.forEach(([k, v], i) => {
    const y = 470 + i * 88;
    g.fillStyle = "#6b7280"; g.font = "700 40px 'Plus Jakarta Sans', Arial"; g.fillText(k, 580, y);
    g.fillStyle = "#111827"; g.font = "700 52px 'Plus Jakarta Sans', Arial"; g.fillText(v, 680, y);
  });
  g.fillStyle = "#6b7280"; g.font = "700 40px 'Plus Jakarta Sans', Arial"; g.fillText("9.", 580, 1040);
  g.fillStyle = "#0A4D96"; g.font = "800 64px 'Plus Jakarta Sans', Arial"; g.fillText("AM / B / B197 / BE", 680, 1040);
  // Unterschrift
  g.strokeStyle = "#1e3a8a"; g.lineWidth = 6; g.beginPath(); g.moveTo(110, 1080); g.bezierCurveTo(180, 1010, 240, 1120, 300, 1050); g.bezierCurveTo(350, 1000, 390, 1100, 470, 1040); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function holoMask() {
  const w = 1024, h = Math.round((1024 * CH) / CW), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = "#2a2a2a"; g.fillRect(0, 0, w, h);
  const r = g.createRadialGradient(w * 0.8, h * 0.72, 10, w * 0.8, h * 0.72, 190); r.addColorStop(0, "#fff"); r.addColorStop(0.8, "#ddd"); r.addColorStop(1, "rgba(42,42,42,1)");
  g.fillStyle = r; g.beginPath(); g.arc(w * 0.8, h * 0.72, 190, 0, 6.28); g.fill();
  g.fillStyle = "#bbb"; g.fillRect(0, h * 0.06, w, 26);
  return new THREE.CanvasTexture(c);
}
function backTexture() {
  const w = 2048, h = Math.round((2048 * CH) / CW), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#e8f1fb"); bg.addColorStop(1, "#fbe7ee");
  g.fillStyle = bg; g.fillRect(0, 0, w, h); guilloche(g, w, h, "#1e3a8a", 0.12);
  const rows = ["AM", "A1", "A2", "A", "B", "B197", "BE", "C1", "C", "CE", "D", "L"];
  g.font = "700 46px 'Plus Jakarta Sans', Arial"; g.textBaseline = "middle";
  rows.forEach((r, i) => {
    const y = 110 + i * 92, on = ["AM", "B", "B197", "BE"].includes(r);
    g.fillStyle = on ? "rgba(10,77,150,0.10)" : "rgba(0,0,0,0.03)"; g.fillRect(80, y - 40, w - 160, 80);
    g.fillStyle = on ? "#0A4D96" : "#9ca3af"; g.fillText(r, 120, y);
    g.fillStyle = on ? "#111827" : "#d1d5db"; g.fillText(on ? "10.12.2026" : "—", 520, y); g.fillText(on ? "09.12.2041" : "—", 900, y);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function letterTexture(txt) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#0A4D96"; g.font = "800 " + (txt.length > 2 ? 78 : 120) + "px 'Plus Jakarta Sans', Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(txt, 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

startScene(canvas, host, async ({ renderer, pointer, small }) => {
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const env = await loadHDR("studio_small_09");
  scene.environment = env; scene.environmentIntensity = 0.55;
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc4b5fd, 1.2); rim.position.set(-6, -2, -4); scene.add(rim);

  // Karte
  const card = new THREE.Group(); scene.add(card);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(CW, CH, CR), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 12 }),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.35, clearcoat: 1, iridescence: 0.6, iridescenceIOR: 1.4 }));
  body.position.z = -0.03; card.add(body);
  const front = new THREE.Mesh(faceGeometry(), new THREE.MeshPhysicalMaterial({
    map: frontTexture(), roughness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.12,
    iridescence: 0.85, iridescenceIOR: 1.5, iridescenceThicknessRange: [200, 900], iridescenceMap: holoMask()
  }));
  front.position.z = 0.047; card.add(front);
  const back = new THREE.Mesh(faceGeometry(), new THREE.MeshPhysicalMaterial({ map: backTexture(), roughness: 0.35, clearcoat: 1, iridescence: 0.5, iridescenceIOR: 1.4 }));
  back.rotation.y = Math.PI; back.position.z = -0.047; card.add(back);

  // gläserne Klassen-Chips
  const chips = [];
  const labels = ["B", "B197", "BE", "A2", "AM", "C"];
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, transparent: true, opacity: 0.72, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.7, iridescenceIOR: 1.35, depthWrite: false });
  const chipGeo = new RoundedBoxGeometry(1.5, 1.5, 0.42, 5, 0.32);
  const POS = [[-6.0, 1.0, -1], [6.3, 1.8, -2], [-5.6, -2.6, 0], [6.1, -2.4, -1], [-2.2, -3.8, 0.5], [2.8, -3.9, -1.5]];
  labels.forEach((txt, i) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(chipGeo, glass); g.add(m);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: letterTexture(txt), transparent: true, depthWrite: false }));
    l.position.z = 0.23; g.add(l);
    g.position.set(...POS[i]); g.userData = { base: new THREE.Vector3(...POS[i]), ph: i * 1.3 };
    scene.add(g); chips.push(g);
  });

  // weicher Schatten unter der Karte
  const sh = document.createElement("canvas"); sh.width = sh.height = 128;
  const sg = sh.getContext("2d"), gr = sg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(60,40,120,0.35)"); gr.addColorStop(1, "rgba(60,40,120,0)");
  sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -4.4; scene.add(shadow);

  const post = makeComposer(renderer, scene, camera, {});
  let wide = true;
  function resize(w, h) {
    wide = w >= 1080;
    camera.aspect = w / h; camera.fov = wide ? 30 : 40;
    camera.position.set(0, 0, wide ? 30 : 30);
    if (wide) camera.setViewOffset(w, h, -w * 0.09, -h * 0.19, w, h); else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
    post.setSize(w, h);
  }

  let flip = 0, flipTarget = 0, timer = 0;
  canvas.addEventListener("click", () => { flipTarget = flipTarget ? 0 : Math.PI; timer = 0; });
  host.addEventListener("click", (e) => { if (!e.target.closest("a,button,input,select,textarea,form,aside,.gw-wrap,.v9-feat")) { flipTarget = flipTarget ? 0 : Math.PI; timer = 0; } });
  function update(dt, t) {
    timer += dt;
    if (timer > 7) { flipTarget = flipTarget ? 0 : Math.PI; timer = 0; }
    flip += (flipTarget - flip) * Math.min(1, dt * 3);
    card.rotation.y = flip + pointer.sx * 0.35 + Math.sin(t * 0.6) * 0.08;
    card.rotation.x = -0.12 - pointer.sy * 0.25 + Math.sin(t * 0.5) * 0.05;
    card.position.y = Math.sin(t * 0.8) * 0.25;
    shadow.scale.setScalar(1 - card.position.y * 0.05);
    for (const c of chips) {
      const u = c.userData;
      c.position.set(u.base.x + pointer.sx * 0.6, u.base.y + Math.sin(t * 0.9 + u.ph) * 0.35, u.base.z);
      c.rotation.set(Math.sin(t * 0.5 + u.ph) * 0.3, Math.sin(t * 0.4 + u.ph) * 0.5, 0);
    }
  }
  return { scene, camera, update, resize, render: () => post.render() };
});
