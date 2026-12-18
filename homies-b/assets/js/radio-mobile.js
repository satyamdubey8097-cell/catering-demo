/* HOMIES — phones: Saloon Radio as a floating vinyl disc that expands into a pill. Uses the existing #music player as-is. */
(function () {
  const dock = document.getElementById("radio-dock");
  if (!dock) return;
  const mq = matchMedia("(max-width: 768px)");
  let timer = 0;
  const open = () => { dock.classList.add("rd-open"); };
  const close = () => { clearTimeout(timer); dock.classList.remove("rd-open"); };
  const wire = (box) => {
    if (box.dataset.rd) return;
    box.dataset.rd = "1";
    const x = document.createElement("button");
    x.type = "button"; x.className = "rd-x"; x.setAttribute("aria-label", "Minimise radio"); x.textContent = "✕";
    x.addEventListener("click", (e) => { e.stopPropagation(); close(); });
    box.appendChild(x);
    // collapsed: tapping the disc only opens the pill
    box.querySelector(".disc")?.addEventListener("click", (e) => {
      if (mq.matches && !dock.classList.contains("rd-open")) { e.stopImmediatePropagation(); e.preventDefault(); open(); }
    }, true);
    new MutationObserver(() => {
      if (box.dataset.state === "playing" && mq.matches && dock.classList.contains("rd-open")) { clearTimeout(timer); timer = setTimeout(close, 4000); }
    }).observe(box, { attributes: true, attributeFilter: ["data-state"] });
  };
  const find = () => { const b = dock.querySelector(".music"); if (b) wire(b); return !!b; };
  if (!find()) new MutationObserver((m, o) => { if (find()) o.disconnect(); }).observe(dock, { childList: true, subtree: true });
  mq.addEventListener?.("change", () => { if (!mq.matches) close(); });
})();
