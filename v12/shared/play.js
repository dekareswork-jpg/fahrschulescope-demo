// v12 – Spielmodus: Bühne wird Vollbild, Inhalt ausgeblendet
export function setupPlay({ cta = "v12Cta", exit = "v12Exit", onEnter = () => {}, onExit = () => {} } = {}) {
  const btn = document.getElementById(cta), ex = document.getElementById(exit);
  const state = { on: false };
  function enter() { state.on = true; document.body.classList.add("v12-play"); window.scrollTo({ top: 0 }); onEnter(); }
  function leave() { state.on = false; document.body.classList.remove("v12-play"); onExit(); }
  btn && btn.addEventListener("click", enter);
  ex && ex.addEventListener("click", leave);
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.on) leave(); });
  return state;
}
export function toast(el, text, kind = "", ms = 2600) {
  if (!el) return;
  el.textContent = text; el.className = "v12-toast show " + kind;
  clearTimeout(el._t); el._t = setTimeout(() => (el.className = "v12-toast " + kind), ms);
}
