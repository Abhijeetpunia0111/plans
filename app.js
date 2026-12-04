/* Plan selection page — interactions (GSAP) */
(() => {
  const A = "assets/";

  // Plans, icons, countries and prices live in plans-data.js (shared with v4)
  const { ICONS, PLANS, COUNTRIES, PRICES } = window.PLAN_DATA;

  const COUNTRY = (() => {
    const q = (new URLSearchParams(location.search).get("country") || "").toUpperCase();
    let saved = null;
    try { saved = localStorage.getItem("plan-country"); } catch (e) {}
    const c = COUNTRIES[q] ? q : COUNTRIES[saved] ? saved : "IN";
    try { localStorage.setItem("plan-country", c); } catch (e) {}
    return c;
  })();
  const CUR = COUNTRIES[COUNTRY];
  const fmt = (v) => CUR.sym + (CUR.dec ? v.toFixed(CUR.dec) : Math.round(v));
  PLANS.forEach((p) => {
    p.options = Object.entries(PRICES[COUNTRY][p.id]).map(([period, value]) => ({ period, value, price: fmt(value) }));
  });

  const hasGsap = typeof window.gsap !== "undefined";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Fit the 1366×768 canvas to the window ---------- */
  const stage = document.getElementById("stage");
  // Scale to fit, then widen the canvas so it fills wider-than-16:9 windows
  // edge to edge (right-anchored elements follow the right edge).
  const fit = () => {
    const s = Math.min(window.innerWidth / 1366, window.innerHeight / 768);
    stage.style.setProperty("--scale", s);
    stage.style.width = `${Math.max(1366, window.innerWidth / s)}px`;
  };
  fit();
  window.addEventListener("resize", fit);

  /* ---------- Render cards ---------- */
  const iconHTML = (key, i) => {
    const ic = ICONS[key];
    const size = `width="${ic.w}" height="${ic.h}"`;
    const lit = ic.lit
      ? `<img class="lit" src="${A}${ic.lit}" ${size} alt="" />`
      : `<img class="lit lit--filter" src="${A}${ic.base}" ${size} alt="" />`;
    return `<span class="feature__icon"><img class="base" src="${A}${ic.base}" ${size} alt="" />${lit}</span>`;
  };

  // Plan badges (e.g. "Recommended") only render on pages that opt in with <body data-plan-badges>
  const showBadges = document.body.hasAttribute("data-plan-badges");

  // v2 price tiles: "Save X%" chip beside the period, struck original beside the amount
  const isV2 = stage.classList.contains("v2");
  const strikeHTML = `<span class="price__strike" hidden></span>`;

  const cardHTML = (p) => `
    <div class="plan" data-id="${p.id}">
      <span class="plan__glow" aria-hidden="true"></span>
      <span class="plan__ring" aria-hidden="true"></span>
      <div class="plan__card">
        <span class="plan__bg" aria-hidden="true"></span>
        <span class="plan__spot" aria-hidden="true"></span>
        <div class="plan__body">
          <div class="plan__head">
            ${showBadges && p.badge
              ? `<div class="plan__title-row"><span class="plan__name">${p.name}</span><span class="plan__badge">${p.badge}</span></div>`
              : `<span class="plan__name">${p.name}</span>`}
            <span class="plan__tag">${p.tag}</span>
          </div>
          <ul class="plan__features">
            ${p.features.map(([k, t], i) => `
              <li class="feature" style="--i:${i}">${iconHTML(k, i)}<span class="feature__text">${t}</span></li>`).join("")}
          </ul>
        </div>
        <div class="plan__foot${p.options.length > 1 ? " plan__foot--split" : ""}">
          ${p.options.map((o, i) => `
          <div class="price" role="radio" aria-checked="false" tabindex="-1" data-plan="${p.id}" data-opt="${i}"
               aria-label="${p.name}, ${o.period}, ${o.price}">
            <div class="price__text">
              <span class="price__period">${o.period}${isV2 ? `<span class="price__save" hidden></span>` : strikeHTML}</span>
              <span class="price__amount"><span class="price__now">${o.price}</span>${isV2 ? strikeHTML : ""}</span>
            </div>
            <span class="price__tick">
              <img class="unchecked" src="${A}tick-unchecked.svg" width="16.6851" height="16.6851" alt="" />
              <img class="checked" src="${A}tick-checked.svg" width="16.6851" height="16.6851" alt="" />
            </span>
          </div>`).join("")}
        </div>
      </div>
    </div>`;

  const plansEl = document.getElementById("plans");
  plansEl.innerHTML = PLANS.map(cardHTML).join("");

  /* ---------- Subscribed user: current plan ----------
     v1 / V2: a "Current Plan" card at the start of the plans row (v1: pinned with position: sticky).
     v3: plan details join the "Logged in account" line in a panel top right — markup from plans-data.js. */
  const CURRENT = window.PLAN_DATA.CURRENT;
  const isV3 = stage.classList.contains("v3");
  if (CURRENT) {
    const cp = CURRENT.plan;
    const priceText = fmt(CURRENT.price(COUNTRY));
    stage.classList.add("has-current");
    if (isV3) {
      const acct = stage.querySelector(".account__id");
      acct.insertAdjacentHTML("afterend", CURRENT.accountHTML(priceText, acct.textContent));
      acct.remove();
    } else {
      plansEl.classList.add("has-current");
      plansEl.insertAdjacentHTML("afterbegin", `
        <section class="plan-current" data-id="${cp.id}" aria-label="Your current plan: ${cp.name}">
          <span class="plan-current__tab">Current Plan</span>
          <div class="plan-current__card">
            <div class="plan__body">
              <div class="plan__head">
                <span class="plan__name">${cp.name}</span>
                <span class="plan__tag">${cp.tag}</span>
              </div>
              <ul class="plan__features">
                ${cp.features.map(([k, t], i) => `
                  <li class="feature">${iconHTML(k, i)}<span class="feature__text">${t}</span></li>`).join("")}
              </ul>
            </div>
            <dl class="plan-current__foot">
              <div><dt>Price</dt><dd>${priceText}<small>/ ${CURRENT.period}</small></dd></div>
              <div><dt>Plan expires</dt><dd>${CURRENT.expires}</dd></div>
            </dl>
          </div>
        </section>`);
      // v1's row only scrolls when there's a current card: mouse wheel scrolls it sideways
      plansEl.addEventListener("wheel", (e) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || plansEl.scrollWidth <= plansEl.clientWidth) return;
        e.preventDefault();
        plansEl.scrollBy({ left: e.deltaY, behavior: "smooth" });
      }, { passive: false });
      plansEl.addEventListener("click", (e) => {
        const card = e.target.closest(".plan");
        if (card) card.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
      });
    }
  }
  // v1: fewer cards → bigger hero banner (styles.css). The current card counts as a card.
  stage.dataset.plans = PLANS.length + (CURRENT && !isV3 ? 1 : 0);
  plansEl.setAttribute("aria-label", "Subscription plans and billing period");
  const cards = [...plansEl.querySelectorAll(".plan")];
  const opts = [...plansEl.querySelectorAll(".price")]; // every selectable price option, in order
  const optData = (el) => PLANS.find((p) => p.id === el.dataset.plan).options[+el.dataset.opt];

  /* ---------- Coupons: data + price maths ---------- */
  // pct = discount fraction; max = cap in ₹ (applies to ₹ prices only)
  // Coupon list lives in plans-data.js (shared with v4); copies so per-country fields stay local
  const COUPONS = window.PLAN_DATA.COUPONS.map((c) => ({ ...c }));
  // Cap + copy in the selected currency
  COUPONS.forEach((c) => {
    if (!c.max) return;
    c.cap = c.max[COUNTRY];
    const capText = c.cap % 1 === 0 ? CUR.sym + c.cap : fmt(c.cap); // "$3", not "$3.00"
    c.title = `Earn up to ${capText} Cashback`;
    c.label = `Up to ${capText} off`;
  });
  let coupon = null;

  const discountedValue = (value, c) => {
    let off = value * c.pct;
    if (c.cap) off = Math.min(off, c.cap);
    return Math.max(0, value - off);
  };
  const discounted = (value, c) => fmt(discountedValue(value, c));

  // v2 "Save X%" on Yearly tiles: yearly price vs monthly × 12. Coupons don't change it
  // (a coupon only adds the struck-through original beside the amount).
  function syncSave() {
    if (!isV2) return;
    opts.forEach((el) => {
      const p = PLANS.find((x) => x.id === el.dataset.plan);
      const o = optData(el);
      const m = p.options.find((x) => x.period === "Monthly");
      const pct = o.period === "Yearly" && m ? Math.round((1 - o.value / (m.value * 12)) * 100) : 0;
      const chip = el.querySelector(".price__save");
      chip.textContent = `Save ${pct}%`;
      chip.hidden = pct < 1;
    });
  }
  syncSave();
  const payFor = (o) => (coupon ? discounted(o.value, coupon) : o.price);

  /* ---------- Selection ---------- */
  const payAmount = document.getElementById("payAmount");
  let selected = null;

  // Sticky pay bar (v2): plan line, per-period suffix, struck price (CTA label is fixed: "Proceed to pay")
  const $ = (id) => document.getElementById(id);
  const bar = { plan: $("barPlan"), per: $("barPer"), strike: $("barStrike") };
  function syncBar() {
    if (!bar.plan || !selected) return;
    const p = PLANS.find((x) => x.id === selected.dataset.plan);
    const o = optData(selected);
    bar.plan.textContent = `${p.name} · ${o.period}`;
    bar.per.textContent = o.period === "Yearly" ? "/year" : "/month";
    bar.strike.textContent = coupon ? o.price : "";
    bar.strike.hidden = !coupon || payFor(o) === o.price;
  }

  function setPay(text, animate) {
    // Collapse any in-flight swap so rapid clicks stay clean
    if (hasGsap) gsap.killTweensOf([payAmount, ...payAmount.children]);
    while (payAmount.children.length > 1) payAmount.firstElementChild.remove();
    const current = payAmount.firstElementChild;
    if (current) { current.removeAttribute("style"); payAmount.style.width = ""; }
    if (current && current.textContent === text) return;
    if (!animate || !hasGsap || reduce) {
      payAmount.innerHTML = `<span>${text}</span>`;
      return;
    }
    const next = document.createElement("span");
    next.textContent = text;
    next.style.position = "absolute";
    next.style.left = "0";
    next.style.top = "0";
    payAmount.appendChild(next);
    // Width tween so the label re-centres smoothly
    const from = current.offsetWidth;
    const to = next.offsetWidth;
    gsap.fromTo(payAmount, { width: from }, { width: to, duration: 0.45, ease: "power3.out" });
    gsap.to(current, { yPercent: -110, opacity: 0, duration: 0.35, ease: "power3.in", onComplete: () => current.remove() });
    gsap.fromTo(next, { yPercent: 110, opacity: 0 }, {
      yPercent: 0, opacity: 1, duration: 0.5, ease: "power3.out", delay: 0.08,
      onComplete: () => { next.removeAttribute("style"); payAmount.style.width = ""; },
    });
  }

  // Selection is one price option (plan + billing period); its card gets the selected styling.
  function select(opt, { animate = true, focus = false } = {}) {
    if (opt === selected) return;
    const prev = selected;
    selected = opt;
    const card = opt.closest(".plan");
    const cardChanged = !prev || prev.closest(".plan") !== card;

    cards.forEach((c) => c.classList.toggle("is-selected", c === card));
    opts.forEach((o) => {
      const on = o === opt;
      o.classList.toggle("is-selected", on);
      o.setAttribute("aria-checked", String(on));
      o.tabIndex = on ? 0 : -1;
    });
    if (focus) opt.focus();

    setPay(payFor(optData(opt)), animate);
    syncBar();

    if (!hasGsap) {
      opts.forEach((o) => {
        o.querySelector(".checked").style.cssText = o === opt ? "opacity:1;transform:none" : "";
        o.querySelector(".unchecked").style.opacity = o === opt ? "0" : "";
      });
      return;
    }

    const d = animate && !reduce ? 1 : 0;

    // Reconcile the tick on EVERY option, killing any in-flight tween first —
    // otherwise a still-running pop-in from a fast earlier click can leave a
    // deselected option showing a tick.
    opts.forEach((o) => {
      const checked = o.querySelector(".checked");
      const unchecked = o.querySelector(".unchecked");
      gsap.killTweensOf([checked, unchecked]);

      if (o === opt) {
        gsap.to(unchecked, { opacity: 0, duration: 0.2 * d });
        gsap.fromTo(checked,
          { opacity: 0, scale: 0.3, rotate: -45 },
          { opacity: 1, scale: 1, rotate: 0, duration: 0.6 * d, ease: "back.out(2.6)", delay: 0.05 * d });
      } else {
        gsap.to(checked, { opacity: 0, scale: 0.3, rotate: -30, duration: (o === prev ? 0.25 : 0) * d, ease: "power2.in" });
        gsap.to(unchecked, { opacity: 1, duration: 0.25 * d });
      }
    });

    if (d) {
      // Selected card settles with a soft spring (only when the card changes)
      if (cardChanged) {
        gsap.fromTo(card.querySelector(".plan__card"),
          { scale: 0.975 },
          { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.55)", clearProps: "transform" });
      }
      // Price box shimmer
      gsap.fromTo(opt,
        { boxShadow: "0 0 0 0 rgba(254,254,254,0.35)" },
        { boxShadow: "0 0 0 6px rgba(254,254,254,0)", duration: 0.7, ease: "power2.out", clearProps: "boxShadow" });
    }
  }

  /* ---------- Card interactions: press, hover light, keyboard ---------- */
  cards.forEach((card) => {
    const inner = card.querySelector(".plan__card");

    card.addEventListener("pointermove", (e) => {
      const r = inner.getBoundingClientRect();
      card.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      card.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    });

    card.addEventListener("pointerdown", () => {
      if (hasGsap && !reduce) gsap.to(inner, { scale: 0.965, duration: 0.15, ease: "power2.out", overwrite: "auto" });
    });
    const release = () => {
      if (hasGsap && !reduce) gsap.to(inner, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)", overwrite: "auto", clearProps: "transform" });
    };
    card.addEventListener("pointerup", release);
    card.addEventListener("pointerleave", release);
    card.addEventListener("click", (e) => {
      const opt = e.target.closest(".price");
      if (opt) return select(opt);
      if (selected && selected.closest(".plan") === card) return;
      select(card.querySelector(".price"));
    });
  });

  // Keyboard: arrows move through every price option (radio-group pattern)
  opts.forEach((opt, idx) => {
    opt.addEventListener("keydown", (e) => {
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = opts[(idx + 1) % opts.length];
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = opts[(idx - 1 + opts.length) % opts.length];
      if (next) { e.preventDefault(); select(next, { focus: true }); }
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); select(opt); }
    });
  });

  /* ---------- Pay button: press + ripple ---------- */
  const payBtn = document.getElementById("payBtn");
  const ripple = payBtn.querySelector(".pay-btn__ripple");

  payBtn.addEventListener("pointerdown", (e) => {
    if (!hasGsap || reduce) return;
    const r = payBtn.getBoundingClientRect();
    const scale = r.width / payBtn.offsetWidth; // account for stage scaling
    gsap.set(ripple, { left: (e.clientX - r.left) / scale, top: (e.clientY - r.top) / scale, scale: 0, opacity: 1 });
    gsap.to(ripple, { scale: 28, duration: 0.7, ease: "power2.out" });
    gsap.to(payBtn, { scale: 0.96, y: 1, duration: 0.15, ease: "power2.out", overwrite: "auto" });
  });
  const payRelease = () => {
    if (!hasGsap || reduce) return;
    gsap.to(ripple, { opacity: 0, duration: 0.5, ease: "power1.out" });
    gsap.to(payBtn, { scale: 1, y: 0, duration: 0.65, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
  };
  payBtn.addEventListener("pointerup", payRelease);
  payBtn.addEventListener("pointerleave", payRelease);

  // Checkout: a page opts in per country (v1 → data-checkout-in="payment-india.html").
  // The chosen plan, period, price, payable amount and coupon travel in the URL.
  payBtn.addEventListener("click", () => {
    const page = payBtn.dataset[`checkout${COUNTRY[0]}${COUNTRY[1].toLowerCase()}`];
    if (!page || !selected) return;
    const plan = PLANS.find((p) => p.id === selected.dataset.plan);
    const o = optData(selected);
    const params = new URLSearchParams({
      name: plan.name, plan: plan.id, period: o.period, price: o.price, pay: payFor(o),
      back: location.pathname.split("/").pop() + location.search,
    });
    if (payBtn.dataset.checkoutStyle) params.set("style", payBtn.dataset.checkoutStyle); // v2 → "image left" (photo column on the left), v3 → "image"
    if (coupon) {
      params.set("coupon", coupon.code);
      params.set("offer", `${Math.round(coupon.pct * 100)}% off on ${coupon.method}`);
    }
    // data-checkout-morph: the chosen plan glides into the payment page's summary slot (checkout-morph.js)
    if (payBtn.hasAttribute("data-checkout-morph") && window.CheckoutMorph && hasGsap && !reduce) {
      const card = selected.closest(".plan");
      window.CheckoutMorph.run({
        stage, card,
        nameEl: card.querySelector(".plan__name"),
        nowEl: selected.querySelector(".price__now"),
        feat: ".feature", featText: ".feature__text",
        fall: ".plan__tag, .plan__badge, .plan__foot",
        price: o.price, period: o.period, country: COUNTRY,
        chip: !!coupon && payFor(o) !== o.price,
        page, params,
      });
      return;
    }
    setTimeout(() => { location.href = `${page}?${params}`; }, hasGsap && !reduce ? 280 : 0);
  });

  /* ---------- Hero slider: crossfade every 5s, loops forever ---------- */
  const SLIDE_MS = 5000;
  const slides = [...document.querySelectorAll("#slides .artwork__img")];
  const bars = [...document.querySelectorAll("#slideProgress span")];
  document.documentElement.style.setProperty("--slide-ms", `${SLIDE_MS}ms`);
  let slideIdx = 0;
  let slideTimer = null;

  function showSlide(i) {
    slideIdx = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle("is-active", n === slideIdx));
    // v3: colour panel follows the active poster's picked colour
    const tint = document.getElementById("posterTint");
    if (tint && slides[slideIdx].dataset.tint) tint.style.backgroundColor = slides[slideIdx].dataset.tint;
    bars.forEach((b, n) => {
      b.classList.remove("is-active");
      if (n === slideIdx) { void b.offsetWidth; b.classList.add("is-active"); } // restart fill
    });
  }
  function startSlider() {
    clearInterval(slideTimer);
    slideTimer = setInterval(() => showSlide(slideIdx + 1), SLIDE_MS);
  }
  // Pause while the tab is hidden so slide and progress bar stay in sync
  if (slides.length) { // v2 has no hero slider
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearInterval(slideTimer);
      else { showSlide(slideIdx); startSlider(); }
    });
    showSlide(0);
    startSlider();
  }

  /* ---------- Coupon popup, confetti, applied banner ---------- */
  // Built here (not in each HTML file) so v1, v2 and v3 behave identically.
  // v1/v3: "Apply Here" line + green banner. v2: "Apply Coupon" button + status in the pay bar.
  const couponLine = document.querySelector(".coupon");
  const couponBtn = $("couponBtn");
  if (couponLine || couponBtn) {
    // Confetti library, loaded once on demand
    let confettiReady = null;
    const loadConfetti = () => confettiReady || (confettiReady = new Promise((res) => {
      if (window.confetti) return res(window.confetti);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js";
      s.onload = () => res(window.confetti);
      s.onerror = () => res(null);
      document.head.appendChild(s);
    }));
    loadConfetti();

    // Slot keeps the line's layout height; the banner sits centred on it
    let banner = null;
    if (couponLine) {
    const slot = document.createElement("div");
    slot.className = "coupon-slot";
    couponLine.replaceWith(slot);
    slot.appendChild(couponLine);
    slot.insertAdjacentHTML("beforeend", `
      <div class="coupon-applied" role="status" hidden>
        <svg class="coupon-applied__icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" stroke="currentColor" stroke-width="1.8"/>
          <path class="coupon-applied__check" d="M7.5 12.3l3 3 6-6.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="coupon-applied__text"></span>
        <button type="button" class="coupon-applied__remove">Remove</button>
      </div>`);
    banner = slot.querySelector(".coupon-applied");
    }

    // Modal (inside the stage so it scales with the page)
    const listHTML = COUPONS.filter((c) => c.listed).map((c) => `
      <div class="coupon-row">
        <img class="coupon-row__logo" src="${A}${c.logo}" width="36" height="36" alt="" />
        <div class="coupon-row__info">
          <p class="coupon-row__title">${c.title}</p>
          <p class="coupon-row__sub">${c.sub}</p>
        </div>
        <img class="coupon-divider" src="${A}coupon-divider.svg" width="1" height="22" alt="" />
        <button type="button" class="coupon-btn" data-code="${c.code}">Apply</button>
      </div>`).join("");

    stage.insertAdjacentHTML("beforeend", `
      <div class="coupon-overlay" hidden>
        <div class="coupon-modal" role="dialog" aria-modal="true" aria-labelledby="couponTitle">
          <p class="coupon-modal__title" id="couponTitle">Coupon</p>
          <div class="coupon-modal__list">
            <div class="coupon-input-wrap">
              <form class="coupon-input" novalidate>
                <input type="text" class="coupon-input__field" placeholder="Have a Coupon code? Type here" autocomplete="off" spellcheck="false" aria-label="Coupon code" />
                <img class="coupon-divider" src="${A}coupon-divider.svg" width="1" height="22" alt="" />
                <button type="submit" class="coupon-btn coupon-btn--input" disabled>Apply</button>
              </form>
              <p class="coupon-input__error" aria-live="polite"></p>
            </div>
            <div class="coupon-modal__available">
              <p class="coupon-modal__label">Available Coupons</p>
              ${listHTML}
            </div>
          </div>
        </div>
      </div>`);
    const overlay = stage.querySelector(".coupon-overlay");
    const modal = overlay.querySelector(".coupon-modal");
    const form = overlay.querySelector(".coupon-input");
    const field = overlay.querySelector(".coupon-input__field");
    const fieldBtn = overlay.querySelector(".coupon-btn--input");
    const errorEl = overlay.querySelector(".coupon-input__error");
    let lastFocus = null;

    const anim = hasGsap && !reduce;

    function openModal() {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      field.value = ""; fieldBtn.disabled = true; errorEl.textContent = "";
      form.classList.remove("is-error");
      if (anim) {
        gsap.killTweensOf([overlay, modal]);
        gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" });
        gsap.fromTo(modal, { opacity: 0, y: 24, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.5)" });
        gsap.fromTo(modal.querySelectorAll(".coupon-input, .coupon-modal__label, .coupon-row"),
          { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", stagger: 0.06, delay: 0.1 });
      }
      setTimeout(() => field.focus(), 60);
    }

    function closeModal() {
      const done = () => { overlay.hidden = true; if (lastFocus) lastFocus.focus(); };
      if (!anim) return done();
      gsap.to(modal, { opacity: 0, y: 12, scale: 0.97, duration: 0.25, ease: "power2.in" });
      gsap.to(overlay, { opacity: 0, duration: 0.3, ease: "power2.in", delay: 0.05, onComplete: done });
    }

    // Slash (or restore) every card price; animate the change
    function renderPrices(animateIt) {
      cards.forEach((card) => card.classList.toggle("has-coupon", !!coupon));
      opts.forEach((el) => {
        const o = optData(el);
        const now = el.querySelector(".price__now");
        const strike = el.querySelector(".price__strike");
        now.textContent = coupon ? discounted(o.value, coupon) : o.price;
        strike.textContent = coupon ? o.price : "";
        strike.hidden = !coupon;
        if (animateIt && anim) {
          gsap.fromTo(now, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" });
          if (coupon) gsap.fromTo(strike, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.5, ease: "power3.out", delay: 0.12 });
        }
      });
      setPay(payFor(optData(selected)), animateIt);
      syncBar();
    }

    function showBanner(on) {
      if (!banner) { // v2: coupon code + Remove in the bar's plan line
        $("barCouponCode").textContent = on ? `${coupon.code} applied` : "";
        $("barCoupon").hidden = !on;
        couponBtn.textContent = on ? "Change Coupon" : "Apply Coupon";
        if (on && anim) gsap.fromTo("#barCoupon", { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" });
        return;
      }
      if (on) {
        banner.querySelector(".coupon-applied__text").textContent = `${coupon.code} applied: ${coupon.label}`;
        banner.hidden = false;
        couponLine.classList.add("is-hidden");
        if (anim) {
          gsap.fromTo(banner, { opacity: 0, y: 10, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.6)" });
          const check = banner.querySelector(".coupon-applied__check");
          const len = check.getTotalLength();
          gsap.fromTo(check, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.5, ease: "power2.out", delay: 0.25 });
        }
      } else {
        const done = () => { banner.hidden = true; couponLine.classList.remove("is-hidden"); };
        if (!anim) return done();
        gsap.to(banner, { opacity: 0, y: -6, duration: 0.25, ease: "power2.in", onComplete: () => {
          done();
          gsap.fromTo(couponLine, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", clearProps: "all" });
        } });
      }
    }

    async function celebrate() {
      const confetti = await loadConfetti();
      if (!confetti || reduce) return;
      const colors = ["#ffffff", "#f6e3e7", "#9c8868", "#af79d3", "#8f43c4", "#21b356"];
      // ticks ≈ frames at 60fps; opacity fades linearly over them.
      // 178 (was 208) → fade is steeper from the start and completes ~500ms sooner;
      // velocity, gravity and burst timing are unchanged, so motion speed is the same.
      const base = { particleCount: 70, spread: 70, startVelocity: 48, ticks: 178, gravity: 1, scalar: 0.9, zIndex: 2000, colors };
      confetti({ ...base, angle: 60, origin: { x: 0, y: 0.75 } });
      confetti({ ...base, angle: 120, origin: { x: 1, y: 0.75 } });
      setTimeout(() => confetti({ ...base, particleCount: 90, spread: 110, startVelocity: 36, origin: { x: 0.5, y: 0.45 } }), 180);
    }

    function applyCoupon(c, btn) {
      coupon = c;
      if (btn && anim) gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" });
      celebrate();
      setTimeout(() => {
        closeModal();
        renderPrices(true);
        showBanner(true);
      }, anim ? 350 : 0);
    }

    function removeCoupon() {
      coupon = null;
      renderPrices(true);
      showBanner(false);
    }

    // Wiring
    const opener = couponBtn || couponLine.querySelector(".coupon__link") || couponLine;
    opener.addEventListener("click", (e) => { e.preventDefault(); openModal(); });
    const remover = banner ? banner.querySelector(".coupon-applied__remove") : $("barCouponRemove");
    remover.addEventListener("click", removeCoupon);

    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closeModal(); });

    overlay.querySelectorAll(".coupon-row .coupon-btn").forEach((b) =>
      b.addEventListener("click", () => applyCoupon(COUPONS.find((c) => c.code === b.dataset.code), b)));

    field.addEventListener("input", () => {
      fieldBtn.disabled = !field.value.trim();
      errorEl.textContent = "";
      form.classList.remove("is-error");
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = field.value.trim().toUpperCase();
      const c = COUPONS.find((x) => x.code === code);
      if (c) return applyCoupon(c, fieldBtn);
      errorEl.textContent = "This coupon code isn't valid. Try BHIM10.";
      form.classList.add("is-error");
      if (anim) gsap.fromTo(form, { x: 0 }, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.4, ease: "power1.out" });
    });

    // Press feedback on the popup's Apply buttons
    overlay.querySelectorAll(".coupon-btn").forEach((b) => {
      b.addEventListener("pointerdown", () => anim && !b.disabled && gsap.to(b, { scale: 0.92, duration: 0.12 }));
      const up = () => anim && gsap.to(b, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" });
      b.addEventListener("pointerup", up);
      b.addEventListener("pointerleave", up);
    });
  }

  /* ---------- Initial state + entrance ---------- */
  select(opts[0], { animate: false });

  if (hasGsap && !reduce) {
    plansEl.classList.add("is-entering");
    const tl = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: () => plansEl.classList.remove("is-entering") });
    tl.from(".artwork, .v2-ambient", { opacity: 0, duration: 1.2 }, 0)
      .from("[data-anim='fade'].topbar", { opacity: 0, y: -10, duration: 0.6 }, 0.1)
      .from("[data-anim='rise']", { opacity: 0, y: 18, duration: 0.8, stagger: 0.08 }, 0.15)
      .from([...plansEl.querySelectorAll(".plan-current"), ...cards], { opacity: 0, y: 40, scale: 0.97, duration: 0.9, stagger: 0.08, clearProps: "transform,opacity" }, 0.3)
      .from(".bottombar, .paybar", { opacity: 0, y: 16, duration: 0.7 }, 0.6);
  }
})();
