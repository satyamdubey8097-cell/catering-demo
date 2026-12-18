/* HOMIES — Concept B: Bombay Barber Club Showcase, Integrated Finder, Vintage Atlas & Gallery */
(function () {
  const H = window.HOMIES;
  const shops = H.shops.filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));
  const CITY_ZOOM = 9;
  const LABEL_ZOOM = 12;
  const body = document.body;
  const isDesktop = () => matchMedia("(min-width: 1024px)").matches;
  const isPartner = (s) => !!(s.demo || s.services?.length || s.photos?.length || !s.approx);

  const CITY_CODE = { Mumbai: "MUM", Delhi: "DEL", Hyderabad: "HYD", Jaipur: "JAI", Kolkata: "KOL", Bengaluru: "BLR", Coimbatore: "CBE", Vadodara: "VAD" };
  const cityAbbr = (c) => CITY_CODE[c] || String(c || "").replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase();

  H.themeButton(document.getElementById("theme-btn"));
  H.mountMusic(document.getElementById("music"));
  document.getElementById("live-count").textContent = shops.length;
  document.getElementById("join").onclick = () => H.openJoin("the HOMIES club");

  /* ---- Dock Saloon Radio in Masthead (desktop) or Footer (mobile <= 900px) ---- */
  const radioDock = document.getElementById("radio-dock");
  const mastRadioSlot = document.getElementById("mast-radio-slot");
  const footRadioSlot = document.getElementById("foot-radio-slot");
  const syncRadioSlot = () => {
    if (!radioDock || !mastRadioSlot || !footRadioSlot) return;
    const slot = matchMedia("(min-width: 901px)").matches ? mastRadioSlot : footRadioSlot;
    if (radioDock.parentElement !== document.body) document.body.appendChild(radioDock); // floats as a vinyl disc on every screen
  };
  syncRadioSlot();
  addEventListener("resize", syncRadioSlot, { passive: true });

  /* ---- intro: subtle editorial lift (0.75s), once per visit ---- */
  const intro = document.getElementById("intro");
  let seen = false; try { seen = sessionStorage.getItem("homies.intro"); sessionStorage.setItem("homies.intro", 1); } catch (_) {}
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const endIntro = () => { if (!intro?.isConnected) return; intro.classList.add("out"); body.classList.add("ready"); setTimeout(() => intro.remove(), 420); };
  if (seen || reduce || location.hash) { intro?.remove(); body.classList.add("ready"); }
  else { intro.addEventListener("click", endIntro); setTimeout(endIntro, 750); }

  /* ---- Vintage Paper India Barber Atlas (#map) ---- */
  const map = L.map("map", { zoomControl: true, attributionControl: true, worldCopyJump: true, minZoom: 4, scrollWheelZoom: false })
    .setView([22.6, 79.5], 5);
  H.addTiles(map);
  setTimeout(() => map.invalidateSize(), 120);
  addEventListener("resize", () => map.invalidateSize(), { passive: true });

  const stagePadding = () => (isDesktop() ? { padding: [32, 32] } : { padding: [18, 18] });

  /* ---- group by city ---- */
  const cities = {};
  for (const s of shops) (cities[s.city] ||= []).push(s);
  const cityCountEl = document.getElementById("city-count");
  if (cityCountEl) cityCountEl.textContent = Object.keys(cities).length;

  const cityLayer = L.layerGroup();
  const shopLayer = L.layerGroup();
  const markers = {};

  Object.entries(cities).forEach(([city, list], ci) => {
    const lat = list.reduce((a, s) => a + s.lat, 0) / list.length;
    const lng = list.reduce((a, s) => a + s.lng, 0) / list.length;
    L.marker([lat, lng], {
      icon: L.divIcon({
        className: "city-pin",
        html: `<div class="bub" style="--d:${ci * 60}ms"><i class="medallion">${list.length}</i><span class="city-tag">${H.esc(city)}</span></div>`,
        iconSize: [0, 0]
      }),
      keyboard: true, title: `${city}: ${list.length} shops`
    }).on("click", () => selectCity(city, { focusMap: true })).addTo(cityLayer);
  });

  const deBladePin = `<svg class="de-svg" viewBox="0 0 42 26" aria-hidden="true">
    <path class="de-body" d="M6 2h30l2 3.5h-2.5v3h2.5v9h-2.5v3H38L36 24H6l-2-3.5h2.5v-3H4v-9h2.5v-3H4L6 2z"/>
    <path class="de-slot" d="M11 13h20M16 9.5h10v7H16zM13.5 11.2h2v3.6h-2zM26.5 11.2h2v3.6h-2z"/>
    <circle class="de-hole" cx="21" cy="13" r="2.2"/>
  </svg>`;

  for (const s of shops) {
    const st = H.status(s);
    const rate = H.startingRate(s);
    const dotCls = st ? (st.open ? "open" : "closed") : "open";
    const partnerCls = isPartner(s) ? "partner" : "standard";
    const m = L.marker([s.lat, s.lng], {
      icon: L.divIcon({
        className: `shop-pin ${partnerCls}`,
        html: `<div class="blade-medallion" style="--d:${Math.round(Math.random() * 200)}ms">${deBladePin}<span class="pin-dot ${dotCls}"></span></div><div class="lbl"><b>${H.esc(s.name)}</b>${rate ? `<em>${H.esc(rate)}</em>` : ""}</div>`,
        iconSize: [0, 0]
      }),
      title: s.name, keyboard: true, riseOnHover: true
    }).on("click", () => openSheet(s));
    markers[s.slug] = m;
    m.addTo(shopLayer);
  }

  function syncLayers() {
    const z = map.getZoom();
    if (z < CITY_ZOOM) { map.removeLayer(shopLayer); cityLayer.addTo(map); }
    else { map.removeLayer(cityLayer); shopLayer.addTo(map); }
    body.classList.toggle("labels-on", z >= LABEL_ZOOM);
    body.classList.toggle("zoomed", z >= CITY_ZOOM - 1);
  }
  map.on("zoomend", syncLayers);

  const home = shops.length ? L.latLngBounds(shops.map((s) => [s.lat, s.lng])) : null;
  let initialReady = false;
  if (home) {
    map.fitBounds(home, { maxZoom: 5, ...stagePadding() });
    initialReady = true;
  } else {
    initialReady = true;
  }
  syncLayers();

  /* Auto-center India inside the framed map canvas when zooming out (<= 5) */
  let recentering = false;
  map.on("zoomend", () => {
    if (!initialReady || recentering || !home || active || map.getZoom() > 5) return;
    recentering = true;
    map.fitBounds(home, { maxZoom: Math.max(4, Math.min(5, map.getZoom())), ...stagePadding(), animate: true });
    map.once("moveend", () => { recentering = false; });
    setTimeout(() => { recentering = false; }, 700);
  });

  /* ---- SVG Artifacts & Icons ---- */
  const ic = {
    call: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
    dir: '<svg viewBox="0 0 24 24"><path d="M21.7 11.3l-9-9a1 1 0 0 0-1.4 0l-9 9a1 1 0 0 0 0 1.4l9 9a1 1 0 0 0 1.4 0l9-9a1 1 0 0 0 0-1.4zM14 14.5V12h-4v3H8v-4a1 1 0 0 1 1-1h5V7.5l3.5 3.5z"/></svg>'
  };
  const waxSealSVG = `<div class="wax-seal" aria-hidden="true">
    <svg viewBox="0 0 88 88">
      <path d="M44 4l8 5 9-2 5 8 9 3 1 9 7 6-4 9 4 8-7 6-1 9-9 3-5 8-9-2-8 5-8-5-9 2-5-8-9-3-1-9-7-6 4-9-4-8 7-6 1-9 9-3 5-8 9 2z" fill="#C59B47" stroke="#6B5B4E" stroke-width="1.2"/>
      <circle cx="44" cy="44" r="29" fill="none" stroke="#231B15" stroke-width="1.1" stroke-dasharray="2 2"/>
      <text x="44" y="38" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-weight="700" font-size="7.5" fill="#231B15" letter-spacing="0.7">PANAMA</text>
      <text x="44" y="48" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-weight="700" font-size="7.5" fill="#231B15" letter-spacing="0.7">PARTNER</text>
      <text x="44" y="59" text-anchor="middle" font-family="'Fraunces',Georgia,serif" font-style="italic" font-weight="700" font-size="7" fill="#1E4D3B">Est. 1945</text>
    </svg>
  </div>`;
  const brassFlourish = (pos) => `<svg class="brass-flourish ${pos}" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 16V4a2 2 0 0 1 2-2h12M6 12V6h6" fill="none" stroke="#C59B47" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const norm = (t) => String(t || "").toLowerCase();

  /* ---- State & Unified Filtering across Hero, Atlas, and Directory ---- */
  let selectedCity = "";
  let searchTerm = "";
  let panamaOnly = false;
  let active = null;

  const heroQ = document.getElementById("hero-q");
  const railQ = document.getElementById("rail-q");
  const q = document.getElementById("q");
  const heroChips = document.getElementById("hero-chips");
  const chips = document.getElementById("chips");
  const dirChips = document.getElementById("dir-chips");
  const railList = document.getElementById("rail-list");
  const heroMirror = document.getElementById("hero-mirror");
  const sheet = document.getElementById("sheet");
  const panamaBtn = document.getElementById("panama-toggle");
  const panamaDrawer = document.getElementById("panama-drawer");
  const panamaClear = document.getElementById("panama-clear");
  const mobileMapPill = document.getElementById("mobile-map-pill");

  const sortedCities = Object.entries(cities).sort((a, b) => b[1].length - a[1].length);

  if (heroChips) {
    heroChips.innerHTML = [`<button class="chip" data-city="" aria-pressed="true">All</button>`]
      .concat(sortedCities.map(([c, l]) => `<button class="chip" data-city="${H.esc(c)}" aria-pressed="false" title="${H.esc(c)} (${l.length})">${H.esc(c)}</button>`))
      .join("");
  }
  if (chips) {
    chips.innerHTML = [`<button class="chip" data-city="" aria-pressed="true" title="All cities">All</button>`]
      .concat(sortedCities.map(([c, l]) => `<button class="chip" data-city="${H.esc(c)}" aria-pressed="false" title="${H.esc(c)} (${l.length})">${H.esc(cityAbbr(c))}</button>`))
      .join("");
  }
  if (dirChips) {
    dirChips.innerHTML = [`<button class="chip" data-city="" aria-pressed="true">All <small>${shops.length}</small></button>`]
      .concat(sortedCities.map(([c, l]) => `<button class="chip" data-city="${H.esc(c)}" aria-pressed="false">${H.esc(c)} <small>${l.length}</small></button>`)).join("");
  }

  let userAt = null;
  const km = (s) => { const r = Math.PI / 180, a = Math.sin((s.lat - userAt.lat) * r / 2) ** 2 + Math.cos(userAt.lat * r) * Math.cos(s.lat * r) * Math.sin((s.lng - userAt.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
  const kmText = (d) => (d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString("en-IN")) + " km away";
  function filteredShops() { const out = filteredShops0(); return userAt ? out.map((s) => ({ s, d: km(s) })).sort((a, b) => a.d - b.d).map((x) => x.s) : out; }
  function filteredShops0() {
    const t = norm(searchTerm.trim());
    return shops.filter((s) => {
      if (selectedCity && s.city !== selectedCity) return false;
      if (panamaOnly && !isPartner(s)) return false;
      if (t && ![s.name, s.area, s.city, s.barber?.name, H.localName(s)].some((f) => norm(f).includes(t))) return false;
      return true;
    });
  }

  /* ---- Layered Editorial Saloon Showcase (#hero-mirror + #sheet) ---- */
  function buildMirrorCardHTML(s, { isHero = false } = {}) {
    const st = H.status(s);
    const rate = H.startingRate(s);
    const partner = isPartner(s);
    const svcs = (s.services || []).slice(0, 3);
    const rateRows = svcs.length
      ? svcs.map((x) => `<li><span>${H.esc(x.name)}</span><i class="dots" aria-hidden="true"></i><b>${H.esc(H.priceText(x.price))}</b></li>`).join("")
      : `<li><span>Standard Haircut</span><i class="dots" aria-hidden="true"></i><b>Call for rate</b></li>
         <li><span>Traditional Shave</span><i class="dots" aria-hidden="true"></i><b>Call for rate</b></li>`;

    return `
      ${isHero ? brassFlourish("tl") + brassFlourish("tr") : `<div class="grab"></div><button class="x" aria-label="Close">×</button>`}
      <div class="mirror-stage">
        <div class="mirror-frame">
          <a class="mirror-glass" href="${H.shopPath(s)}" aria-label="Open ${H.esc(s.name)}">
            ${H.heroMedia(s)}
          </a>
        </div>
        ${partner ? waxSealSVG : ""}
      </div>
      <div class="body">
        ${H.localName(s) ? `<div class="hi" style="font-family:${H.esc(H.signFont(s))}">${H.esc(H.localName(s))}</div>` : ""}
        <h2>${H.esc(s.name)}</h2>
        <div class="where">${H.esc(s.area)}, ${H.esc(s.city)}${s.chairs ? ` · ${s.chairs} chairs` : ""}${s.barber?.name ? ` · ${H.esc(s.barber.name)}` : ""}</div>
        <div class="mirror-meta-row">
          ${st ? `<div class="status"><span class="live-dot ${st.open ? "" : "off"}"></span>${H.esc(st.label)}</div>` : `<div class="status"><span class="live-dot"></span>Verified Saloon</div>`}
          ${rate ? `<span class="mirror-rate-pill">From ${H.esc(rate)}</span>` : ""}
        </div>
        <ul class="sheet-rates" aria-label="Rate list">${rateRows}</ul>
        <div class="actions">
          <button class="btn btn-crimson book" ${isHero ? 'id="hero-book"' : 'id="sheet-book"'} type="button">${isHero ? "Book Chair on WhatsApp" : "Book Chair"}</button>
          <a class="btn btn-main pass-btn" href="${H.shopPath(s)}">Open Full Pass →</a>
          <a class="btn btn-ghost call-btn" href="${H.telHref(s)}" aria-label="Call ${H.esc(s.name)}">${ic.call}<span>Call</span></a>
          <a class="btn btn-ghost dir-btn" href="${H.mapsHref(s)}" target="_blank" rel="noopener" aria-label="Directions">${ic.dir}<span>Map</span></a>
        </div>
      </div>`;
  }

  function renderHeroMirror(s) {
    if (!heroMirror) return;
    const match = s || filteredShops()[0];
    if (!match) {
      heroMirror.innerHTML = `<div class="hero-empty"><p>No saloons match “${H.esc(searchTerm)}”.</p><button class="btn btn-emerald" id="hero-join" type="button">+ List Shop Free</button></div>`;
      heroMirror.querySelector("#hero-join")?.addEventListener("click", () => H.openJoin("the HOMIES finder"));
      return;
    }
    heroMirror.innerHTML = buildMirrorCardHTML(match, { isHero: true });
    heroMirror.querySelector("#hero-book")?.addEventListener("click", () => H.openBooking(match));
  }

  /* ---- Mobile Full-Screen Map Overlay & Floating Pill ---- */
  const mobileMapBack = document.getElementById("mobile-map-back");
  function setMobileMode(mode) {
    if (mode === "map" && matchMedia("(max-width: 767px)").matches) { document.getElementById("atlas-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const isMap = mode === "map";
    body.classList.toggle("mobile-map-mode", isMap);
    if (mobileMapPill) {
      mobileMapPill.setAttribute("aria-pressed", String(isMap));
      const lbl = mobileMapPill.querySelector("span");
      if (lbl) lbl.textContent = isMap ? "← Back to Saloons" : "View Interactive Map";
    }
    if (isMap) {
      setTimeout(() => map.invalidateSize(), 60);
    } else {
      closeSheet();
    }
  }
  mobileMapPill?.addEventListener("click", () => {
    setMobileMode(body.classList.contains("mobile-map-mode") ? "saloons" : "map");
  });
  mobileMapBack?.addEventListener("click", () => setMobileMode("saloons"));

  /* ---- Synced Filter Actions ---- */
  function syncCityPills() {
    [heroChips, chips, dirChips].forEach((bar) => {
      bar?.querySelectorAll("[data-city]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.city === selectedCity));
      });
    });
  }

  function selectCity(city, { focusMap = false } = {}) {
    closeSheet();
    selectedCity = selectedCity === city && city !== "" ? "" : (city || "");
    syncCityPills();
    renderAll({ preferFirst: true });
    if (!map.getSize().x) return;

    if (!selectedCity) {
      if (home && focusMap) map.flyToBounds(home, { maxZoom: 5, duration: 0.9, ...stagePadding() });
      return;
    }
    const list = cities[selectedCity];
    if (list?.length) {
      if (list.length === 1) flyToShop(list[0], 14);
      else map.flyToBounds(L.latLngBounds(list.map((s) => [s.lat, s.lng])), { maxZoom: 15, duration: 0.95, ...stagePadding() });
    }
  }

  [heroChips, chips, dirChips].forEach((bar) => {
    bar?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-city]");
      if (b) selectCity(b.dataset.city, { focusMap: true });
    });
  });

  function setSearch(val) {
    searchTerm = val || "";
    [heroQ, railQ, q].forEach((inp) => { if (inp && inp.value !== searchTerm) inp.value = searchTerm; });
    renderAll({ preferFirst: true });
  }
  [heroQ, railQ, q].forEach((inp) => inp?.addEventListener("input", () => setSearch(inp.value)));

  function setPanama(on) {
    panamaOnly = !!on;
    panamaBtn?.setAttribute("aria-pressed", String(panamaOnly));
    if (panamaDrawer) panamaDrawer.hidden = !panamaOnly;
    body.classList.toggle("panama-focus", panamaOnly);
    shops.forEach((s) => {
      const el = markers[s.slug]?.getElement();
      if (el) el.classList.toggle("dimmed", panamaOnly && !isPartner(s));
    });
    renderAll({ preferFirst: true });
  }
  panamaBtn?.addEventListener("click", () => setPanama(!panamaOnly));
  panamaClear?.addEventListener("click", () => setPanama(false));

  function flyToShop(s, zoomLevel = 15, dur = 0.7) {
    const z = Math.max(map.getZoom(), zoomLevel);
    const pt = map.project([s.lat, s.lng], z);
    const offset = isDesktop() ? [110, 0] : [0, Math.min(120, window.innerHeight * 0.16)];
    map.flyTo(map.unproject(pt.add(offset), z), z, { duration: dur });
  }

  const nearBtn = document.getElementById("near");
  if (nearBtn) {
    let meMarker;
    nearBtn.onclick = () => {
      if (!navigator.geolocation) return H.toast("Location isn't available on this phone.");
      const lbl = nearBtn.querySelector("span");
      if (lbl) lbl.textContent = "Locating…";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (lbl) lbl.textContent = "Near me";
          const here = L.latLng(pos.coords.latitude, pos.coords.longitude);
          meMarker?.remove();
          meMarker = L.circleMarker(here, { radius: 8, color: "#FCFBF7", weight: 2.5, fillColor: "#1E4D3B", fillOpacity: 1 }).addTo(map);
          const nearest = shops.map((s) => ({ s, d: here.distanceTo([s.lat, s.lng]) })).sort((a, b) => a.d - b.d);
          userAt = { lat: pos.coords.latitude, lng: pos.coords.longitude }; renderAll({ preferFirst: true });
          if (nearest[0]) renderHeroMirror(nearest[0].s);
          const b = L.latLngBounds([here, ...nearest.slice(0, 5).filter((n) => n.d < 25000).map((n) => [n.s.lat, n.s.lng])]);
          if (b.getNorthEast().equals(b.getSouthWest())) map.flyTo(here, 14);
          else map.flyToBounds(b, { maxZoom: 15, ...stagePadding() });
          if (matchMedia("(max-width: 767px)").matches) { document.getElementById("dir")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
          if (!isDesktop()) setMobileMode("map");
          else document.getElementById("atlas-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
        },
        () => { if (lbl) lbl.textContent = "Near me"; H.toast("Allow location to see shops near you."); },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    };
  }

  /* ---- Numbered Broadsheet Index Rail (01, 02, 03...) ---- */
  function renderRail() {
    if (!railList) return;
    const list = filteredShops();
    railList.innerHTML = list.length ? list.map((s, idx) => {
      const st = H.status(s);
      const rate = H.startingRate(s);
      const num = String(idx + 1).padStart(2, "0");
      const openState = st ? (st.open ? "open" : "closed") : "open";
      return `<button type="button" class="index-row ${active === s.slug ? "active" : ""}" data-rail-shop="${H.esc(s.slug)}">
        <span class="idx-num">${num}</span>
        <span class="idx-main">
          ${H.localName(s) ? `<span class="idx-hi" style="font-family:${H.esc(H.signFont(s))}">${H.esc(H.localName(s))}</span>` : ""}
          <strong class="idx-name">${H.esc(s.name)}</strong>
          <span class="idx-loc">${H.esc(s.area)}, ${H.esc(s.city)}</span>
        </span>
        <span class="idx-right">
          <span class="idx-dot ${openState}" title="${st ? H.esc(st.label) : "Verified shop"}"></span>
          <span class="idx-price">${rate ? H.esc(rate) : "—"}</span>
        </span>
      </button>`;
    }).join("") : `<div class="rail-empty"><p>No saloons match “${H.esc(searchTerm)}”.</p><button class="btn btn-emerald" id="rail-join" type="button">+ List Shop Free</button></div>`;
    railList.querySelector("#rail-join")?.addEventListener("click", () => H.openJoin("the HOMIES index"));
  }

  if (railList) {
    let hovered = null;
    let glideTimer = null;
    const setHover = (slug) => {
      if (hovered && hovered !== slug) markers[hovered]?.getElement()?.classList.remove("hover");
      hovered = slug || null;
      clearTimeout(glideTimer);
      if (hovered) {
        markers[hovered]?.getElement()?.classList.add("hover");
        const target = H.bySlug(hovered);
        if (target && isDesktop() && !active) {
          glideTimer = setTimeout(() => {
            if (hovered === target.slug && !active) flyToShop(target, Math.max(map.getZoom(), 11), 0.55);
          }, 150);
        }
      }
    };
    railList.addEventListener("mouseover", (e) => {
      const row = e.target.closest("[data-rail-shop]");
      const slug = row?.dataset.railShop || null;
      if (slug !== hovered) setHover(slug);
    });
    railList.addEventListener("mouseleave", () => setHover(null));
    railList.addEventListener("click", (e) => {
      const row = e.target.closest("[data-rail-shop]");
      if (!row) return;
      const s = H.bySlug(row.dataset.railShop);
      if (s) openSheet(s);
    });
  }

  /* ---- Atlas Pin Dossier Sheet (#sheet) ---- */
  function openSheet(s) {
    if (active) markers[active]?.getElement()?.classList.remove("active");
    active = s.slug;
    markers[s.slug]?.getElement()?.classList.add("active");
    renderHeroMirror(s);

    sheet.innerHTML = buildMirrorCardHTML(s, { isHero: false });
    sheet.querySelector(".x")?.addEventListener("click", closeSheet);
    sheet.querySelector("#sheet-book")?.addEventListener("click", () => H.openBooking(s));
    body.classList.add("sheet-open");
    sheet.setAttribute("aria-hidden", "false");

    if (railList) {
      railList.querySelectorAll(".index-row").forEach((c) => c.classList.toggle("active", c.dataset.railShop === s.slug));
      railList.querySelector(`.index-row[data-rail-shop="${CSS.escape(s.slug)}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    flyToShop(s, LABEL_ZOOM);
  }
  function closeSheet() {
    body.classList.remove("sheet-open");
    sheet.setAttribute("aria-hidden", "true");
    if (active) markers[active]?.getElement()?.classList.remove("active");
    active = null;
    railList?.querySelectorAll(".index-row.active").forEach((c) => c.classList.remove("active"));
  }
  map.on("click", closeSheet);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (active) closeSheet();
    else if (body.classList.contains("mobile-map-mode")) setMobileMode("saloons");
  });

  let y0 = null;
  sheet.addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), { passive: true });
  sheet.addEventListener("touchend", (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) closeSheet(); y0 = null; });

  /* ---- Section III: "Saare HOMIES" Editorial Gallery (#dir) ---- */
  const dir = document.getElementById("dir");
  const dirList = document.getElementById("dir-list");
  document.getElementById("dir-goal").innerHTML = H.goalHTML();

  function renderDir() {
    const list = filteredShops();
    dirList.innerHTML = list.length ? list.map((s, i) => {
      const st = H.status(s);
      const rate = H.startingRate(s);
      const previewSvcs = (s.services || []).slice(0, 2);
      return `<article class="card" style="--i:${Math.min(i, 12)}">
        <a class="card-art" href="${H.shopPath(s)}" aria-label="${H.esc(s.name)}">
          ${H.heroMedia(s)}
          ${isPartner(s) ? `<span class="panama-stamp card-stamp">PANAMA PARTNER</span>` : ""}
          ${rate ? `<span class="rate-badge">from ${H.esc(rate)}</span>` : ""}
        </a>
        <div class="card-body">
          <div class="card-meta-row">
            <div class="hi" style="font-family:${H.esc(H.signFont(s))}">${H.esc(H.localName(s))}</div>
            <span class="serial-tag">${H.esc(H.serialCode(s))}</span>
          </div>
          <h3><a href="${H.shopPath(s)}">${H.esc(s.name)}</a></h3>
          <div class="where">${H.esc(s.area)}, ${H.esc(s.city)}${s.barber?.name ? ` · ${H.esc(s.barber.name)}` : ""}</div>
          ${st ? `<div class="status"><span class="live-dot ${st.open ? "" : "off"}"></span>${H.esc(st.label)}</div>` : `<div class="status"><span class="live-dot"></span>Verified saloon</div>`}
          ${previewSvcs.length ? `<ul class="card-rates">${previewSvcs.map((x) => `<li><span>${H.esc(x.name)}</span><i class="dots" aria-hidden="true"></i><b>${H.esc(H.priceText(x.price))}</b></li>`).join("")}</ul>` : ""}
          ${userAt ? `<div class="km-row"><span class="km-badge">${kmText(km(s))}</span><a class="km-dir" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" rel="noopener">Directions ↗</a></div>` : ""}
          <div class="card-actions">
            <button class="mini book" data-book="${H.esc(s.slug)}">Book Chair</button>
            <a class="mini" href="${H.telHref(s)}" aria-label="Call ${H.esc(s.name)}">${ic.call}</a>
            <button class="mini" data-locate="${H.esc(s.slug)}" aria-label="Show on atlas">${ic.dir}</button>
            <a class="mini open-card" href="${H.shopPath(s)}">Pass →</a>
          </div>
        </div>
      </article>`;
    }).join("") : `<p class="empty">No shop found for “${H.esc(searchTerm)}”.<br><button class="btn btn-emerald" id="dir-join">+ List Shop Free</button></p>`;
    dirList.querySelector("#dir-join")?.addEventListener("click", () => H.openJoin("the HOMIES directory"));
  }

  dirList.addEventListener("click", (e) => {
    const bk = e.target.closest("[data-book]"); if (bk) return H.openBooking(H.bySlug(bk.dataset.book));
    const lc = e.target.closest("[data-locate]");
    if (lc) {
      const s = H.bySlug(lc.dataset.locate);
      if (!s) return;
      if (!isDesktop()) setMobileMode("map");
      document.getElementById("atlas-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => { map.setZoom(LABEL_ZOOM); openSheet(s); }, 250);
    }
  });

  document.getElementById("list-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    dir?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function renderAll({ preferFirst = false } = {}) {
    if (preferFirst) {
      const list = filteredShops();
      const defaultPick = (!selectedCity && !searchTerm && !panamaOnly)
        ? (H.bySlug("grand-hair-dressers-demo") || list[0])
        : list[0];
      renderHeroMirror(defaultPick);
    }
    renderRail();
    renderDir();
  }
  window.HOMIES_UI = { selectCity, shops, getCity: () => selectedCity };

  /* ---- Initial Paint ---- */
  renderAll({ preferFirst: true });
  H.animateIn(dir);

  const hp = new URLSearchParams(location.hash.slice(1));
  if (hp.has("list")) setTimeout(() => dir?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
  if (hp.get("shop") && H.bySlug(hp.get("shop"))) {
    const target = H.bySlug(hp.get("shop"));
    setTimeout(() => {
      if (!isDesktop()) setMobileMode("map");
      document.getElementById("atlas-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      openSheet(target);
    }, 300);
  } else if (hp.get("city") && cities[hp.get("city")]) {
    setTimeout(() => selectCity(hp.get("city"), { focusMap: true }), 300);
  }
})();
