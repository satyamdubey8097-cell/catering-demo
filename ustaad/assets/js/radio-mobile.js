(function () {
  const dock = document.getElementById("radio-dock");
  if (!dock) return;
  const mq = matchMedia("all");
  let timer = 0;
  const scheduleCollapse = (box) => {
    clearTimeout(timer);
    if (box?.dataset.state === "playing" && mq.matches && dock.classList.contains("rd-open")) {
      timer = setTimeout(close, 4000);
    }
  };
  const open = (box) => {
    dock.classList.add("rd-open");
    scheduleCollapse(box);
  };
  const close = () => {
    clearTimeout(timer);
    dock.classList.remove("rd-open");
  };
  const wire = (box) => {
    if (box.dataset.rd) return;
    box.dataset.rd = "1";
    const x = document.createElement("button");
    x.type = "button"; x.className = "rd-x"; x.setAttribute("aria-label", "Minimise radio"); x.textContent = "✕";
    x.addEventListener("click", (e) => { e.stopPropagation(); close(); });
    box.appendChild(x);
    box.querySelector(".disc")?.addEventListener("click", (e) => {
      if (mq.matches && !dock.classList.contains("rd-open")) {
        e.stopImmediatePropagation();
        e.preventDefault();
        open(box);
      }
    }, true);
    new MutationObserver(() => scheduleCollapse(box)).observe(box, { attributes: true, attributeFilter: ["data-state"] });
  };
  const find = () => { const b = dock.querySelector(".music"); if (b) wire(b); return !!b; };
  if (!find()) new MutationObserver((m, o) => { if (find()) o.disconnect(); }).observe(dock, { childList: true, subtree: true });
  mq.addEventListener?.("change", () => { if (!mq.matches) close(); });
})();
