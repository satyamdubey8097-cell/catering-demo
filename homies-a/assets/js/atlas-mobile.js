/* HOMIES — mobile India Atlas: SVG map + city stamp grid (phones only; desktop keeps the live map) */
(function () {
  const UI = window.HOMIES_UI, el = document.getElementById("india-atlas");
  if (!UI || !el) return;
  const X = (lo) => +((lo - 68) * 12.5 + 12).toFixed(1), Y = (la) => +((37 - la) * 13.5 + 12).toFixed(1);
  const O = [[74.6,37],[77,35.6],[78.9,34.3],[78.4,32.6],[79.2,31.3],[80.2,29.9],[80.1,28.8],[84,27.4],[88.1,26.6],[88.9,27.3],[89.8,26.7],[92,26.8],[94.2,27.6],[95.5,28.2],[97.4,28],[97,27],[95.2,26.6],[94.6,25.2],[94.2,23.8],[93.3,22],[92.7,22],[92.2,23.6],[92,25.1],[89.9,25.3],[88.6,25.2],[88,24.6],[88.7,23.2],[89.1,21.7],[87,21.4],[86.4,20],[85,19.3],[84.1,18.3],[82.3,16.6],[81.3,16.3],[80.3,15.2],[80.2,13.5],[79.8,11.3],[79.9,10.3],[79,9.3],[78.2,8.9],[77.5,8.1],[76.6,8.9],[76.2,10],[75.6,11.8],[74.8,12.9],[74.1,14.8],[73.5,16],[72.9,18.5],[72.6,21],[72.3,22.2],[71,20.8],[69.2,22.3],[70.4,22.9],[68.6,23.6],[68.2,23.7],[69.6,24.3],[71,24.5],[70.1,25.6],[70.6,27.8],[72.2,28],[73.4,29.9],[74.6,31],[74.6,32.5],[73.7,34.5],[72.6,36]];
  const land = "M" + O.map(([a, b]) => X(a) + " " + Y(b)).join("L") + "Z";
  const ORDER = ["Mumbai", "Delhi", "Jaipur", "Vadodara", "Hyderabad", "Bengaluru", "Coimbatore", "Kolkata"];
  const LEFT = ["Jaipur", "Coimbatore"];
  const by = {};
  UI.shops.forEach((s) => (by[s.city] = by[s.city] || []).push(s));
  const list = ORDER.filter((c) => by[c]).concat(Object.keys(by).filter((c) => !ORDER.includes(c)));
  const esc = (t) => String(t).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
  let grat = "";
  for (let lo = 70; lo <= 95; lo += 5) grat += `<line x1="${X(lo)}" y1="0" x2="${X(lo)}" y2="440"/>`;
  for (let la = 10; la <= 35; la += 5) grat += `<line x1="0" y1="${Y(la)}" x2="400" y2="${Y(la)}"/>`;
  const pins = list.map((c) => {
    const L = by[c], lat = L.reduce((a, s) => a + s.lat, 0) / L.length, lng = L.reduce((a, s) => a + s.lng, 0) / L.length;
    const x = X(lng), y = Y(lat), left = LEFT.includes(c);
    return `<g class="ia-pin" data-atl-city="${esc(c)}" role="button" tabindex="0" aria-label="${esc(c)}, ${L.length} saloons">
      <circle class="ia-hit" cx="${x}" cy="${y}" r="22"/>
      <circle class="ia-pulse" cx="${x}" cy="${y}" r="7"/>
      <circle class="ia-dot" cx="${x}" cy="${y}" r="6"/>
      <text x="${left ? x - 12 : x + 12}" y="${y + 4}" text-anchor="${left ? "end" : "start"}">${esc(c.toUpperCase())}</text>
    </g>`;
  }).join("");
  const compass = `<g class="ia-compass" transform="translate(338 368)">
      <circle r="30"/><circle r="22" class="in"/>
      <path d="M0 -27 L5 0 L0 27 L-5 0 Z" class="needle"/><path d="M0 -27 L5 0 L-5 0 Z" class="north"/>
      <path d="M-27 0 L0 4 L27 0 L0 -4 Z" class="needle"/>
      <text y="-34" text-anchor="middle">N</text><text y="46" text-anchor="middle" class="est">EST. 1945</text>
    </g>`;
  el.innerHTML = `<div class="ia-frame">
      <svg class="ia-svg" viewBox="0 0 400 440" role="img" aria-label="Map of India with HOMIES cities">
        <g class="ia-grat">${grat}</g>
        <path class="ia-land" d="${land}"/>
        ${compass}${pins}
      </svg>
      <p class="ia-hint">Tap a city to see its saloons</p>
    </div>
    <div class="ia-stamps">${list.map((c, i) => `<button type="button" class="ia-stamp" data-atl-city="${esc(c)}" aria-pressed="false">
      <b>${esc(c.toUpperCase())} · ${String(i + 1).padStart(2, "0")}</b><small>${by[c].length} SALOON${by[c].length > 1 ? "S" : ""}</small></button>`).join("")}</div>`;
  const sync = () => {
    const cur = UI.getCity();
    el.querySelectorAll("[data-atl-city]").forEach((n) => {
      const on = n.dataset.atlCity === cur;
      n.classList.toggle("on", on);
      if (n.tagName === "BUTTON") n.setAttribute("aria-pressed", String(on));
    });
  };
  const pick = (c) => {
    UI.selectCity(c);
    sync();
    setTimeout(() => document.getElementById("dir")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  };
  el.addEventListener("click", (e) => { const n = e.target.closest("[data-atl-city]"); if (n) pick(n.dataset.atlCity); });
  el.addEventListener("keydown", (e) => { const n = e.target.closest("g[data-atl-city]"); if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(n.dataset.atlCity); } });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-city]")) setTimeout(sync, 0); });
})();
