/* Shared plan data for every plans page (v1, V2, v3, v4): plans, features, icons, prices per country.
   Loaded before app.js / v4.js, which read it from window.PLAN_DATA. */
(() => {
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
      id: "super", name: "Super Premium", tag: "Ad free + Liv Premium", badge: "Recommended",
      features: [["devices", "Watch on 2 Devices"], ["adfree", "No Ads (Except Live)"], ["k4", "Upto 4K (UHD)"], ["dolby", "Dolby Atmos"], ["login", "Login on 5 Devices"]],
      period: "Monthly",
    },
    {
      id: "liv", name: "LIV Premium", tag: "Best for Sports lovers",
      features: [["devices", "Watch on 2 Devices"], ["ad", "With Ads"], ["k4", "Upto 4K (UHD)"], ["dolby", "Dolby Atmos"], ["login", "Login on 5 Devices"]],
      period: "Yearly",
    },
    {
      id: "crunchy", name: "Crunchyroll Fan", tag: "For access to Anime content",
      features: [["devices", "Watch on 1 Devices"], ["ad", "With Ads"], ["hd", "720p"], ["volume", "Stereo"], ["login", "Login on 5 devices"]],
      period: "Monthly",
    },
    {
      id: "mobile", name: "Mobile Only", tag: "Stream On-the-Go",
      features: [["mobile", "Watch on 1 Device"], ["ad", "With Ads"], ["hd", "720p"], ["volume", "Stereo 2.1"], ["login", "Login on 1 Device"]],
      period: "Monthly",
    },
  ];

  /* ---------- Country / currency ----------
     Picked on the main page (index.html) and passed as ?country=in|us|ca;
     also remembered in localStorage so a version opened directly keeps it. */
  const COUNTRIES = {
    IN: { name: "India",  sym: "₹",  dec: 0 },
    US: { name: "USA",    sym: "$",  dec: 2 },
    CA: { name: "Canada", sym: "C$", dec: 2 },
  };
  // Monthly / Yearly price per plan (Crunchyroll is monthly only)
  const PRICES = {
    IN: { super: { Monthly: 499,  Yearly: 1999 },  liv: { Monthly: 399,  Yearly: 1499 },
          crunchy: { Monthly: 99 },                mobile: { Monthly: 149,  Yearly: 699 } },
    US: { super: { Monthly: 7.99, Yearly: 79.99 }, liv: { Monthly: 5.99, Yearly: 49.99 },
          crunchy: { Monthly: 2.99 },              mobile: { Monthly: 2.49, Yearly: 19.99 } },
    CA: { super: { Monthly: 9.99, Yearly: 99.99 }, liv: { Monthly: 7.99, Yearly: 64.99 },
          crunchy: { Monthly: 3.99 },              mobile: { Monthly: 3.49, Yearly: 27.99 } },
  };

  // Coupons: pct = discount fraction; max = cap per country (listed ones show in the popup)
  const COUPONS = [
    { code: "PAYTM200", sub: "Pay with Paytm UPI | Valid till 24 April, 2026",
      logo: "coupon-paytm.svg", method: "Paytm UPI", pct: 0.2, max: { IN: 200, US: 3, CA: 4 }, listed: true },
    { code: "GPAY100", sub: "Pay with Paytm UPI | Valid till 22 April, 2026",
      logo: "coupon-gpay.png", method: "Google Pay", pct: 0.1, max: { IN: 100, US: 1.5, CA: 2 }, listed: true },
    { code: "BHIM10", method: "BHIM UPI", pct: 0.1, label: "10% Discount" }, // typed-in code
  ];

  /* ---------- Plan selection ----------
     Picked on the main page (index.html) and passed as ?plans=super,liv;
     also remembered in localStorage. Default: Super Premium + LIV Premium. */
  const ALL_PLANS = PLANS;
  const DEFAULT_PLANS = ["super", "liv"];
  const valid = (ids) => ids.filter((id) => ALL_PLANS.some((p) => p.id === id));
  let picked = null;
  const q = new URLSearchParams(location.search).get("plans");
  if (q !== null) picked = valid(q.split(","));
  if (!picked || !picked.length) {
    try { picked = valid((localStorage.getItem("plan-selection") || "").split(",")); } catch (e) {}
  }
  if (!picked || !picked.length) picked = DEFAULT_PLANS;
  try { localStorage.setItem("plan-selection", picked.join(",")); } catch (e) {}
  /* ---------- Subscribed user ----------
     ?current=<plan id> (or "none"), also remembered in localStorage. A subscribed
     user sees their current plan (v1 / V2: a card in the row; v3: in the account
     panel top right; v4: first row of the list) and only the other plans as upgrade options. Billing period: the plan's monthly price; expiry ~3 weeks out. */
  let currentId = new URLSearchParams(location.search).get("current");
  if (currentId === null) { try { currentId = localStorage.getItem("plan-current"); } catch (e) {} }
  const currentPlan = ALL_PLANS.find((p) => p.id === currentId) || null;
  try { localStorage.setItem("plan-current", currentPlan ? currentPlan.id : "none"); } catch (e) {}
  let CURRENT = null;
  if (currentPlan) {
    const DAYS_LEFT = 23;
    const exp = new Date();
    exp.setDate(exp.getDate() + DAYS_LEFT);
    CURRENT = {
      plan: currentPlan,
      period: "Monthly",
      daysLeft: DAYS_LEFT,
      // Unused value of the current month, credited towards an upgrade (price × days left / 30)
      credit: (country) => PRICES[country][currentPlan.id].Monthly * DAYS_LEFT / 30,
      expires: exp.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), // "27 Dec 2026"
      // Price in the page's country: PRICES[country][id].Monthly
      price: (country) => PRICES[country][currentPlan.id].Monthly,
      // v3: account panel top right (styles.css: .acct-card) — the logged-in line, then
      // plan name + "Current Plan" chip + monthly price, then the features in short form.
      accountHTML: (priceText, accountLine) => `
        <section class="acct-card" data-id="${currentPlan.id}" aria-label="Your account and current plan" data-anim="rise">
          <p class="acct-card__id">${accountLine}</p>
          <p class="acct-card__plan">
            <span class="acct-card__name">${currentPlan.name}</span>
            <span class="acct-card__chip">Current Plan</span>
            <span class="acct-card__price">${priceText}<small>Monthly</small></span>
          </p>
          <p class="acct-card__feats">${currentPlan.features.map(([, t]) => `<span>${t.replace(/\s+devices?$/i, "")}</span>`).join("")}</p>
        </section>`,
    };
  }

  let SHOWN = ALL_PLANS.filter((p) => picked.includes(p.id));
  // You can't upgrade to the plan you already have. If that was the only plan picked,
  // offer every other plan instead of an empty page.
  if (CURRENT) {
    const others = (list) => list.filter((p) => p.id !== CURRENT.plan.id);
    SHOWN = others(SHOWN).length ? others(SHOWN) : others(ALL_PLANS);
  }

  window.PLAN_DATA = { ICONS, PLANS: SHOWN, ALL_PLANS, COUNTRIES, PRICES, COUPONS, CURRENT };
})();
