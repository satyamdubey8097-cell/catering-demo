(function () {
  const params = new URLSearchParams(location.search);
  if (params.get("demo") !== "1") return;

  const doc = document.documentElement;
  const body = document.body;
  doc.classList.add("demo-mode");
  body.classList.add("demo-mode");

  const blockScroll = (e) => e.preventDefault();
  window.addEventListener("wheel", blockScroll, { passive: false });
  window.addEventListener("touchmove", blockScroll, { passive: false });
  window.scrollTo(0, 0);

  const shield = document.createElement("div");
  shield.className = "demo-shield";
  shield.setAttribute("aria-hidden", "true");
  body.appendChild(shield);

  const watermark = document.createElement("div");
  watermark.className = "demo-watermark";
  watermark.id = "demo-watermark";
  watermark.setAttribute("aria-hidden", "true");
  watermark.innerHTML = '<span class="dw-dot"></span><span>USTAAD · BUILT BY BAXA.IN</span>';
  body.appendChild(watermark);

  const cursor = document.createElement("div");
  cursor.className = "demo-cursor";
  cursor.id = "demo-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = '<span class="demo-cursor-ring"></span><span class="demo-cursor-dot"></span>';
  body.appendChild(cursor);

  const ring = cursor.querySelector(".demo-cursor-ring");
  const dot = cursor.querySelector(".demo-cursor-dot");

  function runShowcase() {
    if (!window.gsap) return;
    const gsap = window.gsap;
    const UI = window.USTAAD_UI || {};
    const H = window.USTAAD || {};

    const scrollProxy = { y: 0 };
    const tl = gsap.timeline({ delay: 1.5, defaults: { ease: "power3.out" } });

    const scrollToY = (at, getY, dur = 1.2) => {
      tl.call(() => {
        scrollProxy.y = window.scrollY;
        const targetY = Math.max(0, typeof getY === "function" ? getY() : getY);
        gsap.to(scrollProxy, {
          y: targetY,
          duration: dur,
          ease: "power3.inOut",
          onUpdate: () => window.scrollTo(0, scrollProxy.y)
        });
      }, null, at);
    };

    const pulseClick = (el, cb) => {
      gsap.fromTo(ring, { scale: 0.45, opacity: 0.95 }, { scale: 2.1, opacity: 0, duration: 0.48, ease: "power2.out" });
      gsap.to(dot, { scale: 0.72, duration: 0.1, yoyo: true, repeat: 1, ease: "power2.inOut" });
      cb && cb(el);
    };

    const glideTo = (at, getEl, dur = 0.6, cb) => {
      tl.call(() => {
        const el = typeof getEl === "function" ? getEl() : getEl;
        if (!el) return;
        if (el.closest(".modal-card")) el.scrollIntoView({ behavior: "auto", block: "nearest" });
        const r = el.getBoundingClientRect();
        const tx = Math.max(24, Math.min(window.innerWidth - 24, r.left + r.width / 2));
        const ty = Math.max(24, Math.min(window.innerHeight - 24, r.top + r.height / 2));
        gsap.to(cursor, {
          x: tx,
          y: ty,
          opacity: 1,
          duration: dur,
          ease: "power3.inOut",
          onComplete: () => {
            if (cb) pulseClick(el, cb);
          }
        });
      }, null, at);
    };

    const typeText = (at, selector, text, charMs = 110) => {
      tl.call(() => {
        const inp = document.querySelector(selector);
        if (!inp) return;
        inp.focus();
        inp.value = "";
        [...text].forEach((ch, idx) => {
          setTimeout(() => {
            inp.value += ch;
            inp.dispatchEvent(new Event("input", { bubbles: true }));
          }, idx * charMs);
        });
      }, null, at);
    };

    gsap.set(cursor, { x: window.innerWidth * 0.5, y: window.innerHeight * 0.42, opacity: 0 });
    gsap.set([".hm-mast-seal", ".hm-calligraphy-wrap", ".hero-sub", "#hero-mirror"], { clearProps: "transform,opacity" });

    tl.to(watermark, { opacity: 1, duration: 0.9, ease: "power2.out" }, 0.0);
    tl.from(".hm-mast-seal", { scale: 0.72, rotation: -12, opacity: 0, duration: 1.0, ease: "power3.out" }, 0.15);
    tl.from(".hm-calligraphy-wrap", { y: 26, opacity: 0, duration: 1.25, ease: "power4.out" }, 0.25);
    tl.from(".hero-sub", { y: 18, opacity: 0, duration: 0.95, ease: "power3.out" }, 0.7);
    tl.from("#hero-mirror", { y: 28, opacity: 0, duration: 1.3, ease: "power3.out" }, 0.55);
    tl.to(".hm-calligraphy-wrap", { y: -6, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: 1 }, 1.8);
    tl.to("#hero-mirror", { y: 8, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: 1 }, 1.8);

    glideTo(4.0, () => document.querySelector('#hero-chips [data-city="Mumbai"]'), 0.7, (el) => el.click());
    glideTo(5.05, () => document.getElementById("near"), 0.55, (el) => {
      el.classList.add("demo-hover");
      setTimeout(() => el.classList.remove("demo-hover"), 420);
    });
    scrollToY(5.65, () => {
      const d = document.getElementById("dir");
      return d ? d.getBoundingClientRect().top + window.scrollY - 70 : 540;
    }, 1.0);
    glideTo(6.65, () => document.querySelector("#dir-list .ledger-rates-list"), 0.6);
    tl.call(() => {
      if (UI.getCity && UI.getCity()) UI.selectCity("", { focusMap: false });
    }, null, 7.35);

    tl.to(cursor, { opacity: 0.35, duration: 0.35 }, 7.5);
    scrollToY(7.55, () => {
      const a = document.getElementById("atlas-section");
      return a ? a.getBoundingClientRect().top + window.scrollY - 56 : 1200;
    }, 1.35);
    tl.call(() => {
      if (UI.map) UI.map.flyTo([17.392, 78.468], 11, { duration: 0.9 });
    }, null, 9.0);
    glideTo(9.75, () => document.querySelector('#rail-list [data-rail-shop="grand-hair-dressers-demo"]'), 0.6, () => {
      const grand = H.bySlug ? H.bySlug("grand-hair-dressers-demo") : null;
      if (grand && UI.openSheet) UI.openSheet(grand);
    });

    tl.call(() => {
      if (UI.closeSheet) UI.closeSheet();
    }, null, 12.45);
    scrollToY(12.5, () => {
      const btn = document.querySelector('.ledger-book[data-book="grand-hair-dressers-demo"]') || document.querySelector(".ledger-book");
      return btn ? Math.max(0, btn.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.55) : 720;
    }, 0.7);
    glideTo(13.2, () => document.querySelector('.ledger-book[data-book="grand-hair-dressers-demo"]') || document.querySelector(".ledger-book"), 0.55, (el) => el.click());
    glideTo(14.0, () => {
      const opts = [...document.querySelectorAll(".receipt-modal input[name='service']")];
      const match = opts.find((x) => /haircut/i.test(x.value)) || opts[0];
      return match ? match.closest("label") : null;
    }, 0.5, (lbl) => lbl.click());
    glideTo(14.8, () => {
      const opts = [...document.querySelectorAll(".receipt-modal #slots input[name='time']")];
      const match = opts.find((x) => /morning|9am|10am|8am/i.test(x.value)) || opts[0];
      return match ? match.closest("label") : null;
    }, 0.5, (lbl) => lbl.click());
    glideTo(15.5, () => document.querySelector('.receipt-modal input[name="name"]'), 0.45);
    typeText(15.95, '.receipt-modal input[name="name"]', "Rohan", 95);
    glideTo(16.65, () => document.querySelector('.receipt-modal button[type="submit"]'), 0.5, (btn) => btn.click());

    glideTo(18.55, () => document.querySelector(".modal-card .x"), 0.5, (xBtn) => xBtn.click());
    scrollToY(19.25, 0, 1.25);
    glideTo(20.6, () => document.getElementById("theme-btn"), 0.65, (btn) => btn.click());

    tl.to(cursor, { opacity: 0, duration: 0.6, ease: "power2.out" }, 22.0);
    tl.to(watermark, { opacity: 1, scale: 1.03, duration: 0.8, ease: "power2.out" }, 22.2);
    tl.to(watermark, { scale: 1, duration: 1.8, ease: "sine.inOut" }, 23.0);
    tl.to({}, { duration: 0.2 }, 24.8);

    window.USTAAD_DEMO = { tl, duration: () => tl.duration() };
  }

  if (document.readyState === "complete") setTimeout(runShowcase, 60);
  else window.addEventListener("load", () => setTimeout(runShowcase, 60));
})();
