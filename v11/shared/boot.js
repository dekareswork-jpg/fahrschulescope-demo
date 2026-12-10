// v11 – Three.js-Rahmen: Renderer, Größe, Pause, optionales Post-Processing, Ladeanzeige
import * as THREE from "three";

export async function startScene(canvas, host, setup) {
  const small = canvas.clientWidth < 720;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1 };
  window.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointer.px = e.clientX - r.left; pointer.py = e.clientY - r.top;
  }, { passive: true });

  const loader = document.getElementById("v11Loader");
  let ctx;
  try {
    ctx = await setup({ renderer, pointer, small });
  } catch (e) {
    console.warn("3D-Szene konnte nicht geladen werden", e);
    if (loader) loader.textContent = "3D nicht verfügbar";
    return;
  }
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    ctx.resize(w, h);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  const draw = () => (ctx.render ? ctx.render() : renderer.render(ctx.scene, ctx.camera));

  let visible = true, running = false, last = 0, t = 0;
  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    ctx.update(dt, t);
    draw();
    requestAnimationFrame(frame);
  }
  function play() { if (running) return; running = true; last = 0; requestAnimationFrame(frame); }

  if (loader) loader.classList.add("done");
  canvas.classList.add("ready");
  if (reduce) { for (let i = 0; i < 90; i++) ctx.update(1 / 30, i / 30); draw(); return; }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) play(); }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) play(); });
  play();
}

export function glowTexture(color = "#ffffff") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, color); grd.addColorStop(0.22, color); grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function toScreen(v, camera, w, h) {
  const p = v.clone().project(camera);
  return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, behind: p.z > 1 };
}

// HTML-Beschriftungen, die einem 3D-Punkt folgen und über der Oberfläche ausgeblendet werden
export function makeLabels(host, items) {
  const layer = document.getElementById("v11Labels");
  if (!layer) return { update() {} };
  const ui = [...document.querySelectorAll(".hero-metric-strip, .v10-kicker, h1.hero-headline-clean, .hero-sub, .gw-wrap, .hero-search-bezel, .v9-features, .v11-swatches")];
  const sub = document.querySelector(".hero-sub");
  if (sub) sub.style.width = "fit-content";
  const list = items.map((it) => {
    const el = document.createElement("span");
    el.className = "v10-label";
    el.textContent = it.text;
    layer.appendChild(el);
    return { ...it, el };
  });
  return {
    update(camera, w, h, enabled) {
      layer.hidden = !enabled;
      if (!enabled) return;
      const rects = ui.map((e) => e.getBoundingClientRect());
      for (const l of list) {
        const p = typeof l.pos === "function" ? l.pos() : l.pos;
        const s = toScreen(p, camera, w, h);
        l.el.style.transform = "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px)";
        const r = l.el.getBoundingClientRect();
        const blocked = rects.some((u) => r.left < u.right + 8 && r.right > u.left - 8 && r.top < u.bottom + 8 && r.bottom > u.top - 8);
        l.el.style.opacity = s.behind || s.x < 0 || s.x > w || s.y < 0 || s.y > h || blocked ? 0 : 1;
      }
    }
  };
}
