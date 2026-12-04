/* Pay → checkout morph, shared by every plans page (v1–v3 via app.js, v4 via v4.js).
   Everything except the chosen plan zooms back and fades. A copy of the plan card lifts
   out and glides left; its name and price detach and re-stack exactly where the payment
   page's summary shows them (left 65 / top 91, 32px) and the features fly into its
   Benefits list, so when the payment page takes over only the methods slide in.

   Hand-off without a visible reload: the payment page is loaded in a hidden iframe while
   the morph plays (?t=embed — it waits, showing only name/price/benefits). When the ghosts
   settle, the iframe fades in over them (identical frame), gets "pay-start" and runs its
   entrance — methods slide in, divider draws. When it reports "pay-ready" the real page is
   opened with ?t=static, which paints already in that final state, so the swap is invisible.
   If the iframe hasn't loaded in time, fall back to a plain navigation (?t=morph).

   CheckoutMorph.run({
     stage,           // the scaled 1366×768 canvas
     card,            // the chosen plan's element (cloned as the gliding shell, hidden meanwhile)
     frame,           // optional: the part of the card that sets the shell's size (v4: the row, not its note)
     nameEl, nowEl,   // plan name + current price inside that card
     feat,            // selector of a feature row inside the card
     featText,        // selector of the text inside a feature row
     fall,            // selector of card parts that drop away (tag, price tiles, …)
     column,          // true when feature rows stack icon over text (v4) — ghosts re-flow to a row
     price, period,   // "₹499", "Monthly" | "Yearly"
     country,         // "IN" | "US" | "CA" — the payment page's summary spacing differs
     chip,            // true when a coupon chip shows under To Pay
     page, params,    // payment page + its URLSearchParams
   }) */
