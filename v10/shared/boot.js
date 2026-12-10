// Gemeinsamer Three.js-Rahmen für die v10-Demos: Renderer, Größe, Pause außerhalb des Sichtbereichs.
import * as THREE from "three";

export function startScene(canvas, host, setup) {
  const small = () => host.clientWidth < 720;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1 };
  const ctx = setup({ renderer, pointer, small: small() });
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    ctx.resize(w, h);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  window.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointer.px = e.clientX - r.left;
    pointer.py = e.clientY - r.top;
  }, { passive: true });

  let visible = true, running = false, last = 0, t = 0;
  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    ctx.update(dt, t);
    renderer.render(ctx.scene, ctx.camera);
    requestAnimationFrame(frame);
  }
  function play() {
    if (running) return;
    running = true; last = 0;
    requestAnimationFrame(frame);
  }
  if (reduce) {
    for (let i = 0; i < 90; i++) ctx.update(1 / 30, i / 30);
    renderer.render(ctx.scene, ctx.camera);
    return;
  }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) play(); }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) play(); });
  play();
}

// Weicher Leuchtpunkt als Sprite-Textur (für Ampeln, Laternen, Glanz hinter Schildern)
export function glowTexture(color = "#ffffff") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, color);
  grd.addColorStop(0.25, color);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.globalAlpha = 1;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Projiziert einen 3D-Punkt auf Pixel-Koordinaten im Host-Element
export function toScreen(v, camera, w, h) {
  const p = v.clone().project(camera);
  return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, behind: p.z > 1 };
}
