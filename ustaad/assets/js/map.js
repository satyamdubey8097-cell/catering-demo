(function () {
  const H = window.USTAAD;
  const shops = H.shops.filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));
  const CITY_ZOOM = 9;
  const LABEL_ZOOM = 12;
  const body = document.body;
  const isDesktop = () => matchMedia("(min-width: 1024px)").matches;
  const isPartner = (s) => !s.osmLive && !!(s.demo || s.services?.length || s.photos?.length || !s.approx);
  let liveShops = [];
  let nearStatusText = "";
  const allShops = () => (liveShops.length ? liveShops.concat(shops) : shops);

  const CITY_ORDER = ["Mumbai", "Delhi", "Hyderabad", "Jaipur", "Kolkata", "Bengaluru", "Coimbatore", "Vadodara"];
  const CITY_CODE = { Mumbai: "MUM", Delhi: "DEL", Hyderabad: "HYD", Jaipur: "JAI", Kolkata: "KOL", Bengaluru: "BLR", Coimbatore: "CBE", Vadodara: "VAD" };
  const cityAbbr = (c) => CITY_CODE[c] || String(c || "").replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase();

  H.themeButton(document.getElementById("theme-btn"));
  H.mountMusic(document.getElementById("music"));
  const liveCountEl = document.getElementById("live-count");
  if (liveCountEl) liveCountEl.textContent = shops.length;
  document.getElementById("join")?.addEventListener("click", () => H.openJoin("the USTAAD showcase"));
  document.getElementById("dukaan-join-btn")?.addEventListener("click", () => H.openJoin("the Dukaan section"));

  const radioDock = document.getElementById("radio-dock");
  if (radioDock && radioDock.parentElement !== document.body) {
    document.body.appendChild(radioDock);
  }

  const intro = document.getElementById("intro");
  const isDemo = new URLSearchParams(location.search).get("demo") === "1";
  let seen = false; try { seen = sessionStorage.getItem("ustaad.intro"); sessionStorage.setItem("ustaad.intro", 1); } catch (_) {}
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const endIntro = () => { if (!intro?.isConnected) return; intro.classList.add("out"); body.classList.add("ready"); setTimeout(() => intro.remove(), 420); };
  if (seen || reduce || location.hash || isDemo) { intro?.remove(); body.classList.add("ready"); }
  else { intro.addEventListener("click", endIntro); setTimeout(endIntro, 650); }

  const map = L.map("map", { zoomControl: true, attributionControl: true, worldCopyJump: true, minZoom: 4, scrollWheelZoom: false })
    .setView([22.6, 79.5], 5);
  H.addTiles(map);
  setTimeout(() => map.invalidateSize(), 120);
  addEventListener("resize", () => map.invalidateSize(), { passive: true });

  const stagePadding = () => (isDesktop() ? { padding: [32, 32] } : { padding: [18, 18] });

  const cities = {};
  for (const s of shops) (cities[s.city] ||= []).push(s);
  const cityCountEl = document.getElementById("city-count");
  if (cityCountEl) cityCountEl.textContent = Object.keys(cities).length;

  const sortedCities = Object.entries(cities).sort((a, b) => {
    const ia = CITY_ORDER.indexOf(a[0]);
    const ib = CITY_ORDER.indexOf(b[0]);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return b[1].length - a[1].length;
  });

  const cityLayer = L.layerGroup();
  const shopLayer = L.layerGroup();
  const markers = {};

  function addShopMarker(s) {
    const st = H.status(s);
    const rate = H.startingRate(s);
    const dotCls = st ? (st.open ? "open" : "closed") : "open";
    const partnerCls = s.osmLive ? "partner" : (isPartner(s) ? "partner" : "standard");
    const m = L.marker([s.lat, s.lng], {
      icon: L.divIcon({
        className: `shop-pin ${partnerCls}`,
        html: `<div class="blade-medallion" style="--d:${Math.round(Math.random() * 200)}ms"><span class="pin-dot ${dotCls}"></span></div><div class="lbl"><b>${H.esc(s.name)}</b>${rate ? `<em>${H.esc(rate)}</em>` : ""}</div>`,
        iconSize: [0, 0]
      }),
      title: s.name, keyboard: true, riseOnHover: true
    }).on("click", () => openSheet(s));
    markers[s.slug] = m;
    m.addTo(shopLayer);
    return m;
  }

  sortedCities.forEach(([city, list], ci) => {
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

  for (const s of shops) addShopMarker(s);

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

  let recentering = false;
  map.on("zoomend", () => {
    if (!initialReady || recentering || !home || active || map.getZoom() > 5) return;
    recentering = true;
    map.fitBounds(home, { maxZoom: Math.max(4, Math.min(5, map.getZoom())), ...stagePadding(), animate: true });
    map.once("moveend", () => { recentering = false; });
    setTimeout(() => { recentering = false; }, 700);
  });

  const norm = (t) => String(t || "").toLowerCase();

  let selectedCity = "";
  let searchTerm = "";
  let verifiedOnly = false;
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
  const verifiedBtn = document.getElementById("verified-toggle");
  const verifiedDrawer = document.getElementById("verified-drawer");
  const verifiedClear = document.getElementById("verified-clear");
  const mobileMapPill = document.getElementById("mobile-map-pill");
  const passDrawer = document.getElementById("pass-drawer");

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
  const calcKm = (lat1, lng1, lat2, lng2) => {
    const r = Math.PI / 180;
    const a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lng2 - lng1) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
  };
  const km = (s) => (userAt ? calcKm(userAt.lat, userAt.lng, s.lat, s.lng) : Infinity);
  const kmText = (d) => (d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString("en-IN")) + " km away";
  const filterItem = (s, t) => {
    if (selectedCity && !s.osmLive && s.city !== selectedCity) return false;
    if (selectedCity && s.osmLive) return false;
    if (verifiedOnly && !isPartner(s)) return false;
    if (t && ![s.name, s.area, s.city, s.barber?.name, H.localName(s)].some((f) => norm(f).includes(t))) return false;
    return true;
  };
  function filteredShops() {
    const t = norm(searchTerm.trim());
    const live = liveShops.filter((s) => filterItem(s, t));
    const curated = shops.filter((s) => filterItem(s, t));
    if (!userAt) return live.concat(curated);
    const byDist = (a, b) => km(a) - km(b);
    return live.slice().sort(byDist).concat(curated.slice().sort(byDist));
  }

  function buildMirrorCardHTML(s, { isHero = false } = {}) {
    const st = H.status(s);
    const rate = H.startingRate(s);
    const partner = isPartner(s);
    const svcs = (s.services || []).slice(0, 3);
    const rateRows = svcs.length
      ? svcs.map((x) => `<li><span>${H.esc(x.name)}</span><i class="dots" aria-hidden="true"></i><b>${H.esc(H.priceText(x.price))}</b></li>`).join("")
      : `<li><span>Standard Haircut</span><i class="dots" aria-hidden="true"></i><b>Call for rate</b></li>
         <li><span>Traditional Shave</span><i class="dots" aria-hidden="true"></i><b>Call for rate</b></li>`;

    const mediaBlock = `
      <div class="mirror-frame">
        <a class="mirror-glass" href="#pass=${H.esc(s.slug)}" data-pass="${H.esc(s.slug)}" aria-label="Open ${H.esc(s.name)} pass">
          ${H.heroMedia(s)}
        </a>
      </div>`;

    const bodyBlock = `
      <div class="body">
        ${isHero ? "" : `<div class="grab"></div><button class="x" aria-label="Close">×</button>`}
        ${H.localName(s) ? `<div class="hi" style="font-family:${H.esc(H.signFont(s))}">${H.esc(H.localName(s))}</div>` : ""}
        <h2>${H.esc(s.name)}</h2>
        <div class="where">${H.esc(s.area)}, ${H.esc(s.city)}${s.chairs ? ` · ${s.chairs} chairs` : ""}${s.barber?.name ? ` · ${H.esc(s.barber.name)}` : ""}</div>
        <div class="mirror-meta-row">
          ${st ? `<div class="status"><span class="live-dot ${st.open ? "" : "off"}"></span>${H.esc(st.label)}</div>` : `<div class="status"><span class="live-dot"></span>${s.osmLive ? "Live nearby listing" : "Open neighbourhood club"}</div>`}
          ${rate ? `<span class="mirror-rate-text">From ${H.esc(rate)}${partner ? " · ★ BAXA Verified Ustaad" : ""}</span>` : (partner ? `<span class="mirror-rate-text">★ BAXA Verified Ustaad</span>` : "")}
        </div>
        ${userAt ? `<div class="km-row"><span class="km-text">${kmText(km(s))}</span><a class="km-dir" href="${H.mapsHref(s)}" target="_blank" rel="noopener">Directions ↗</a></div>` : ""}
        <ul class="sheet-rates" aria-label="Rate list">${rateRows}</ul>
        <div class="actions">
          <button class="hm-btn hm-btn-crimson book" ${isHero ? 'id="hero-book"' : 'id="sheet-book"'} type="button">Book Chair</button>
          ${isHero
            ? `<a class="pass-link-inline" href="#pass=${H.esc(s.slug)}" data-pass="${H.esc(s.slug)}">Open Pass →</a>`
            : `<a class="hm-btn hm-btn-main pass-btn" href="#pass=${H.esc(s.slug)}" data-pass="${H.esc(s.slug)}">Open Pass →</a>
               ${s.phone ? `<a class="hm-btn hm-btn-ghost call-btn" href="${H.telHref(s)}" aria-label="Call ${H.esc(s.name)}">Call</a>` : ""}
               <a class="hm-btn hm-btn-ghost dir-btn" href="${H.mapsHref(s)}" target="_blank" rel="noopener" aria-label="Directions to ${H.esc(s.name)}">Directions ↗</a>`}
        </div>
      </div>`;

    return isHero
      ? `<div class="hm-spotlight-kicker"><span>FEATURED SALOON</span><span>${H.esc(s.area)}, ${H.esc(s.city)}</span></div>${mediaBlock}${bodyBlock}`
      : `${mediaBlock}${bodyBlock}`;
  }

  function renderHeroMirror(s) {
    if (!heroMirror) return;
    const match = s || filteredShops()[0];
    if (!match) return;
    heroMirror.innerHTML = buildMirrorCardHTML(match, { isHero: true });
    heroMirror.querySelector("#hero-book")?.addEventListener("click", () => H.openBooking(match));
  }

  const mobileMapBack = document.getElementById("mobile-map-back");
  function setMobileMode(mode) {
    if (mode === "map" && matchMedia("(max-width: 767px)").matches) {
      document.getElementById("atlas-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const isMap = mode === "map";
    body.classList.toggle("mobile-map-mode", isMap);
    if (isMap) setTimeout(() => map.invalidateSize(), 60);
    else closeSheet();
  }
  mobileMapPill?.addEventListener("click", () => setMobileMode("map"));
  mobileMapBack?.addEventListener("click", () => setMobileMode("saloons"));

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

  function setVerified(on) {
    verifiedOnly = !!on;
    verifiedBtn?.setAttribute("aria-pressed", String(verifiedOnly));
    if (verifiedDrawer) verifiedDrawer.hidden = !verifiedOnly;
    body.classList.toggle("verified-focus", verifiedOnly);
    shops.forEach((s) => {
      const el = markers[s.slug]?.getElement();
      if (el) el.classList.toggle("dimmed", verifiedOnly && !isPartner(s));
    });
    renderAll({ preferFirst: true });
  }
  verifiedBtn?.addEventListener("click", () => setVerified(!verifiedOnly));
  verifiedClear?.addEventListener("click", () => setVerified(false));

  function flyToShop(s, zoomLevel = 15, dur = 0.7) {
    const z = Math.max(map.getZoom(), zoomLevel);
    const pt = map.project([s.lat, s.lng], z);
    const offset = isDesktop() ? [110, 0] : [0, Math.min(120, window.innerHeight * 0.16)];
    map.flyTo(map.unproject(pt.add(offset), z), z, { duration: dur });
  }

  const nearBtn = document.getElementById("near");
  if (nearBtn) {
    let meMarker;
    const OSM_PALETTES = [
      { wall: "#1f7a8c", board: "#f6c445", ink: "#1b1b1b" },
      { wall: "#c8372d", board: "#fdf0d5", ink: "#1b1b1b" },
      { wall: "#2a9d8f", board: "#f1faee", ink: "#9d0208" },
      { wall: "#264653", board: "#e9c46a", ink: "#264653" },
      { wall: "#5f0f40", board: "#fb8b24", ink: "#1b1b1b" }
    ];
    const clearLiveMarkers = () => {
      liveShops.forEach((s) => {
        if (markers[s.slug]) {
          shopLayer.removeLayer(markers[s.slug]);
          delete markers[s.slug];
        }
      });
      liveShops = [];
      H.liveShops = [];
    };
    const placeMeMarker = (lat, lng) => {
      const here = L.latLng(lat, lng);
      meMarker?.remove();
      meMarker = L.marker(here, {
        icon: L.divIcon({
          className: "me-pin",
          html: `<div class="me-dot-wrap"><span class="me-dot-ring"></span><span class="me-dot-core"></span><span class="me-dot-lbl">YOU ARE HERE</span></div>`,
          iconSize: [0, 0]
        }),
        zIndexOffset: 1000,
        interactive: false
      }).addTo(map);
      return here;
    };
    const applyDistanceFallback = (lat, lng, note) => {
      userAt = { lat, lng };
      nearStatusText = note;
      selectedCity = "";
      verifiedOnly = false;
      verifiedBtn?.setAttribute("aria-pressed", "false");
      if (verifiedDrawer) verifiedDrawer.hidden = true;
      body.classList.remove("verified-focus");
      syncCityPills();
      renderAll({ preferFirst: true });
      const here = placeMeMarker(lat, lng);
      const nearest = allShops().map((s) => ({ s, d: here.distanceTo([s.lat, s.lng]) })).sort((a, b) => a.d - b.d);
      const b = L.latLngBounds([here, ...nearest.slice(0, 5).filter((n) => n.d < 25000).map((n) => [n.s.lat, n.s.lng])]);
      if (b.getNorthEast().equals(b.getSouthWest())) map.flyTo(here, 14);
      else map.flyToBounds(b, { maxZoom: 15, ...stagePadding() });
      document.getElementById("dir")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const fetchOverpassSalons = async (lat, lng) => {
      const query = `[out:json][timeout:10];(node["shop"~"hairdresser|beauty|barber"](around:5000,${lat},${lng});way["shop"~"hairdresser|beauty|barber"](around:5000,${lat},${lng}););out center 25;`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9500);
      try {
        const res = await fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: "data=" + encodeURIComponent(query),
          signal: ctrl.signal
        });
        if (!res.ok) throw new Error("overpass");
        const data = await res.json();
        const seen = new Set();
        const mapped = [];
        for (let i = 0; i < (data.elements || []).length; i++) {
          const el = data.elements[i];
          const tags = el.tags || {};
          const sLat = Number(el.lat ?? el.center?.lat);
          const sLng = Number(el.lon ?? el.center?.lon);
          if (!Number.isFinite(sLat) || !Number.isFinite(sLng)) continue;
          const dist = calcKm(lat, lng, sLat, sLng);
          if (dist > 5.5) continue;
          const name = (tags.name || tags["name:en"] || (tags.shop === "barber" ? "Neighbourhood Barber Shop" : "Local Hair & Grooming Salon")).trim();
          const key = `${name.toLowerCase()}|${sLat.toFixed(4)}|${sLng.toFixed(4)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
          const area = [street, tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:locality"] || tags["addr:quarter"]].filter(Boolean).join(", ") || tags["addr:full"] || "Near Your Location";
          const city = tags["addr:city"] || tags["addr:town"] || tags["addr:district"] || "Nearby";
          const address = [street, tags["addr:suburb"] || tags["addr:neighbourhood"], city, tags["addr:postcode"]].filter(Boolean).join(", ") || area;
          const shopObj = {
            slug: `osm-${el.type}-${el.id}`,
            osmLive: true,
            name,
            nameLocal: tags["name:hi"] || tags["name:mr"] || tags["name:ta"] || tags["name:te"] || tags["name:kn"] || tags["name:gu"] || tags["name:bn"] || "",
            city,
            area,
            address,
            lat: sLat,
            lng: sLng,
            palette: OSM_PALETTES[mapped.length % OSM_PALETTES.length],
            barber: tags.operator ? { name: tags.operator } : {},
            services: [
              { name: "Haircut", price: 150 },
              { name: "Beard trim / line-up", price: 80 },
              { name: "Head massage (champi)", price: 100 }
            ],
            phone: "",
            whatsapp: ""
          };
          mapped.push({ shopObj, dist });
        }
        mapped.sort((a, b) => a.dist - b.dist);
        return mapped.slice(0, 15).map((x) => x.shopObj);
      } finally {
        clearTimeout(timer);
      }
    };
    nearBtn.onclick = () => {
      if (!navigator.geolocation) {
        clearLiveMarkers();
        applyDistanceFallback(18.92963, 72.83236, "Device GPS unavailable — showing curated saloons sorted from Fort, Mumbai.");
        return H.toast("Location unavailable — sorted curated saloons from Mumbai.");
      }
      const lbl = nearBtn.querySelector("span");
      if (lbl) lbl.textContent = "Locating…";
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude, lng = pos.coords.longitude;
          if (lbl) lbl.textContent = "Searching…";
          clearLiveMarkers();
          try {
            const nearby = await fetchOverpassSalons(lat, lng);
            if (nearby.length) {
              liveShops = nearby;
              H.liveShops = nearby;
              nearby.forEach((s) => addShopMarker(s));
              applyDistanceFallback(lat, lng, `Found ${nearby.length} live barbershops within 5 km via OpenStreetMap · sorted closest first.`);
              H.toast(`Found ${nearby.length} saloons near you ✓`);
            } else {
              applyDistanceFallback(lat, lng, "No OpenStreetMap saloons mapped within 5 km — sorted 20 curated saloons by distance.");
              H.toast("No OSM shops within 5 km — sorted curated saloons.");
            }
          } catch (_) {
            applyDistanceFallback(lat, lng, "Sorted 20 curated saloons by distance from your location.");
            H.toast("Sorted curated saloons near you ✓");
          } finally {
            if (lbl) lbl.textContent = "Near Me";
          }
        },
        () => {
          if (lbl) lbl.textContent = "Near Me";
          clearLiveMarkers();
          applyDistanceFallback(18.92963, 72.83236, "Location access declined — showing curated saloons sorted from Fort, Mumbai.");
          H.toast("Location blocked — sorted curated saloons by distance.");
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    };
  }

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
    }).join("") : `<div class="rail-empty"><p>No saloons match “${H.esc(searchTerm)}”.</p><button class="hm-btn hm-btn-crimson" id="rail-join" type="button">+ List Your Dukaan Free</button></div>`;
    railList.querySelector("#rail-join")?.addEventListener("click", () => H.openJoin("the USTAAD index"));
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

  let y0 = null;
  sheet.addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), { passive: true });
  sheet.addEventListener("touchend", (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) closeSheet(); y0 = null; });

  const dir = document.getElementById("dir");
  const dirList = document.getElementById("dir-list");
  document.getElementById("dir-goal").innerHTML = H.goalHTML();
  const nearNoteEl = document.createElement("div");
  nearNoteEl.className = "near-status-note";
  nearNoteEl.hidden = true;
  dirList?.parentNode?.insertBefore(nearNoteEl, dirList);

  function renderDir() {
    if (nearNoteEl) {
      if (nearStatusText) {
        nearNoteEl.hidden = false;
        nearNoteEl.innerHTML = `<span>${H.esc(nearStatusText)}</span><button type="button" class="verified-link" id="near-reset">Reset</button>`;
        nearNoteEl.querySelector("#near-reset")?.addEventListener("click", () => {
          userAt = null;
          nearStatusText = "";
          liveShops.forEach((s) => {
            if (markers[s.slug]) {
              shopLayer.removeLayer(markers[s.slug]);
              delete markers[s.slug];
            }
          });
          liveShops = [];
          H.liveShops = [];
          renderAll({ preferFirst: true });
        });
      } else {
        nearNoteEl.hidden = true;
        nearNoteEl.innerHTML = "";
      }
    }
    const list = filteredShops();
    dirList.innerHTML = list.length ? list.map((s) => {
      const st = H.status(s);
      const svcs = (s.services || []).slice(0, 3);
      return `<article class="hm-row">
        <a class="ledger-thumb" href="#pass=${H.esc(s.slug)}" data-pass="${H.esc(s.slug)}" aria-label="${H.esc(s.name)}">
          ${H.heroMedia(s)}
        </a>
        <div class="ledger-top-tags">
          <span class="ledger-serial">${H.esc(H.serialCode(s))}</span>
          ${s.osmLive ? `<span class="hm-stamp">LIVE NEARBY</span>` : (isPartner(s) ? `<span class="hm-stamp">★ BAXA VERIFIED USTAAD</span>` : "")}
        </div>
        <div class="ledger-identity">
          ${H.localName(s) ? `<span class="hi" style="font-family:${H.esc(H.signFont(s))}">${H.esc(H.localName(s))}</span>` : ""}
          <h3><a href="#pass=${H.esc(s.slug)}" data-pass="${H.esc(s.slug)}">${H.esc(s.name)}</a></h3>
          <div class="where">${H.esc(s.area)}, ${H.esc(s.city)}${s.barber?.name ? ` · ${H.esc(s.barber.name)}` : ""}</div>
          ${st ? `<div class="status"><span class="live-dot ${st.open ? "" : "off"}"></span>${H.esc(st.label)}</div>` : `<div class="status"><span class="live-dot"></span>${s.osmLive ? "OpenStreetMap live listing" : "Open neighbourhood club"}</div>`}
          ${userAt ? `<div class="km-row"><span class="km-text">${kmText(km(s))}</span><a class="km-dir" href="${H.mapsHref(s)}" target="_blank" rel="noopener">Directions ↗</a></div>` : ""}
        </div>
        <div class="ledger-rates">
          ${svcs.length
            ? `<ul class="ledger-rates-list">${svcs.map((x) => `<li><span>${H.esc(x.name)}</span><i class="dots" aria-hidden="true"></i><b>${H.esc(H.priceText(x.price))}</b></li>`).join("")}</ul>`
            : `<div class="ledger-rate-ask">Printed rates on pass · Tap Book Chair</div>`}
        </div>
        <div class="ledger-actions">
          <button class="ledger-book" type="button" data-book="${H.esc(s.slug)}">Book Chair on WhatsApp</button>
          ${s.phone ? `<a class="ledger-link" href="${H.telHref(s)}">Call</a>` : ""}
          <a class="ledger-link" href="${H.mapsHref(s)}" target="_blank" rel="noopener">Directions ↗</a>
          <a class="ledger-link ledger-pass" href="#pass=${H.esc(s.slug)}" data-pass="${H.esc(s.slug)}">Open Pass →</a>
        </div>
      </article>`;
    }).join("") : `<p class="empty">No shop found for “${H.esc(searchTerm)}”.<br><br><button class="hm-btn hm-btn-crimson" id="dir-join" type="button">+ List Your Dukaan Free</button></p>`;
    dirList.querySelector("#dir-join")?.addEventListener("click", () => H.openJoin("the USTAAD directory"));
  }

  dirList.addEventListener("click", (e) => {
    const bk = e.target.closest("[data-book]");
    if (bk) return H.openBooking(H.bySlug(bk.dataset.book));
  });

  function openPassDrawer(s) {
    if (!passDrawer || !s) return;
    const st = H.status(s);
    const b = s.barber || {};
    const years = b.since ? new Date().getFullYear() - b.since : null;
    const today = H.today();
    const photos = s.photos || [];
    const svcs = s.services || [];
    const hoursHTML = s.hours ? H.DAYS.map((d) => {
      const v = s.hours[d];
      return `<div class="${d === today ? "today" : ""} ${v ? "" : "closed"}"><span class="d">${H.DAY_LABEL[d]}</span><span class="t">${H.esc(H.fmtShifts(v))}</span></div>`;
    }).join("") : "";

    passDrawer.innerHTML = `
      <header class="hm-pass-top">
        <button class="hm-btn hm-btn-ghost" type="button" id="pass-close">← Back to Saloons</button>
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="hm-btn hm-btn-ghost" type="button" id="pass-share">Share</button>
          <button class="hm-btn hm-btn-crimson" type="button" id="pass-book">Book Chair</button>
        </div>
      </header>
      <div class="hm-pass-inner">
        <div class="hm-pass-hero">
          <div>
            <div class="pass-meta">
              <span class="hm-stamp">PARCHI ${H.esc(H.serialCode(s))} · BAXA</span>
              ${s.osmLive ? `<span class="verified-stamp">LIVE NEARBY · OPENSTREETMAP</span>` : (isPartner(s) ? `<span class="verified-stamp">★ BAXA VERIFIED USTAAD</span>` : "")}
              ${H.startingRate(s) ? `<span class="rate-badge">FROM ${H.esc(H.startingRate(s))}</span>` : ""}
            </div>
            <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:var(--muted);margin-bottom:6px;">
              ${H.esc(s.area)}, ${H.esc(s.city)}
            </div>
            <h1 style="margin:0 0 6px;font-family:var(--f-display);font-size:clamp(30px,5vw,48px);line-height:1.05;">${H.esc(s.name)}</h1>
            ${H.localName(s) ? `<div style="font-family:${H.esc(H.signFont(s))};font-size:22px;font-weight:700;color:var(--crimson);margin-bottom:8px;">${H.esc(H.localName(s))}</div>` : ""}
            ${s.tagline ? `<p style="margin:0 0 12px;color:var(--muted);font-size:16px;">${H.esc(s.tagline)}</p>` : ""}
            <div class="status" style="margin-bottom:16px;"><span class="live-dot ${st && !st.open ? "off" : ""}"></span>${H.esc(st ? st.label : (s.osmLive ? "Live nearby listing" : "Verified Neighbourhood Saloon"))}</div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button class="hm-btn hm-btn-wa" type="button" id="pass-wa">Book Chair on WhatsApp</button>
              ${s.phone ? `<a class="hm-btn hm-btn-ghost" href="${H.telHref(s)}">Call ${H.esc(s.phone)}</a>` : ""}
              <a class="hm-btn hm-btn-ghost" href="${H.mapsHref(s)}" target="_blank" rel="noopener">Directions ↗</a>
            </div>
          </div>
          <div style="display:grid;gap:12px;justify-items:center;">
            <div class="hm-plate" style="width:68px;">
              <img class="hm-seal" src="assets/img/wax-seal-1945.webp" alt="">
            </div>
            <div class="hm-pass-media" style="width:100%;">
              ${H.heroMedia(s)}
            </div>
          </div>
        </div>

        <div class="hm-pass-grid">
          <div>
            <h2 class="eyebrow">Printed Heritage Rate Card</h2>
            ${svcs.length
              ? `<div class="ratecard"><ul>${svcs.map((x) => `<li><button type="button" data-pass-svc="${H.esc(x.name)}"><span>${H.esc(x.name)}</span><span class="dots"></span><span class="pr">${H.esc(H.priceText(x.price))}</span></button></li>`).join("")}</ul></div>`
              : `<p style="color:var(--muted);">Call or WhatsApp ${H.esc(s.name)} for today's service rates and timings.</p>`}
            ${s.ratesNote ? `<p style="font-size:12px;color:var(--muted);margin-top:8px;">${H.esc(s.ratesNote)}</p>` : ""}
          </div>
          <div>
            <h2 class="eyebrow">Address &amp; Opening Hours</h2>
            <p style="margin:0 0 8px;font-weight:600;">${H.esc(s.address || `${s.area}, ${s.city}`)}</p>
            ${s.landmark ? `<p style="margin:0 0 12px;font-size:13.5px;color:var(--muted);">Landmark: ${H.esc(s.landmark)}</p>` : ""}
            ${hoursHTML ? `<div class="hours">${hoursHTML}</div>` : `<p style="color:var(--muted);font-size:13.5px;">Timings vary · confirm on WhatsApp before visiting.</p>`}
          </div>
        </div>

        ${b.name ? `<div style="padding:22px 0;border-bottom:1px solid var(--line);">
          <h2 class="eyebrow">Meet The Master Barber</h2>
          <h3 style="margin:0 0 4px;font-family:var(--f-display);font-size:24px;line-height:1.05;">${H.esc(b.name)}${years ? ` · ${years} saal se ustara` : ""}</h3>
          ${s.knownFor ? `<p style="margin:6px 0;color:var(--muted);"><strong>Known for:</strong> ${H.esc(s.knownFor)}</p>` : ""}
          ${b.knownFor?.length ? `<p style="margin:6px 0;color:var(--muted);"><strong>Specialties:</strong> ${b.knownFor.map(H.esc).join(" · ")}</p>` : ""}
          ${b.quote ? `<blockquote class="quote"><p>${H.esc(b.quote)}</p><cite>— ${H.esc(b.name)}</cite></blockquote>` : ""}
        </div>` : ""}

        ${photos.length ? `<div style="padding-top:22px;">
          <h2 class="eyebrow">Dukaan Ki Jhalak (Tap to enlarge)</h2>
          <div class="hm-pass-gallery">${photos.map((p, i) => `<figure data-pass-photo="${i}"><img referrerpolicy="no-referrer" src="${H.esc(p.src)}" alt="${H.esc(p.caption || s.name)}" loading="lazy">${p.caption ? `<figcaption>${H.esc(p.caption)}</figcaption>` : ""}</figure>`).join("")}</div>
        </div>` : ""}
      </div>`;

    passDrawer.classList.add("open");
    passDrawer.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
    passDrawer.scrollTop = 0;

    passDrawer.querySelector("#pass-close")?.addEventListener("click", closePassDrawer);
    passDrawer.querySelector("#pass-share")?.addEventListener("click", () => H.share(s));
    passDrawer.querySelector("#pass-book")?.addEventListener("click", () => H.openBooking(s));
    passDrawer.querySelector("#pass-wa")?.addEventListener("click", () => H.openBooking(s));
    passDrawer.querySelectorAll("[data-pass-svc]").forEach((btn) => btn.addEventListener("click", () => H.openBooking(s, btn.dataset.passSvc)));
    passDrawer.querySelectorAll("[data-pass-photo]").forEach((fig) => fig.addEventListener("click", () => H.lightbox(photos, +fig.dataset.passPhoto)));
  }

  function closePassDrawer() {
    if (!passDrawer?.classList.contains("open")) return;
    passDrawer.classList.remove("open");
    passDrawer.setAttribute("aria-hidden", "true");
    body.style.overflow = "";
    if (location.hash.startsWith("#pass=")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-pass]");
    if (!link) return;
    const slug = link.dataset.pass;
    const s = H.bySlug(slug);
    if (s) {
      e.preventDefault();
      if (location.hash !== `#pass=${slug}`) location.hash = `pass=${slug}`;
      openPassDrawer(s);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (passDrawer?.classList.contains("open")) closePassDrawer();
    else if (active) closeSheet();
    else if (body.classList.contains("mobile-map-mode")) setMobileMode("saloons");
  });

  function handleHashRoute() {
    const hp = new URLSearchParams(location.hash.slice(1));
    const passSlug = hp.get("pass");
    if (passSlug && H.bySlug(passSlug)) {
      openPassDrawer(H.bySlug(passSlug));
      return;
    }
    if (passDrawer?.classList.contains("open")) closePassDrawer();
    if (hp.has("list")) setTimeout(() => dir?.scrollIntoView({ behavior: "smooth", block: "start" }), 180);
    if (hp.get("shop") && H.bySlug(hp.get("shop"))) {
      const target = H.bySlug(hp.get("shop"));
      setTimeout(() => {
        document.getElementById("atlas-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
        openSheet(target);
      }, 240);
    } else if (hp.get("city") && cities[hp.get("city")]) {
      setTimeout(() => selectCity(hp.get("city"), { focusMap: true }), 240);
    }
  }
  addEventListener("hashchange", handleHashRoute);

  document.getElementById("list-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    dir?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function renderAll({ preferFirst = false } = {}) {
    if (preferFirst) {
      const list = filteredShops();
      const defaultPick = (!selectedCity && !searchTerm && !verifiedOnly)
        ? (H.bySlug("grand-hair-dressers-demo") || list[0])
        : list[0];
      renderHeroMirror(defaultPick);
    }
    renderRail();
    renderDir();
  }
  window.USTAAD_UI = { selectCity, shops, getCity: () => selectedCity, openPassDrawer, openSheet, closeSheet, map };

  renderAll({ preferFirst: true });
  H.animateIn(dir);
  handleHashRoute();

  if (!reduce) {
    let lenis = null;
    if (window.Lenis && !isDemo) {
      lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      if (window.gsap && window.ScrollTrigger) {
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
      }
      document.querySelectorAll('a[href^="#"]').forEach((a) => {
        const id = a.getAttribute("href");
        if (!id || id === "#" || id.startsWith("#pass=") || id.startsWith("#shop=") || id.startsWith("#city=")) return;
        a.addEventListener("click", (ev) => {
          const target = document.querySelector(id);
          if (target) { ev.preventDefault(); lenis.scrollTo(target, { offset: -64 }); }
        });
      });
    }

    if (window.gsap) {
      if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
      const heroLines = document.querySelectorAll(".gsap-reveal .line-inner");
      if (heroLines.length) {
        gsap.from(heroLines, { y: 20, opacity: 0, duration: 0.85, ease: "power4.out", clearProps: "transform,opacity" });
      }
      if (window.ScrollTrigger) {
        document.querySelectorAll(".gsap-reveal-head").forEach((el) => {
          gsap.from(el, {
            y: 22, opacity: 0, duration: 0.8, ease: "power4.out", clearProps: "transform,opacity",
            scrollTrigger: { trigger: el, start: "top 90%", once: true }
          });
        });
      }
    }
  }
})();
