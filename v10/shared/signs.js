// Deutsche Verkehrszeichen als 3D-Objekte (Canvas-Textur auf exakt passender Form)
import * as THREE from "three";

const TAU = Math.PI * 2;
const S = 512, C = 256;

function poly(g, n, start, r) {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = start + (i * TAU) / n;
    const x = C + r * Math.cos(a), y = C - r * Math.sin(a);
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath();
}
function text(g, s, size, y = C, color = "#111") {
  g.fillStyle = color;
  g.font = "800 " + size + "px 'Plus Jakarta Sans', Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(s, C, y);
}
function arrowArc(g, a0, a1, r) {
  g.beginPath(); g.arc(C, C, r, a0, a1); g.stroke();
  const x = C + r * Math.cos(a1), y = C + r * Math.sin(a1);
  const dir = a1 + Math.PI / 2;
  g.beginPath();
  g.moveTo(x + Math.cos(dir) * 34, y + Math.sin(dir) * 34);
  g.lineTo(x + Math.cos(dir + 2.4) * 30, y + Math.sin(dir + 2.4) * 30);
  g.lineTo(x + Math.cos(dir - 2.4) * 30, y + Math.sin(dir - 2.4) * 30);
  g.closePath(); g.fill();
}

export const SIGNS = {
  stop: { n: 8, start: Math.PI / 8, title: "Halt! Vorfahrt gewähren", rule: "An der Haltlinie vollständig anhalten – auch wenn die Kreuzung frei ist.",
    draw(g) { g.fillStyle = "#fff"; poly(g, 8, Math.PI / 8, 252); g.fill(); g.fillStyle = "#D7262E"; poly(g, 8, Math.PI / 8, 226); g.fill(); text(g, "STOP", 132, C + 6, "#fff"); } },
  yield: { n: 3, start: -Math.PI / 2, title: "Vorfahrt gewähren", rule: "Der Querverkehr hat Vorrang. Langsam heranfahren und bei Bedarf halten.",
    draw(g) { g.fillStyle = "#D7262E"; poly(g, 3, -Math.PI / 2, 252); g.fill(); g.fillStyle = "#fff"; poly(g, 3, -Math.PI / 2, 170); g.fill(); } },
  priority: { n: 4, start: Math.PI / 2, title: "Vorfahrtstraße", rule: "Du hast Vorfahrt – bis ein anderes Zeichen etwas anderes regelt.",
    draw(g) { g.fillStyle = "#fff"; poly(g, 4, Math.PI / 2, 252); g.fill(); g.strokeStyle = "#222"; g.lineWidth = 6; poly(g, 4, Math.PI / 2, 214); g.stroke(); g.fillStyle = "#F6C400"; poly(g, 4, Math.PI / 2, 178); g.fill(); } },
  speed50: { n: 64, start: 0, title: "Höchstgeschwindigkeit 50", rule: "Innerorts gilt ohne Schild ohnehin Tempo 50 – Zeichen erinnert daran.",
    draw(g) { g.fillStyle = "#fff"; g.beginPath(); g.arc(C, C, 252, 0, TAU); g.fill(); g.strokeStyle = "#D7262E"; g.lineWidth = 46; g.beginPath(); g.arc(C, C, 222, 0, TAU); g.stroke(); text(g, "50", 210, C + 10); } },
  speed30: { n: 64, start: 0, title: "Höchstgeschwindigkeit 30", rule: "In Wohngebieten und vor Schulen: höchstens 30 km/h.",
    draw(g) { g.fillStyle = "#fff"; g.beginPath(); g.arc(C, C, 252, 0, TAU); g.fill(); g.strokeStyle = "#D7262E"; g.lineWidth = 46; g.beginPath(); g.arc(C, C, 222, 0, TAU); g.stroke(); text(g, "30", 210, C + 10); } },
  noentry: { n: 64, start: 0, title: "Verbot der Einfahrt", rule: "Einbahnstraße – aus dieser Richtung darfst du nicht einfahren.",
    draw(g) { g.fillStyle = "#fff"; g.beginPath(); g.arc(C, C, 252, 0, TAU); g.fill(); g.fillStyle = "#D7262E"; g.beginPath(); g.arc(C, C, 240, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.fillRect(C - 165, C - 38, 330, 76); } },
  danger: { n: 3, start: Math.PI / 2, title: "Gefahrstelle", rule: "Achtung, besondere Gefahr – Tempo anpassen und bremsbereit sein.",
    draw(g) { g.fillStyle = "#D7262E"; poly(g, 3, Math.PI / 2, 252); g.fill(); g.fillStyle = "#fff"; poly(g, 3, Math.PI / 2, 172); g.fill(); text(g, "!", 190, C + 36); } },
  roundabout: { n: 64, start: 0, title: "Kreisverkehr", rule: "Im Kreis hat der Verkehr Vorfahrt. Beim Ausfahren blinken, beim Einfahren nicht.",
    draw(g) { g.fillStyle = "#fff"; g.beginPath(); g.arc(C, C, 252, 0, TAU); g.fill(); g.fillStyle = "#1D5FB8"; g.beginPath(); g.arc(C, C, 238, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.fillStyle = "#fff"; g.lineWidth = 34; for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3 - 2.3; arrowArc(g, a, a + 1.45, 122); } } },
  crosswalk: { n: 4, start: Math.PI / 4, title: "Fußgängerüberweg", rule: "Fußgänger haben Vorrang. Nur mit mäßiger Geschwindigkeit heranfahren.",
    draw(g) { g.fillStyle = "#fff"; poly(g, 4, Math.PI / 4, 252); g.fill(); g.fillStyle = "#1D5FB8"; poly(g, 4, Math.PI / 4, 236); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(C, 80); g.lineTo(C + 150, 400); g.lineTo(C - 150, 400); g.closePath(); g.fill();
      g.fillStyle = "#111"; for (let i = 0; i < 4; i++) g.fillRect(C - 110 + i * 60, 370, 38, 16);
      g.beginPath(); g.arc(C + 8, 190, 22, 0, TAU); g.fill(); g.lineWidth = 16; g.lineCap = "round"; g.strokeStyle = "#111"; g.beginPath(); g.moveTo(C + 2, 220); g.lineTo(C - 8, 290); g.lineTo(C - 40, 350); g.moveTo(C - 8, 290); g.lineTo(C + 30, 350); g.moveTo(C, 240); g.lineTo(C - 40, 275); g.moveTo(C, 240); g.lineTo(C + 40, 270); g.stroke(); } }
};

const texCache = new Map();
export function signTexture(key, renderer) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  SIGNS[key].draw(c.getContext("2d"));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  texCache.set(key, tex);
  return tex;
}

