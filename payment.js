/* Payment page — India. Opened from v1's Pay button with the chosen plan in the URL:
   payment-india.html?name=LIV%20Premium&period=Yearly&price=₹1499&pay=₹1299&coupon=PAYTM200&back=v1.html */
(() => {
  const hasGsap = typeof window.gsap !== "undefined";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const anim = hasGsap && !reduce;
  const $ = (id) => document.getElementById(id);

  /* ---------- Fit the 1366×768 canvas (same rule as the plan pages) ---------- */
  const stage = $("stage");
  const fit = () => {
    const s = Math.min(window.innerWidth / 1366, window.innerHeight / 768);
    stage.style.setProperty("--scale", s);
    stage.style.width = `${Math.max(1366, window.innerWidth / s)}px`;
  };
  fit();
  window.addEventListener("resize", fit);

  /* ---------- Order summary from the URL ---------- */
  const q = new URLSearchParams(location.search);
  // Look of the flow, set by the plan page that opened it (space-separated tokens):
  //   "square" → no rounded corners · "image" → photo background (v3)
  //   "image left" → photo in a 459px column on the left + card section open but gated (v2, Figma 9312:400948)
  //   none     → plain gradient background (v1, Figma 9319:22285)
  const styles = (q.get("style") || "").split(/[\s,]+/);
  if (styles.includes("square")) document.body.classList.add("is-square");
  if (styles.includes("image")) document.body.classList.add("has-image");
  if (styles.includes("image") && styles.includes("left")) document.body.classList.add("has-left-image");
  const name = q.get("name") || "LIV Premium";
  const yearly = (q.get("period") || "Yearly").toLowerCase() === "yearly";
  const price = q.get("price") || "₹1499";
  const pay = q.get("pay") || price;
  const coupon = q.get("coupon");
  const unit = yearly ? "year" : "month";

  $("sumName").textContent = name;
  $("sumPrice").textContent = price;
  $("sumPer").textContent = yearly ? "/Year" : "/Month";
  $("sumPay").textContent = pay;
  $("sumPayPer").textContent = `/${unit}`;

  const until = new Date();
  if (yearly) until.setFullYear(until.getFullYear() + 1);
  else until.setMonth(until.getMonth() + 1);
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  $("sumValid").textContent = `Valid until ${until.getDate()} ${months[until.getMonth()]}, ${until.getFullYear()}`;

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Applied offer chip: "<offer>" + "Saved <price − pay>", with Remove
  const sym = (price.match(/^\D*/) || [""])[0];
  const num = (s) => parseFloat(String(s).replace(/[^\d.]/g, "")) || 0;
  const dec = price.includes(".") ? 2 : 0;
  const renderCharge = (withOffer) => {
    $("sumCharge").innerHTML = withOffer
      ? `You will be charged <b>${esc(pay)}</b> this ${unit}, and <b>${esc(price)}</b> thereafter. Cancel anytime you want.`
      : `You will be charged <b>${esc(price)}</b> every ${unit}. Cancel anytime you want.`;
  };
  const hasOffer = !!coupon && num(pay) < num(price);
  if (hasOffer) {
    $("sumWas").hidden = false;
    $("sumWas").textContent = price;
    $("offerChip").hidden = false;
    $("offerTitle").textContent = q.get("offer") || `${coupon} applied`;
    $("offerSaved").textContent = sym + (num(price) - num(pay)).toFixed(dec);
  }
  renderCharge(hasOffer);

  $("offerRemove").addEventListener("click", () => {
    const chip = $("offerChip");
    const finish = () => {
      chip.hidden = true;
      $("sumWas").hidden = true;
      $("sumPay").textContent = price;
      if ($("cardPayAmt")) $("cardPayAmt").textContent = price;
      renderCharge(false);
      // Drop the coupon from this page's URL so a refresh doesn't bring it back
      q.delete("coupon"); q.delete("offer"); q.set("pay", price);
      history.replaceState(null, "", `${location.pathname}?${q}`);
      if (anim) gsap.fromTo("#sumPay", { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" });
    };
    if (!anim) return finish();
    gsap.to(chip, { opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, marginTop: -16, duration: 0.35, ease: "power2.in", onComplete: () => {
      gsap.set(chip, { clearProps: "all" });
      finish();
    } });
    gsap.to("#sumWas", { opacity: 0, duration: 0.2 });
  });

  /* ---------- Benefits (under the To Pay / coupon block) ----------
     Open on arrival so the user sees what they're buying, folds away after 3s;
     the header toggles it any time after that. */
  // ?t= how the page was opened from the plan morph:
  //   embed  → preloaded in an iframe on the plans page; waits for "pay-start", then animates in
  //   morph  → fallback: opened directly, animates in straight away
  //   static → the real page replacing that iframe: paints already in the final state
  const mode = q.get("t");
  const morph = anim && (mode === "morph" || mode === "embed");
  let benefitsReveal = () => {};
  const PD = window.PLAN_DATA;
  const planData = PD && ((PD.ALL_PLANS || PD.PLANS).find((p) => p.id === q.get("plan")) || (PD.ALL_PLANS || PD.PLANS).find((p) => p.name === name));
  const payGroup = document.querySelector(".summary__paygroup");
  if (planData && payGroup) {
    const icon = (k) => {
      const ic = PD.ICONS[k];
      return `<img class="benefits__icon${ic.lit ? "" : " benefits__icon--dim"}" src="assets/${ic.lit || ic.base}" width="${ic.w}" height="${ic.h}" alt="" />`;
    };
    payGroup.insertAdjacentHTML("afterend", `
      <div class="benefits is-open" id="benefits">
        <button type="button" class="benefits__head" aria-expanded="true" aria-controls="benefitsBody">
          <span class="benefits__title">Benefits</span>
          <span class="benefits__count">${planData.features.length} included</span>
          <img class="benefits__chev" src="assets/pay/chevron-down.svg" width="16" height="16" alt="" />
        </button>
        <div class="benefits__body" id="benefitsBody">
          <ul class="benefits__list">
            ${planData.features.map(([k, t]) => `<li class="benefits__item"><span class="benefits__ic">${icon(k)}</span>${esc(t)}</li>`).join("")}
          </ul>
        </div>
      </div>`);
    const box = $("benefits");
    const head = box.querySelector(".benefits__head");
    const body = $("benefitsBody");
    const items = body.querySelectorAll(".benefits__item");
    let timer = null;
    const setOpen = (open) => {
      box.classList.toggle("is-open", open);
      head.setAttribute("aria-expanded", String(open));
      if (!anim) { body.style.height = open ? "auto" : "0"; return; }
      gsap.to(body, { height: open ? "auto" : 0, duration: open ? 0.55 : 0.5, ease: "power3.inOut", overwrite: true });
      if (open) gsap.fromTo(items, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", stagger: 0.04, delay: 0.12, overwrite: true });
      else gsap.to(items, { opacity: 0, duration: 0.2, ease: "power1.in", overwrite: true });
    };
    head.addEventListener("click", () => {
      clearTimeout(timer);                       // the user is in charge from here on
      setOpen(!box.classList.contains("is-open"));
    });
    // Starts counting once the benefits are actually on screen (after the entrance)
    benefitsReveal = (delayMs) => { timer = setTimeout(() => setOpen(false), delayMs + 3000); };
  }

  /* ---------- Back ---------- */
  $("payBack").addEventListener("click", () => {
    if (document.referrer && history.length > 1) history.back();
    else location.href = q.get("back") || "v1.html";
  });

  /* ---------- Press feedback for white buttons ---------- */
  const press = (el) => {
    el.addEventListener("pointerdown", () => anim && gsap.to(el, { scale: 0.94, duration: 0.12, ease: "power2.out", overwrite: "auto" }));
    const up = () => anim && gsap.to(el, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
    el.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", up);
  };
  document.querySelectorAll(".btn-white").forEach(press);

  /* ================= India page (UPI QR, wallets) ================= */
  if ($("genQr")) {
    /* ---------- Accordions (Card, Netbanking) ---------- */
    document.querySelectorAll(".acc-wrap").forEach((wrap) => {
      const btn = wrap.querySelector(".acc");
      const body = wrap.querySelector(".acc-body");
      btn.addEventListener("click", () => {
        const open = !wrap.classList.contains("is-open");
        wrap.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", String(open));
        if (anim) gsap.to(body, { height: open ? "auto" : 0, duration: 0.45, ease: "power3.inOut" });
        else body.style.height = open ? "auto" : "0";
      });
    });

    /* ---------- Wallets: collapse + sliding selection pill ---------- */
    const wallets = $("wallets");
    const wHead = wallets.querySelector(".wallets__head");
    const wBody = wallets.querySelector(".wallets__body");
    wHead.addEventListener("click", () => {
      const open = !wallets.classList.contains("is-open");
      wallets.classList.toggle("is-open", open);
      wHead.setAttribute("aria-expanded", String(open));
      if (anim) gsap.to(wBody, { height: open ? "auto" : 0, duration: 0.45, ease: "power3.inOut" });
      else wBody.style.height = open ? "auto" : "0";
    });

    const pill = wallets.querySelector(".wallets__pill");
    const items = [...wallets.querySelectorAll(".wallet:not(.wallet--more)")];
    const placePill = (el, animate) => {
      const props = { left: el.offsetLeft, width: el.offsetWidth };
      if (animate && anim) gsap.to(pill, { ...props, duration: 0.5, ease: "power3.out" });
      else Object.assign(pill.style, { left: props.left + "px", width: props.width + "px" });
    };
    const selectWallet = (el, animate = true) => {
      items.forEach((i) => {
        const on = i === el;
        i.classList.toggle("is-selected", on);
        i.setAttribute("aria-checked", String(on));
      });
      placePill(el, animate);
      if (animate && anim) gsap.fromTo(el.querySelector(".wlogo"), { scale: 0.85 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)" });
    };
    items.forEach((i) => i.addEventListener("click", () => selectWallet(i)));
    selectWallet(items[0], false);
    const more = wallets.querySelector(".wallet--more");
    more.addEventListener("click", () => anim && gsap.fromTo(more.querySelector(".wlogo__more"),
      { x: 0 }, { keyframes: { x: [4, 0, 3, 0] }, duration: 0.5, ease: "power1.out" }));

    /* ---------- QR modal with live countdown ---------- */
    const overlay = $("qrOverlay");
    const modal = overlay.querySelector(".qr-modal");
    const qrBox = $("qrBox");
    const qrImg = qrBox.querySelector("img");
    const timeEl = $("qrTime");
    const timerEl = $("qrTimer");
    const QR_SECONDS = 5 * 60;
    let left = QR_SECONDS;
    let tick = null;
    let lastFocus = null;

    const renderTime = () => {
      const m = Math.floor(left / 60), s = String(left % 60).padStart(2, "0");
      timeEl.textContent = `${m}:${s} min`;
      timerEl.classList.toggle("is-low", left <= 60);
    };
    const revealQr = () => {
      if (!anim) return;
      gsap.fromTo(qrImg, { clipPath: "inset(0 0 100% 0)", scale: 0.96 },
        { clipPath: "inset(0 0 0% 0)", scale: 1, duration: 0.9, ease: "power3.out", delay: 0.15 });
    };
    const startTimer = () => {
      clearInterval(tick);
      left = QR_SECONDS;
      qrBox.classList.remove("is-expired");
      $("qrExpired").hidden = true;
      timerEl.hidden = false;
      renderTime();
      tick = setInterval(() => {
        left -= 1;
        renderTime();
        if (left <= 0) {
          clearInterval(tick);
          qrBox.classList.add("is-expired");
          $("qrExpired").hidden = false;
          timerEl.hidden = true;
          if (anim) gsap.fromTo("#qrExpired", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" });
        }
      }, 1000);
    };

    function openQr() {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      startTimer();
      if (anim) {
        gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" });
        gsap.fromTo(modal, { opacity: 0, y: 24, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.4)" });
        gsap.fromTo(modal.querySelectorAll(".qr-modal__title, .qr-steps li, .upi-apps--modal, .qr-timer"),
          { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", stagger: 0.06, delay: 0.15 });
      }
      revealQr();
      setTimeout(() => $("qrClose").focus(), 50);
    }
    function closeQr() {
      clearInterval(tick);
      const done = () => { overlay.hidden = true; if (lastFocus) lastFocus.focus(); };
      if (!anim) return done();
      gsap.to(modal, { opacity: 0, y: 12, scale: 0.97, duration: 0.25, ease: "power2.in" });
      gsap.to(overlay, { opacity: 0, duration: 0.3, delay: 0.05, ease: "power2.in", onComplete: done });
    }

    $("genQr").addEventListener("click", openQr);
    $("qrClose").addEventListener("click", closeQr);
    $("qrRegen").addEventListener("click", () => { startTimer(); revealQr(); });
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeQr(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closeQr(); });

  }

  /* ================= USA / Canada pages (address or province → card / PayPal) ================= */
  if (document.body.classList.contains("pay-usa")) {
    const form = $("addressForm");
    const zip = $("zip");
    const street = $("street");
    const zipInfo = $("zipInfo");
    const addrErr = $("addressError");
    const hint = $("gateHint");
    const accs = [$("accCardUsa"), $("accPaypal")];
    /* Address is kept for this visit only: every load starts with an empty Zip / Street form */
    let saved = null;
    try { localStorage.removeItem("plan-address"); } catch (e) {}   // clear what older builds stored

    $("cardPayAmt").textContent = pay;

    /* Locked methods point the user back at the required step (USA: address, Canada: province) */
    let nudgeGate = () => {};

    /* -- accordions: one open at a time, locked until the address / province is set -- */
    const setLocked = (on) => accs.forEach((a) => a.classList.toggle("is-locked", on));
    const openAcc = (target) => {
      accs.forEach((a) => {
        const open = a === target && !a.classList.contains("is-open");
        const was = a.classList.contains("is-open");
        if (open === was) return;
        a.classList.toggle("is-open", open);
        a.querySelector(".usa-acc__head").setAttribute("aria-expanded", String(open));
        const body = a.querySelector(".usa-acc__body");
        if (anim) gsap.to(body, { height: open ? "auto" : 0, duration: 0.5, ease: "power3.inOut" });
        else body.style.height = open ? "auto" : "0";
        if (open && anim) gsap.fromTo(body.firstElementChild.children, { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", stagger: 0.06, delay: 0.12, clearProps: "transform,opacity" });
      });
    };
    accs.forEach((a) => a.querySelector(".usa-acc__head").addEventListener("click", () => {
      if (a.classList.contains("is-locked")) {
        nudgeGate();
        return;
      }
      hint.textContent = "";
      openAcc(a);
    }));

    const markField = (input, bad) => input.closest(".field").classList.toggle("is-invalid", bad);

    /* -- address step (USA) -- */
    if (form) {
    nudgeGate = () => {
      hint.textContent = "Add your Zip Code and street address first.";
      if (anim) gsap.fromTo(form, { x: 0 }, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.4 });
      zip.focus();
    };
    const showForm = (on, animate = true) => {
      const from = on ? zipInfo : form;
      const to = on ? form : zipInfo;
      if (!animate || !anim) { from.hidden = true; to.hidden = false; return; }
      gsap.to(from, { opacity: 0, y: -6, duration: 0.2, ease: "power2.in", onComplete: () => {
        from.hidden = true; gsap.set(from, { clearProps: "all" });
        to.hidden = false;
        gsap.fromTo(to, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", clearProps: "all" });
      } });
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const z = zip.value.trim(), s = street.value.trim();
      const zipBad = !/^\d{5}$/.test(z), streetBad = s.length < 3;
      markField(zip, zipBad); markField(street, streetBad);
      if (zipBad || streetBad) {
        addrErr.textContent = zipBad ? "Enter a 5-digit Zip Code." : "Enter your street address.";
        if (anim) gsap.fromTo(form, { x: 0 }, { keyframes: { x: [-6, 6, -4, 4, 0] }, duration: 0.35 });
        (zipBad ? zip : street).focus();
        return;
      }
      addrErr.textContent = "";
      hint.textContent = "";
      saved = { zip: z, street: s };
      $("zipShown").textContent = z;
      showForm(false);
      setLocked(false);
      setTimeout(() => { if (!accs.some((a) => a.classList.contains("is-open"))) openAcc(accs[0]); }, anim ? 300 : 0);
    });
    $("addressCancel").addEventListener("click", () => {
      addrErr.textContent = "";
      markField(zip, false); markField(street, false);
      if (saved) { zip.value = saved.zip; street.value = saved.street; showForm(false); }
      else { zip.value = ""; street.value = ""; zip.focus(); }
    });
    $("zipEdit").addEventListener("click", () => { showForm(true); setTimeout(() => street.focus(), anim ? 260 : 0); });
    zip.addEventListener("input", () => { zip.value = zip.value.replace(/\D/g, "").slice(0, 5); markField(zip, false); });
    street.addEventListener("input", () => markField(street, false));

    if (saved) {
      zip.value = saved.zip; street.value = saved.street;
      $("zipShown").textContent = saved.zip;
      showForm(false, false);
      setLocked(false);
      openAcc(accs[0]);
    } else {
      setLocked(true);
    }
    }

    /* -- Custom dropdown on top of a native <select> (the select stays the source of truth:
          we set its value and fire "change", so the rest of the page logic is unchanged) -- */
    const enhanceSelect = (select) => {
      const field = select.closest(".field");
      const realOpts = [...select.options].filter((o) => o.value !== "" || o.textContent.trim());
      select.hidden = true;
      select.tabIndex = -1;
      field.classList.add("is-custom");

      const listId = `${select.id}-list`;
      field.insertAdjacentHTML("beforeend", `
        <button type="button" class="field__trigger" role="combobox" aria-haspopup="listbox" aria-expanded="false"
                aria-controls="${listId}" aria-label="${field.querySelector(".field__label").textContent}">
          <span class="field__value"></span>
        </button>`);
      const trigger = field.querySelector(".field__trigger");
      const valueEl = trigger.querySelector(".field__value");

      const wrap = field.parentElement;              // .province
      wrap.classList.add("dd-host");
      wrap.insertAdjacentHTML("beforeend", `
        <div class="dd" id="${listId}" role="listbox" tabindex="-1" hidden>
          <div class="dd__scroll">
            ${realOpts.map((o, i) => `
              <div class="dd__opt" role="option" id="${listId}-${i}" data-value="${o.value || o.textContent}" aria-selected="false">
                <span>${o.textContent}</span>
                <svg class="dd__tick" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#fff"/><path d="M6 10.2l2.6 2.6L14 7.4" fill="none" stroke="#151515" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>`).join("")}
          </div>
        </div>`);
      const dd = $(listId);
      const scroller = dd.querySelector(".dd__scroll");
      const items = [...dd.querySelectorAll(".dd__opt")];
      let active = -1;
      let typed = "", typedAt = 0;

      const syncScrollFades = () => {
        dd.classList.toggle("can-up", scroller.scrollTop > 2);
        dd.classList.toggle("can-down", scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2);
      };
      scroller.addEventListener("scroll", syncScrollFades);

      const setActive = (i, scroll = true) => {
        active = Math.max(0, Math.min(items.length - 1, i));
        items.forEach((it, n) => it.classList.toggle("is-active", n === active));
        trigger.setAttribute("aria-activedescendant", items[active].id);
        if (scroll) items[active].scrollIntoView({ block: "nearest" });
      };
      const render = () => {
        valueEl.textContent = select.value || "";
        items.forEach((it) => it.setAttribute("aria-selected", String(it.dataset.value === select.value)));
      };

      const isOpen = () => !dd.hidden;
      const open = () => {
        if (isOpen()) return;
        dd.hidden = false;
        // Open upward when there isn't room below (stage is scaled, so compare screen px)
        const fr = field.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        const need = dd.getBoundingClientRect().height + 12;
        dd.classList.toggle("is-up", sr.bottom - fr.bottom < need && fr.top - sr.top > sr.bottom - fr.bottom);
        field.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        const sel = items.findIndex((it) => it.dataset.value === select.value);
        setActive(sel >= 0 ? sel : 0);
        syncScrollFades();
        if (anim) {
          const up = dd.classList.contains("is-up");
          gsap.fromTo(dd, { opacity: 0, y: up ? 8 : -8, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: "power3.out" });
          gsap.fromTo(items.slice(0, 8), { opacity: 0, y: up ? 4 : -4 }, { opacity: 1, y: 0, duration: 0.28, ease: "power2.out", stagger: 0.018, delay: 0.04, clearProps: "all" });
        }
        trigger.focus();
      };
      const close = (focus = true) => {
        if (!isOpen()) return;
        field.classList.remove("is-open");
        trigger.setAttribute("aria-expanded", "false");
        const done = () => { dd.hidden = true; };
        if (anim) gsap.to(dd, { opacity: 0, y: dd.classList.contains("is-up") ? 6 : -6, scale: 0.98, duration: 0.18, ease: "power2.in", onComplete: done });
        else done();
        if (focus) trigger.focus();
      };
      const choose = (i) => {
        const v = items[i].dataset.value;
        const changed = v !== select.value;
        select.value = v;
        render();
        close();
        if (anim) gsap.fromTo(valueEl, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" });
        if (changed) select.dispatchEvent(new Event("change", { bubbles: true }));
      };

      trigger.addEventListener("click", () => (isOpen() ? close() : open()));
      items.forEach((it, i) => {
        it.addEventListener("click", () => choose(i));
        it.addEventListener("mousemove", () => { if (active !== i) setActive(i, false); });
      });
      trigger.addEventListener("keydown", (e) => {
        const k = e.key;
        if (!isOpen()) {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(k)) { e.preventDefault(); open(); }
          return;
        }
        if (k === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
        else if (k === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
        else if (k === "Home") { e.preventDefault(); setActive(0); }
        else if (k === "End") { e.preventDefault(); setActive(items.length - 1); }
        else if (k === "Enter" || k === " ") { e.preventDefault(); choose(active); }
        else if (k === "Escape") { e.preventDefault(); close(); }
        else if (k === "Tab") close(false);
        else if (k.length === 1 && /\S/.test(k)) {                // type-ahead
          const now = Date.now();
          typed = (now - typedAt > 700 ? "" : typed) + k.toLowerCase();
          typedAt = now;
          const hit = items.findIndex((it) => it.dataset.value.toLowerCase().startsWith(typed));
          if (hit >= 0) setActive(hit);
        }
      });
      document.addEventListener("pointerdown", (e) => { if (isOpen() && !wrap.contains(e.target)) close(false); });
      select.addEventListener("change", render);
      select._openList = open;
      render();
    };

    /* -- province step (Canada): nothing unlocks until a province is picked -- */
    const province = $("province");
    if (province) {
      const pField = $("provinceField");
      enhanceSelect(province);
      nudgeGate = () => {
        hint.textContent = "Select your province to continue.";
        markField(province, true);
        if (anim) gsap.fromTo(pField, { x: 0 }, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.4 });
        if (province._openList) province._openList(); else province.focus();
      };
      province.addEventListener("change", () => {
        const first = !pField.classList.contains("has-value");
        pField.classList.toggle("has-value", !!province.value);
        markField(province, false);
        hint.textContent = "";
        if (!province.value) return setLocked(true);
        setLocked(false);
        if (first && anim) gsap.fromTo(province, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out", clearProps: "all" });
        if (!accs.some((a) => a.classList.contains("is-open"))) setTimeout(() => openAcc(accs[0]), anim ? 150 : 0);
      });
      province.value = "";
      province.dispatchEvent(new Event("change"));     // sync the custom trigger
      setLocked(true);
    }

    /* -- v2 ("image left"): card section starts expanded even while locked; any click or
          Tab into it sends the user back to the required step (address / province) first -- */
    if (document.body.classList.contains("has-left-image")) {
      const card = $("accCardUsa");
      const cardBody = card.querySelector(".usa-acc__body");
      if (!card.classList.contains("is-open")) {
        card.classList.add("is-open");
        card.querySelector(".usa-acc__head").setAttribute("aria-expanded", "true");
        cardBody.style.height = "auto";
      }
      const guard = (e) => {
        if (!card.classList.contains("is-locked")) return;
        e.preventDefault();
        e.stopPropagation();
        if (cardBody.contains(document.activeElement)) document.activeElement.blur();
        nudgeGate();
      };
      cardBody.addEventListener("pointerdown", guard, true);  // mouse / touch: field never gets focus
      cardBody.addEventListener("focusin", guard, true);      // keyboard Tab into the form
      cardBody.addEventListener("click", guard, true);        // e.g. Pay button activated by keyboard
    }

    /* -- card form: formatting, brand detection, validation -- */
    const num = $("cardNumber"), exp = $("cardExp"), cvv = $("cardCvv"), nameIn = $("cardName");
    const brandEl = $("cardBrand");
    const brandsRow = document.querySelector(".brands");
    const brandOf = (d) => (/^4/.test(d) ? "visa" : /^(5[1-5]|2[2-7])/.test(d) ? "mc" : /^3[47]/.test(d) ? "amex" : /^(60|65|81|82|508)/.test(d) ? "rupay" : "");
    num.addEventListener("input", () => {
      const d = num.value.replace(/\D/g, "").slice(0, 16);
      const b = brandOf(d);
      num.value = b === "amex" ? d.replace(/^(\d{0,4})(\d{0,6})(\d{0,5}).*/, (m, a, b2, c) => [a, b2, c].filter(Boolean).join(" ")) : d.replace(/(\d{4})(?=\d)/g, "$1 ");
      brandEl.dataset.brand = b === "rupay" ? "" : b;
      brandsRow.classList.toggle("has-brand", !!b);
      brandsRow.querySelectorAll(".brand").forEach((el) => el.classList.toggle("is-match", !!b && el.classList.contains(`brand--${b}`)));
      markField(num, false);
    });
    exp.addEventListener("input", (e) => {
      let d = exp.value.replace(/\D/g, "").slice(0, 4);
      if (d.length === 1 && +d > 1) d = "0" + d;
      exp.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
      markField(exp, false);
    });
    cvv.addEventListener("input", () => { cvv.value = cvv.value.replace(/\D/g, "").slice(0, 4); markField(cvv, false); });
    nameIn.addEventListener("input", () => markField(nameIn, false));

    const payBtn = $("cardPay");
    const cardErr = $("cardError");
    press(payBtn);
    $("cardForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (payBtn.classList.contains("is-loading") || payBtn.classList.contains("is-done")) return;
      const d = num.value.replace(/\D/g, "");
      const [mm, yy] = exp.value.split("/").map(Number);
      const now = new Date(), curY = now.getFullYear() % 100, curM = now.getMonth() + 1;
      const checks = [
        [num, d.length < 15, "Enter a valid card number."],
        [exp, !(mm >= 1 && mm <= 12 && yy >= 0) || yy < curY || (yy === curY && mm < curM), "Enter a valid expiry date."],
        [cvv, !/^\d{3,4}$/.test(cvv.value), "Enter the 3 or 4 digit CVV."],
        [nameIn, nameIn.value.trim().length < 2, "Enter the name on the card."],
      ];
      const bad = checks.filter(([el, isBad]) => { markField(el, isBad); return isBad; });
      if (bad.length) {
        cardErr.textContent = bad[0][2];
        bad[0][0].focus();
        if (anim) gsap.fromTo(".card-grid", { x: 0 }, { keyframes: { x: [-6, 6, -4, 4, 0] }, duration: 0.35 });
        return;
      }
      cardErr.textContent = "";
      payBtn.classList.add("is-loading");
      setTimeout(() => {
        payBtn.classList.remove("is-loading");
        payBtn.classList.add("is-done");
        payBtn.querySelector(".card-pay__label").textContent = "Payment successful ✓";
        if (anim) gsap.fromTo(payBtn, { scale: 0.92 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)" });
      }, 1400);
    });

    /* -- PayPal options -- */
    const opts = [...document.querySelectorAll(".paypal-opt")];
    opts.forEach((o) => o.addEventListener("click", () => {
      opts.forEach((x) => { x.classList.toggle("is-selected", x === o); x.setAttribute("aria-checked", String(x === o)); });
      if (anim) gsap.fromTo(o.querySelector(".paypal-opt__icon"), { scale: 0.85 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)" });
    }));
    [...document.querySelectorAll(".btn-grad:not(#cardPay), .btn-ghost")].forEach(press);
  }

  /* ---------- Entrance ---------- */
  // Lift the first-paint hiding (set in <head>) in the same task as the tweens below,
  // so no frame shows the elements at full opacity in between.
  const ENTRANCE_MS = 1450;   // longest morph-entrance tween (backdrop, 1.4s) + a frame
  const BENEFITS_MS = 3600;  // benefits fold this long after the morph entrance starts
  const cleanUrl = (...keys) => {
    keys.forEach((k) => q.delete(k));
    history.replaceState(null, "", `${location.pathname}?${q}`);
  };
  function morphIn() {
    document.documentElement.classList.remove("morph-in");
    // Arrived from the plan morph: plan name + price are already where the plans page left
    // them, so they stay put. The rest of the summary unfolds beneath them, the payment
    // methods slide in from the right, and the backdrop fades up.
    const fy = parseFloat(q.get("fy"));
    const summary = document.querySelector(".summary");
    const rest = [...summary.querySelectorAll(".summary__top > :not(.summary__plan):not(.benefits), .summary__top ~ *:not([hidden])")];
    // Benefit rows + title arrived from the plan card already in place: keep them visible,
    // and if the plans page's landing estimate was off by a few px, glide them the rest of the way.
    // Each row is matched to where its ghost actually stopped (fy + i × 34; title at fy − 40),
    // so a spacing difference can't make the lower rows jump.
    const bItems = [...summary.querySelectorAll(".benefits__item")];
    const bTitle = summary.querySelector(".benefits__title");
    if (bItems.length && !Number.isNaN(fy)) {
      const sr = stage.getBoundingClientRect();
      const s = sr.width / stage.offsetWidth;
      const topOf = (el) => (el.getBoundingClientRect().top - sr.top) / s;
      [[bTitle, fy - 40], ...bItems.map((el, i) => [el, fy + i * 34])].forEach(([el, landed]) => {
        const dy = landed - topOf(el);
        if (Math.abs(dy) > 0.5) gsap.from(el, { y: dy, duration: 0.55, ease: "power3.out", clearProps: "transform" });
      });
    }
    gsap.from(".benefits__chev", { opacity: 0, duration: 0.5, delay: 0.3, clearProps: "opacity" });
    const divider = summary.querySelector(".summary__divider");
    gsap.from(".pay-bg, .pay-bg-grad, .pay-bg-shade", { opacity: 0, scale: 1.04, duration: 1.4, ease: "power2.out" });
    gsap.from(".pay-glow", { opacity: 0, duration: 1.2, ease: "power1.out" });
    gsap.from(".pay-topbar, .safety", { opacity: 0, y: -8, duration: 0.6, ease: "power3.out", delay: 0.25, clearProps: "transform,opacity" });
    if (divider) gsap.from(divider, { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: "expo.out", delay: 0.05, clearProps: "transform" });
    gsap.from(rest.filter((el) => el !== divider), { opacity: 0, y: 14, duration: 0.6, ease: "power3.out", stagger: 0.07, delay: 0.12, clearProps: "transform,opacity" });
    // .methods clips overflow, so slide the whole column (not the panels inside it) and fade the panels
    gsap.from(".methods", { x: 220, duration: 1, ease: "expo.out", clearProps: "transform" });
    gsap.from(".methods > *", { opacity: 0, duration: 0.6, ease: "power2.out", stagger: 0.07, clearProps: "opacity" });
    if (hasOffer) gsap.from("#offerChip", { opacity: 0, scale: 0.94, y: 6, duration: 0.6, ease: "back.out(1.6)", delay: 0.4, clearProps: "all" });
    benefitsReveal(BENEFITS_MS - 3000);
  }

  if (morph && mode === "embed" && window.parent !== window) {
    // Stay in the first-paint state (name / price / benefits only) until the plans page says go
    window.addEventListener("message", (e) => {
      if (e.source !== window.parent || !e.data || e.data.type !== "pay-start") return;
      morphIn();
      setTimeout(() => window.parent.postMessage({ type: "pay-ready", bt: BENEFITS_MS - ENTRANCE_MS }, "*"), ENTRANCE_MS);
    });
    window.parent.postMessage({ type: "pay-loaded" }, "*");
  } else if (morph) {
    cleanUrl("t", "fy");
    morphIn();
  } else if (mode === "static") {
    // Final state straight away (identical to the iframe it replaces); benefits fold on the same schedule
    const bt = parseFloat(q.get("bt")) || 0;
    cleanUrl("t", "fy", "bt");
    document.documentElement.classList.remove("morph-in");
    benefitsReveal(bt - 3000);
  } else if (anim) {
    document.documentElement.classList.remove("morph-in");
    gsap.from(".pay-bg", { opacity: 0, scale: 1.04, duration: 1.4, ease: "power2.out" });
    gsap.from("[data-anim]", { opacity: 0, y: 18, duration: 0.7, ease: "power3.out", stagger: 0.06, delay: 0.1, clearProps: "transform,opacity" });
    if (hasOffer) gsap.from("#offerChip", { opacity: 0, scale: 0.94, y: 6, duration: 0.6, ease: "back.out(1.6)", delay: 0.55, clearProps: "all" });
    benefitsReveal(700);
  } else {
    document.documentElement.classList.remove("morph-in");
    benefitsReveal(0);
  }
})();

/* ---------- Offers drawer ---------- */
(() => {
  const openBtn = document.getElementById("offersOpen");
  const overlay = document.getElementById("offersOverlay");
  if (!openBtn || !overlay) return;
  const anim = typeof window.gsap !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const drawer = overlay.querySelector(".offers-drawer");
  const closeBtn = document.getElementById("offersClose");
  const items = [...overlay.querySelectorAll(".offer-item")];
  let lastFocus = null;

  function open(e) {
    e.preventDefault();
    lastFocus = document.activeElement;
    overlay.hidden = false;
    if (anim) {
      gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" });
      gsap.fromTo(drawer, { xPercent: 100 }, { xPercent: 0, duration: 0.55, ease: "power3.out" });
      gsap.fromTo(drawer.querySelectorAll(".offers-title, .offer-item"), { opacity: 0, x: 24 },
        { opacity: 1, x: 0, duration: 0.45, ease: "power3.out", stagger: 0.06, delay: 0.15 });
    }
    setTimeout(() => closeBtn.focus({ focusVisible: false }), 50);
  }
  function close() {
    const done = () => { overlay.hidden = true; if (lastFocus) lastFocus.focus(); };
    if (!anim) return done();
    gsap.to(drawer, { xPercent: 100, duration: 0.4, ease: "power3.in" });
    gsap.to(overlay, { opacity: 0, duration: 0.35, delay: 0.05, ease: "power2.in", onComplete: done });
  }

  // Accordion: one offer open at a time
  const setOpen = (item, on) => {
    const btn = item.querySelector(".offer-card");
    const body = item.querySelector(".offer-tnc");
    item.classList.toggle("is-open", on);
    btn.setAttribute("aria-expanded", String(on));
    if (anim) gsap.fromTo(body, { height: body.offsetHeight }, { height: on ? "auto" : 0, duration: 0.45, ease: "power3.inOut" });
    else body.style.height = on ? "auto" : "0";
  };
  items.forEach((item) => item.querySelector(".offer-card").addEventListener("click", () => {
    const willOpen = !item.classList.contains("is-open");
    items.forEach((other) => { if (other !== item && other.classList.contains("is-open")) setOpen(other, false); });
    setOpen(item, willOpen);
  }));

  openBtn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) close(); });
})();

/* ---------- Netbanking: bank selection with sliding pill ---------- */
(() => {
  const row = document.querySelector(".banks__row");
  if (!row) return;
  const anim = typeof window.gsap !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pill = row.querySelector(".banks__pill");
  const banks = [...row.querySelectorAll(".bank")];
  pill.style.opacity = "0";                       // nothing picked until the user chooses a bank
  const pick = (el) => {
    banks.forEach((b) => { const on = b === el; b.classList.toggle("is-selected", on); b.setAttribute("aria-checked", String(on)); });
    const props = { left: el.offsetLeft, width: el.offsetWidth, opacity: 1 };
    if (anim && pill.style.opacity !== "0") gsap.to(pill, { ...props, duration: 0.5, ease: "power3.out" });
    else Object.assign(pill.style, { left: props.left + "px", width: props.width + "px", opacity: "1" });
    if (anim) gsap.fromTo(el.querySelector(".wlogo"), { scale: 0.85 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)" });
  };
  banks.forEach((b) => b.addEventListener("click", () => pick(b)));
})();

/* ---------- Scroll column: linear fade at the top edge ---------- */
(() => {
  const col = document.querySelector(".methods");
  if (!col) return;
  const FADE = 40;                       // px of fade once scrolled
  let raf = 0;
  const update = () => {
    raf = 0;
    const st = col.scrollTop;
    const f = Math.min(FADE, st);        // grows in, so nothing fades at scrollTop 0
    col.querySelectorAll(":scope > .panel").forEach((p) => {
      const a = st - p.offsetTop;
      p.style.setProperty("--fade-a", `${a}px`);
      p.style.setProperty("--fade-b", `${a + f}px`);
    });
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  col.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  new ResizeObserver(queue).observe(col);
  col.querySelectorAll(":scope > .panel").forEach((p) => new ResizeObserver(queue).observe(p));
  update();
})();
