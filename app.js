/* Plan selection page — interactions (GSAP) */
(() => {
  const A = "assets/";

  // Icon assets at their native Figma sizes. `lit` is the selected-state variant;
  // where Figma ships none, the base icon is brightened with a CSS filter instead.
  const ICONS = {
    devices: { base: "devices.svg", lit: "devices-white.svg", w: 18.539, h: 18.539 },
    adfree:  { base: "adfree-white.svg", lit: "adfree-white.svg", w: 18.539, h: 18.539 },
    ad:      { base: "ad.svg", w: 18.539, h: 18.539 },
    k4:      { base: "4k.svg", lit: "4k-white.svg", w: 18.9279, h: 14.0514 },
    dolby:   { base: "dolby.svg", lit: "dolby-white.svg", w: 20.3929, h: 20.3929 },
    login:   { base: "login.svg", lit: "login-white.svg", w: 18.539, h: 18.539 },
    hd:      { base: "hd-video.svg", w: 17.612, h: 13.5818 },
    volume:  { base: "volume-up.svg", w: 20.3929, h: 20.3929 },
    mobile:  { base: "mobile.svg", w: 18.539, h: 18.539 },
  };

  const PLANS = [
    {
      id: "super", name: "Super Premium", tag: "Ad free + Liv Premium",
      features: [["devices", "Watch on 2 Devices"], ["adfree", "No Ads (Except Live)"], ["k4", "Upto 4K (UHD)"], ["dolby", "Dolby Atmos"], ["login", "Login on 5 Devices"]],
      period: "Monthly", price: "$7.99", strike: "$8.99", pay: "₹499",
    },
    {
      id: "liv", name: "LIV Premium", tag: "Best for Sports lovers",
      features: [["devices", "Watch on 2 Devices"], ["ad", "With Ads"], ["k4", "Upto 4K (UHD)"], ["dolby", "Dolby Atmos"], ["login", "Login on 5 Devices"]],
      period: "Yearly", price: "₹1499", pay: "₹1499",
    },
    {
      id: "crunchy", name: "Crunchyroll Fan", tag: "For access to Anime content",
      features: [["devices", "Watch on 1 Devices"], ["ad", "With Ads"], ["hd", "720p"], ["volume", "Stereo"], ["login", "Login on 5 devices"]],
      period: "Monthly", price: "₹99", pay: "₹99",
    },
    {
      id: "mobile", name: "Mobile Only", tag: "Stream On-the-Go",
      features: [["mobile", "Watch on 1 Device"], ["ad", "With Ads"], ["hd", "720p"], ["volume", "Stereo 2.1"], ["login", "Login on 1 Device"]],
      period: "Monthly", price: "₹399", pay: "₹399",
    },
  ];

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

  const cardHTML = (p) => `
    <div class="plan" role="radio" aria-checked="false" tabindex="-1" data-id="${p.id}" aria-label="${p.name}, ${p.period} ${p.price}">
      <span class="plan__glow" aria-hidden="true"></span>
      <span class="plan__ring" aria-hidden="true"></span>
      <div class="plan__card">
        <span class="plan__bg" aria-hidden="true"></span>
        <span class="plan__spot" aria-hidden="true"></span>
        <div class="plan__body">
          <div class="plan__head">
            <span class="plan__name">${p.name}</span>
            <span class="plan__tag">${p.tag}</span>
          </div>
          <ul class="plan__features">
            ${p.features.map(([k, t], i) => `
              <li class="feature" style="--i:${i}">${iconHTML(k, i)}<span class="feature__text">${t}</span></li>`).join("")}
          </ul>
        </div>
        <div class="plan__foot">
          <div class="price">
            <div class="price__text">
              <span class="price__period">${p.period}</span>
              <span class="price__amount">${p.price}${p.strike ? `<span class="price__strike">${p.strike}</span>` : ""}</span>
            </div>
            <span class="price__tick">
              <img class="unchecked" src="${A}tick-unchecked.svg" width="16.6851" height="16.6851" alt="" />
              <img class="checked" src="${A}tick-checked.svg" width="16.6851" height="16.6851" alt="" />
            </span>
          </div>
        </div>
      </div>
    </div>`;

  const plansEl = document.getElementById("plans");
  plansEl.innerHTML = PLANS.map(cardHTML).join("");
  const cards = [...plansEl.querySelectorAll(".plan")];

  /* ---------- Selection ---------- */
  const payAmount = document.getElementById("payAmount");
  let selected = null;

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

  function select(card, { animate = true, focus = false } = {}) {
    if (card === selected) return;
    const prev = selected;
    selected = card;

    cards.forEach((c) => {
      const on = c === card;
      c.classList.toggle("is-selected", on);
      c.setAttribute("aria-checked", String(on));
      c.tabIndex = on ? 0 : -1;
    });
    if (focus) card.focus();

    const plan = PLANS.find((p) => p.id === card.dataset.id);
    setPay(plan.pay, animate);

    if (!hasGsap) {
      cards.forEach((c) => {
        c.querySelector(".checked").style.cssText = c === card ? "opacity:1;transform:none" : "";
        c.querySelector(".unchecked").style.opacity = c === card ? "0" : "";
      });
      return;
    }

    const d = animate && !reduce ? 1 : 0;

    // Reconcile the tick on EVERY card, killing any in-flight tween first —
    // otherwise a still-running pop-in from a fast earlier click can leave a
    // deselected card showing a tick.
    cards.forEach((c) => {
      const checked = c.querySelector(".checked");
      const unchecked = c.querySelector(".unchecked");
      gsap.killTweensOf([checked, unchecked]);

      if (c === card) {
        gsap.to(unchecked, { opacity: 0, duration: 0.2 * d });
        gsap.fromTo(checked,
          { opacity: 0, scale: 0.3, rotate: -45 },
          { opacity: 1, scale: 1, rotate: 0, duration: 0.6 * d, ease: "back.out(2.6)", delay: 0.05 * d });
      } else {
        gsap.to(checked, { opacity: 0, scale: 0.3, rotate: -30, duration: (c === prev ? 0.25 : 0) * d, ease: "power2.in" });
        gsap.to(unchecked, { opacity: 1, duration: 0.25 * d });
      }
    });

    // Selected card settles with a soft spring
    if (d) {
      gsap.fromTo(card.querySelector(".plan__card"),
        { scale: 0.975 },
        { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.55)", clearProps: "transform" });
      // Price box shimmer
      gsap.fromTo(card.querySelector(".price"),
        { boxShadow: "0 0 0 0 rgba(254,254,254,0.35)" },
        { boxShadow: "0 0 0 6px rgba(254,254,254,0)", duration: 0.7, ease: "power2.out", clearProps: "boxShadow" });
    }
  }

  /* ---------- Card interactions: press, hover light, keyboard ---------- */
  cards.forEach((card, idx) => {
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
    card.addEventListener("click", () => select(card));

    card.addEventListener("keydown", (e) => {
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = cards[(idx + 1) % cards.length];
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = cards[(idx - 1 + cards.length) % cards.length];
      if (next) { e.preventDefault(); select(next, { focus: true }); }
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); select(card); }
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
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearInterval(slideTimer);
    else { showSlide(slideIdx); startSlider(); }
  });
  showSlide(0);
  startSlider();

  /* ---------- Initial state + entrance ---------- */
  select(cards[0], { animate: false });

  if (hasGsap && !reduce) {
    plansEl.classList.add("is-entering");
    const tl = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: () => plansEl.classList.remove("is-entering") });
    tl.from(".artwork", { opacity: 0, duration: 1.2 }, 0)
      .from("[data-anim='fade'].topbar", { opacity: 0, y: -10, duration: 0.6 }, 0.1)
      .from("[data-anim='rise']", { opacity: 0, y: 18, duration: 0.8, stagger: 0.08 }, 0.15)
      .from(cards, { opacity: 0, y: 40, scale: 0.97, duration: 0.9, stagger: 0.08, clearProps: "transform,opacity" }, 0.3)
      .from(".bottombar", { opacity: 0, y: 16, duration: 0.7 }, 0.6);
  }
})();