const metal = new THREE.MeshStandardMaterial({ color: 0xa7b1be, metalness: 0.75, roughness: 0.32 });
const backMat = new THREE.MeshStandardMaterial({ color: 0x8994a3, metalness: 0.6, roughness: 0.45 });

// Schild mit Dicke: Vorderseite (Textur), Rückseite (Metall), Rand (Prisma mit gleicher Eckenzahl)
export function makeSign(key, { size = 1, depth = 0.07, renderer, pole = 0 } = {}) {
  const spec = SIGNS[key];
  const g = new THREE.Group();
  const front = new THREE.Mesh(new THREE.CircleGeometry(size, spec.n, spec.start),
    new THREE.MeshStandardMaterial({ map: signTexture(key, renderer), roughness: 0.38, metalness: 0.05 }));
  front.position.z = depth / 2 + 0.002;
  const back = new THREE.Mesh(new THREE.CircleGeometry(size, spec.n, spec.start), backMat);
  back.rotation.y = Math.PI; back.position.z = -depth / 2 - 0.002;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(size, size, depth, spec.n, 1, false, Math.PI / 2 - spec.start).rotateX(-Math.PI / 2), metal);
  g.add(front, back, rim);
  front.castShadow = rim.castShadow = true;
  if (pole) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * size + 0.03, 0.05 * size + 0.03, pole, 12), metal);
    p.position.set(0, -pole / 2, -depth / 2 - 0.06);
    p.castShadow = true;
    g.add(p);
  }
  g.userData.key = key;
  return g;
}
