/* HOMIES — shared helpers: shop lookup, hours, painted art, music pill, clock. */
(function () {
  const H = (window.HOMIES = {});
  const CFG = window.HOMIES_CONFIG || {};
  const SHOPS = window.HOMIES_SHOPS || [];
  H.cfg = CFG;
  // a demo entry (demoOf: <slug>) stands in for that real shop on the map and in the directory
  H.shops = SHOPS.filter((s) => !SHOPS.some((d) => d.demoOf === s.slug));

  H.esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  H.bySlug = (slug) => SHOPS.find((s) => s.slug === slug);
  // links look like /mumbai/grand-hair-dressers/ (rules in assets/js/paths.js)
  H.shopPath = (shop) => window.HOMIES_PATHS.shopPath(shop);
  // share the address the site is actually running on (local, tunnel or the real domain)
  H.siteBase = /^https?:$/.test(location.protocol) ? new URL("./", document.baseURI).href : CFG.siteUrl + "/";
  H.shopUrl = (shop) => H.siteBase + H.shopPath(shop);
  H.digits = (s) => String(s || "").replace(/\D/g, "");
  H.waNumber = (shop) => H.digits(shop.whatsapp) || H.digits(shop.phone);
  H.telHref = (shop) => "tel:" + String(shop.phone || "").replace(/[^\d+]/g, "");
  // exact pin → navigate to coordinates; best-guess pin → let Google find the shop by name + address
  H.mapsHref = (shop) => shop.mapsUrl || (shop.approx || !Number.isFinite(shop.lat)
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.name}, ${shop.address || shop.area + ", " + shop.city}`)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lng}`);
  H.localName = (shop) => shop.nameLocal || shop.nameHi || "";
  // signboard font per script (all Google Fonts, loaded in the page <head>)
  const SIGN_FONTS = { hi: "'Yatra One'", gu: "'Baloo Bhai 2'", bn: "'Baloo Da 2'", ta: "'Baloo Thambi 2'", kn: "'Baloo Tamma 2'", te: "'Baloo Tammudu 2'" };
  H.signFont = (shop) => `${SIGN_FONTS[shop.script] || SIGN_FONTS.hi}, 'Noto Sans Devanagari', serif`;
  H.FONT_URL = "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600..800;1,9..144,600..800&family=JetBrains+Mono:wght@500;600;700&family=Noto+Sans+Devanagari:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Yatra+One&family=Baloo+Bhai+2:wght@700&family=Baloo+Da+2:wght@700&family=Baloo+Thambi+2:wght@700&family=Baloo+Tamma+2:wght@700&family=Baloo+Tammudu+2:wght@700&display=swap";
  H.priceText = (p) => (typeof p === "number" ? `₹${p}` : String(p).replace(/^from\s*/i, "from ₹"));
  H.startingRate = (shop) => {
    const svcs = (shop?.services || []).filter((x) => x && x.price !== "" && x.price !== "Ask");
    if (!svcs.length) return null;
    const cut = svcs.find((x) => /haircut/i.test(x.name)) || svcs[0];
    return H.priceText(cut.price);
  };
  H.serialCode = (shop) => {
    const idx = Math.max(1, H.shops.findIndex((x) => x.slug === shop.slug) + 1);
    return `NO. ${String(idx).padStart(2, "0")}`;
  };

  /* ---------- Hours (always Indian time) ---------- */
  const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  H.DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  H.DAY_LABEL = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
  function istNow() {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date()).map((x) => [x.type, x.value])
    );
    return { day: p.weekday.toLowerCase().slice(0, 3), mins: +p.hour * 60 + +p.minute };
  }
  const toMins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  H.shifts = (v) => (!v ? [] : Array.isArray(v[0]) ? v : [v]);
  H.fmtTime = (t) => {
    let [h, m] = t.split(":").map(Number);
    const ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12;
    return m ? `${h}:${String(m).padStart(2, "0")}${ap}` : `${h}${ap}`;
  };
  H.fmtShifts = (v) => (!v ? "Closed" : H.shifts(v).map(([a, b]) => `${H.fmtTime(a)} – ${H.fmtTime(b)}`).join(", "));
  H.today = () => istNow().day;
  H.status = (shop) => {
    if (!shop.hours) return null; // hours not collected yet
    const { day, mins } = istNow();
    const sh = H.shifts(shop.hours?.[day]);
    for (const [a, b] of sh) {
      if (mins >= toMins(a) && mins < toMins(b)) {
        const left = toMins(b) - mins;
        return { open: true, label: left <= 45 ? `Closing soon · ${H.fmtTime(b)}` : `Open · till ${H.fmtTime(b)}` };
      }
    }
    const next = sh.find(([a]) => toMins(a) > mins);
    if (next) return { open: false, label: `Closed · opens ${H.fmtTime(next[0])}` };
    for (let i = 1; i <= 7; i++) {
      const d = DAYS[(DAYS.indexOf(day) + i) % 7];
      const s = H.shifts(shop.hours?.[d])[0];
      if (s) return { open: false, label: `Closed · opens ${i === 1 ? "tomorrow" : H.DAY_LABEL[d]} ${H.fmtTime(s[0])}` };
    }
    return { open: false, label: "Closed" };
  };

  /* ---------- Hand-painted shopfront (used until real photos arrive) ---------- */
  H.shopfrontSVG = (shop, opts = {}) => {
    const p = shop.palette || { wall: "#c8372d", board: "#f6c445", ink: "#1b1b1b" };
    const id = "g" + Math.random().toString(36).slice(2, 8);
    const local = H.localName(shop) || shop.name;
    const hi = H.esc(local);
    const en = H.esc(shop.name.toUpperCase());
    const wide = { ta: 0.95, te: 0.8, kn: 0.8, bn: 0.7, gu: 0.66 }[shop.script] || 0.62;
    // long names wrap onto two painted lines instead of shrinking to nothing
    const words = local.split(" ");
    let lines = [local];
    if ([...local].length > 16 && words.length > 1) {
      let best = 1, diff = Infinity;
      for (let i = 1; i < words.length; i++) {
        const d = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
        if (d < diff) { diff = d; best = i; }
      }
      lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
    }
    const longest = Math.max(...lines.map((l) => [...l].length));
    const two = lines.length > 1;
    const hiSize = Math.min(two ? 38 : 78, Math.round(620 / Math.max(4, longest * wide)));
    // English line: squeeze long names to fit the board instead of running off it
    const enFit = en.length > 20 ? ` textLength="580" lengthAdjust="spacingAndGlyphs"` : "";
    const signFont = H.esc(H.signFont(shop)).replace(/&#39;/g, "'");
    const stripes = Array.from({ length: 12 }, (_, i) =>
      `<path d="M${i * 70} 250 L${i * 70 + 35} 250 L${i * 70 + 30} 300 Q${i * 70 + 17} 315 ${i * 70 + 5} 300 Z" fill="${i % 2 ? p.board : "#fffaf0"}"/>`).join("");
    return `<svg viewBox="${opts.viewBox || "0 0 800 600"}" preserveAspectRatio="${opts.fit || "xMidYMin slice"}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${H.esc(shop.name)} shopfront">
  <defs>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb35c"/><stop offset=".6" stop-color="#ff7a59"/><stop offset="1" stop-color="#c8475a"/></linearGradient>
    <filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="${id}r"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
  </defs>
  <rect width="800" height="600" fill="url(#${id}s)"/>
  <g fill="#7a2f3b" opacity=".55"><rect x="0" y="40" width="120" height="200"/><rect x="640" y="20" width="160" height="230"/><rect x="560" y="90" width="90" height="160"/><circle cx="690" cy="60" r="10" fill="#ffd27d"/></g>
  <g fill="#2f6b3f" opacity=".85"><ellipse cx="60" cy="210" rx="90" ry="60"/><ellipse cx="760" cy="200" rx="80" ry="70"/></g>
  <rect x="40" y="90" width="720" height="520" fill="${p.wall}"/>
  <rect x="40" y="90" width="720" height="520" filter="url(#${id}n)" fill="${p.wall}"/>
  <g filter="url(#${id}r)">
    <rect x="80" y="110" width="640" height="140" rx="6" fill="${p.board}" stroke="${p.ink}" stroke-width="6"/>
    <rect x="94" y="124" width="612" height="112" rx="3" fill="none" stroke="${p.ink}" stroke-width="2" stroke-dasharray="2 8" opacity=".6"/>
    ${lines.length === 1
      ? `<text x="400" y="${190 - (hiSize - 60) / 4}" text-anchor="middle" font-family="${signFont}" font-weight="${shop.script && shop.script !== "hi" ? 700 : 400}" font-size="${hiSize}" fill="${p.ink}">${hi}</text>`
      : lines.map((l, i) => `<text x="400" y="${i === 0 ? 150 : 150 + hiSize * 1.1}" text-anchor="middle" font-family="${signFont}" font-weight="${shop.script && shop.script !== "hi" ? 700 : 400}" font-size="${hiSize}" fill="${p.ink}">${H.esc(l)}</text>`).join("")}
    <text x="400" y="${two ? 236 : 226}" text-anchor="middle" font-family="'Anton','Impact',sans-serif" font-size="${two ? 19 : 22}" letter-spacing="${enFit ? 2 : 6}"${enFit} fill="${p.ink}" opacity=".85">${en}</text>
  </g>
  ${stripes}
  <rect x="120" y="320" width="560" height="280" fill="#1d1612"/>
  <rect x="120" y="320" width="560" height="280" fill="#3a2a20" opacity=".5"/>
  <g opacity=".95">
    <rect x="160" y="350" width="140" height="110" rx="4" fill="#9fd4d0" opacity=".35" stroke="#e8d6b0" stroke-width="4"/>
    <rect x="500" y="350" width="140" height="110" rx="4" fill="#9fd4d0" opacity=".35" stroke="#e8d6b0" stroke-width="4"/>
    <path d="M370 600 V470 q0-30 30-30 h20 q30 0 30 30 V600" fill="#c1121f"/>
    <rect x="340" y="520" width="140" height="22" rx="8" fill="#7d0a12"/>
    <circle cx="410" cy="400" r="34" fill="#f1d6b8"/>
    <path d="M376 392 q34-46 68 0 q-6-34-34-34 q-28 0-34 34z" fill="#1b1b1b"/>
  </g>
  <g transform="translate(700 330)">
    <rect x="0" y="0" width="34" height="200" rx="17" fill="#fff"/>
    <clipPath id="${id}c"><rect x="0" y="0" width="34" height="200" rx="17"/></clipPath>
    <g clip-path="url(#${id}c)">${Array.from({ length: 9 }, (_, i) => `<path d="M-20 ${i * 30} L60 ${i * 30 - 40} L60 ${i * 30 - 25} L-20 ${i * 30 + 15}Z" fill="${i % 2 ? "#1d4ed8" : "#dc2626"}"/>`).join("")}</g>
    <circle cx="17" cy="-6" r="14" fill="#f6c445"/>
  </g>
  <rect width="800" height="600" filter="url(#${id}n)" fill="#000" opacity=".5"/>
</svg>`;
  };

  /* Portrait placeholder: stamped architectural barber monogram (no clip-art avatars). */
  H.portraitSVG = (shop) => {
    const initials = H.esc((shop.barber?.name || shop.name).split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase());
    const serial = H.esc(H.serialCode(shop));
    return `<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${H.esc(shop.barber?.name || shop.name)} monogram">
  <rect width="400" height="480" fill="#F4EFE6"/>
  <rect x="20" y="20" width="360" height="440" fill="#FFFDF8" stroke="#1A1613" stroke-width="2.5"/>
  <rect x="34" y="34" width="332" height="412" fill="none" stroke="#B8862D" stroke-width="1.5" stroke-dasharray="4 4"/>
  <circle cx="200" cy="215" r="108" fill="none" stroke="#1A1613" stroke-width="2"/>
  <circle cx="200" cy="215" r="96" fill="none" stroke="#C1272D" stroke-width="1.2"/>
  <text x="200" y="244" text-anchor="middle" font-family="'Fraunces',Georgia,serif" font-weight="700" font-style="italic" font-size="92" fill="#1A1613">${initials}</text>
  <line x1="80" y1="362" x2="320" y2="362" stroke="#1A1613" stroke-width="1.5"/>
  <text x="200" y="394" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-weight="700" font-size="16" letter-spacing="3" fill="#C1272D">MASTER BARBER</text>
  <text x="200" y="422" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-weight="600" font-size="13" letter-spacing="2" fill="#6B5E52">PARCHI ${serial} · EST. 1945</text>
</svg>`;
  };

  /* Media for a slot: real photo if provided, painted art otherwise. */
  H.heroMedia = (shop, opts) => {
    const ph = (shop.photos || [])[0];
    return ph ? `<img referrerpolicy="no-referrer" src="${H.esc(ph.src)}" alt="${H.esc(ph.caption || shop.name)}" loading="eager">` : H.shopfrontSVG(shop, opts);
  };

  /* ---------- Map tiles (Esri Light Gray for sunlit paper / Esri Dark Gray for Late-Night Espresso) ---------- */
  const TILES = {
    light: { base: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
             labels: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
             maxZoom: 16, attribution: "Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors" },
    dark: { base: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
            labels: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
            maxZoom: 16, attribution: "Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors" }
  };
  H.addTiles = (map) => {
    const attribution = "Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors", maxZoom = 16;
    let layers = [];
    const paint = () => {
      layers.forEach((l) => map.removeLayer(l));
      const t = CFG.tiles || TILES[H.theme()];
      layers = [L.tileLayer(t.base, { maxZoom: t.maxZoom || maxZoom, attribution: t.attribution || attribution }).addTo(map)];
      if (t.labels) layers.push(L.tileLayer(t.labels, { maxZoom: t.maxZoom || maxZoom, pane: "overlayPane", className: "tile-labels" }).addTo(map));
    };
    paint();
    addEventListener("homies:theme", paint);
    map.setMaxZoom((CFG.tiles && CFG.tiles.maxZoom) || maxZoom);
  };

  /* ---------- Sunlit Shaving-Lather Paper (default) / Warm Walnut contrast toggle ---------- */
  H.theme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  H.setTheme = (t) => {
    const root = document.documentElement;
    root.classList.add("theme-anim");
    root.dataset.theme = t;
    try { localStorage.setItem("homies.paperTheme", t); } catch (e) {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#0D111A" : "#F6F1E7");
    dispatchEvent(new Event("homies:theme"));
    setTimeout(() => root.classList.remove("theme-anim"), 400);
  };
  H.themeButton = (el) => {
    if (!el) return;
    el.innerHTML = '<svg class="moon" viewBox="0 0 24 24"><path d="M12.3 22A10 10 0 0 1 9.1 2.6a1 1 0 0 1 1.2 1.3A7.5 7.5 0 0 0 20 13.7a1 1 0 0 1 1.3 1.2A10 10 0 0 1 12.3 22z"/></svg><svg class="sun" viewBox="0 0 24 24"><path d="M12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zM11 1h2v3h-2zm0 19h2v3h-2zM3.5 4.9l1.4-1.4L7 5.6 5.6 7zm12.9 12.9 1.4-1.4 2.1 2.1-1.4 1.4zM1 11h3v2H1zm19 0h3v2h-3zM5.6 17 7 18.4l-2.1 2.1-1.4-1.4zM18.4 7 17 5.6l2.1-2.1 1.4 1.4z"/></svg><span class="theme-lbl"></span>';
    const label = () => {
      const light = H.theme() === "light";
      el.setAttribute("aria-label", light ? "Switch to night mode" : "Switch to day mode");
      const lbl = el.querySelector(".theme-lbl");
      if (lbl) lbl.textContent = light ? "NIGHT" : "DAY";
    };
    label();
    el.onclick = () => { H.setTheme(H.theme() === "light" ? "dark" : "light"); label(); };
  };

  /* ---------- Optional clock helper (guarded when removed from editorial masthead) ---------- */
  H.mountClock = (el) => {
    if (!el) return;
    const tick = () => {
      const t = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date());
      const [hm, ap] = t.split(" ");
      const [h, m] = hm.split(":");
      el.innerHTML = `${h}<span class="blink">:</span>${m}<span class="ap">${(ap || "").toLowerCase()}</span>`;
    };
    tick(); setInterval(tick, 15000);
  };

  /* ---------- Share ---------- */
  H.share = async (shop) => {
    const url = H.shopUrl(shop);
    const text = `${shop.name} — ${shop.area}, ${shop.city}. Check out their page on HOMIES 💈`;
    if (navigator.share) { try { await navigator.share({ title: shop.name, text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    window.open(`https://wa.me/?text=${encodeURIComponent(text + "\n" + url)}`, "_blank", "noopener");
  };

  /* ---------- Music pill (hidden YouTube player, like saloon.wtf) ---------- */
  H.mountMusic = (root) => {
    const tracks = CFG.music || [];
    if (!tracks.length || !root) return;
    let i = 0, player = null, ready = false, wantPlay = false;
    const store = (k, v) => { try { v === undefined ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (_) {} };
    const load = (k) => { try { return sessionStorage.getItem(k); } catch (_) { return null; } };
    i = Math.min(+(load("homies.track") || 0), tracks.length - 1);
    const startAt = Math.floor(+(load("homies.pos") || 0));
    root.innerHTML = `
      <div class="music" data-state="paused">
        <button class="disc" aria-label="Play music"><img alt="" src=""><span class="hole"></span></button>
        <div class="meta"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b class="title"></b><small class="artist"></small></div>
        <button class="pp" aria-label="Play music"><svg viewBox="0 0 24 24" class="i-play"><path d="M8 5v14l11-7z"/></svg><svg viewBox="0 0 24 24" class="i-pause"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>
        <div class="yt" aria-hidden="true"><div id="homies-yt"></div></div>
      </div>`;
    const box = root.querySelector(".music");
    const paint = () => {
      const t = tracks[i];
      box.querySelector("img").src = `https://i.ytimg.com/vi/${t.youtubeId}/hqdefault.jpg`;
      box.querySelector(".title").textContent = t.title;
      box.querySelector(".artist").textContent = t.artist || "Desi radio";
    };
    paint();
    const setState = (s) => { box.dataset.state = s; box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-label", s === "playing" ? "Pause music" : "Play music")); };
    const ensureApi = () => {
      if (window.YT?.Player) return Promise.resolve();
      return new Promise((res) => {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { prev && prev(); res(); };
        const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
      });
    };
    const create = async () => {
      setState("loading");
      await ensureApi();
      player = new YT.Player("homies-yt", {
        width: 1, height: 1, videoId: tracks[i].youtubeId,
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, start: startAt },
        events: {
          onReady: (e) => { ready = true; if (wantPlay) e.target.playVideo(); },
          onStateChange: (e) => {
            if (e.data === 1) setState("playing");
            else if (e.data === 2) setState("paused");
            else if (e.data === 0) { i = (i + 1) % tracks.length; store("homies.track", i); store("homies.pos", 0); paint(); player.loadVideoById(tracks[i].youtubeId); }
          },
          onError: () => setState("paused")
        }
      });
    };
    const toggle = () => {
      if (!player) { wantPlay = true; create(); return; }
      if (!ready) return;
      player.getPlayerState() === 1 ? player.pauseVideo() : player.playVideo();
    };
    box.querySelectorAll("button").forEach((b) => b.addEventListener("click", toggle));
    // remember position so the song carries on (after one tap) when moving map → shop page
    setInterval(() => { if (player && ready && player.getCurrentTime) store("homies.pos", player.getCurrentTime()); }, 2000);
  };

  /* ---------- Network goal (100 shops before we monetise) ---------- */
  H.goal = CFG.goal || 100;
  H.cities = () => [...new Set(SHOPS.map((s) => s.city))];
  H.goalHTML = () => {
    const n = SHOPS.length, pct = Math.min(100, Math.round((n / H.goal) * 100));
    return `<div class="goal" style="--pct:${pct}%">
      <div class="goal-top">
        <b><span class="count-up" data-to="${n}">0</span><small>/${H.goal}</small></b>
        <span>MISSION ${H.goal} · ${H.cities().length} CITIES · VERIFIED SALOONS</span>
      </div>
      <div class="goal-bar"><i></i></div>
      <div class="goal-ticks" aria-hidden="true"><span>00</span><span>25</span><span>50</span><span>75</span><span>${H.goal}</span></div>
    </div>`;
  };

  /* ---------- Count-up numbers + reveal on scroll ---------- */
  H.animateIn = (root = document) => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = (el) => {
      const to = +el.dataset.to; if (reduce || !to) { el.textContent = to; return; }
      const t0 = performance.now(), dur = 1100;
      const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const els = root.querySelectorAll(".rv:not(.in), .count-up:not([data-done]), .goal:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach((el) => { el.classList.add("in"); el.classList.contains("count-up") && count(el); }); return; }
    const io = new IntersectionObserver((es) => es.forEach((x) => {
      if (!x.isIntersecting) return;
      const el = x.target; io.unobserve(el);
      if (el.classList.contains("count-up")) { el.dataset.done = 1; count(el); } else el.classList.add("in");
    }), { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  };

  /* ---------- Bottom-sheet modal (used by booking + free signup) ---------- */
  H.modal = (html, { onMount, className = "" } = {}) => {
    document.querySelector(".modal")?.remove();
    const wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.innerHTML = `<div class="modal-bg"></div><div class="modal-card ${className}" role="dialog" aria-modal="true"><div class="grab"></div><button class="x" aria-label="Close">×</button>${html}</div>`;
    document.body.appendChild(wrap);
    const close = () => { wrap.classList.remove("open"); setTimeout(() => wrap.remove(), 350); document.removeEventListener("keydown", esc); };
    const esc = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", esc);
    wrap.querySelector(".modal-bg").onclick = close;
    wrap.querySelector(".x").onclick = close;
    let y0 = null; const card = wrap.querySelector(".modal-card");
    card.querySelector(".grab").addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), { passive: true });
    card.querySelector(".grab").addEventListener("touchend", (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 60) close(); y0 = null; });
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("open")));
    onMount && onMount(card, close);
    return close;
  };
  const chipsHTML = (name, opts, sel) => opts.map((o) => `<label class="opt"><input type="radio" name="${name}" value="${H.esc(o.v ?? o)}" ${o.v === sel || o === sel ? "checked" : ""}><span>${H.esc(o.l ?? o)}</span></label>`).join("");
  const waOpen = (num, text) => window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`, "_blank", "noopener");

  /* ---------- Free mini-site signup → WhatsApp to the HOMIES team ---------- */
  H.openJoin = (from) => {
    const cities = H.cities();
    H.modal(`
      <div class="modal-head"><span class="free">FREE</span><h3>Apni dukaan ka page,<br><em>bilkul free.</em></h3>
      <p>Get your shop on the HOMIES map with its own link to share with customers. No charges for early shops.</p></div>
      ${H.goalHTML()}
      <form class="form" id="join-form">
        <label>Shop name<input name="shop" required autocomplete="organization" placeholder="e.g. Raju Hair Art"></label>
        <label>Owner / barber name<input name="owner" required autocomplete="name"></label>
        <div class="two"><label>City<input name="city" required list="homies-cities" placeholder="City"></label>
        <label>Area<input name="area" placeholder="Locality"></label></div>
        <datalist id="homies-cities">${cities.map((c) => `<option value="${H.esc(c)}">`).join("")}</datalist>
        <label>WhatsApp number<input name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="98xxxxxxxx"></label>
        <fieldset><legend>Chairs</legend>
          <div class="stepper" data-stepper>
            <button type="button" class="step-btn" data-step="-1" aria-label="Decrease chairs">−</button>
            <input type="hidden" name="chairs" value="2">
            <span class="step-val" id="join-chairs-val">2</span>
            <button type="button" class="step-btn" data-step="1" aria-label="Increase chairs">+</button>
          </div>
        </fieldset>
        <button class="btn btn-wa" type="submit"><svg viewBox="0 0 24 24"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg>Send on WhatsApp</button>
        <p class="fine">This opens WhatsApp with your details filled in. Our team replies to set up your page.</p>
      </form>`, {
      onMount: (card, close) => {
        H.animateIn(card);
        const cIn = card.querySelector('input[name="chairs"]'), cVal = card.querySelector("#join-chairs-val");
        card.querySelector("[data-stepper]").addEventListener("click", (ev) => {
          const b = ev.target.closest("[data-step]"); if (!b) return;
          const next = Math.max(1, Math.min(20, (+cIn.value || 2) + +b.dataset.step));
          cIn.value = next; cVal.textContent = next === 20 ? "20+" : next;
        });
        card.querySelector("form").onsubmit = (e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.target));
          // also saved in the database so the team sees it under Leads (fails quietly on a static host)
          fetch("api/leads", { method: "POST", headers: { "content-type": "application/json", "x-homies": "1" }, body: JSON.stringify({ ...f, source: from || location.pathname }) }).catch(() => {});
          waOpen(CFG.salesWhatsApp, `Hi HOMIES! I want a free page for my barbershop.\n\nShop: ${f.shop}\nOwner: ${f.owner}\nCity: ${f.city}${f.area ? `, ${f.area}` : ""}\nWhatsApp: ${f.phone}\nChairs: ${f.chairs}${from ? `\n\n(Found you via ${from})` : ""}`);
          close();
        };
      }
    });
  };

  /* ---------- Booking request → WhatsApp to the shop ---------- */
  const DEFAULT_SERVICES = ["Haircut", "Shave", "Beard trim", "Haircut + beard", "Head massage", "Hair colour", "Facial"];
  const IST_DAY = (offset) => {
    const d = new Date(Date.now() + offset * 864e5);
    const f = (o) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o }).format(d);
    return { key: f({ weekday: "short" }).toLowerCase().slice(0, 3), label: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : f({ weekday: "short" }), date: f({ day: "numeric", month: "short" }) };
  };
  H.slotsFor = (shop, dayKey) => {
    const sh = H.shifts(shop.hours?.[dayKey]);
    if (!shop.hours) return [{ v: "Morning (10–1)", l: "Morning" }, { v: "Afternoon (1–5)", l: "Afternoon" }, { v: "Evening (5–9)", l: "Evening" }];
    const out = [];
    for (const [a, b] of sh) for (let m = toMins(a); m + 30 <= toMins(b); m += 60) {
      const t = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      out.push({ v: H.fmtTime(t), l: H.fmtTime(t) });
    }
    return out;
  };
  H.openBooking = (shop, preService) => {
    const services = shop.services?.length ? shop.services.map((x) => ({ v: x.name, l: `${x.name} · ${H.priceText(x.price)}` })) : DEFAULT_SERVICES;
    const days = Array.from({ length: 7 }, (_, i) => IST_DAY(i)).filter((d) => !shop.hours || H.shifts(shop.hours[d.key]).length);
    const first = (shop.barber?.name || "").split(" ")[0];
    H.modal(`
      <div class="receipt-top" aria-hidden="true"><span>PAKKI PARCHI · ${H.esc(H.serialCode(shop))}</span><span>HOUSE OF MALHOTRA</span></div>
      <div class="modal-head"><span class="free">CHAIR RECEIPT</span><h3>Chair book karo<br><em>${H.esc(shop.name)}</em></h3>
      <p>Pick a service and slot. Sent straight to ${first ? H.esc(first) : "the shop"} on WhatsApp for confirmation.</p></div>
      <form class="form" id="book-form">
        <fieldset><legend>Service</legend><div class="opts">${chipsHTML("service", services, preService || services[0].v || services[0])}</div></fieldset>
        <fieldset><legend>Day</legend><div class="opts days">${days.map((d, i) => `<label class="opt"><input type="radio" name="day" value="${d.label} (${d.date})" data-key="${d.key}" ${i === 0 ? "checked" : ""}><span>${d.label}<small>${d.date}</small></span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Time</legend><div class="opts" id="slots"></div></fieldset>
        <label>Your name<input name="name" required autocomplete="name" placeholder="So the barber knows who's coming"></label>
        <button class="btn btn-wa" type="submit"><svg viewBox="0 0 24 24"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg>Send Booking on WhatsApp</button>
        <p class="fine">Confirmed once the shop replies.${shop.hours ? "" : " Timings vary, so the shop will suggest an exact time."}</p>
      </form>`, {
      className: "receipt-modal",
      onMount: (card, close) => {
        const form = card.querySelector("form"), slots = card.querySelector("#slots");
        const paintSlots = () => {
          const key = form.querySelector("[name=day]:checked")?.dataset.key;
          const list = H.slotsFor(shop, key);
          slots.innerHTML = list.length ? chipsHTML("time", list, list[0].v) : `<span class="fine">No slots that day.</span>`;
        };
        form.addEventListener("change", (e) => e.target.name === "day" && paintSlots());
        paintSlots();
        form.onsubmit = (e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(form));
          waOpen(H.waNumber(shop), `Namaste${first ? ` ${first}` : ""}! I'd like to book at ${shop.name} (found you on HOMIES).\n\nService: ${f.service}\nDay: ${f.day}\nTime: ${f.time || "any"}\nName: ${f.name}\n\nPlease confirm 🙏`);
          close();
          H.toast(`Booking sent to ${shop.name} on WhatsApp ✓`);
        };
      }
    });
  };

  /* small confirmation pill at the bottom of the screen */
  H.toast = (msg) => {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("in"));
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 400); }, 3200);
  };

  /* full-screen photo viewer: swipe/arrow through a list of {src, caption} */
  H.lightbox = (photos, start = 0) => {
    let i = start;
    const box = document.createElement("div");
    box.className = "lightbox";
    box.innerHTML = `<button class="lb-x" aria-label="Close">×</button><button class="lb-prev" aria-label="Previous">‹</button><figure><img alt="" referrerpolicy="no-referrer"><figcaption></figcaption></figure><button class="lb-next" aria-label="Next">›</button><div class="lb-count"></div>`;
    const img = box.querySelector("img"), cap = box.querySelector("figcaption"), count = box.querySelector(".lb-count");
    const show = () => { const p = photos[i]; img.src = p.src; img.alt = p.caption || ""; cap.textContent = p.caption || ""; count.textContent = `${i + 1} / ${photos.length}`; };
    const go = (d) => { i = (i + d + photos.length) % photos.length; show(); };
    const close = () => { box.remove(); removeEventListener("keydown", key); };
    const key = (e) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    box.querySelector(".lb-x").onclick = close;
    box.querySelector(".lb-prev").onclick = () => go(-1);
    box.querySelector(".lb-next").onclick = () => go(1);
    box.addEventListener("click", (e) => { if (e.target === box) close(); });
    let x0 = null;
    box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); x0 = null; });
    addEventListener("keydown", key);
    document.body.appendChild(box);
    show();
  };
})();
