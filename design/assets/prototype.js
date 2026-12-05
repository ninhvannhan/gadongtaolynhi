/* =========================================================
   Prototype interactions – Phase 1 (vanilla JS, chỉ để review)
   Production sẽ dùng React Hook Form + Zod + API thật.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Icon sprite ---------- */
  const ICONS = {
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.6-4.6A8.4 8.4 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.6a1 1 0 0 0-.2-.6l-3.5-4.4A1 1 0 0 0 17.5 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    snow: '<path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1 19.1 4.9M9 4l3 3 3-3M9 20l3-3 3 3M4 9l3 3-3 3M20 9l-3 3 3 3"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
    drop: '<path d="M12 2.7s6 6.3 6 11.3a6 6 0 0 1-12 0c0-5 6-11.3 6-11.3z"/>',
    vacuum: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 3v4h8V3M9 13h6"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.4L2.5 16a2 2 0 0 1 3-2.7L8 15"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.2-6.1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    chart: '<path d="M3 3v18h18M7 15l4-4 3 3 5-6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>'
  };
  const sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">' +
    Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join("") + "</svg>";
  document.body.insertAdjacentHTML("afterbegin", sprite);

  /* ---------- Placeholder ảnh ---------- */
  document.querySelectorAll(".ph[data-shot]").forEach((el) => {
    const shot = el.getAttribute("data-shot");
    const id = el.getAttribute("data-shot-id");
    el.innerHTML = `<div class="ph__inner"><svg class="ic ic--lg"><use href="#i-camera"/></svg>
      <span class="ph__label">Ảnh thật${id ? " · " + id : ""}</span>
      <span class="ph__desc">${shot}</span></div>`;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", "Ảnh minh họa – sẽ thay ảnh thật: " + shot);
  });

  /* ---------- Chú thích review ---------- */
  const KEY = "gdt-show-notes";
  const toggle = document.createElement("button");
  toggle.className = "review-toggle";
  toggle.type = "button";
  const setNotes = (on, persist) => {
    document.body.classList.toggle("show-notes", on);
    toggle.textContent = on ? "✎ Ẩn chú thích review" : "✎ Hiện chú thích review";
    if (persist) { try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} }
  };
  toggle.addEventListener("click", () => setNotes(!document.body.classList.contains("show-notes"), true));
  const forced = new URLSearchParams(location.search).get("notes") === "0";
  if (!document.body.hasAttribute("data-no-toggle") && !forced) document.body.appendChild(toggle);
  let initial = true;
  try { initial = localStorage.getItem(KEY) !== "0"; } catch (e) {}
  setNotes(forced ? false : initial, false);

  /* ---------- Tracking giả lập (không có dữ liệu cá nhân) ---------- */
  window.dataLayer = window.dataLayer || [];
  const track = (event, params) => {
    const payload = Object.assign({ event }, params || {});
    window.dataLayer.push(payload);
    console.debug("[tracking]", payload);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-track]");
    if (!a) return;
    track(a.getAttribute("data-track"), { cta_location: a.getAttribute("data-loc") || "unknown", item_id: a.getAttribute("data-product") || undefined });
  });

  /* ---------- Header ---------- */
  const header = document.querySelector(".header");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const btn = header.querySelector("[data-menu-toggle]");
    const nav = header.querySelector(".mobile-nav");
    if (btn && nav) {
      btn.addEventListener("click", () => {
        const open = nav.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(open));
      });
      nav.querySelectorAll("a").forEach((l) => l.addEventListener("click", () => { nav.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); }));
    }
  }

  /* ---------- Tabs ---------- */
  document.querySelectorAll("[role=tablist]").forEach((list) => {
    const tabs = [...list.querySelectorAll("[role=tab]")];
    tabs.forEach((t) => t.addEventListener("click", () => {
      tabs.forEach((x) => {
        const sel = x === t;
        x.setAttribute("aria-selected", String(sel));
        x.tabIndex = sel ? 0 : -1;
        if (list.hasAttribute("data-filter")) return;
        const p = document.getElementById(x.getAttribute("aria-controls"));
        if (p) p.hidden = !sel;
      });
    }));
  });

  /* ---------- Mobile CTA bar: ẩn khi form trong viewport ---------- */
  const mcta = document.querySelector(".mcta");
  const orderSec = document.getElementById("dat-hang");
  if (mcta && orderSec && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => entries.forEach((en) => mcta.classList.toggle("is-hidden", en.isIntersecting)), { threshold: 0.15 }).observe(orderSec);
  }

  /* ---------- Form đặt hàng (giả lập) ---------- */
  // Dữ liệu này mô phỏng "đọc từ DB" – production không hardcode trong component.
  const PRODUCTS = {
    GA_U_MUOI: { name: "Gà Đông Tảo ủ muối", price: null, unit: "[đơn vị]", butcher: false },
    GA_BIEU_SONG: { name: "Gà Đông Tảo biếu (sống)", price: null, unit: "[đơn vị]", butcher: true },
    CHAN_GA_U_MUOI: { name: "Chân gà Đông Tảo ủ muối", price: null, unit: "[đơn vị]", butcher: false },
    CHAN_GA_TUOI: { name: "Chân gà Đông Tảo tươi", price: null, unit: "[đơn vị]", butcher: false }
  };
  const WARDS = {
    "": [],
    HN: ["Phường Ba Đình", "Phường Hoàn Kiếm", "Phường Cầu Giấy", "… (dữ liệu địa giới thật ở Phase 2)"],
    HY: ["Xã Khoái Châu", "Phường Phố Hiến", "… (dữ liệu địa giới thật ở Phase 2)"],
    HCM: ["Phường Sài Gòn", "Phường Bến Thành", "… (dữ liệu địa giới thật ở Phase 2)"]
  };
  const fmtPrice = (p) => (p == null ? "Chờ cập nhật" : p.toLocaleString("vi-VN") + "đ");

  const form = document.querySelector("form[data-inquiry]");
  if (form) {
    const $ = (s) => form.querySelector(s);
    const serviceGroup = $(".service-group");
    const serviceBox = $(".service-box");
    const qty = $("input[name=quantity]");
    const province = $("select[name=province]");
    const ward = $("select[name=ward]");
    let started = false;

    const selected = () => (form.querySelector("input[name=product]:checked") || {}).value;
    const service = () => (form.querySelector("input[name=service]:checked") || {}).value;

    const refresh = () => {
      const code = selected();
      const p = PRODUCTS[code];
      const showService = !!(p && p.butcher);
      serviceGroup.classList.toggle("is-visible", showService);
      if (!showService) form.querySelectorAll("input[name=service]").forEach((r) => (r.checked = false));
      serviceBox.classList.toggle("is-visible", showService && service() === "BUTCHER");
      // summary
      const set = (k, v) => { const el = form.querySelector(`[data-sum=${k}]`); if (el) el.textContent = v; };
      const rowSvc = form.querySelector("[data-sum-row=service]");
      const rowFee = form.querySelector("[data-sum-row=fee]");
      set("product", p ? p.name : "Chưa chọn");
      set("qty", (qty.value || 1) + " " + (p ? p.unit : ""));
      set("price", p ? fmtPrice(p.price) + (p.price ? " / " + p.unit : "") : "—");
      set("total", p && p.price ? (p.price * Number(qty.value || 1)).toLocaleString("vi-VN") + "đ" : "Nhân viên báo giá khi gọi xác nhận");
      if (rowSvc) rowSvc.hidden = !showService;
      if (rowFee) rowFee.hidden = !(showService && service() === "BUTCHER");
      set("service", service() === "BUTCHER" ? "Làm thịt hộ miễn phí" : service() === "LIVE" ? "Nhận gà sống" : "Chưa chọn");
      const unitEl = form.querySelector("[data-unit]");
      if (unitEl) unitEl.textContent = p ? p.unit : "";
    };

    form.addEventListener("change", (e) => {
      if (!started) { started = true; track("form_start", { item_id: selected() }); }
      const f = e.target.closest(".field, .fieldset");
      if (f) f.classList.remove("is-invalid");
      refresh();
    });
    form.addEventListener("input", (e) => {
      if (!started) { started = true; track("form_start", { item_id: selected() }); }
      const f = e.target.closest(".field, .fieldset");
      if (f) f.classList.remove("is-invalid");
    });

    form.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
      const v = Math.min(50, Math.max(1, Number(qty.value || 1) + Number(b.getAttribute("data-step"))));
      qty.value = v; refresh();
    }));

    if (province && ward) {
      province.addEventListener("change", () => {
        ward.innerHTML = '<option value="">Chọn phường/xã</option>' + (WARDS[province.value] || []).map((w) => `<option>${w}</option>`).join("");
        ward.disabled = !province.value;
      });
    }

    // Nút "Đặt hàng" ở nơi khác → chọn sẵn sản phẩm (KHÔNG chọn sẵn hình thức nhận)
    document.querySelectorAll("[data-order]").forEach((b) => b.addEventListener("click", (e) => {
      const code = b.getAttribute("data-order");
      if (code) {
        const r = form.querySelector(`input[name=product][value=${code}]`);
        if (r) { r.checked = true; refresh(); }
      }
      if (b.hasAttribute("data-focus-service")) {
        setTimeout(() => {
          serviceGroup.classList.add("pulse");
          serviceGroup.querySelector(".rcards").animate([{ boxShadow: "0 0 0 0 rgba(184,151,90,.0)" }, { boxShadow: "0 0 0 8px rgba(184,151,90,.35)" }, { boxShadow: "0 0 0 0 rgba(184,151,90,0)" }], { duration: 1400, iterations: 2 });
        }, 600);
      }
    }));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const errors = [];
      const need = (cond, sel) => { if (!cond) { const el = form.querySelector(sel); el && el.classList.add("is-invalid"); errors.push(el); } };
      need(!!selected(), "[data-f=product]");
      if (PRODUCTS[selected()] && PRODUCTS[selected()].butcher) need(!!service(), "[data-f=service]");
      const name = $("input[name=name]").value.trim();
      need(name.length >= 2, "[data-f=name]");
      const phone = $("input[name=phone]").value.replace(/[\s.]/g, "").replace(/^\+?84/, "0");
      need(/^0(3|5|7|8|9)\d{8}$/.test(phone), "[data-f=phone]");
      need(!!province.value, "[data-f=province]");
      need($("input[name=address]").value.trim().length >= 5, "[data-f=address]");
      need($("input[name=consent]").checked, "[data-f=consent]");
      if (errors.length) {
        const first = errors[0] && errors[0].querySelector("input, select, textarea");
        if (first) first.focus({ preventScroll: false });
        track("form_error", { error_type: "validation" });
        return;
      }
      const btn = $("button[type=submit]");
      btn.classList.add("is-loading"); btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Đang gửi…';
      // Giả lập backend lưu thành công → chỉ khi đó mới bắn form_submit
      setTimeout(() => {
        track("form_submit", { item_id: selected(), service_type: service() || "none", quantity: Number(qty.value) });
        location.href = "cam-on.html?ma=GDT-261205-7KQ3&sp=" + selected();
      }, 1300);
    });

    refresh();
  }

  /* ---------- Trang cảm ơn ---------- */
  const codeEl = document.querySelector("[data-code]");
  if (codeEl) {
    const q = new URLSearchParams(location.search);
    if (q.get("ma")) codeEl.textContent = q.get("ma");
    if (!sessionStorage.getItem("lead:" + codeEl.textContent)) {
      track("lead_success", { item_id: q.get("sp") || undefined, currency: "VND" });
      sessionStorage.setItem("lead:" + codeEl.textContent, "1");
    }
    const copy = document.querySelector("[data-copy]");
    if (copy) copy.addEventListener("click", () => {
      navigator.clipboard && navigator.clipboard.writeText(codeEl.textContent);
      copy.innerHTML = '<svg class="ic"><use href="#i-check"/></svg> Đã sao chép';
    });
  }
})();
