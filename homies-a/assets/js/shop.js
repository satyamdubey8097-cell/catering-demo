/* HOMIES — one barbershop's VIP Stamped Grooming Pass & Printed Heritage Rate Card */
(function () {
  const H = window.HOMIES;
  const app = document.getElementById("app");
  const slug = window.HOMIES_SLUG || new URLSearchParams(location.search).get("s") || H.shops[0]?.slug;
  const s = H.bySlug(slug);

  if (!s) {
    document.querySelector(".dock")?.remove();
    app.innerHTML = `<div class="notfound"><div><h1>Dukaan nahi mili</h1><p>We couldn't find that shop.</p><a class="btn btn-main" href="./">See all shops on the map</a></div></div>`;
    return;
  }

  const e = H.esc;
  const ic = {
    back: '<svg viewBox="0 0 24 24"><path d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M18 16a3 3 0 0 0-2.2 1l-7-4a3 3 0 0 0 0-2l7-4A3 3 0 1 0 15 5a3 3 0 0 0 0 .7l-7 4a3 3 0 1 0 0 4.6l7 4a3 3 0 1 0 3-2.3z"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.8 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1a17 17 0 0 1-1.7-.6 13.3 13.3 0 0 1-5.1-4.5c-.4-.5-1.3-1.7-1.3-3.3s.8-2.3 1.1-2.6c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .7.5l1 2.3c.1.2.1.4 0 .6l-.4.6-.5.5c-.2.2-.3.4-.1.7.2.4.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.4.2.6.1.8-.1l1.1-1.3c.3-.3.5-.3.8-.2l2.2 1c.3.2.5.3.6.4.1.2.1.8-.2 1.5z"/></svg>',
    call: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
    dir: '<svg viewBox="0 0 24 24"><path d="M21.7 11.3l-9-9a1 1 0 0 0-1.4 0l-9 9a1 1 0 0 0 0 1.4l9 9a1 1 0 0 0 1.4 0l9-9a1 1 0 0 0 0-1.4zM14 14.5V12h-4v3H8v-4a1 1 0 0 1 1-1h5V7.5l3.5 3.5z"/></svg>',
    chair: '<svg viewBox="0 0 24 24"><path d="M7 2h10v8H7zM5 11h14v3h-2v4h2v2h-4v-2h0v-4H11v4h0v2H5v-2h2v-4H5z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14zM7 12h5v5H7z"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
    blade: '<svg viewBox="0 0 48 24" aria-hidden="true"><rect x="2" y="3" width="44" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 9h4v6H2M46 9h-4v6h4" fill="currentColor"/><path d="M13 12h22M18 8v8M30 8v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="24" cy="12" r="2.2" fill="currentColor"/></svg>'
  };

  const wa = H.waNumber(s);
  const waHref = `https://wa.me/${wa}?text=${encodeURIComponent(`Namaste ${s.barber?.name?.split(" ")[0] || ""}! I found ${s.name} on HOMIES. `)}`;
  const st = H.status(s);
  const b = s.barber || {};
  const years = b.since ? new Date().getFullYear() - b.since : null;
  const today = H.today();
  const rate = H.startingRate(s);
  document.documentElement.style.setProperty("--shop-board", s.palette?.board || "");
  document.documentElement.style.setProperty("--shop-ink", s.palette?.ink || "");
  document.title = `${s.name} · ${s.area}, ${s.city} | HOMIES`;

  /* gallery: shopfront + barber + any other photos */
  const photos = s.photos || [];
  const gallery = photos.length
    ? photos.map((p, i) => `<figure class="${i === 0 ? "wide" : ""}" data-photo="${i}" role="button" tabindex="0" aria-label="Open photo ${i + 1}"><img referrerpolicy="no-referrer" src="${e(p.src)}" alt="${e(p.caption || s.name)}" loading="lazy">${p.caption ? `<figcaption>${e(p.caption)}</figcaption>` : ""}</figure>`).join("")
    : `<figure class="wide">${H.shopfrontSVG(s)}<figcaption>The shopfront</figcaption></figure>
       <figure>${H.portraitSVG(s)}<figcaption>${e(b.name || "The barber")}</figcaption></figure>`;
  const face = b.photo ? `<img referrerpolicy="no-referrer" src="${e(b.photo)}" alt="${e(b.name)}">` : H.portraitSVG(s);

  const services = (s.services || []).map((x) => `<li><button data-book="${e(x.name)}" aria-label="Book ${e(x.name)}"><span class="svc-name">${e(x.name)}</span><span class="dots"></span><span class="pr">${e(H.priceText(x.price))}</span></button></li>`).join("");
  const r = s.rating;
  const stars = (n) => `<span class="stars" style="--v:${(n / 5) * 100}%" aria-label="${n} out of 5">★★★★★</span>`;
  const tickWords = (s.services?.length ? s.services.map((x) => x.name) : ["Haircut", "Shave", "Beard trim", "Champi", "Fade", "Facial"]).concat([s.city, "HOUSE OF MALHOTRA", "HOMIES"]);
  const tick = tickWords.map((w) => `<span>${e(w)}</span><i>✦</i>`).join("");
  const hours = H.DAYS.map((d) => {
    const v = s.hours?.[d];
    return `<div class="${d === today ? "today" : ""} ${v ? "" : "closed"}"><span class="d">${H.DAY_LABEL[d]}</span><span class="t">${e(H.fmtShifts(v))}</span></div>`;
  }).join("");

  const bladeDivider = `<div class="blade-divider" aria-hidden="true"><span class="notch l"></span><span class="perf"></span><span class="blade-seal">${ic.blade}</span><span class="perf"></span><span class="notch r"></span></div>`;

  const more = H.shops.filter((m) => m.city === s.city && m.slug !== s.slug);
  app.innerHTML = `
  <div class="barber-ribbon" aria-hidden="true"></div>
  <header class="shop-top">
    <a class="pill back-pill" href="./#shop=${e(s.slug)}" aria-label="Back to the map">${ic.back}<span>Naksha</span></a>
    <a class="crest-pill" href="./">
      <small>HOUSE OF MALHOTRA · EST. 1945</small>
      <b>HOMIES <span>होमीज़</span></b>
    </a>
    <span class="top-right"><button class="pill theme-btn" id="theme-btn"></button>
    <button class="pill icon-pill" id="share-top" aria-label="Share this shop">${ic.share}</button></span>
  </header>

  <div class="pass-shell">
    <section class="hero ${(s.photos || []).length ? "has-photo" : "has-art"}">
      <div class="bg">
        ${H.heroMedia(s, { viewBox: "60 75 680 410" })}
        <span class="reg-mark tl" aria-hidden="true"></span><span class="reg-mark tr" aria-hidden="true"></span>
        <span class="reg-mark bl" aria-hidden="true"></span><span class="reg-mark br" aria-hidden="true"></span>
      </div>
      <div class="inner">
        <div class="pass-meta">
          <span class="stamp-badge">PARCHI ${e(H.serialCode(s))} · EST. 1945</span>
          <span class="panama-stamp">PANAMA SALON PACK</span>
          ${rate ? `<span class="rate-badge">FROM ${e(rate)}</span>` : ""}
        </div>
        <div class="kicker">${ic.pin.replace("<svg", '<svg width="14" height="14" fill="currentColor"')} ${e(s.area)}, ${e(s.city)}</div>
        <h1>${e(s.name)}</h1>
        ${H.localName(s) ? `<div class="hi" style="font-family:${e(H.signFont(s))}">${e(H.localName(s))}</div>` : ""}
        ${s.tagline ? `<p class="tagline">${e(s.tagline)}</p>` : ""}
        <div class="hero-pills">
          ${st ? `<div class="status"><span class="live-dot ${st.open ? "" : "off"}"></span>${e(st.label)}</div>` : `<div class="status"><span class="live-dot"></span>Open neighbourhood pass</div>`}
          ${r ? `<div class="rating-pill">${stars(r.stars)}<b>${r.stars.toFixed(1)}</b><span>${r.count} ${e(r.source)}</span></div>` : ""}
        </div>
      </div>
    </section>

    <nav class="quick" aria-label="Contact ${e(s.name)}">
      <a class="call" href="${H.telHref(s)}">${ic.call}Call</a>
      <a class="wa" href="${waHref}" target="_blank" rel="noopener">${ic.wa}WhatsApp</a>
      <button class="bk" data-book>${ic.cal}Book Chair</button>
      <a class="dir" href="${H.mapsHref(s)}" target="_blank" rel="noopener">${ic.dir}Directions</a>
    </nav>

    ${bladeDivider}
  </div>

  <div class="ticker" aria-hidden="true"><div>${tick}${tick}</div></div>

  <section class="blk">
    <h2 class="eyebrow">Shop details &amp; Rate Card</h2>
    ${s.chairs || years ? `<div class="stats">
      ${s.chairs ? `<div class="stat"><div class="n count-up" data-to="${s.chairs}">${s.chairs}</div><div class="l">Chairs</div><div class="chairs">${ic.chair.repeat(Math.min(s.chairs, 8))}</div></div>` : ""}
      ${years ? `<div class="stat"><div class="n">${b.since}</div><div class="l">Cutting Since</div></div>` : ""}
    </div>` : ""}
    ${services ? `<div class="ratecard">
      <div class="rc-head">
        <span class="rc-est">PANAMA &amp; ALFA PARTNER · ${e(s.city)}</span>
        <h4>रेट लिस्ट<small>PRINTED HERITAGE RATE CARD · TAP SERVICE TO BOOK</small></h4>
      </div>
      <ul>${services}</ul>
    </div>${s.ratesNote ? `<p class="credit">${e(s.ratesNote)}</p>` : ""}` : ""}
    ${s.hours ? `<div class="hours" aria-label="Opening hours">${hours}</div>` : ""}
    ${!services || !s.hours ? `<div class="ask">
      <b>${!services && !s.hours ? "Rates &amp; timings" : !services ? "Rates" : "Timings"}</b>
      <span>Call or WhatsApp the shop. They'll tell you ${!services && !s.hours ? "today's timings and rates" : !services ? "the rates" : "today's timings"}.</span>
      <div class="ask-row"><a class="btn btn-crimson" href="${H.telHref(s)}">${ic.call} Call</a><a class="btn btn-wa" href="${waHref}" target="_blank" rel="noopener">${ic.wa} WhatsApp</a></div>
    </div>` : ""}
  </section>

  <section class="blk rv">
    <h2 class="eyebrow">Dukaan ki jhalak</h2>
    <div class="gallery">${gallery}</div>
    ${photos.length ? `<p class="credit">Tap a photo to see it full-screen${s.photoCredit ? ` · ${e(s.photoCredit)}` : ""}</p>` : ""}
  </section>

  ${b.name ? `<section class="blk rv">
    <h2 class="eyebrow">Meet the barber</h2>
    <div class="barber">
      <div class="face">${face}</div>
      <div>
        <h3>${e(b.name)}</h3>
        <div class="role">Owner${s.contactName ? "" : " &amp; head barber"}</div>
        ${years ? `<div class="yrs"><b>${years}</b> saal se ustara</div>` : ""}
      </div>
    </div>
    ${b.quote ? `<blockquote class="quote"><p>${e(b.quote)}</p>${b.quoteEn ? `<div class="en">${e(b.quoteEn)}</div>` : ""}<cite>— ${e(b.name)}</cite></blockquote>` : ""}
    ${s.knownFor ? `<p class="known"><strong>Known for:</strong> ${e(s.knownFor)}</p>` : ""}
    ${b.knownFor?.length ? `<p class="craft-list"><strong>Specialties:</strong> ${b.knownFor.map(e).join(" · ")}</p>` : ""}
    ${!b.quote && !s.knownFor ? `<p class="soon">${e(b.name.split(" ")[0])} ki kahani jald aa rahi hai. Photos and the barber's story are coming soon.</p>` : ""}
  </section>` : ""}

  ${r || s.reviews?.length ? `<section class="blk rv">
    <h2 class="eyebrow">Log kya kehte hain</h2>
    ${r ? `<div class="score"><div class="big">${r.stars.toFixed(1)}</div><div>${stars(r.stars)}<small>${r.count} reviews on ${e(r.source)}</small></div></div>` : ""}
    ${(s.reviews || []).map((v) => `<blockquote class="review"><p>“${e(v.text)}”</p><cite><b>${e(v.name)}</b>${v.when ? ` · ${e(v.when)}` : ""}</cite></blockquote>`).join("")}
    ${s.placeId ? `<a class="more-link" href="https://search.google.com/local/reviews?placeid=${e(s.placeId)}" target="_blank" rel="noopener">Read all reviews →</a>` : ""}
  </section>` : ""}

  <section class="blk rv" id="book">
    <h2 class="eyebrow">Book a chair</h2>
    <div class="book-card">
      <div class="book-pole" aria-hidden="true"><i></i></div>
      <div>
        <h3>Line mein mat ruko.</h3>
        <p>Pick a service and a time. ${e(b.name ? b.name.split(" ")[0] : "The shop")} confirms directly on WhatsApp.</p>
        <div class="book-quick">${(s.services?.length ? s.services.slice(0, 4).map((x) => x.name) : ["Haircut", "Shave", "Beard trim", "Haircut + beard"]).map((n) => `<button data-book="${e(n)}">${e(n)}</button>`).join("")}</div>
        <button class="btn btn-crimson" data-book>${ic.cal} Book Chair on WhatsApp</button>
      </div>
    </div>
  </section>

  <section class="blk rv">
    <h2 class="eyebrow">Find the shop</h2>
    ${s.placeId
      ? `<div class="find-map gmap"><iframe title="${e(s.name)} on Google Maps" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(`${s.name}, ${s.address || s.area + ", " + s.city}`)}&ll=${s.lat},${s.lng}&z=17&output=embed"></iframe></div>`
      : `<div class="find-map" id="find-map"></div>`}
    <p class="addr">${e(s.address || `${s.area}, ${s.city}`)}</p>
    ${s.landmark ? `<p class="phone-line">📍 ${e(s.landmark)}</p>` : ""}
    ${s.plusCode ? `<p class="phone-line"><small>Plus code: ${e(s.plusCode)}</small></p>` : ""}
    ${s.phone ? `<p class="phone-line">📞 <a href="${H.telHref(s)}">${e(s.phone)}</a>${s.contactName ? ` <small>(${e(s.contactName)})</small>` : ""}${s.phone2 ? ` · <a href="tel:${e(s.phone2.replace(/[^\d+]/g, ""))}">${e(s.phone2)}</a>` : ""}</p>` : ""}
    ${s.approx ? `<p class="phone-line"><small>Map pin is approximate. The Directions button finds the shop by name.</small></p>` : ""}
    <div class="find-actions">
      <a class="btn btn-main" href="${H.mapsHref(s)}" target="_blank" rel="noopener">${ic.dir} Get directions</a>
      <a class="btn btn-crimson" href="${H.telHref(s)}">${ic.call} Call now</a>
      <a class="btn btn-wa" href="${waHref}" target="_blank" rel="noopener">${ic.wa} WhatsApp</a>
    </div>
  </section>

  ${more.length ? `<section class="blk rv">
    <h2 class="eyebrow">More HOMIES in ${e(s.city)}</h2>
    <div class="more">${more.map((m) => {
      const mRate = H.startingRate(m);
      return `<a class="more-card" href="${e(H.shopPath(m))}">
        <div class="more-art">${H.heroMedia(m)}${mRate ? `<span class="rate-badge">from ${e(mRate)}</span>` : ""}</div>
        ${H.localName(m) ? `<span class="hi" style="font-family:${e(H.signFont(m))}">${e(H.localName(m))}</span>` : ""}
        <b>${e(m.name)}</b><small>${e(m.area)}</small></a>`;
    }).join("")}</div>
  </section>` : ""}

  <aside class="join rv">
    <span class="free">FREE PASS</span>
    <h3>Apni dukaan ka bhi<br>aisa page chahiye?</h3>
    <p>Get your barbershop on the HOMIES map with its own shareable link, free for early shops.</p>
    ${H.goalHTML()}
    <button class="btn btn-main" id="join-btn">+ Add my shop free</button>
  </aside>

  <footer class="foot">
    <a href="./">← See all ${H.shops.length} HOMIES shops on the map</a><br>
    HOMIES by ${e(H.cfg.by)} · Est. 1945
    ${s.sample || s.demo ? `<br><span class="sample-tag">Demo page · phone number is a placeholder</span>` : ""}
  </footer>`;

  document.getElementById("dock-wa").href = waHref;
  const dockCall = document.getElementById("dock-call");
  if (dockCall) dockCall.href = H.telHref(s);
  const dockDir = document.getElementById("dock-dir");
  if (dockDir) dockDir.href = H.mapsHref(s);

  H.themeButton(document.getElementById("theme-btn"));
  document.getElementById("share-top").onclick = () => H.share(s);
  document.getElementById("join-btn").onclick = () => H.openJoin(s.name);
  const openPhoto = (ev) => { const f = ev.target.closest("[data-photo]"); if (f) H.lightbox(photos, +f.dataset.photo); };
  app.addEventListener("click", openPhoto);
  app.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && ev.target.matches("[data-photo]")) openPhoto(ev); });
  app.addEventListener("click", (ev) => { const bk = ev.target.closest("[data-book]"); if (bk) H.openBooking(s, bk.dataset.book || undefined); });
  document.getElementById("dock-book").onclick = () => H.openBooking(s);
  H.mountMusic(document.getElementById("music"));

  /* small locator map */
  if (window.L && Number.isFinite(s.lat) && document.getElementById("find-map")) {
    const m = L.map("find-map", { zoomControl: false, dragging: !L.Browser.mobile, scrollWheelZoom: false, tap: false, attributionControl: true })
      .setView([s.lat, s.lng], 15);
    H.addTiles(m);
    L.marker([s.lat, s.lng], {
      icon: L.divIcon({ className: "shop-pin", html: `<div class="p" style="--c:${e(s.palette?.wall || "")}">${ic.pin}</div>`, iconSize: [0, 0] })
    }).addTo(m);
    m.on("click", () => window.open(H.mapsHref(s), "_blank", "noopener"));
  }

  /* reveal sections, count numbers up, gentle parallax on the signboard */
  H.animateIn();
  requestAnimationFrame(() => document.body.classList.add("ready"));
  const bg = document.querySelector(".hero .bg");
  if (bg && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let raf = 0;
    addEventListener("scroll", () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const y = Math.min(scrollY, 600); bg.style.transform = `translateY(${y * 0.35}px) scale(${1 + y / 4000})`; }); }, { passive: true });
  }
  if (location.hash === "#book") setTimeout(() => H.openBooking(s), 400);
})();
