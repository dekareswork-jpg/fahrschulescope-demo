// v12 – Scroll-Story: Fortschritt einer klebenden 3D-Bühne über mehrere Schritte
export function storyProgress(section) {
  const steps = [...section.querySelectorAll(".v12-step")];
  const n = steps.length;
  const dots = section.querySelector(".s-dots");
  if (dots) dots.innerHTML = steps.map((_, i) => "<i data-i='" + i + "'></i>").join("");
  const state = { p: 0, f: 0, i: 0, n };
  function read() {
    const r = section.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    state.p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    state.f = state.p * (n - 1);
    const i = Math.round(state.f);
    if (i !== state.i || !steps[i].classList.contains("on")) {
      state.i = i;
      steps.forEach((s, k) => s.classList.toggle("on", k === i));
      if (dots) dots.querySelectorAll("i").forEach((d, k) => d.classList.toggle("on", k === i));
      section.dispatchEvent(new CustomEvent("step", { detail: i }));
    }
    return state;
  }
  window.addEventListener("scroll", read, { passive: true });
  read();
  return { state, read };
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