(() => {
  if (typeof window.gsap === "undefined") return;

  let state = null;   // what to undo when the user comes back (bfcache)

  // Radial streaks from the screen centre (canvas, behind the morph ghosts).
  // `strength` 0→1 drives speed, streak length and opacity; peak alpha is kept tiny on purpose.
  function makeWarp(parent, w, h, s) {
    const cv = document.createElement("canvas");
    cv.className = "morph__warp";
    const dpr = Math.min(2, (window.devicePixelRatio || 1) * s);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    Object.assign(cv.style, { width: `${w}px`, height: `${h}px` });
    parent.prepend(cv);
    const ctx = cv.getContext("2d");
    const cx = w / 2, cy = h / 2, maxR = Math.hypot(cx, cy);
    const PEAK_ALPHA = 0.16;
    const stars = Array.from({ length: 150 }, () => ({
      a: Math.random() * Math.PI * 2,
      r: 20 + Math.random() * maxR,
      v: 0.6 + Math.random() * 0.8,
      lw: 0.4 + Math.random() * 0.8,
    }));
    const warp = { strength: 0 };
    const tick = (time, dt) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const k = warp.strength;
      if (k < 0.005) return;
      const f = Math.min(dt, 50) / 16.7;
      ctx.lineCap = "round";
      for (const st of stars) {
        st.r += st.v * (2 + 26 * k) * (0.3 + st.r / maxR) * f;
        if (st.r > maxR) { st.r = 20 + Math.random() * 60; st.a = Math.random() * Math.PI * 2; }
        const len = (6 + 130 * k) * (st.r / maxR) * st.v;
        const r0 = Math.max(0, st.r - len);
        const c = Math.cos(st.a), sn = Math.sin(st.a);
        ctx.strokeStyle = `rgba(222,230,255,${PEAK_ALPHA * k * Math.min(1, st.r / (maxR * 0.3))})`;
        ctx.lineWidth = st.lw;
        ctx.beginPath();
        ctx.moveTo(cx + c * r0, cy + sn * r0);
        ctx.lineTo(cx + c * st.r, cy + sn * st.r);
        ctx.stroke();
      }
    };
    gsap.ticker.add(tick);
    warp.stop = () => { gsap.ticker.remove(tick); cv.remove(); };
    return warp;
  }

  function animate(o, go) {
    const { stage, card, nameEl, nowEl } = o;
    const sr = stage.getBoundingClientRect();
    const s = sr.width / stage.offsetWidth;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { x: (r.left - sr.left) / s, y: (r.top - sr.top) / s, w: r.width / s, h: r.height / s };
    };
    const c = box(o.frame || card), n = box(nameEl), p = box(nowEl);
    const nameSize = parseFloat(getComputedStyle(nameEl).fontSize);
    const nameLine = parseFloat(getComputedStyle(nameEl).lineHeight) || nameSize * 1.33;
    const nowSize = parseFloat(getComputedStyle(nowEl).fontSize);
    const nowLine = parseFloat(getComputedStyle(nowEl).lineHeight) || nowSize * 1.3;

    const layer = document.createElement("div");
    layer.className = "morph";
    layer.setAttribute("aria-hidden", "true");
    const shell = card.cloneNode(true);
    shell.classList.add("morph__shell");
    shell.removeAttribute("id");
    Object.assign(shell.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
    layer.innerHTML = `
      <p class="morph__name">${nameEl.textContent}</p>
      <p class="morph__price"><span class="morph__amount">${o.price}</span><span class="morph__per">/${o.period === "Yearly" ? "Year" : "Month"}</span></p>`;
    layer.prepend(shell);
    stage.appendChild(layer);
    const gName = layer.querySelector(".morph__name");
    const gPrice = layer.querySelector(".morph__price");
    const gAmount = layer.querySelector(".morph__amount");
    const gPer = layer.querySelector(".morph__per");

    card.style.visibility = "hidden";
    const targets = [...stage.children].filter((el) => el !== layer);
    stage.classList.add("is-morphing");
    state.layer = layer;
    state.targets = targets;

    const tl = gsap.timeline({ onComplete: go });
    // 0 · a very faint warp-speed streak field behind everything: builds, peaks mid-glide, gone before hand-off
    state.warp = makeWarp(layer, stage.offsetWidth, 768, s);
    tl.to(state.warp, { strength: 1, duration: 0.5, ease: "power2.in" }, 0.08)
      .to(state.warp, { strength: 0, duration: 0.5, ease: "power2.out" }, 0.58);
    // 1 · the rest of the page zooms back and fades
    tl.to(targets, { scale: 0.93, opacity: 0, duration: 0.6, ease: "power2.in", stagger: 0.025 }, 0);
    // 2 · the card lifts; its tag and price tiles fall away
    tl.to(shell, { scale: 1.03, duration: 0.25, ease: "power2.out" }, 0);
    const falling = shell.querySelectorAll(o.fall);
    if (falling.length) tl.to(falling, { opacity: 0, y: 6, duration: 0.28, ease: "power2.in", stagger: 0.02 }, 0.02);

    // 2b · features detach and fly into the payment page's Benefits list.
    // Landing y mirrors the summary column: name+price end at 179, then the
    // summary__top gap (India 32, USA/Canada 28) around divider, To Pay (+ coupon chip),
    // then the Benefits header (36) and list padding (10). Rows are 22px + 12px gap.
    const gap = o.country === "IN" ? 32 : 28;
    const chip = o.chip ? 57 : 0;
    const fy = 179 + gap + 1 + gap + 28 + chip + gap - 8 + 36 + 10;
    const ROW = 34;
    const glide = { duration: 0.85, ease: "expo.inOut" };
    const feats = [...card.querySelectorAll(o.feat)];
    shell.querySelectorAll(o.feat).forEach((f) => { f.style.visibility = "hidden"; });
    const gTitle = document.createElement("p");
    gTitle.className = "morph__title";
    gTitle.textContent = "Benefits";
    gsap.set(gTitle, { left: 65, top: fy - 40, opacity: 0, y: 8 });
    layer.appendChild(gTitle);
    feats.forEach((f, i) => {
      const g = f.cloneNode(true);
      g.classList.add("morph__feat");
      if (o.column) g.classList.add("morph__feat--row");
      layer.appendChild(g);
      const text = g.querySelector(o.featText);
      const at = 0.2 + i * 0.035;
      if (o.column) {
        // Icon sits where it was; the text (under the icon on the card) fades back in beside it
        const ic = box(f.firstElementChild);
        gsap.set(g, { left: ic.x, top: ic.y - 1 });
        gsap.set(text, { opacity: 0 });
        tl.to(text, { opacity: 1, duration: 0.45, ease: "power2.out" }, at + 0.45);
      } else {
        const b = box(f);
        gsap.set(g, { left: b.x, top: b.y });
      }
      tl.to(g, { left: 65, top: fy + i * ROW, columnGap: 12, ...glide }, at)
        .to(text, { fontSize: 14, lineHeight: "20px", color: "#e6e6e6", ...glide }, at);
    });
    tl.to(gTitle, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 0.7);
    // 3 · name and price re-stack into the summary layout
    gsap.set(gName, { left: n.x, top: n.y, fontSize: nameSize, lineHeight: `${nameLine}px` });
    gsap.set(gPrice, { left: p.x, top: p.y - (44 - nowLine) / 2 });
    gsap.set(gAmount, { fontSize: nowSize, lineHeight: "44px", color: "#ffffff" });
    gsap.set(gPer, { fontSize: 0, opacity: 0 });
    tl.to(gName, { left: 65, top: 91, fontSize: 32, lineHeight: "44px", ...glide }, 0.18)
      .to(gPrice, { left: 65, top: 135, ...glide }, 0.24)
      .to(gAmount, { fontSize: 32, color: "#ffaf00", ...glide }, 0.24)
      .to(gPer, { fontSize: 28, opacity: 1, duration: 0.5, ease: "power3.out" }, 0.62)
    // 4 · the empty card glides with them and dissolves into the summary column
      .to(shell, { left: 41, top: 67, width: 398, height: 340, scale: 1, opacity: 0, ...glide }, 0.18)
      .to({}, { duration: 0.08 });   // hold one beat on the settled summary before handing over
    return fy;
  }

  function run(o) {
    if (state) return;   // already on its way
    state = { stage: o.stage, card: o.card };
    const url = (t, extra = {}) => {
      const p = new URLSearchParams(o.params);
      p.set("t", t);
      Object.entries(extra).forEach(([k, v]) => p.set(k, v));
      return `${o.page}?${p}`;
    };
    let loaded = false, started = false, settled = false, gone = false;
    const leave = (href) => { if (gone) return; gone = true; location.href = href; };
    const start = () => {
      if (started || !settled || !loaded) return;
      started = true;
      gsap.to(state.frame, { opacity: 1, duration: 0.22, ease: "power1.out",
        onComplete: () => { if (state && state.layer) state.layer.style.visibility = "hidden"; } });
      state.frame.contentWindow.postMessage({ type: "pay-start" }, "*");
    };
    state.onMsg = (e) => {
      if (!state || !state.frame || e.source !== state.frame.contentWindow || !e.data) return;
      if (e.data.type === "pay-loaded") { loaded = true; start(); }
      if (e.data.type === "pay-ready") leave(url("static", { bt: Math.max(0, Math.round(e.data.bt)) }));
    };
    window.addEventListener("message", state.onMsg);

    const fy = animate(o, () => {
      settled = true;
      start();
      // iframe slow or blocked: go the ordinary way, the payment page then animates itself in
      setTimeout(() => { if (!started) leave(url("morph")); }, 1200);
    });
    o.params.set("fy", fy.toFixed(1));   // where the benefit rows landed; the payment page settles them from here

    const frame = document.createElement("iframe");
    frame.className = "morph-frame";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.src = url("embed");
    document.body.appendChild(frame);
    state.frame = frame;
  }

  // Back from the payment page (bfcache): put the plans page back as it was
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted || !state) return;
    if (state.warp) state.warp.stop();
    if (state.frame) state.frame.remove();
    if (state.onMsg) window.removeEventListener("message", state.onMsg);
    if (state.layer) state.layer.remove();
    state.stage.classList.remove("is-morphing");
    if (state.targets) gsap.set(state.targets, { clearProps: "transform,opacity" });
    state.card.style.visibility = "";
    state = null;
  });

  window.CheckoutMorph = { run };
})();
