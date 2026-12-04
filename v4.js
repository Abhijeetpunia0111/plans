/* v4 plans page — stacked rows, billing tiles, sticky pay bar. Data from plans-data.js. */
(() => {
  const A = "assets/";
  const { ICONS, PLANS, COUNTRIES, PRICES } = window.PLAN_DATA;
  const COUPONS = window.PLAN_DATA.COUPONS.map((c) => ({ ...c }));
  const hasGsap = typeof window.gsap !== "undefined";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const anim = hasGsap && !reduce;
  const $ = (id) => document.getElementById(id);

  /* ---------- Country / currency (same rule as app.js) ---------- */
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
  const CHECKOUT = { IN: "payment-india.html", US: "payment-usa.html", CA: "payment-canada.html" };

  PLANS.forEach((p) => {
    p.options = Object.entries(PRICES[COUNTRY][p.id]).map(([period, value]) => ({ period, value, price: fmt(value) }));
  });

  /* ---------- Fit the 1366×768 canvas (widened on wide windows) ---------- */
  const stage = $("stage");
  const fit = () => {
    const s = Math.min(window.innerWidth / 1366, window.innerHeight / 768);
    stage.style.setProperty("--scale", s);
    stage.style.width = `${Math.max(1366, window.innerWidth / s)}px`;
  };
  fit();
  window.addEventListener("resize", fit);

  /* ---------- Copy helpers ---------- */
  const monthlyOf = (p) => p.options.find((o) => o.period === "Monthly");
  const optSub = (p, o) => {
    const m = monthlyOf(p);
    if (o.period === "Yearly") {
      const perMonth = fmt(o.value / 12);
      if (!m) return `${perMonth}/month`;
      const save = Math.round((1 - o.value / (m.value * 12)) * 100);
      return `${perMonth}/month · <span class="v4-opt__save">Save ${save}%</span>`;
    }
    return "Billed monthly";
  };
  const noteFor = (p, o) => {
    const m = monthlyOf(p);
    if (o.period === "Yearly") {
      const base = `<b>${o.price}</b> billed yearly = ${fmt(o.value / 12)}/month`;
      return m ? `${base} · <span class="v4-opt__save">You save ${fmt(m.value * 12 - o.value)}</span> vs paying monthly` : base;
    }
    return `<b>${o.price}</b> billed every month · Cancel anytime`;
  };

  /* ---------- Render ---------- */
  const iconHTML = (key) => {
    const ic = ICONS[key];
    const size = `width="${ic.w}" height="${ic.h}"`;
    const lit = ic.lit
      ? `<img class="lit" src="${A}${ic.lit}" ${size} alt="" />`
      : `<img class="lit lit--filter" src="${A}${ic.base}" ${size} alt="" />`;
    return `<span class="v4-feat__icon"><img class="base" src="${A}${ic.base}" ${size} alt="" />${lit}</span>`;
  };

  const planHTML = (p) => `
    <div class="v4-plan" data-id="${p.id}">
      <div class="v4-row">
        <span class="v4-row__bg" aria-hidden="true"></span>
        <span class="v4-row__spot" aria-hidden="true"></span>
        <div class="v4-row__info">
          <div class="v4-row__head">
            <span class="v4-row__name">${p.name}</span>
            <span class="v4-row__tag">${p.tag}</span>
          </div>
          <ul class="v4-feats">
            ${p.features.map(([k, t], i) => `<li class="v4-feat" style="--i:${i}">${iconHTML(k)}<span class="v4-feat__text">${t}</span></li>`).join("")}
          </ul>
        </div>
        <div class="v4-opts">
          ${p.options.map((o, i) => `
          <div class="v4-opt" role="radio" aria-checked="false" tabindex="-1" data-plan="${p.id}" data-opt="${i}"
               aria-label="${p.name}, ${o.period}, ${o.price}">
            <span class="v4-opt__period">${o.period}</span>
            <span class="v4-opt__price"><span class="v4-opt__now">${o.price}</span><s class="v4-opt__was" hidden></s></span>
            <span class="v4-opt__sub">${optSub(p, o)}</span>
            <span class="v4-opt__tick" aria-hidden="true"><img class="checked" src="${A}tick-checked.svg" alt="" /></span>
          </div>`).join("")}
        </div>
      </div>
      <div class="v4-note" aria-live="polite"><div class="v4-note__inner"><p class="v4-note__text"></p></div></div>
    </div>`;

  const list = $("planList");
  list.innerHTML = PLANS.map(planHTML).join("");

  /* ---------- Subscribed user: current plan, first item of the list ----------
     Tab with the plan name, its features in a row, and on the right the plan price
     plus the credit left on the remaining days (counted towards the upgrade). */
  const CURRENT = window.PLAN_DATA.CURRENT;
  if (CURRENT) {
    const cp = CURRENT.plan;
    const money2 = (v) => CUR.sym + v.toFixed(2);
    stage.classList.add("has-current");
    list.insertAdjacentHTML("afterbegin", `
      <section class="v4-current" data-id="${cp.id}" aria-label="Your current plan: ${cp.name}">
        <div class="v4-current__inner">
        <span class="v4-current__tab">Current plan: ${cp.name} · ${CURRENT.period}</span>
        <div class="v4-current__box">
          <ul class="v4-current__feats">
            ${cp.features.map(([k, t]) => `<li class="v4-current__feat">${iconHTML(k)}<span>${t}</span></li>`).join("")}
          </ul>
          <div class="v4-current__price">
            <p class="v4-current__plan">1 month <span aria-hidden="true">•</span> ${fmt(CURRENT.price(COUNTRY))}</p>
            <p class="v4-current__credit">Remaining ${CURRENT.daysLeft} days = ${money2(CURRENT.credit(COUNTRY))}</p>
          </div>
        </div>
        </div>
      </section>`);
  }
  const plans = [...list.querySelectorAll(".v4-plan")];
  const opts = [...list.querySelectorAll(".v4-opt")];
  const planOf = (el) => PLANS.find((p) => p.id === el.dataset.plan);
  const optOf = (el) => planOf(el).options[+el.dataset.opt];

  /* ---------- Coupons (same data + maths as app.js) ---------- */
  COUPONS.forEach((c) => {
    if (!c.max) return;
    c.cap = c.max[COUNTRY];
    const capText = c.cap % 1 === 0 ? CUR.sym + c.cap : fmt(c.cap);
    c.title = `Earn up to ${capText} Cashback`;
    c.label = `Up to ${capText} off`;
  });
  let coupon = null;
  const discounted = (value, c) => {
    let off = value * c.pct;
    if (c.cap) off = Math.min(off, c.cap);
    return fmt(Math.max(0, value - off));
  };
  const payFor = (o) => (coupon ? discounted(o.value, coupon) : o.price);
  const syncStrike = (o) => {
    const s = $("v4Strike");
    s.textContent = coupon ? o.price : "";
    s.hidden = !coupon || payFor(o) === o.price;
  };

  /* ---------- Selection ---------- */
  const payEl = $("v4Pay");
  let selected = null;

  function setPay(text) {
    if (payEl.textContent === text) return;
    if (!anim) { payEl.textContent = text; return; }
    gsap.killTweensOf(payEl);
    gsap.to(payEl, { yPercent: -60, opacity: 0, duration: 0.18, ease: "power2.in", onComplete: () => {
      payEl.textContent = text;
      gsap.fromTo(payEl, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: "power3.out" });
    } });
  }

  function select(opt, { animate = true, focus = false } = {}) {
    if (opt === selected) return;
    const prevPlan = selected && selected.closest(".v4-plan");
    selected = opt;
    const planEl = opt.closest(".v4-plan");
    const p = planOf(opt), o = optOf(opt);

    plans.forEach((el) => el.classList.toggle("is-selected", el === planEl));
    opts.forEach((el) => {
      const on = el === opt;
      el.classList.toggle("is-selected", on);
      el.setAttribute("aria-checked", String(on));
      el.tabIndex = on ? 0 : -1;
    });
    if (focus) opt.focus();

    planEl.querySelector(".v4-note__text").innerHTML = noteFor(p, o);
    setPay(payFor(o));
    syncStrike(o);
    $("v4Per").textContent = o.period === "Yearly" ? "/year" : "/month";
    $("v4Plan").textContent = `${p.name} · ${o.period}`;

    if (animate && anim) {
      gsap.fromTo(opt.querySelector(".v4-opt__tick"), { scale: 0.3, rotate: -45 }, { scale: 1, rotate: 0, duration: 0.55, ease: "back.out(2.6)" });
      if (planEl !== prevPlan) gsap.fromTo(planEl.querySelector(".v4-row"), { scale: 0.985 }, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.55)", clearProps: "transform" });
      // keep the opened row (and its strip) in view
      setTimeout(() => planEl.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
    }
  }

  /* Row: click anywhere picks that plan's default period; tiles pick themselves */
  plans.forEach((planEl) => {
    const row = planEl.querySelector(".v4-row");
    row.addEventListener("pointermove", (e) => {
      const r = row.getBoundingClientRect();
      row.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      row.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
    row.addEventListener("click", (e) => {
      const opt = e.target.closest(".v4-opt");
      if (opt) return select(opt);
      if (selected && selected.closest(".v4-plan") === planEl) return;
      const p = PLANS.find((x) => x.id === planEl.dataset.id);
      const i = Math.max(0, p.options.findIndex((o) => o.period === p.period));
      select(planEl.querySelectorAll(".v4-opt")[i]);
    });
  });

  // Keyboard: arrows move through every tile (radio-group pattern)
  opts.forEach((opt, idx) => opt.addEventListener("keydown", (e) => {
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = opts[(idx + 1) % opts.length];
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = opts[(idx - 1 + opts.length) % opts.length];
    if (next) { e.preventDefault(); select(next, { focus: true }); }
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); select(opt); }
  }));

  // Mouse wheel scrolls the list even when the pointer is over the header
  stage.addEventListener("wheel", (e) => {
    if (list.contains(e.target)) return;
    list.scrollBy({ top: e.deltaY });
  }, { passive: true });

  /* ---------- Continue → payment page for the country (gradient look) ---------- */
  const cta = $("v4Cta");
  if (anim) {
    cta.addEventListener("pointerdown", () => gsap.to(cta, { scale: 0.96, duration: 0.15, ease: "power2.out", overwrite: "auto" }));
    const up = () => gsap.to(cta, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
    cta.addEventListener("pointerup", up);
    cta.addEventListener("pointerleave", up);
  }
  cta.addEventListener("click", () => {
    if (!selected) return;
    const p = planOf(selected), o = optOf(selected);
    const params = new URLSearchParams({
      name: p.name, plan: p.id, period: o.period, price: o.price, pay: payFor(o),
      back: location.pathname.split("/").pop() + location.search,
    });
    if (coupon) {
      params.set("coupon", coupon.code);
      params.set("offer", `${Math.round(coupon.pct * 100)}% off on ${coupon.method}`);
    }
    // Same plan → payment morph as v1–v3 (checkout-morph.js)
    if (anim && window.CheckoutMorph) {
      const card = selected.closest(".v4-plan");
      window.CheckoutMorph.run({
        stage, card, frame: card.querySelector(".v4-row"),
        nameEl: card.querySelector(".v4-row__name"),
        nowEl: selected.querySelector(".v4-opt__now"),
        feat: ".v4-feat", featText: ".v4-feat__text", column: true,
        fall: ".v4-row__tag, .v4-opts",
        price: o.price, period: o.period, country: COUNTRY,
        chip: !!coupon && payFor(o) !== o.price,
        page: CHECKOUT[COUNTRY], params,
      });
      return;
    }
    setTimeout(() => { location.href = `${CHECKOUT[COUNTRY]}?${params}`; }, anim ? 220 : 0);
  });

  /* ---------- Poster strip: slow endless drift ---------- */
  const track = $("posterTrack");
  [...track.children].forEach((img) => track.appendChild(img.cloneNode(true)));
  if (!reduce) {
    const start = () => {
      const half = track.scrollWidth / 2;
      track.animate([{ transform: "translateX(0)" }, { transform: `translateX(-${half}px)` }],
        { duration: half * 45, iterations: Infinity });
    };
    if (document.readyState === "complete") start(); else window.addEventListener("load", start);
  }

  /* ---------- Apply Coupon popup (same markup/CSS as v1–v3) ---------- */
  {
    let confettiReady = null;
    const loadConfetti = () => confettiReady || (confettiReady = new Promise((res) => {
      if (window.confetti) return res(window.confetti);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js";
      s.onload = () => res(window.confetti);
      s.onerror = () => res(null);
      document.head.appendChild(s);
    }));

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
    const opener = $("v4Coupon");
    let lastFocus = null;

    function openModal() {
      loadConfetti();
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

    // Tiles show the discounted price with the original struck through; bar follows
    function renderPrices(animateIt) {
      opts.forEach((el) => {
        const o = optOf(el);
        const now = el.querySelector(".v4-opt__now");
        const was = el.querySelector(".v4-opt__was");
        now.textContent = payFor(o);
        was.textContent = coupon ? o.price : "";
        was.hidden = !coupon || payFor(o) === o.price;
        if (animateIt && anim) gsap.fromTo(now, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" });
      });
      const o = optOf(selected);
      setPay(payFor(o));
      syncStrike(o);
      $("v4CouponState").hidden = !coupon;
      if (coupon) $("v4CouponCode").textContent = `${coupon.code} applied: ${coupon.label}`;
      opener.textContent = coupon ? "Change Coupon" : "Apply Coupon";
      if (animateIt && anim && coupon) gsap.fromTo("#v4CouponState", { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" });
    }

    async function celebrate() {
      const confetti = await loadConfetti();
      if (!confetti || reduce) return;
      const colors = ["#ffffff", "#f6e3e7", "#9c8868", "#af79d3", "#8f43c4", "#21b356"];
      const base = { particleCount: 70, spread: 70, startVelocity: 48, ticks: 178, gravity: 1, scalar: 0.9, zIndex: 2000, colors };
      confetti({ ...base, angle: 60, origin: { x: 0, y: 0.75 } });
      confetti({ ...base, angle: 120, origin: { x: 1, y: 0.75 } });
      setTimeout(() => confetti({ ...base, particleCount: 90, spread: 110, startVelocity: 36, origin: { x: 0.5, y: 0.45 } }), 180);
    }
    function applyCoupon(c, btn) {
      coupon = c;
      if (btn && anim) gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" });
      celebrate();
      setTimeout(() => { closeModal(); renderPrices(true); }, anim ? 350 : 0);
    }

    opener.addEventListener("click", openModal);
    $("v4CouponRemove").addEventListener("click", () => { coupon = null; renderPrices(true); });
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
      const c = COUPONS.find((x) => x.code === field.value.trim().toUpperCase());
      if (c) return applyCoupon(c, fieldBtn);
      errorEl.textContent = "This coupon code isn't valid. Try BHIM10.";
      form.classList.add("is-error");
      if (anim) gsap.fromTo(form, { x: 0 }, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.4, ease: "power1.out" });
    });
    overlay.querySelectorAll(".coupon-btn").forEach((b) => {
      b.addEventListener("pointerdown", () => anim && !b.disabled && gsap.to(b, { scale: 0.92, duration: 0.12 }));
      const up = () => anim && gsap.to(b, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" });
      b.addEventListener("pointerup", up);
      b.addEventListener("pointerleave", up);
    });
  }

  /* ---------- Initial state + entrance ---------- */
  const first = PLANS[0];
  select(plans[0].querySelectorAll(".v4-opt")[Math.max(0, first.options.findIndex((o) => o.period === first.period))], { animate: false });

  if (anim) {
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".v4-posters", { opacity: 0, duration: 1.2 }, 0)
      .from("[data-anim='fade']", { opacity: 0, duration: 0.6 }, 0.1)
      .from("[data-anim='rise']", { opacity: 0, y: 14, duration: 0.7, stagger: 0.08 }, 0.15)
      .from([...list.querySelectorAll(".v4-current"), ...plans], { opacity: 0, y: 30, duration: 0.8, stagger: 0.08, clearProps: "transform,opacity" }, 0.3);
  }
})();
