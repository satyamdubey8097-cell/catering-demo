/* USTAAD — sales form. A salesperson fills this in at the shop and the page goes live at /<city>/<page>/ */
(function () {
  const H = window.USTAAD;
  const P = window.USTAAD_PATHS;
  const e = H.esc;
  const app = document.getElementById("app");
  const lockBtn = document.getElementById("lock");
  H.themeButton(document.getElementById("theme-btn"));

  /* ---------- session: a login cookie set by the server (phone + PIN), nothing secret on the phone ---------- */
  const DRAFT = "ustaad.sales.draft";
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
  const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let me = null;
  let cities = H.cities();
  const isAdmin = () => me?.role === "admin";

  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: { "content-type": "application/json", "x-ustaad": "1" }, body: body ? JSON.stringify(body) : undefined, cache: "no-store", credentials: "same-origin" });
    const j = await r.json().catch(() => ({ error: "The server didn't answer properly. Try again in a minute." }));
    if (r.status === 401 && url !== "api/login") { me = null; gate(url === "api/me" ? "" : "You've been logged out. Log in again."); throw new Error("locked"); }
    if (r.status === 403 && j.mustChangePin) { changePin(true); throw new Error("locked"); }
    if (!r.ok) throw new Error(j.error || "Something went wrong");
    return j;
  }

  lockBtn.textContent = "Log out";
  lockBtn.onclick = async () => { try { await api("POST", "api/logout"); } catch {} me = null; gate(); };

  /* ---------- 1. login ---------- */
  function gate(msg) {
    lockBtn.hidden = true;
    app.innerHTML = `
      <section class="gate">
        <div class="big-emoji">💈</div>
        <h1>Add a shop to <em>USTAAD</em></h1>
        <p>For the BAXA USTAAD onboarding team. Log in with your mobile number and your 6-digit PIN.</p>
        <form class="form" id="gate-f">
          <label>Mobile number<input name="phone" required inputmode="tel" autocomplete="username" maxlength="14" placeholder="98xxxxxxxx" value="${e(load("ustaad.sales.phone") || "")}"></label>
          <label>PIN<input name="pin" required inputmode="numeric" autocomplete="current-password" type="password" maxlength="6" placeholder="6 digits"></label>
          ${msg ? `<p class="err">${e(msg)}</p>` : ""}
          <button class="btn btn-main" type="submit">Log in</button>
          <p class="hint center-t">Forgot your PIN? Ask your manager to reset it.</p>
        </form>
      </section>`;
    const f = app.querySelector("#gate-f");
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Checking…";
      try {
        const j = await api("POST", "api/login", { phone: d.phone, pin: d.pin });
        save("ustaad.sales.phone", d.phone.trim());
        me = j.user;
        start();
      } catch (err) { gate(err.message); }
    };
  }

  /* first login (or after a reset): pick your own PIN */
  function changePin(forced) {
    lockBtn.hidden = false;
    app.innerHTML = `
      <section class="gate">
        <div class="big-emoji">🔐</div>
        <h1>${forced ? "Set your <em>own PIN</em>" : "Change your <em>PIN</em>"}</h1>
        <p>${forced ? "The PIN you were given is temporary. Pick 6 digits only you know." : "You'll stay logged in on this phone. Other phones get logged out."}</p>
        <form class="form" id="pin-f">
          <label>${forced ? "PIN you were given" : "Current PIN"}<input name="current" required inputmode="numeric" type="password" maxlength="6" autocomplete="current-password"></label>
          <label>New PIN<input name="next" required inputmode="numeric" type="password" maxlength="6" autocomplete="new-password" placeholder="6 digits, not 123456"></label>
          <label>New PIN again<input name="again" required inputmode="numeric" type="password" maxlength="6" autocomplete="new-password"></label>
          <p class="err" id="pin-err" hidden></p>
          <button class="btn btn-main" type="submit">Save my PIN</button>
          ${forced ? "" : `<button class="btn btn-ghost wide" type="button" id="pin-cancel">Cancel</button>`}
        </form>
      </section>`;
    const f = app.querySelector("#pin-f"), err = app.querySelector("#pin-err");
    app.querySelector("#pin-cancel")?.addEventListener("click", () => list());
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      if (d.next !== d.again) { err.hidden = false; err.textContent = "The two new PINs don't match."; return; }
      try {
        await api("POST", "api/pin", { current: d.current, next: d.next });
        H.toast("PIN saved");
        if (me) me.mustChangePin = false;
        start();
      } catch (e2) { if (e2.message !== "locked") { err.hidden = false; err.textContent = e2.message; } }
    };
  }

  async function start() {
    try {
      const j = await api("GET", "api/me");
      me = j.user; cities = j.cities || cities;
      if (me.mustChangePin) return changePin(true);
      form();
    } catch (err) { if (err.message !== "locked") gate(err.message); }
  }

  /* ---------- tabs ---------- */
  const tabs = (active) => `<nav class="tabs">
      <button data-tab="new" class="${active === "new" ? "on" : ""}">＋ New</button>
      <button data-tab="list" class="${active === "list" ? "on" : ""}">${isAdmin() ? "Shops" : "My shops"}</button>
      ${isAdmin() ? `<button data-tab="team" class="${active === "team" ? "on" : ""}">Team</button><button data-tab="leads" class="${active === "leads" ? "on" : ""}">Leads</button><button data-tab="log" class="${active === "log" ? "on" : ""}">Log</button>` : ""}
    </nav>`;
  function wireTabs() {
    app.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => ({ list, team, leads, log: activityLog, new: () => form() })[b.dataset.tab]()));
  }

  /* ---------- 2. the form ---------- */
  const SCRIPTS = [["hi", "Hindi / Marathi"], ["gu", "Gujarati"], ["bn", "Bengali"], ["ta", "Tamil"], ["kn", "Kannada"], ["te", "Telugu"]];
  const QUICK = [["Haircut", 150], ["Beard trim", 80], ["Clean shave", 70], ["Haircut + beard", 200], ["Kids haircut", 100], ["Head massage", 100], ["Hair colour", "from 300"], ["Facial", "from 300"], ["Hair design", "from 200"]];
  const DAYS = H.DAYS;
  let st; // form state that isn't in plain inputs

  function form(edit) {
    lockBtn.hidden = false;
    const draft = edit ? null : load(DRAFT);
    const v = edit || draft || {};
    st = {
      edit: edit ? edit.slug : null,
      photos: (edit?.photos || []).map((p) => ({ src: p.src, caption: p.caption || "" })),
      barberPhoto: edit?.barber?.photo ? { src: edit.barber.photo } : null,
      lat: v.lat ?? null, lng: v.lng ?? null,
      pinSource: v.pin?.source || v.pinSource || null, pinAccuracy: v.pin?.accuracy ?? v.pinAccuracy ?? null, pinAdjusted: !!(v.pin?.adjusted || v.pinAdjusted),
      state: v.state || "", pinCenter: null,
      services: (v.services || []).map((x) => ({ name: x.name, price: String(x.price ?? "") })),
      pageTouched: !!edit
    };
    const h = deriveHours(v.hours);
    const b = v.barber || {};
    const waSame = !v.whatsapp || v.whatsapp.replace(/\D/g, "").slice(-10) === String(v.phone || "").replace(/\D/g, "").slice(-10);

    app.innerHTML = `
      ${tabs("new")}
      <nav class="step-track" id="step-track" aria-label="Onboarding steps">
        <button type="button" class="step-pill active" data-step="1"><span>1</span><b>Photo &amp; Shop</b></button>
        <button type="button" class="step-pill" data-step="2"><span>2</span><b>GPS &amp; PIN</b></button>
        <button type="button" class="step-pill" data-step="3"><span>3</span><b>Rates &amp; Hours</b></button>
        <button type="button" class="step-pill" data-step="4"><span>4</span><b>Publish Live</b></button>
      </nav>
      <form id="f" class="form sales-form" novalidate autocomplete="off">
        ${edit ? `<div class="editing">Editing <b>${e(edit.name)}</b> · <a href="${e(P.shopPath(edit))}" target="_blank">open page</a></div>` : draft ? `<div class="editing">Picked up where you left off. <button type="button" id="clear">Start fresh</button></div>` : ""}

        <section class="sx" id="step-1"><h2><i>1</i>The shop</h2>
          <label>Shop name *<input name="name" maxlength="80" placeholder="e.g. Grand Hair Dressers" value="${e(v.name)}"></label>
          <div class="two">
            <label>Name on the board<small>in the local language (optional)</small><input name="nameLocal" maxlength="80" placeholder="ग्रँड हेयर ड्रेसर्स" value="${e(v.nameLocal)}"></label>
            <label>Language<small>&nbsp;</small><select name="script">${SCRIPTS.map(([k, l]) => `<option value="${k}" ${v.script === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
          </div>
          <label>One-line tagline<small>what the shop says about itself</small><input name="tagline" maxlength="160" placeholder="Fort ka apna naai. Sharp fades and a proper champi." value="${e(v.tagline)}"></label>
          <label>Famous for<input name="knownFor" maxlength="160" placeholder="Careful ₹150 haircuts and a head massage to finish" value="${e(v.knownFor)}"></label>
          <div class="field-group">
            <span class="field-lbl">Chairs</span>
            <div class="stepper" id="chair-stepper">
              <button type="button" class="step-btn" data-chair="-1" aria-label="Decrease chairs">−</button>
              <input name="chairs" type="number" inputmode="numeric" min="1" max="50" value="${e(v.chairs || 2)}">
              <button type="button" class="step-btn" data-chair="1" aria-label="Increase chairs">+</button>
            </div>
          </div>
        </section>

        <section class="sx"><h2><i>2</i>Photos</h2>
          <p class="hint">Shopfront first: it becomes the cover. Then the inside, the barber at work, and a few haircuts. Up to 12.</p>
          <div class="ph-grid" id="ph"></div>
          <label class="ph-add"><input type="file" accept="image/*" multiple id="ph-in"><span>📷 Take or add photos</span></label>
        </section>

        <section class="sx" id="step-2"><h2><i>3</i>Location</h2>
          <label class="narrow pin-l">PIN code<small>fills in the city for you</small><input name="pincode" inputmode="numeric" maxlength="6" placeholder="400001" value="${e(v.pincode)}"></label>
          <p class="hint" id="pin-status"></p>
          <button type="button" class="btn btn-crimson wide" id="geo">📍 I'm at the shop: use my location</button>
          <div class="gps-lock" id="gps-badge" data-state="idle">GPS STANDBY · STAND AT SHOP DOOR</div>
          <div class="pick-wrap"><div id="pick-map"></div><button type="button" class="pill sat" id="sat">Satellite</button></div>
          <p class="hint" id="ll"></p>
          <p class="hint tip">Tip: GPS is best standing outside, at the shop door. Then switch to Satellite and drag the 💈 exactly onto the shop.</p>
          <label>Or paste a Google Maps link<input id="gmaps" inputmode="url" placeholder="https://maps.app.goo.gl/..."></label>
          <div class="two">
            <label>City *<input name="city" list="cities" maxlength="40" placeholder="Mumbai" value="${e(v.city)}" ${edit ? "readonly" : ""}></label>
            <label>Area *<input name="area" maxlength="80" placeholder="Kala Ghoda, Fort" value="${e(v.area)}"></label>
          </div>
          <datalist id="cities">${cities.map((c) => `<option value="${e(c)}">`).join("")}</datalist>
          <label>Full address<textarea name="address" rows="2" maxlength="200" placeholder="Building, street, area, city, PIN code">${e(v.address)}</textarea></label>
          <label>Landmark<input name="landmark" maxlength="160" placeholder="Opposite the Bombay Stock Exchange" value="${e(v.landmark)}"></label>
        </section>

        <section class="sx"><h2><i>4</i>The barber</h2>
          <div class="barber-row">
            <label class="face" id="face"><input type="file" accept="image/*" id="face-in"><span id="face-img"></span></label>
            <div class="grow">
              <label>Barber / owner name<input name="b_name" maxlength="60" placeholder="Mayank More" value="${e(b.name)}"></label>
              <label>Cutting hair since<input name="b_since" type="number" inputmode="numeric" min="1940" max="${new Date().getFullYear()}" placeholder="2008" value="${e(b.since)}"></label>
            </div>
          </div>
          <label>Speciality<small>separate with commas</small><input name="b_known" maxlength="160" placeholder="Fades, Hair designs, Beard line-up" value="${e((b.knownFor || []).join(", "))}"></label>
          <label>In his words<small>one line from the barber (optional)</small><input name="b_quote" maxlength="160" placeholder="Har customer ko apna samajh ke kaatta hoon." value="${e(b.quote)}"></label>
        </section>

        <section class="sx" id="step-3"><h2><i>5</i>Rate card</h2>
          <p class="hint">Tap to add, then fix the price. Leave a price empty to show "Ask".</p>
          <div class="quick" id="quick">${QUICK.map(([n, p]) => `<button type="button" data-q="${e(n)}" data-p="${e(p)}">＋ ${e(n)}</button>`).join("")}</div>
          <div id="rates"></div>
          <button type="button" class="btn btn-ghost wide" id="add-rate">＋ Add another service</button>
        </section>

        <section class="sx"><h2><i>6</i>Timings</h2>
          <div class="two">
            <label>Opens<input name="open" type="time" value="${h.open}"></label>
            <label>Closes<input name="close" type="time" value="${h.close}"></label>
          </div>
          <label>Weekly off<select name="off"><option value="">Open all 7 days</option>${DAYS.map((d) => `<option value="${d}" ${h.off === d ? "selected" : ""}>${H.DAY_LABEL[d]}</option>`).join("")}</select></label>
          <label class="check"><input type="checkbox" name="lunch" ${h.lunch ? "checked" : ""}><span>Closes for lunch</span></label>
          <div class="two lunch" ${h.lunch ? "" : "hidden"}>
            <label>Lunch from<input name="l_from" type="time" value="${h.lFrom}"></label>
            <label>Back at<input name="l_to" type="time" value="${h.lTo}"></label>
          </div>
        </section>

        <section class="sx" id="step-4"><h2><i>7</i>Contact</h2>
          <label>Owner's mobile *<small>customers call and book on this</small><input name="phone" type="tel" inputmode="tel" maxlength="16" placeholder="98xxxxxxxx" value="${e(String(v.phone || "").replace(/^\+91\s*/, ""))}"></label>
          <label class="check"><input type="checkbox" name="waSame" ${waSame ? "checked" : ""}><span>Same number on WhatsApp</span></label>
          <label class="wa-other" ${waSame ? "hidden" : ""}>WhatsApp number<input name="whatsapp" type="tel" inputmode="tel" maxlength="16" value="${e(waSame ? "" : String(v.whatsapp || "").replace(/^91/, ""))}"></label>
        </section>

        <section class="sx"><h2><i>8</i>Page link</h2>
          <div class="link-box"><span class="pre">${e(H.siteBase.replace(/^https?:\/\//, ""))}<b id="city-part"></b>/</span><input name="page" id="page" maxlength="70" value="${e(edit ? P.pageSlug(edit) : v.page || "")}" ${edit ? "readonly" : ""}></div>
          <p class="hint" id="link-status">${edit ? "The link can't change once it's been shared." : ""}</p>
        </section>

        <label class="check consent"><input type="checkbox" name="consent" ${edit ? "checked" : ""}><span>The owner agreed to put this shop, its photos and phone number on USTAAD.</span></label>
        <p class="err" id="err" hidden></p>
        <div class="sales-dock"><button class="btn btn-main" type="submit" id="go">${edit ? "Save changes" : "Publish page"} ✂</button></div>
      </form>`;
    wireTabs();
    const f = app.querySelector("#f");
    const q = (n) => f.elements[n];
    const stepTrack = app.querySelector("#step-track");
    const updateSteps = () => {
      if (!stepTrack) return;
      const done = {
        1: Boolean(q("name")?.value.trim() && (st.photos.length || q("tagline")?.value.trim())),
        2: Boolean(st.lat != null && q("city")?.value.trim() && q("area")?.value.trim()),
        3: Boolean(st.services.length || (q("open")?.value && q("close")?.value)),
        4: Boolean(/^[6-9]\d{9}$/.test(String(q("phone")?.value || "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "")) && q("consent")?.checked)
      };
      stepTrack.querySelectorAll(".step-pill").forEach((b) => b.classList.toggle("done", !!done[b.dataset.step]));
    };
    stepTrack?.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-step]"); if (!btn) return;
      stepTrack.querySelectorAll(".step-pill").forEach((b) => b.classList.toggle("active", b === btn));
      app.querySelector(`#step-${btn.dataset.step}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    app.querySelector("#clear")?.addEventListener("click", () => { save(DRAFT, null); form(); });
    app.querySelector("#chair-stepper")?.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-chair]"); if (!b) return;
      const next = Math.max(1, Math.min(50, (+q("chairs").value || 2) + +b.dataset.chair));
      q("chairs").value = next; saveDraft();
    });

    /* photos */
    const phGrid = app.querySelector("#ph");
    const renderPhotos = () => {
      phGrid.innerHTML = st.photos.map((p, i) => `
        <figure class="${i === 0 ? "cover" : ""}">
          <img src="${e(p.data || p.src)}" alt="">
          ${i === 0 ? `<span class="badge">COVER</span>` : `<button type="button" class="mk" data-cover="${i}" title="Make cover">★</button>`}
          <button type="button" class="rm" data-rm="${i}" aria-label="Remove photo">×</button>
          <input data-cap="${i}" maxlength="80" placeholder="Caption (optional)" value="${e(p.caption)}">
        </figure>`).join("");
      updateSteps();
    };
    renderPhotos();
    phGrid.addEventListener("click", (ev) => {
      const rm = ev.target.closest("[data-rm]"), mk = ev.target.closest("[data-cover]");
      if (rm) { st.photos.splice(+rm.dataset.rm, 1); renderPhotos(); }
      if (mk) { const [p] = st.photos.splice(+mk.dataset.cover, 1); st.photos.unshift(p); renderPhotos(); }
    });
    phGrid.addEventListener("input", (ev) => { const c = ev.target.dataset.cap; if (c != null) st.photos[+c].caption = ev.target.value; });
    app.querySelector("#ph-in").addEventListener("change", async (ev) => {
      const files = [...ev.target.files].slice(0, 12 - st.photos.length);
      ev.target.value = "";
      if (!files.length) return H.toast("12 photos is the limit");
      H.toast(`Adding ${files.length} photo${files.length > 1 ? "s" : ""}…`);
      for (const file of files) { try { st.photos.push({ data: await shrink(file, 1600), caption: "" }); renderPhotos(); } catch { H.toast("Couldn't read one of the photos"); } }
    });
    const faceImg = app.querySelector("#face-img");
    const renderFace = () => (faceImg.innerHTML = st.barberPhoto ? `<img src="${e(st.barberPhoto.data || st.barberPhoto.src)}" alt="">` : `<b>＋</b><small>Barber photo</small>`);
    renderFace();
    app.querySelector("#face-in").addEventListener("change", async (ev) => {
      const file = ev.target.files[0]; ev.target.value = "";
      if (file) { try { st.barberPhoto = { data: await shrink(file, 900) }; renderFace(); } catch { H.toast("Couldn't read that photo"); } }
    });

    /* location: PIN code, GPS, draggable pin, Google Maps link */
    const llEl = app.querySelector("#ll"), gpsBadge = app.querySelector("#gps-badge");
    const map = L.map("pick-map", { zoomControl: true, attributionControl: true, maxZoom: 19 }).setView([22.6, 79.5], 4);
    H.addTiles(map);
    const sat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "Esri" });
    const satBtn = app.querySelector("#sat");
    const satellite = (on) => { on ? sat.addTo(map) : map.removeLayer(sat); satBtn.classList.toggle("on", on); };
    satBtn.onclick = () => satellite(!map.hasLayer(sat));
    const pinIcon = L.divIcon({ className: "pick-pin", html: "<span>💈</span>", iconSize: [40, 48], iconAnchor: [20, 46] });
    let marker = null, ring = null;
    const km = (a, b) => { const R = 6371, dLat = ((b[0] - a[0]) * Math.PI) / 180, dLng = ((b[1] - a[1]) * Math.PI) / 180; const x = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
    const setBadge = (state, txt) => { if (gpsBadge) { gpsBadge.dataset.state = state; gpsBadge.textContent = txt; } };
    const describePin = () => {
      if (st.lat == null) { llEl.textContent = "Tap the button above while standing at the shop, or tap the map to drop the pin."; llEl.className = "hint"; setBadge("idle", "GPS STANDBY · STAND AT SHOP DOOR"); return; }
      const a = st.pinAccuracy, gps = st.pinSource === "gps" && !st.pinAdjusted;
      let txt, cls = "hint ok";
      if (gps && a > 40) { txt = `⚠ GPS is only accurate to about ${a} m here. Step outside to the door and try again, or drag the 💈 onto the shop on Satellite.`; cls = "hint bad"; setBadge("bad", `WEAK GPS FIX · ±${a} m · DRAG PIN ON SATELLITE`); }
      else if (gps && a > 15) { txt = `✓ GPS within about ${a} m. Check on Satellite and drag the 💈 onto the door if it's off.`; cls = "hint warn"; setBadge("warn", `GPS FIX ±${a} m · VERIFY ON SATELLITE`); }
      else if (gps) { txt = `✓ GPS within about ${a} m. Great fix.`; setBadge("ok", `GPS LOCKED · ±${a} m PRECISION`); }
      else { txt = st.pinAdjusted ? "✓ Pin placed by hand. Thanks for checking it!" : st.pinSource === "link" ? "✓ Pin placed from the Google Maps link." : "✓ Pin set."; setBadge("ok", st.pinAdjusted ? "MANUAL SATELLITE PIN · VERIFIED" : st.pinSource === "link" ? "GOOGLE MAPS LINK · LOCKED" : "PIN LOCKED"); }
      if (st.pinCenter && km(st.pinCenter, [st.lat, st.lng]) > 6) { txt += ` But it's ${Math.round(km(st.pinCenter, [st.lat, st.lng]))} km from PIN code ${q("pincode").value}. Is the PIN code right?`; cls = "hint bad"; setBadge("bad", `PIN CODE MISMATCH · ${Math.round(km(st.pinCenter, [st.lat, st.lng]))} KM OFF`); }
      llEl.textContent = txt; llEl.className = cls;
      updateSteps();
    };
    const setPin = (lat, lng, zoom, how) => {
      st.lat = +(+lat).toFixed(7); st.lng = +(+lng).toFixed(7);
      if (how === "hand") { st.pinAdjusted = true; if (!st.pinSource) st.pinSource = "map"; }
      else if (how) { st.pinSource = how; st.pinAdjusted = false; if (how !== "gps") st.pinAccuracy = null; }
      if (!marker) { marker = L.marker([st.lat, st.lng], { draggable: true, icon: pinIcon }).addTo(map); marker.on("dragend", () => { const p = marker.getLatLng(); setPin(p.lat, p.lng, null, "hand"); }); }
      else marker.setLatLng([st.lat, st.lng]);
      if (zoom) map.setView([st.lat, st.lng], zoom);
      describePin();
      saveDraft();
    };
    if (st.lat != null) setTimeout(() => { setPin(st.lat, st.lng, 17); }, 50);
    else describePin();
    map.on("click", (ev) => setPin(ev.latlng.lat, ev.latlng.lng, Math.max(map.getZoom(), 17), "hand"));
    setTimeout(() => map.invalidateSize(), 200);

    // GPS: listen for up to 20 s and keep the most accurate reading (the first fix is often off by 30-100 m)
    let watch = null;
    const geoBtn = app.querySelector("#geo");
    const stopGps = (label) => { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; geoBtn.disabled = false; geoBtn.textContent = label; };
    geoBtn.onclick = () => {
      if (!navigator.geolocation) return H.toast("This phone can't share its location");
      if (!window.isSecureContext) return H.toast("Location only works on the https:// link");
      geoBtn.disabled = true; geoBtn.textContent = "Finding you…";
      let best = null;
      const t0 = Date.now();
      const finish = () => {
        if (!best) return stopGps("📍 I'm at the shop: use my location");
        stopGps(`📍 Got it (±${best.acc} m). Tap to try again`);
        if (!map.hasLayer(sat)) satellite(true); // check it against the real rooftops
        map.setView([best.lat, best.lng], 19);
      };
      const timer = setTimeout(finish, 20000);
      watch = navigator.geolocation.watchPosition(
        (p) => {
          const acc = Math.round(p.coords.accuracy);
          if (!best || acc < best.acc) {
            best = { lat: p.coords.latitude, lng: p.coords.longitude, acc };
            st.pinAccuracy = acc;
            setPin(best.lat, best.lng, best.acc < 60 ? 18 : 16, "gps");
            ring ? ring.setLatLng([best.lat, best.lng]).setRadius(acc) : (ring = L.circle([best.lat, best.lng], { radius: acc, color: "#f6c445", weight: 1.5, fillOpacity: 0.12, interactive: false }).addTo(map));
          }
          geoBtn.textContent = `Locating… ±${best.acc} m (${Math.max(0, 20 - Math.round((Date.now() - t0) / 1000))}s)`;
          if (best.acc <= 12) { clearTimeout(timer); finish(); }
        },
        (err) => { clearTimeout(timer); stopGps("📍 I'm at the shop: use my location"); H.toast(err.code === 1 ? "Location is blocked. Allow it in the browser settings, or drop the pin on the map." : "Couldn't get the location. Drop the pin on the map."); },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    };

    // PIN code -> city + state, and the map jumps to that neighbourhood
    const pinStatus = app.querySelector("#pin-status");
    const lookupPin = async () => {
      const pin = q("pincode").value.replace(/\D/g, "").slice(0, 6);
      q("pincode").value = pin;
      if (pin.length < 6) { pinStatus.textContent = ""; st.pinCenter = null; return; }
      pinStatus.textContent = "Looking up the PIN code…"; pinStatus.className = "hint";
      try {
        const j = await api("GET", "api/pincode?pin=" + pin);
        if (q("pincode").value !== pin) return;
        if (!j.found) { pinStatus.textContent = "Couldn't find that PIN code. Type the city below."; pinStatus.className = "hint bad"; return; }
        st.state = j.state; st.pinCenter = [j.lat, j.lng];
        if (!edit) { q("city").value = j.city; q("city").dispatchEvent(new Event("input", { bubbles: true })); }
        pinStatus.textContent = `✓ ${j.city}${j.state ? ", " + j.state : ""}`; pinStatus.className = "hint ok";
        if (st.lat == null) map.setView(st.pinCenter, 15);
        describePin(); saveDraft();
      } catch (err) { if (err.message !== "locked") { pinStatus.textContent = "PIN code lookup isn't working right now. Type the city below."; pinStatus.className = "hint bad"; } }
    };
    q("pincode").addEventListener("input", () => q("pincode").value.replace(/\D/g, "").length === 6 && lookupPin());
    if (v.pincode) lookupPin();

    const fromLink = (u) => {
      const m = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u) || /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(u) || /[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/.exec(u) || /\/search\/(-?\d+\.\d+),\+?(-?\d+\.\d+)/.exec(u);
      return m ? [+m[1], +m[2]] : null;
    };
    app.querySelector("#gmaps").addEventListener("change", async (ev) => {
      const u = ev.target.value.trim(); if (!u) return;
      let ll = fromLink(u);
      if (!ll && /goo\.gl|google\./.test(u)) { try { const j = await api("GET", "api/resolve?u=" + encodeURIComponent(u)); ll = fromLink(j.url || ""); } catch {} }
      if (ll) { setPin(ll[0], ll[1], 18, "link"); H.toast("Pin placed from the link"); }
      else H.toast("Couldn't find a location in that link. Drop the pin on the map instead.");
    });
    // jump the map to a known city when it's typed
    q("city").addEventListener("change", () => {
      const inCity = H.shops.filter((s) => s.city.toLowerCase() === q("city").value.trim().toLowerCase() && Number.isFinite(s.lat));
      if (inCity.length && st.lat == null) map.setView([inCity.reduce((a, s) => a + s.lat, 0) / inCity.length, inCity.reduce((a, s) => a + s.lng, 0) / inCity.length], 12);
    });

    /* rate card */
    const ratesEl = app.querySelector("#rates");
    const renderRates = () => {
      ratesEl.innerHTML = st.services.map((x, i) => `
        <div class="rate"><input data-rn="${i}" maxlength="40" placeholder="Service" value="${e(x.name)}"><span class="rs">₹</span><input data-rp="${i}" maxlength="20" inputmode="text" placeholder="Ask" value="${e(x.price)}"><button type="button" data-rx="${i}" aria-label="Remove">×</button></div>`).join("");
      app.querySelectorAll("#quick [data-q]").forEach((btn) => btn.classList.toggle("used", st.services.some((x) => x.name.toLowerCase() === btn.dataset.q.toLowerCase())));
    };
    renderRates();
    ratesEl.addEventListener("input", (ev) => {
      const t = ev.target;
      if (t.dataset.rn != null) st.services[+t.dataset.rn].name = t.value;
      if (t.dataset.rp != null) st.services[+t.dataset.rp].price = t.value;
      saveDraft();
    });
    ratesEl.addEventListener("click", (ev) => { const x = ev.target.closest("[data-rx]"); if (x) { st.services.splice(+x.dataset.rx, 1); renderRates(); saveDraft(); } });
    app.querySelector("#quick").addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-q]"); if (!btn || btn.classList.contains("used")) return;
      st.services.push({ name: btn.dataset.q, price: btn.dataset.p }); renderRates(); saveDraft();
      ratesEl.querySelector(`[data-rp="${st.services.length - 1}"]`)?.focus();
    });
    app.querySelector("#add-rate").onclick = () => { st.services.push({ name: "", price: "" }); renderRates(); ratesEl.querySelector(`[data-rn="${st.services.length - 1}"]`).focus(); };

    /* toggles */
    q("lunch").onchange = () => (app.querySelector(".lunch").hidden = !q("lunch").checked);
    q("waSame").onchange = () => (app.querySelector(".wa-other").hidden = q("waSame").checked);

    /* page link: follows the shop name until edited by hand, checked against the server */
    const cityPart = app.querySelector("#city-part"), linkStatus = app.querySelector("#link-status");
    let checkT = 0;
    const refreshLink = () => {
      cityPart.textContent = P.slugify(q("city").value) || "city";
      if (st.edit) return;
      if (!st.pageTouched) q("page").value = P.slugify(q("name").value);
      clearTimeout(checkT);
      const city = P.slugify(q("city").value), page = P.slugify(q("page").value);
      if (!city || !page) { linkStatus.textContent = "Fill in the shop name and city to get the link."; linkStatus.className = "hint"; return; }
      checkT = setTimeout(async () => {
        try {
          const j = await api("GET", `api/check?city=${encodeURIComponent(city)}&page=${encodeURIComponent(page)}`);
          if (j.free) { linkStatus.textContent = `✓ /${j.path} is free`; linkStatus.className = "hint ok"; }
          else { linkStatus.innerHTML = `✗ ${e(j.reason || `/${city}/${page}/ is taken.`)} ${j.suggestion ? `<button type="button" class="use" data-use="${e(j.suggestion.split("/")[1])}">Use /${e(j.suggestion)}</button>` : ""}`; linkStatus.className = "hint bad"; }
        } catch {}
      }, 350);
    };
    linkStatus.addEventListener("click", (ev) => { const u = ev.target.closest("[data-use]"); if (u) { q("page").value = u.dataset.use; st.pageTouched = true; refreshLink(); } });
    q("page").addEventListener("input", () => { st.pageTouched = true; q("page").value = q("page").value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-"); refreshLink(); });
    q("name").addEventListener("input", refreshLink);
    q("city").addEventListener("input", refreshLink);
    if (draft?.page && draft.page !== P.slugify(draft.name)) st.pageTouched = true;
    refreshLink();

    /* draft autosave (text only; photos stay in memory) */
    function saveDraft() { if (!st.edit) save(DRAFT, collect()); updateSteps(); }
    f.addEventListener("input", saveDraft);
    f.addEventListener("change", saveDraft);
    updateSteps();

    /* collect + publish */
    function collect() {
      const d = Object.fromEntries(new FormData(f));
      const shifts = d.lunch && d.l_from && d.l_to ? [[d.open, d.l_from], [d.l_to, d.close]] : [d.open, d.close];
      const hours = d.open && d.close ? Object.fromEntries(DAYS.map((k) => [k, k === d.off ? null : shifts])) : undefined;
      return {
        name: d.name, nameLocal: d.nameLocal, script: d.script, tagline: d.tagline, knownFor: d.knownFor, chairs: d.chairs,
        city: d.city, area: d.area, address: d.address, landmark: d.landmark, lat: st.lat, lng: st.lng,
        pincode: d.pincode, state: st.state, pinSource: st.pinSource, pinAccuracy: st.pinAccuracy, pinAdjusted: st.pinAdjusted,
        barber: { name: d.b_name, since: d.b_since, knownFor: d.b_known, quote: d.b_quote },
        services: st.services.filter((x) => x.name.trim()),
        hours, phone: d.phone, whatsapp: d.waSame ? "" : d.whatsapp, consent: !!d.consent, page: d.page
      };
    }
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const shop = collect();
      const errEl = app.querySelector("#err");
      const problems = [];
      const need = (ok, msg, el) => { if (!ok) { problems.push(msg); el?.classList.add("bad"); } else el?.classList.remove("bad"); };
      need(shop.name.trim(), "shop name", q("name"));
      need(shop.city.trim(), "city", q("city"));
      need(shop.area.trim(), "area", q("area"));
      need(st.lat != null, "map pin", app.querySelector("#pick-map"));
      need(/^[6-9]\d{9}$/.test(shop.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "")), "a 10-digit mobile number", q("phone"));
      need(shop.consent, "the owner's OK (tick box)", null);
      if (problems.length) {
        errEl.hidden = false; errEl.textContent = "Still needed: " + problems.join(", ") + ".";
        (f.querySelector(".bad") || errEl).scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      errEl.hidden = true;
      if (st.pinSource === "gps" && !st.pinAdjusted && st.pinAccuracy > 40 &&
          !confirm(`The GPS pin may be up to ${st.pinAccuracy} m off. Publish anyway?\n\nTap Cancel to switch to Satellite and drag the 💈 onto the shop first.`)) {
        app.querySelector("#pick-map").scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      const go = app.querySelector("#go");
      go.disabled = true;
      go.textContent = st.photos.some((p) => p.data) ? "Uploading photos…" : "Publishing…";
      try {
        const j = await api("POST", "api/shops", { shop, page: shop.page, editSlug: st.edit, photos: st.photos.map((p) => (p.data ? { data: p.data, caption: p.caption } : { src: p.src, caption: p.caption })), barberPhoto: st.barberPhoto });
        if (!st.edit) save(DRAFT, null);
        done(j.path, shop, !!st.edit);
      } catch (err) {
        if (err.message === "locked") return;
        go.disabled = false; go.textContent = `${st.edit ? "Save changes" : "Publish page"} ✂`;
        errEl.hidden = false; errEl.textContent = err.message;
        errEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
  }

  function deriveHours(hours) {
    const out = { open: "09:00", close: "21:00", off: "", lunch: false, lFrom: "13:30", lTo: "15:00" };
    if (!hours) return out;
    const day = DAYS.map((d) => hours[d]).find(Boolean);
    const offDay = DAYS.find((d) => !hours[d]);
    if (offDay) out.off = offDay;
    if (!day) return out;
    const sh = H.shifts(day);
    out.open = sh[0][0]; out.close = sh[sh.length - 1][1];
    if (sh.length > 1) { out.lunch = true; out.lFrom = sh[0][1]; out.lTo = sh[1][0]; }
    return out;
  }

  /* photos are shrunk on the phone before upload: fast on 4G, small on the server */
  async function shrink(file, max) {
    const img = await (window.createImageBitmap ? createImageBitmap(file) : new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }));
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  }

  /* ---------- 3. done ---------- */
  function done(path, shop, edited) {
    const url = H.siteBase + path;
    const owner = (shop.whatsapp || shop.phone).replace(/\D/g, "").slice(-10);
    const first = (shop.barber?.name || "").trim().split(" ")[0];
    const msg = `Namaste${first ? ` ${first} ji` : ""}! ${shop.name} ka USTAAD page live ho gaya hai:\n${url}\n\nIs link ko customers ko bhejiye, Instagram bio aur WhatsApp status pe lagaiye. Customers yahin se booking bhi kar sakte hain.`;
    app.innerHTML = `
      <section class="done">
        <div class="tick">✓</div>
        <h1>${edited ? "Changes saved!" : "Page is <em>live!</em>"}</h1>
        <p>${e(shop.name)} · ${e(shop.area)}, ${e(shop.city)}</p>
        <a class="link-card" href="${e(path)}" target="_blank">${e(url.replace(/^https?:\/\//, ""))}</a>
        <div class="done-btns">
          <a class="btn btn-main" href="${e(path)}" target="_blank">Open the page</a>
          <a class="btn btn-wa" href="https://wa.me/91${owner}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Send link to the owner</a>
          <button class="btn btn-ghost wide" id="copy">Copy link</button>
          <button class="btn btn-ghost wide" id="another">＋ Add another shop</button>
          <button class="btn btn-ghost wide" id="mine">See my shops</button>
        </div>
      </section>`;
    app.querySelector("#copy").onclick = async () => { try { await navigator.clipboard.writeText(url); H.toast("Link copied"); } catch { prompt("Copy this link", url); } };
    app.querySelector("#another").onclick = () => form();
    app.querySelector("#mine").onclick = () => list();
    window.scrollTo(0, 0);
  }

  /* ---------- 4. shops: your own, or every shop for an admin ---------- */
  const when = (t) => (t ? new Date(String(t).replace(" ", "T")).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—");
  const loading = (tab) => { lockBtn.hidden = false; app.innerHTML = `${tabs(tab)}<p class="hint center loading-ledger">SYNCING LEDGER…</p>`; wireTabs(); };
  const failed = (err) => { if (err.message !== "locked") { const h = app.querySelector(".hint.center"); if (h) h.textContent = err.message; } };

  async function list() {
    loading("list");
    let shops;
    try { shops = (await api("GET", `api/shops${isAdmin() ? "?scope=all" : ""}`)).shops; } catch (err) { return failed(err); }
    const draw = (needle = "") => {
      const n = needle.trim().toLowerCase();
      const shown = shops.filter((s) => !n || `${s.name} ${s.city} ${s.area} ${s.addedBy}`.toLowerCase().includes(n));
      app.querySelector("#mine").innerHTML = shown.length ? shown.map((s) => `
          <article class="mine-card ${s.status === "hidden" ? "off" : ""}">
            <a class="thumb" href="${e(s.path)}" target="_blank">${s.photos?.[0] ? `<img src="${e(s.photos[0].src)}" alt="" referrerpolicy="no-referrer">` : H.shopfrontSVG(s)}</a>
            <div class="info">
              <h3>${e(s.name)} ${s.status === "hidden" ? `<span class="tagx">HIDDEN</span>` : ""}</h3>
              <p>${e(s.area)}, ${e(s.city)}</p>
              <p class="by">/${e(s.path)} · ${e(s.addedBy)} · ${e(when(s.updatedAt))}</p>
              <div class="acts">
                <a class="mini" href="${e(s.path)}" target="_blank">Open</a>
                <button class="mini" data-edit="${e(s.slug)}">Edit</button>
                ${isAdmin() ? `<button class="mini" data-vis="${e(s.slug)}">${s.status === "hidden" ? "Show" : "Hide"}</button>` : ""}
                <button class="mini red" data-del="${e(s.slug)}">Delete</button>
              </div>
            </div>
          </article>`).join("") : `<div class="empty"><div class="big-emoji">✂</div><p>${n ? "No shops match that." : "You haven't added any shops yet."}</p>${n ? "" : `<button class="btn btn-main" data-tab="new">Add the first one</button>`}</div>`;
      wireTabs();
    };
    app.innerHTML = `${tabs("list")}
      <div class="list-head"><input id="find" type="search" placeholder="Search ${shops.length} shops" autocomplete="off"><button class="mini" id="my-pin">Change my PIN</button></div>
      <section class="mine" id="mine"></section>`;
    wireTabs();
    draw();
    app.querySelector("#find").addEventListener("input", (ev) => draw(ev.target.value));
    app.querySelector("#my-pin").onclick = () => changePin(false);
    app.querySelector("#mine").addEventListener("click", async (ev) => {
      const t = ev.target.closest("[data-edit],[data-del],[data-vis]"); if (!t) return;
      const s = shops.find((x) => x.slug === (t.dataset.edit || t.dataset.del || t.dataset.vis));
      if (t.dataset.edit) return form(s);
      try {
        if (t.dataset.vis) {
          const status = s.status === "hidden" ? "live" : "hidden";
          await api("POST", `api/shops/${s.slug}/status`, { status });
          s.status = status; H.toast(status === "hidden" ? "Hidden from the map" : "Live again"); draw(app.querySelector("#find").value);
        } else {
          if (!confirm(`Delete ${s.name}? Its page and photos are removed for good and the link stops working.`)) return;
          await api("DELETE", `api/shops/${s.slug}`);
          shops = shops.filter((x) => x !== s); H.toast("Deleted"); draw(app.querySelector("#find").value);
        }
      } catch (err) { if (err.message !== "locked") H.toast(err.message); }
    });
  }

  /* ---------- 5. admin: team logins ---------- */
  const showPin = (title, who, pin) => H.modal(`
      <div class="modal-head"><h3>${e(title)}</h3><p>Send this to <b>${e(who.name)}</b>. It's shown only once. They'll pick their own PIN when they log in.</p></div>
      <div class="pin-show">${e(pin)}</div>
      <div class="done-btns">
        <a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/91${e(who.phone)}?text=${encodeURIComponent(`Namaste ${who.name.split(" ")[0]}! Your USTAAD sales login:\n\nLink: ${H.siteBase}sales/\nMobile: ${who.phone}\nPIN: ${pin}\n\nYou'll set your own PIN the first time you log in.`)}">Send on WhatsApp</a>
        <button class="btn btn-ghost wide" id="copy-pin">Copy PIN</button>
      </div>`, { onMount: (card) => { card.querySelector("#copy-pin").onclick = async () => { try { await navigator.clipboard.writeText(pin); H.toast("PIN copied"); } catch {} }; } });

  async function team() {
    loading("team");
    let users;
    try { users = (await api("GET", "api/admin/users")).users; } catch (err) { return failed(err); }
    app.innerHTML = `${tabs("team")}
      <form class="form sx add-user" id="add-u" autocomplete="off">
        <h2><i>＋</i>Add a salesperson</h2>
        <div class="two"><label>Name<input name="name" required maxlength="60" placeholder="Vipul"></label>
        <label>Mobile<input name="phone" required inputmode="tel" maxlength="14" placeholder="98xxxxxxxx"></label></div>
        <label class="check"><input type="checkbox" name="admin"><span>Admin (can see every shop, add people, hide shops)</span></label>
        <button class="btn btn-main wide" type="submit">Create login + PIN</button>
      </form>
      <section class="mine">${users.map((u) => `
        <article class="mine-card user ${u.active ? "" : "off"}">
          <div class="info">
            <h3>${e(u.name)} ${u.role === "admin" ? `<span class="tagx">ADMIN</span>` : ""} ${u.active ? "" : `<span class="tagx red">OFF</span>`}</h3>
            <p>${e(u.phone)} · ${u.shops} shop${u.shops === 1 ? "" : "s"}</p>
            <p class="by">${u.must_change_pin ? "Hasn't set own PIN yet" : "Last login " + e(when(u.last_login_at))}</p>
            <div class="acts">
              <button class="mini" data-reset="${u.id}">New PIN</button>
              ${u.id === me.id ? "" : `<button class="mini ${u.active ? "red" : ""}" data-active="${u.id}">${u.active ? "Turn off" : "Turn on"}</button>`}
            </div>
          </div>
        </article>`).join("")}</section>`;
    wireTabs();
    app.querySelector("#add-u").onsubmit = async (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(ev.target));
      try {
        const j = await api("POST", "api/admin/users", { name: d.name, phone: d.phone, role: d.admin ? "admin" : "sales" });
        await team();
        showPin("Login created", { name: d.name.trim(), phone: d.phone.replace(/\D/g, "").slice(-10) }, j.pin);
      } catch (err) { if (err.message !== "locked") H.toast(err.message); }
    };
    app.querySelector(".mine").addEventListener("click", async (ev) => {
      const t = ev.target.closest("[data-reset],[data-active]"); if (!t) return;
      const u = users.find((x) => x.id === +(t.dataset.reset || t.dataset.active));
      try {
        if (t.dataset.reset) {
          if (!confirm(`Give ${u.name} a new PIN? Their old PIN stops working and they're logged out.`)) return;
          const j = await api("POST", `api/admin/users/${u.id}/reset`);
          await team(); showPin("New PIN", u, j.pin);
        } else {
          if (u.active && !confirm(`Turn off ${u.name}'s login? They're logged out at once. Their shops stay live.`)) return;
          await api("POST", `api/admin/users/${u.id}/active`, { active: !u.active });
          team();
        }
      } catch (err) { if (err.message !== "locked") H.toast(err.message); }
    });
  }

  /* ---------- 6. admin: "+ ADD free" signups from the map ---------- */
  async function leads() {
    loading("leads");
    let rows;
    try { rows = (await api("GET", "api/admin/leads")).leads; } catch (err) { return failed(err); }
    const ST = ["new", "contacted", "onboarded", "dropped"];
    app.innerHTML = `${tabs("leads")}<p class="hint">Shops that asked for a free page using "+ ADD" on the map.</p>
      <section class="mine">${rows.length ? rows.map((l) => `
        <article class="mine-card"><div class="info">
          <h3>${e(l.shop)}</h3>
          <p>${e([l.owner, l.city, l.area].filter(Boolean).join(" · "))}${l.chairs ? ` · ${e(l.chairs)} chairs` : ""}</p>
          <p class="by">${e(when(l.created_at))}</p>
          <div class="acts">
            ${l.phone ? `<a class="mini" href="tel:${e(l.phone.replace(/[^\d+]/g, ""))}">Call ${e(l.phone)}</a>` : ""}
            <select class="mini" data-lead="${l.id}">${ST.map((x) => `<option ${x === l.status ? "selected" : ""}>${x}</option>`).join("")}</select>
          </div>
        </div></article>`).join("") : `<div class="empty"><p>No signups yet.</p></div>`}</section>`;
    wireTabs();
    app.querySelectorAll("[data-lead]").forEach((sel) => (sel.onchange = async () => { try { await api("POST", `api/admin/leads/${sel.dataset.lead}`, { status: sel.value }); H.toast("Saved"); } catch (err) { if (err.message !== "locked") H.toast(err.message); } }));
  }

  /* ---------- 7. admin: who did what ---------- */
  async function activityLog() {
    loading("log");
    let rows;
    try { rows = (await api("GET", "api/admin/activity")).activity; } catch (err) { return failed(err); }
    const LABEL = { login: "logged in", login_locked: "was locked out (wrong PINs)", pin_changed: "changed their PIN", shop_added: "added", shop_edited: "edited", shop_deleted: "deleted", shop_hidden: "hid", shop_shown: "showed", user_added: "added login for", user_pin_reset: "reset the PIN of", user_disabled: "turned off", user_enabled: "turned on" };
    app.innerHTML = `${tabs("log")}<section class="log">${rows.map((a) => `
      <div class="log-row"><span class="t">${e(when(a.created_at))}</span><span><b>${e(a.user_name || "Someone")}</b> ${e(LABEL[a.action] || a.action)} ${a.detail ? e(a.detail) : ""}</span></div>`).join("") || `<p class="hint">Nothing yet.</p>`}</section>`;
    wireTabs();
  }

  if (location.protocol === "file:") app.innerHTML = `<section class="gate"><h1>Start the server first</h1><p>Run <code>npm start</code> in the project folder, then open http://localhost:5178/sales/</p></section>`;
  else start();
})();
