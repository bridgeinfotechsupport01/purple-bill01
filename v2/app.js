(() => {
  "use strict";

  const STORAGE_KEYS = {
    CATALOG: "ph_pos_catalog_v1",
    BILLS: "ph_pos_bills_v1",
    CUSTOMERS: "ph_pos_customers_v1",
    EXPENSES: "ph_pos_expenses_v1",
    ATTENDANCE: "ph_pos_attendance_v1",
    SETTINGS: "ph_pos_settings_v1"
  };

  const DEFAULT_SETTINGS = {
    bizName: "Purple Haze",
    bizSub: "Beauty Lounge & Academy",
    bizAddr: "",
    bizPhone: "",
    bizGstin: "",
    invPrefix: "PH",
    printMode: "thermal",
    defaultGst: 0,
    footerMsg: "Thank you for visiting Purple Haze! See you again.",
    sheetUrl: ""
  };

  // App State
  let catalog = loadJSON(STORAGE_KEYS.CATALOG, window.DEFAULT_CATALOG || []);
  let bills = loadJSON(STORAGE_KEYS.BILLS, []);
  let customers = loadJSON(STORAGE_KEYS.CUSTOMERS, []);
  let expenses = loadJSON(STORAGE_KEYS.EXPENSES, []);
  let attendance = loadJSON(STORAGE_KEYS.ATTENDANCE, []);
  let settings = { ...DEFAULT_SETTINGS, ...loadJSON(STORAGE_KEYS.SETTINGS, {}) };

  let activeTab = "pos";
  let activeAudience = "All"; // 'All' | 'Women' | 'Men' | 'Kids' | 'Bridal'
  let activeCategory = "All";
  let activeTier = "regular"; // 'regular' | 'premium'
  let searchQuery = "";
  let paymentMode = "UPI";
  let cart = []; // { key, id, name, variant, unitPrice, qty }
  let editingBillId = null;
  let attType = "Check In";
  let attStream = null;

  // DOM Helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveJSON(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmt(n) {
    return "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }

  function todayKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function nextInvoiceNumber() {
    const today = todayKey();
    const compact = today.replace(/-/g, "");
    const todayBills = bills.filter((b) => b.dateKey === today);
    const seq = String(todayBills.length + 1).padStart(3, "0");
    return `${settings.invPrefix || "PH"}-${compact}-${seq}`;
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2400);
  }

  // Navigation
  function switchTab(tab) {
    activeTab = tab;
    $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tab}`));
    if (tab === "bills") renderBills();
    if (tab === "customers") renderCustomers();
    if (tab === "expenses") renderExpenses();
    if (tab === "attendance") renderAttendance();
    if (tab === "services") renderCatalogManager();
    if (tab === "reports") renderReports();
    if (tab === "settings") fillSettingsForm();
    if (tab !== "attendance") stopCamera();
  }

  // Audience & Categories
  const MEN_CATS = new Set(["Hair Cut Mens", "Head Massage Mens", "Hair Spa Mens", "Hair Colour Mens", "Body Massage Mens"]);
  const WOMEN_CATS = new Set(["Haircut Womens", "Head Massage Womens", "Hair Spa Womens", "Shampoo & Styling", "Advance Hair Styling", "Hair Colour Womens", "Threading", "Waxing", "Cleanup"]);
  const SHARED_CATS = new Set(["Bleach", "De Tan", "Facials", "Mani & Pedi"]);
  const BRIDAL_CATS = new Set(["Bridal & Makeup", "Mehandi"]);

  function matchesAudience(s) {
    if (activeAudience === "All") return true;
    const isKidItem = s.category === "Kids Hair Cut" || s.name.toLowerCase().includes("kids");
    if (activeAudience === "Kids") return isKidItem;
    if (activeAudience === "Bridal") return BRIDAL_CATS.has(s.category);
    if (activeAudience === "Men") {
      return MEN_CATS.has(s.category) || SHARED_CATS.has(s.category) || s.name.toLowerCase().includes("groom");
    }
    if (activeAudience === "Women") {
      return (!isKidItem && WOMEN_CATS.has(s.category)) || SHARED_CATS.has(s.category);
    }
    return true;
  }

  function getCategories() {
    const set = new Set(catalog.filter(matchesAudience).map((s) => s.category));
    return ["All", ...Array.from(set)];
  }

  function renderCategoryPills() {
    const cats = getCategories();
    if (!cats.includes(activeCategory)) activeCategory = "All";
    $("#category-pills").innerHTML = cats
      .map(
        (c) =>
          `<button class="cat-pill ${c === activeCategory ? "active" : ""}" data-cat="${escapeHtml(
            c
          )}">${escapeHtml(c)}</button>`
      )
      .join("");
  }

  function renderServiceGrid() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = catalog.filter((s) => {
      const audOk = matchesAudience(s);
      const catOk = activeCategory === "All" || s.category === activeCategory;
      const qOk = !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      return audOk && catOk && qOk;
    });

    const grid = $("#service-grid");
    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-cart" style="grid-column:1/-1">No services match "${escapeHtml(
        searchQuery
      )}"</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((s) => {
        if (s.sizes) {
          return `
            <div class="service-card" data-id="${escapeHtml(s.id)}">
              <div>
                <div class="service-cat">${escapeHtml(s.category)}</div>
                <div class="service-name">${escapeHtml(s.name)}</div>
              </div>
              <div class="size-btns">
                ${["S", "M", "L"]
                  .map(
                    (sz) =>
                      `<button class="size-btn" data-add-id="${escapeHtml(s.id)}" data-size="${sz}">${sz} ${fmt(
                        s.sizes[sz]
                      )}</button>`
                  )
                  .join("")}
              </div>
            </div>
          `;
        }

        const price = activeTier === "premium" ? s.premium : s.regular;
        const altLabel =
          s.regular === s.premium
            ? "Fixed"
            : activeTier === "premium"
            ? `Reg ${fmt(s.regular)}`
            : `Prem ${fmt(s.premium)}`;

        return `
          <div class="service-card" data-add-id="${escapeHtml(s.id)}">
            <div>
              <div class="service-cat">${escapeHtml(s.category)}</div>
              <div class="service-name">${escapeHtml(s.name)}</div>
            </div>
            <div class="service-price-row">
              <span class="service-price">${fmt(price)}</span>
              <span class="service-alt-price">${altLabel}</span>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // Cart Operations
  function addToCart(serviceId, size = null) {
    const s = catalog.find((x) => x.id === serviceId);
    if (!s) return;

    let variant = "";
    let unitPrice = 0;

    if (s.sizes && size) {
      variant = size === "S" ? "Small" : size === "M" ? "Medium" : "Long";
      unitPrice = Number(s.sizes[size] || 0);
    } else {
      variant = activeTier === "premium" ? "Premium" : "Regular";
      unitPrice = Number(activeTier === "premium" ? s.premium : s.regular);
    }

    const key = `${s.id}__${variant}`;
    const existing = cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        key,
        id: s.id,
        name: s.name,
        variant,
        unitPrice,
        qty: 1
      });
    }
    renderCart();
    showToast(`Added: ${s.name} (${fmt(unitPrice)})`);
  }

  function addCustomItemToCart(name, price) {
    const key = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    cart.push({
      key,
      id: key,
      name,
      variant: "Custom",
      unitPrice: Number(price),
      qty: 1
    });
    renderCart();
    showToast(`Added: ${name} (${fmt(price)})`);
  }

  function updateQty(key, delta) {
    const idx = cart.findIndex((i) => i.key === key);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    renderCart();
  }

  function computeTotals() {
    const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    const dVal = Math.max(0, Number($("#discount-val").value || 0));
    const dType = $("#discount-type").value;
    let discount = dType === "percent" ? (subtotal * Math.min(100, dVal)) / 100 : dVal;
    discount = Math.min(subtotal, Math.round(discount * 100) / 100);

    const taxable = Math.max(0, subtotal - discount);
    const gstRate = Number($("#gst-rate").value || 0);
    const gstAmt = Math.round(((taxable * gstRate) / 100) * 100) / 100;
    const grandTotal = Math.round(taxable + gstAmt);

    return { subtotal, discount, gstRate, gstAmt, grandTotal };
  }

  function renderCart() {
    const editingBill = editingBillId ? bills.find((b) => b.id === editingBillId) : null;
    $("#editing-banner").classList.toggle("hidden", !editingBill);
    if (editingBill) $("#editing-inv-no").textContent = editingBill.invoiceNo;
    $("#next-invoice-label").textContent = editingBill
      ? `Editing: ${editingBill.invoiceNo}`
      : `Next: ${nextInvoiceNumber()}`;
    $("#btn-save-only").textContent = editingBill ? "Update Bill" : "Generate Bill";
    $("#btn-save-print").textContent = editingBill ? "Update & Print" : "Generate & Print";

    const container = $("#cart-items");

    if (!cart.length) {
      container.innerHTML = `<div class="empty-cart"><p>Tap any service on the left to add to this invoice</p></div>`;
    } else {
      container.innerHTML = cart
        .map(
          (i) => `
          <div class="cart-item">
            <div>
              <div class="ci-title">${escapeHtml(i.name)}</div>
              <div class="ci-sub">${escapeHtml(i.variant)} • ₹<input class="ci-price-edit" type="number" min="0" data-price-key="${escapeHtml(
            i.key
          )}" value="${i.unitPrice}" title="Edit unit price" /></div>
            </div>
            <div class="qty-ctrl">
              <button data-qty-key="${escapeHtml(i.key)}" data-delta="-1">-</button>
              <span>${i.qty}</span>
              <button data-qty-key="${escapeHtml(i.key)}" data-delta="1">+</button>
            </div>
            <div class="ci-total">${fmt(i.unitPrice * i.qty)}</div>
          </div>
        `
        )
        .join("");
    }

    const { subtotal, discount, gstRate, gstAmt, grandTotal } = computeTotals();
    $("#sub-total").textContent = fmt(subtotal);
    $("#discount-amt").textContent = "-" + fmt(discount);
    $("#discount-line").classList.toggle("hidden", discount <= 0);
    $("#gst-amt").textContent = `${fmt(gstAmt)} (${gstRate}%)`;
    $("#gst-line").classList.toggle("hidden", gstRate <= 0);
    $("#grand-total").textContent = fmt(grandTotal);

    const totalItems = cart.reduce((s, i) => s + i.qty, 0);
    $("#mobile-cart-count").textContent = `${totalItems} item${totalItems === 1 ? "" : "s"}`;
    $("#mobile-cart-total").textContent = fmt(grandTotal);
    updateCashBalance(grandTotal);
  }

  function updateCashBalance(grandTotal) {
    const box = $("#cash-calc-box");
    if (!box) return;
    const isCash = paymentMode === "Cash";
    box.classList.toggle("hidden", !isCash);
    if (!isCash) return;

    const raw = $("#cash-given").value.trim();
    const labelEl = $("#cash-balance-label");
    const amtEl = $("#cash-balance-amt");
    amtEl.classList.remove("positive", "short");

    if (raw === "") {
      labelEl.textContent = "Balance to Return";
      amtEl.textContent = fmt(0);
      return;
    }

    const given = Math.max(0, Number(raw || 0));
    const diff = given - grandTotal;
    if (diff >= 0) {
      labelEl.textContent = "Balance to Return";
      amtEl.textContent = fmt(diff);
      amtEl.classList.add("positive");
    } else {
      labelEl.textContent = "Short / Due";
      amtEl.textContent = fmt(Math.abs(diff));
      amtEl.classList.add("short");
    }
  }

  function clearCart() {
    editingBillId = null;
    cart = [];
    $("#cust-name").value = "";
    $("#cust-phone").value = "";
    $("#staff-name").value = "";
    $("#bill-notes").value = "";
    $("#discount-val").value = 0;
    $("#gst-rate").value = String(settings.defaultGst || 0);
    if ($("#cash-given")) $("#cash-given").value = "";
    $("#cart-pane").classList.remove("mobile-open");
    renderCart();
  }

  function loadBillForEdit(billId) {
    const b = bills.find((x) => x.id === billId);
    if (!b) return;
    editingBillId = b.id;
    cart = structuredClone(b.items);
    $("#cust-name").value = b.customerName === "Walk-in Customer" ? "" : b.customerName || "";
    $("#cust-phone").value = b.customerPhone || "";
    $("#staff-name").value = b.staffName || "";
    $("#bill-notes").value = b.notes || "";
    $("#discount-type").value = "flat";
    $("#discount-val").value = b.discount || 0;
    $("#gst-rate").value = String(b.gstRate ?? 0);
    paymentMode = b.paymentMode || "UPI";
    $$(".pay-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.pay === paymentMode));
    switchTab("pos");
    renderCart();
    $("#cart-pane").classList.add("mobile-open");
    showToast(`Editing ${b.invoiceNo}`);
  }

  async function syncBillToSheet(bill, action = "upsert") {
    const url = (settings.sheetUrl || "").trim();
    if (!url) return;
    try {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action,
          bill: {
            ...bill,
            itemsSummary: bill.items.map((i) => `${i.name} (${i.variant}) x${i.qty} = ${i.unitPrice * i.qty}`).join("; ")
          }
        })
      });
    } catch {
      // Silent fail if offline; local data is always safe
    }
  }

  // Save & Checkout
  function saveBill(andPrint = false) {
    if (!cart.length) {
      showToast("Add at least one service to the bill.");
      return;
    }

    const totals = computeTotals();
    const now = new Date();
    const existingIdx = editingBillId ? bills.findIndex((b) => b.id === editingBillId) : -1;
    let bill;

    if (existingIdx !== -1) {
      const orig = bills[existingIdx];
      bill = {
        ...orig,
        updatedAt: now.toISOString(),
        customerName: $("#cust-name").value.trim() || "Walk-in Customer",
        customerPhone: $("#cust-phone").value.trim(),
        staffName: $("#staff-name").value.trim(),
        notes: $("#bill-notes").value.trim(),
        paymentMode,
        items: structuredClone(cart),
        ...totals
      };
      bills[existingIdx] = bill;
      showToast(`Updated ${bill.invoiceNo} (${fmt(bill.grandTotal)})`);
    } else {
      bill = {
        id: "b_" + Date.now(),
        invoiceNo: nextInvoiceNumber(),
        createdAt: now.toISOString(),
        dateKey: todayKey(now),
        customerName: $("#cust-name").value.trim() || "Walk-in Customer",
        customerPhone: $("#cust-phone").value.trim(),
        staffName: $("#staff-name").value.trim(),
        notes: $("#bill-notes").value.trim(),
        paymentMode,
        items: structuredClone(cart),
        ...totals
      };
      bills.unshift(bill);
      showToast(`Saved ${bill.invoiceNo} (${fmt(bill.grandTotal)})`);
    }

    saveJSON(STORAGE_KEYS.BILLS, bills);
    syncBillToSheet(bill, "upsert");
    refreshHeaderStats();
    refreshCustomerSuggestions();
    clearCart();

    if (andPrint) {
      printBill(bill);
    } else {
      openBillSuccessModal(bill);
    }
  }

  function buildWhatsAppUrl(bill) {
    const lines = [
      `*${settings.bizName}* (${settings.bizSub})`,
      `Invoice: *${bill.invoiceNo}*`,
      `Date: ${new Date(bill.createdAt).toLocaleString("en-IN")}`,
      `Customer: ${bill.customerName}`,
      `----------------`,
      ...bill.items.map(
        (i) => `${i.name} (${i.variant}) x${i.qty} = ${fmt(i.unitPrice * i.qty)}`
      ),
      `----------------`,
      bill.discount > 0 ? `Discount: -${fmt(bill.discount)}` : null,
      bill.gstAmt > 0 ? `GST (${bill.gstRate}%): ${fmt(bill.gstAmt)}` : null,
      `*Total Paid (${bill.paymentMode}): ${fmt(bill.grandTotal)}*`,
      settings.footerMsg
    ].filter(Boolean);

    const text = encodeURIComponent(lines.join("\n"));
    const digits = (bill.customerPhone || "").replace(/\D/g, "");
    const phone = digits.length === 10 ? "91" + digits : digits;
    return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  }

  function printBill(bill) {
    const area = $("#print-area");
    const dateStr = new Date(bill.createdAt).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });

    if (settings.printMode === "a4") {
      area.innerHTML = `
        <div class="receipt-a4">
          <div class="r-header">
            <div>
              <img src="/assets/logo.jpg" alt="Logo" class="r-logo" />
              ${settings.bizAddr ? `<p>${escapeHtml(settings.bizAddr)}</p>` : ""}
              ${settings.bizPhone ? `<p>Ph: ${escapeHtml(settings.bizPhone)}</p>` : ""}
              ${settings.bizGstin ? `<p>GSTIN: ${escapeHtml(settings.bizGstin)}</p>` : ""}
            </div>
            <div style="text-align:right">
              <h2>INVOICE</h2>
              <p><strong>${escapeHtml(bill.invoiceNo)}</strong></p>
              <p>${escapeHtml(dateStr)}</p>
              <p>Payment: <strong>${escapeHtml(bill.paymentMode)}</strong></p>
            </div>
          </div>

          <p><strong>Customer:</strong> ${escapeHtml(bill.customerName)} ${
        bill.customerPhone ? `(${escapeHtml(bill.customerPhone)})` : ""
      }</p>
          ${bill.staffName ? `<p><strong>Stylist/Staff:</strong> ${escapeHtml(bill.staffName)}</p>` : ""}

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Service</th>
                <th>Tier/Size</th>
                <th style="text-align:center">Qty</th>
                <th style="text-align:right">Rate</th>
                <th style="text-align:right">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${bill.items
                .map(
                  (i, idx) => `
                  <tr>
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(i.name)}</td>
                    <td>${escapeHtml(i.variant)}</td>
                    <td style="text-align:center">${i.qty}</td>
                    <td style="text-align:right">${fmt(i.unitPrice)}</td>
                    <td style="text-align:right">${fmt(i.unitPrice * i.qty)}</td>
                  </tr>
                `
                )
                .join("")}
            </tbody>
          </table>

          <div style="max-width:260px; margin-left:auto; text-align:right;">
            <p>Subtotal: <strong>${fmt(bill.subtotal)}</strong></p>
            ${bill.discount > 0 ? `<p>Discount: -${fmt(bill.discount)}</p>` : ""}
            ${bill.gstAmt > 0 ? `<p>GST (${bill.gstRate}%): ${fmt(bill.gstAmt)}</p>` : ""}
            <p style="font-size:18px; margin-top:6px; border-top:1px solid #333; padding-top:4px;">
              Total: <strong>${fmt(bill.grandTotal)}</strong>
            </p>
          </div>
          <p style="margin-top:24px; text-align:center; color:#555;">${escapeHtml(settings.footerMsg)}</p>
        </div>
      `;
    } else {
      area.innerHTML = `
        <div class="receipt-thermal">
          <div class="r-center">
            <img src="/assets/logo.jpg" alt="Logo" class="r-logo" />
            ${settings.bizAddr ? `<div>${escapeHtml(settings.bizAddr)}</div>` : ""}
            ${settings.bizPhone ? `<div>Ph: ${escapeHtml(settings.bizPhone)}</div>` : ""}
            ${settings.bizGstin ? `<div>GSTIN: ${escapeHtml(settings.bizGstin)}</div>` : ""}
          </div>
          <hr />
          <div>Inv: <strong>${escapeHtml(bill.invoiceNo)}</strong></div>
          <div>Date: ${escapeHtml(dateStr)}</div>
          <div>Cust: ${escapeHtml(bill.customerName)} ${
        bill.customerPhone ? `(${escapeHtml(bill.customerPhone)})` : ""
      }</div>
          ${bill.staffName ? `<div>Staff: ${escapeHtml(bill.staffName)}</div>` : ""}
          <hr />
          <table>
            <thead>
              <tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Amt</th></tr>
            </thead>
            <tbody>
              ${bill.items
                .map(
                  (i) => `
                  <tr>
                    <td>${escapeHtml(i.name)} <small>(${escapeHtml(i.variant)})</small></td>
                    <td style="text-align:center">${i.qty}</td>
                    <td style="text-align:right">${fmt(i.unitPrice * i.qty)}</td>
                  </tr>
                `
                )
                .join("")}
            </tbody>
          </table>
          <hr />
          <div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>${fmt(
            bill.subtotal
          )}</span></div>
          ${
            bill.discount > 0
              ? `<div style="display:flex;justify-content:space-between"><span>Discount</span><span>-${fmt(
                  bill.discount
                )}</span></div>`
              : ""
          }
          ${
            bill.gstAmt > 0
              ? `<div style="display:flex;justify-content:space-between"><span>GST (${bill.gstRate}%)</span><span>${fmt(
                  bill.gstAmt
                )}</span></div>`
              : ""
          }
          <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:14px;margin-top:3px;">
            <span>TOTAL (${escapeHtml(bill.paymentMode)})</span><span>${fmt(bill.grandTotal)}</span>
          </div>
          <hr />
          <div class="r-center">${escapeHtml(settings.footerMsg)}</div>
        </div>
      `;
    }

    window.print();
  }

  function loadLogoImage() {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "/assets/logo.jpg";
    });
  }

  async function generateReceiptImageBlob(bill) {
    const W = 560;
    const PAD = 28;
    const LINE = 24;
    const logo = await loadLogoImage();

    // Measure height dynamically
    const itemsHeight = bill.items.length * 36;
    const logoH = logo ? 84 : 0;
    const H = 380 + logoH + itemsHeight;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    let y = 24;
    if (logo) {
      const ratio = logo.width / logo.height;
      const drawW = Math.min(240, 74 * ratio);
      const drawH = drawW / ratio;
      ctx.drawImage(logo, (W - drawW) / 2, y, drawW, drawH);
      y += drawH + 14;
    }

    ctx.fillStyle = "#111111";
    ctx.textAlign = "center";
    ctx.font = "15px 'Plus Jakarta Sans', sans-serif";
    if (settings.bizAddr) {
      ctx.fillText(settings.bizAddr, W / 2, y);
      y += 20;
    }
    if (settings.bizPhone) {
      ctx.fillText("Ph: " + settings.bizPhone, W / 2, y);
      y += 20;
    }
    if (settings.bizGstin) {
      ctx.fillText("GSTIN: " + settings.bizGstin, W / 2, y);
      y += 20;
    }

    const drawDash = () => {
      y += 8;
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "#888888";
      ctx.beginPath();
      ctx.moveTo(PAD, y);
      ctx.lineTo(W - PAD, y);
      ctx.stroke();
      ctx.restore();
      y += 22;
    };

    drawDash();

    ctx.textAlign = "left";
    ctx.font = "bold 16px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("Inv: " + bill.invoiceNo, PAD, y);
    y += LINE;
    ctx.font = "15px 'Plus Jakarta Sans', sans-serif";
    const dateStr = new Date(bill.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    ctx.fillText("Date: " + dateStr, PAD, y);
    y += LINE;
    ctx.fillText("Customer: " + bill.customerName + (bill.customerPhone ? ` (${bill.customerPhone})` : ""), PAD, y);
    y += LINE;
    if (bill.staffName) {
      ctx.fillText("Staff: " + bill.staffName, PAD, y);
      y += LINE;
    }

    drawDash();

    // Table header
    ctx.font = "bold 15px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("Service", PAD, y);
    ctx.textAlign = "center";
    ctx.fillText("Qty", W - 130, y);
    ctx.textAlign = "right";
    ctx.fillText("Amt", W - PAD, y);
    y += 10;
    drawDash();

    ctx.font = "15px 'Plus Jakarta Sans', sans-serif";
    bill.items.forEach((i) => {
      ctx.textAlign = "left";
      const label = `${i.name} (${i.variant})`;
      const clipped = label.length > 32 ? label.slice(0, 31) + "…" : label;
      ctx.fillText(clipped, PAD, y);
      ctx.textAlign = "center";
      ctx.fillText(String(i.qty), W - 130, y);
      ctx.textAlign = "right";
      ctx.fillText(fmt(i.unitPrice * i.qty), W - PAD, y);
      y += 30;
    });

    drawDash();

    const drawRow = (left, right, bold = false, size = 16) => {
      ctx.font = `${bold ? "bold " : ""}${size}px 'Plus Jakarta Sans', sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(left, PAD, y);
      ctx.textAlign = "right";
      ctx.fillText(right, W - PAD, y);
      y += LINE;
    };

    drawRow("Subtotal", fmt(bill.subtotal));
    if (bill.discount > 0) drawRow("Discount", "-" + fmt(bill.discount));
    if (bill.gstAmt > 0) drawRow(`GST (${bill.gstRate}%)`, fmt(bill.gstAmt));
    y += 4;
    drawRow(`TOTAL (${bill.paymentMode})`, fmt(bill.grandTotal), true, 20);

    drawDash();

    ctx.textAlign = "center";
    ctx.font = "14px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#444444";
    ctx.fillText(settings.footerMsg || "Thank you for visiting!", W / 2, y);

    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  async function shareReceiptImage(bill) {
    showToast("Generating receipt image...");
    const blob = await generateReceiptImageBlob(bill);
    if (!blob) {
      showToast("Could not generate receipt image.");
      return;
    }

    const file = new File([blob], `${bill.invoiceNo}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `Invoice ${bill.invoiceNo}`,
          text: `${settings.bizName} — Invoice ${bill.invoiceNo} (${fmt(bill.grandTotal)})`
        });
        return;
      } catch {
        // User cancelled or share failed; fall through to preview modal
      }
    }

    const imgUrl = URL.createObjectURL(blob);
    const digits = (bill.customerPhone || "").replace(/\D/g, "");
    const waPhone = digits.length === 10 ? "91" + digits : digits;
    const waDirect = waPhone ? `https://wa.me/${waPhone}` : "https://wa.me/";

    openModal(
      `Thermal Receipt Image — ${bill.invoiceNo}`,
      `
      <div class="form-stack" style="align-items:center;">
        <img src="${imgUrl}" alt="Thermal Receipt" style="max-width:300px;width:100%;border:1px solid var(--border);border-radius:8px;" />
        <p class="muted-sm" style="text-align:center;">Click <strong>Copy Image &amp; Open WhatsApp</strong>, then press <strong>Ctrl+V</strong> in WhatsApp to send this image!</p>
        <div style="display:flex;gap:8px;width:100%;flex-wrap:wrap;">
          <button id="m-copy-wa" class="btn btn-primary" style="flex:1">Copy Image &amp; Open WhatsApp</button>
          <a href="${imgUrl}" download="${escapeHtml(bill.invoiceNo)}.png" class="btn btn-outline" style="text-decoration:none;">Download PNG</a>
        </div>
      </div>
      `
    );

    $("#m-copy-wa").onclick = async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showToast("Receipt image copied! Paste (Ctrl+V) in WhatsApp.");
      } catch {
        showToast("Download PNG and attach it in WhatsApp.");
      }
      window.open(waDirect, "_blank", "noopener");
    };
  }

  function openBillSuccessModal(bill) {
    openModal(
      `Bill Saved — ${bill.invoiceNo}`,
      `
      <div class="form-stack">
        <p><strong>Customer:</strong> ${escapeHtml(bill.customerName)}</p>
        <p><strong>Total:</strong> ${fmt(bill.grandTotal)} (${escapeHtml(bill.paymentMode)})</p>
        <div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">
          <button id="m-print-btn" class="btn btn-primary" style="flex:1">Print Receipt</button>
          <button id="m-wa-img-btn" class="btn btn-primary" style="flex:1">WhatsApp Image</button>
          <a href="${buildWhatsAppUrl(bill)}" target="_blank" rel="noopener" class="btn btn-outline" style="flex:1; text-decoration:none;">WhatsApp Text</a>
        </div>
      </div>
      `
    );
    $("#m-print-btn").onclick = () => {
      closeModal();
      printBill(bill);
    };
    $("#m-wa-img-btn").onclick = () => {
      shareReceiptImage(bill);
    };
  }

  // Bills History
  function renderBills() {
    const q = $("#bills-search").value.trim().toLowerCase();
    const dateFilter = $("#bills-filter-date").value;
    const payFilter = $("#bills-filter-pay").value;

    const now = new Date();
    const today = todayKey(now);
    const weekAgo = new Date(now.getTime() - 6 * 86400000);
    const monthPrefix = today.slice(0, 7);

    const list = bills.filter((b) => {
      if (dateFilter === "today" && b.dateKey !== today) return false;
      if (dateFilter === "week" && new Date(b.createdAt) < weekAgo) return false;
      if (dateFilter === "month" && !b.dateKey.startsWith(monthPrefix)) return false;
      if (payFilter !== "ALL" && b.paymentMode !== payFilter) return false;
      if (q) {
        const hay = `${b.invoiceNo} ${b.customerName} ${b.customerPhone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const wrap = $("#bills-list");
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-cart">No bills found for the selected filter.</div>`;
      return;
    }

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Invoice #</th>
            <th>Date &amp; Time</th>
            <th>Customer</th>
            <th>Items</th>
            <th>Payment</th>
            <th>Total</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map(
              (b) => `
              <tr>
                <td><strong>${escapeHtml(b.invoiceNo)}</strong></td>
                <td>${escapeHtml(
                  new Date(b.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
                )}</td>
                <td>${escapeHtml(b.customerName)}${
                b.customerPhone ? `<br><span class="muted-sm">${escapeHtml(b.customerPhone)}</span>` : ""
              }</td>
                <td>${b.items.reduce((s, i) => s + i.qty, 0)}</td>
                <td>${escapeHtml(b.paymentMode)}</td>
                <td><strong>${fmt(b.grandTotal)}</strong></td>
                <td>
                  <button class="btn btn-outline btn-sm" data-bill-edit="${escapeHtml(b.id)}">Edit</button>
                  <button class="btn btn-outline btn-sm" data-bill-print="${escapeHtml(b.id)}">Print</button>
                  <button class="btn btn-primary btn-sm" data-bill-img="${escapeHtml(b.id)}">WA Img</button>
                  <a class="btn btn-outline btn-sm" style="text-decoration:none" target="_blank" rel="noopener" href="${buildWhatsAppUrl(
                    b
                  )}">WA Text</a>
                  <button class="btn btn-danger btn-sm" data-bill-del="${escapeHtml(b.id)}">Del</button>
                </td>
              </tr>
            `
            )
            .join("")}
        </tbody>
      </table>
    `;
  }

  // Catalog Manager
  function renderCatalogManager() {
    $("#catalog-count").textContent = catalog.length;
    const q = $("#catalog-manage-search").value.trim().toLowerCase();
    const list = catalog.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );

    $("#catalog-table-wrap").innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th>Service Name</th>
            <th>Pricing</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map((s) => {
              const priceText = s.sizes
                ? `S: ${fmt(s.sizes.S)} | M: ${fmt(s.sizes.M)} | L: ${fmt(s.sizes.L)}`
                : `Reg: ${fmt(s.regular)} | Prem: ${fmt(s.premium)}`;
              return `
                <tr>
                  <td>${escapeHtml(s.category)}</td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td>${priceText}</td>
                  <td>
                    <button class="btn btn-outline btn-sm" data-edit-svc="${escapeHtml(s.id)}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-del-svc="${escapeHtml(s.id)}">Delete</button>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;
  }

  function openServiceModal(existing = null) {
    const isSizes = Boolean(existing?.sizes);
    openModal(
      existing ? "Edit Service" : "Add New Service",
      `
      <form id="svc-form" class="form-stack">
        <label>Category
          <input id="sf-cat" type="text" required value="${escapeHtml(existing?.category || "")}" placeholder="e.g. Facials" />
        </label>
        <label>Service Name
          <input id="sf-name" type="text" required value="${escapeHtml(existing?.name || "")}" placeholder="e.g. Hydra Facial" />
        </label>
        <label>Pricing Type
          <select id="sf-type">
            <option value="tier" ${!isSizes ? "selected" : ""}>Regular / Premium</option>
            <option value="sizes" ${isSizes ? "selected" : ""}>Small / Medium / Long</option>
          </select>
        </label>
        <div id="sf-tier-fields" class="${isSizes ? "hidden" : ""}" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <label>Regular Price (₹)
            <input id="sf-reg" type="number" min="0" value="${existing?.regular ?? 0}" />
          </label>
          <label>Premium Price (₹)
            <input id="sf-prem" type="number" min="0" value="${existing?.premium ?? 0}" />
          </label>
        </div>
        <div id="sf-size-fields" class="${!isSizes ? "hidden" : ""}" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <label>Small (₹)<input id="sf-s" type="number" min="0" value="${existing?.sizes?.S ?? 0}" /></label>
          <label>Medium (₹)<input id="sf-m" type="number" min="0" value="${existing?.sizes?.M ?? 0}" /></label>
          <label>Long (₹)<input id="sf-l" type="number" min="0" value="${existing?.sizes?.L ?? 0}" /></label>
        </div>
        <button type="submit" class="btn btn-primary">Save Service</button>
      </form>
      `
    );

    $("#sf-type").onchange = (e) => {
      const sz = e.target.value === "sizes";
      $("#sf-tier-fields").classList.toggle("hidden", sz);
      $("#sf-size-fields").classList.toggle("hidden", !sz);
    };

    $("#svc-form").onsubmit = (e) => {
      e.preventDefault();
      const cat = $("#sf-cat").value.trim();
      const name = $("#sf-name").value.trim();
      const type = $("#sf-type").value;
      const obj = {
        id: existing ? existing.id : "svc_" + Date.now(),
        category: cat,
        name
      };
      if (type === "sizes") {
        obj.sizes = {
          S: Number($("#sf-s").value || 0),
          M: Number($("#sf-m").value || 0),
          L: Number($("#sf-l").value || 0)
        };
      } else {
        obj.regular = Number($("#sf-reg").value || 0);
        obj.premium = Number($("#sf-prem").value || 0);
      }

      if (existing) {
        const idx = catalog.findIndex((x) => x.id === existing.id);
        if (idx !== -1) catalog[idx] = obj;
      } else {
        catalog.unshift(obj);
      }

      saveJSON(STORAGE_KEYS.CATALOG, catalog);
      closeModal();
      renderCategoryPills();
      renderServiceGrid();
      renderCatalogManager();
      showToast("Service saved");
    };
  }

  // Customers Directory
  function renderCustomers() {
    const q = $("#customers-search").value.trim().toLowerCase();
    const map = new Map();

    customers.forEach((c) => {
      if (!c.name || c.name === "Walk-in Customer") return;
      const key = `${c.name.toLowerCase()}__${c.phone || ""}`;
      if (!map.has(key)) {
        map.set(key, {
          id: c.id,
          name: c.name,
          phone: c.phone || "",
          notes: c.notes || "",
          visits: 0,
          spent: 0,
          lastDate: "-"
        });
      }
    });

    bills.forEach((b) => {
      if (!b.customerName || b.customerName === "Walk-in Customer") return;
      const key = `${b.customerName.toLowerCase()}__${b.customerPhone || ""}`;
      const prev = map.get(key) || {
        name: b.customerName,
        phone: b.customerPhone || "",
        notes: "",
        visits: 0,
        spent: 0,
        lastDate: b.dateKey
      };
      prev.visits += 1;
      prev.spent += Number(b.grandTotal || 0);
      if (prev.lastDate === "-" || b.dateKey > prev.lastDate) prev.lastDate = b.dateKey;
      map.set(key, prev);
    });

    const list = Array.from(map.values())
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q))
      .sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name));

    $("#customers-count").textContent = list.length;
    $("#customers-list").innerHTML = list.length
      ? `
      <table>
        <thead><tr><th>Customer</th><th>Phone</th><th>Visits</th><th>Total Spent</th><th>Last Visit</th><th>Action</th></tr></thead>
        <tbody>
          ${list
            .map(
              (c) => `
              <tr>
                <td><strong>${escapeHtml(c.name)}</strong>${
                  c.notes ? `<br><span class="muted-sm">${escapeHtml(c.notes)}</span>` : ""
                }</td>
                <td>${escapeHtml(c.phone || "-")}</td>
                <td>${c.visits}</td>
                <td><strong>${fmt(c.spent)}</strong></td>
                <td>${escapeHtml(c.lastDate)}</td>
                <td>
                  <button class="btn btn-primary btn-sm" data-cust-bill-name="${escapeHtml(c.name)}" data-cust-bill-phone="${escapeHtml(c.phone)}">New Bill</button>
                  ${
                    c.id && c.visits === 0
                      ? `<button class="btn btn-ghost btn-sm" data-cust-del="${escapeHtml(c.id)}">Delete</button>`
                      : ""
                  }
                </td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`
      : `<div class="empty-cart">No named customers saved yet.</div>`;
  }

  // Expenses Tracker
  function renderExpenses() {
    $("#expenses-list").innerHTML = expenses.length
      ? `
      <table>
        <thead><tr><th>Date</th><th>Category</th><th>Note</th><th>Amount</th><th>Action</th></tr></thead>
        <tbody>
          ${expenses
            .map(
              (ex) => `
              <tr>
                <td>${escapeHtml(ex.dateKey)}</td>
                <td><strong>${escapeHtml(ex.category)}</strong></td>
                <td>${escapeHtml(ex.note || "-")}</td>
                <td><strong>${fmt(ex.amount)}</strong></td>
                <td><button class="btn btn-danger btn-sm" data-exp-del="${escapeHtml(ex.id)}">Del</button></td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`
      : `<div class="empty-cart">No expenses recorded yet. Click "+ Add Expense" to track salon expenses.</div>`;
  }

  // Staff Selfie Attendance (HR)
  function stopCamera() {
    if (attStream) {
      attStream.getTracks().forEach((t) => t.stop());
      attStream = null;
    }
    const vid = $("#att-video");
    if (vid) vid.classList.add("hidden");
    const snapBtn = $("#btn-snap-save");
    if (snapBtn) snapBtn.classList.add("hidden");
  }

  async function startCamera() {
    const name = $("#att-staff-name").value.trim();
    if (!name) {
      showToast("Enter your Staff Name first.");
      $("#att-staff-name").focus();
      return;
    }
    try {
      stopCamera();
      attStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      const vid = $("#att-video");
      vid.srcObject = attStream;
      vid.classList.remove("hidden");
      $("#att-preview").classList.add("hidden");
      $("#att-placeholder").classList.add("hidden");
      $("#btn-snap-save").classList.remove("hidden");
    } catch {
      showToast("Camera blocked or unavailable. Use 'Upload / Phone Cam' instead.");
    }
  }

  function saveAttendanceRecord(photoDataUrl) {
    const name = $("#att-staff-name").value.trim();
    if (!name) {
      showToast("Enter your Staff Name first.");
      return;
    }
    const now = new Date();
    const rec = {
      id: "att_" + Date.now(),
      staffName: name,
      type: attType,
      dateKey: todayKey(now),
      timeStr: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      createdAt: now.toISOString(),
      photo: photoDataUrl
    };
    attendance.unshift(rec);
    saveJSON(STORAGE_KEYS.ATTENDANCE, attendance);
    syncAttendanceToSheet(rec);
    stopCamera();
    $("#att-preview").src = photoDataUrl;
    $("#att-preview").classList.remove("hidden");
    $("#att-placeholder").classList.add("hidden");
    renderAttendance();
    showToast(`${name} — ${attType} saved at ${rec.timeStr}`);
  }

  async function syncAttendanceToSheet(rec) {
    const url = (settings.sheetUrl || "").trim();
    if (!url) return;
    try {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "attendance",
          attendance: {
            id: rec.id,
            staffName: rec.staffName,
            type: rec.type,
            dateKey: rec.dateKey,
            timeStr: rec.timeStr,
            createdAt: rec.createdAt,
            hasPhoto: Boolean(rec.photo)
          }
        })
      });
    } catch {
      // ignore if offline
    }
  }

  function renderAttendance() {
    const filterDate = $("#att-filter-date").value;
    const list = attendance.filter((a) => !filterDate || a.dateKey === filterDate);
    $("#att-log-list").innerHTML = list.length
      ? `
      <table>
        <thead><tr><th>Selfie</th><th>Staff Name</th><th>Type</th><th>Date</th><th>Time</th><th>Action</th></tr></thead>
        <tbody>
          ${list
            .map(
              (a) => `
              <tr>
                <td><img src="${a.photo}" alt="Selfie" class="att-thumb" data-att-view="${escapeHtml(a.id)}" /></td>
                <td><strong>${escapeHtml(a.staffName)}</strong></td>
                <td>${escapeHtml(a.type)}</td>
                <td>${escapeHtml(a.dateKey)}</td>
                <td><strong>${escapeHtml(a.timeStr)}</strong></td>
                <td><button class="btn btn-danger btn-sm" data-att-del="${escapeHtml(a.id)}">Del</button></td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`
      : `<div class="empty-cart">No attendance records yet.</div>`;
  }

  // Reports
  function renderReports() {
    const today = todayKey();
    const monthPrefix = today.slice(0, 7);

    const todayBills = bills.filter((b) => b.dateKey === today);
    const monthBills = bills.filter((b) => b.dateKey.startsWith(monthPrefix));
    const monthExps = expenses.filter((e) => e.dateKey.startsWith(monthPrefix));

    const sum = (arr, field = "grandTotal") => arr.reduce((s, b) => s + Number(b[field] || 0), 0);

    const upi = sum(todayBills.filter((b) => b.paymentMode === "UPI"));
    const cash = sum(todayBills.filter((b) => b.paymentMode === "Cash"));
    const card = sum(todayBills.filter((b) => b.paymentMode === "Card"));

    const monthRev = sum(monthBills);
    const monthExpTotal = sum(monthExps, "amount");

    $("#rep-today-rev").textContent = fmt(sum(todayBills));
    $("#rep-today-count").textContent = `${todayBills.length} bills`;
    $("#rep-today-split").textContent = `${fmt(upi)} / ${fmt(cash)} / ${fmt(card)}`;
    $("#rep-month-rev").textContent = fmt(monthRev);
    $("#rep-month-count").textContent = `${monthBills.length} bills`;
    $("#rep-all-rev").textContent = fmt(sum(bills));
    $("#rep-all-count").textContent = `${bills.length} bills`;
    $("#rep-net-profit").textContent = fmt(monthRev - monthExpTotal);
    $("#rep-month-exp").textContent = `Expenses: ${fmt(monthExpTotal)}`;

    // Staff performance
    const staffMap = new Map();
    bills.forEach((b) => {
      const staff = (b.staffName || "").trim() || "Unassigned";
      const prev = staffMap.get(staff) || { staff, bills: 0, rev: 0 };
      prev.bills += 1;
      prev.rev += Number(b.grandTotal || 0);
      staffMap.set(staff, prev);
    });
    const staffList = Array.from(staffMap.values()).sort((a, b) => b.rev - a.rev);
    $("#staff-report-list").innerHTML = staffList.length
      ? `<table><thead><tr><th>Stylist / Staff</th><th>Bills</th><th>Revenue</th></tr></thead><tbody>${staffList
          .map((s) => `<tr><td><strong>${escapeHtml(s.staff)}</strong></td><td>${s.bills}</td><td><strong>${fmt(s.rev)}</strong></td></tr>`)
          .join("")}</tbody></table>`
      : `<div class="empty-cart">No staff data yet.</div>`;

    const svcMap = new Map();
    bills.forEach((b) => {
      b.items.forEach((i) => {
        const prev = svcMap.get(i.name) || { name: i.name, qty: 0, rev: 0 };
        prev.qty += i.qty;
        prev.rev += i.unitPrice * i.qty;
        svcMap.set(i.name, prev);
      });
    });

    const top = Array.from(svcMap.values())
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 15);

    $("#top-services-list").innerHTML = top.length
      ? `
      <table>
        <thead><tr><th>Service</th><th>Count</th><th>Revenue</th></tr></thead>
        <tbody>
          ${top
            .map(
              (t) =>
                `<tr><td>${escapeHtml(t.name)}</td><td>${t.qty}</td><td><strong>${fmt(t.rev)}</strong></td></tr>`
            )
            .join("")}
        </tbody>
      </table>`
      : `<div class="empty-cart">No sales data yet.</div>`;
  }

  // Settings
  function fillSettingsForm() {
    $("#set-biz-name").value = settings.bizName;
    $("#set-biz-sub").value = settings.bizSub;
    $("#set-biz-addr").value = settings.bizAddr;
    $("#set-biz-phone").value = settings.bizPhone;
    $("#set-biz-gstin").value = settings.bizGstin;
    $("#set-inv-prefix").value = settings.invPrefix;
    $("#set-print-mode").value = settings.printMode;
    $("#set-default-gst").value = String(settings.defaultGst || 0);
    $("#set-footer-msg").value = settings.footerMsg;
    $("#set-sheet-url").value = settings.sheetUrl || "";
  }

  // Header stats & customer autocomplete
  function refreshHeaderStats() {
    const today = todayKey();
    const todayBills = bills.filter((b) => b.dateKey === today);
    const total = todayBills.reduce((s, b) => s + Number(b.grandTotal || 0), 0);
    $("#today-quick-stat").textContent = `Today: ${fmt(total)} (${todayBills.length} bill${
      todayBills.length === 1 ? "" : "s"
    })`;
    $("#bills-count-badge").textContent = bills.length;
  }

  function refreshCustomerSuggestions() {
    const map = new Map();
    customers.forEach((c) => {
      if (c.name && c.name !== "Walk-in Customer") {
        if (!map.has(c.name)) map.set(c.name, c.phone || "");
      }
    });
    bills.forEach((b) => {
      if (b.customerName && b.customerName !== "Walk-in Customer") {
        if (!map.has(b.customerName)) map.set(b.customerName, b.customerPhone || "");
      }
    });
    $("#customer-suggestions").innerHTML = Array.from(map.keys())
      .slice(0, 50)
      .map((name) => `<option value="${escapeHtml(name)}"></option>`)
      .join("");
  }

  // Modal helpers
  function openModal(title, html) {
    $("#modal-title").textContent = title;
    $("#modal-body").innerHTML = html;
    $("#modal-backdrop").classList.remove("hidden");
  }

  function closeModal() {
    $("#modal-backdrop").classList.add("hidden");
    $("#modal-body").innerHTML = "";
  }

  // Event Bindings
  function bindEvents() {
    $$(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    $("#service-search").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      $("#clear-search").classList.toggle("hidden", !searchQuery);
      renderServiceGrid();
    });

    $("#clear-search").addEventListener("click", () => {
      searchQuery = "";
      $("#service-search").value = "";
      $("#clear-search").classList.add("hidden");
      renderServiceGrid();
      $("#service-search").focus();
    });

    $$(".aud-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeAudience = btn.dataset.aud;
        activeCategory = "All";
        $$(".aud-btn").forEach((b) => b.classList.toggle("active", b.dataset.aud === activeAudience));
        renderCategoryPills();
        renderServiceGrid();
      });
    });

    $$(".tier-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTier = btn.dataset.tier;
        $$(".tier-btn").forEach((b) => b.classList.toggle("active", b.dataset.tier === activeTier));
        renderServiceGrid();
      });
    });

    $("#category-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-pill");
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      renderCategoryPills();
      renderServiceGrid();
    });

    $("#service-grid").addEventListener("click", (e) => {
      const sizeBtn = e.target.closest("[data-size]");
      if (sizeBtn) {
        e.stopPropagation();
        addToCart(sizeBtn.dataset.addId, sizeBtn.dataset.size);
        return;
      }
      const card = e.target.closest("[data-add-id]");
      if (card) addToCart(card.dataset.addId);
    });

    $("#cart-items").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-qty-key]");
      if (!btn) return;
      updateQty(btn.dataset.qtyKey, Number(btn.dataset.delta));
    });

    $("#cart-items").addEventListener("change", (e) => {
      const inp = e.target.closest("[data-price-key]");
      if (!inp) return;
      const item = cart.find((i) => i.key === inp.dataset.priceKey);
      if (!item) return;
      item.unitPrice = Math.max(0, Number(inp.value || 0));
      renderCart();
    });

    $("#btn-cancel-edit").addEventListener("click", () => {
      clearCart();
      showToast("Edit cancelled");
    });

    ["#discount-val", "#discount-type", "#gst-rate"].forEach((sel) => {
      $(sel).addEventListener("input", renderCart);
      $(sel).addEventListener("change", renderCart);
    });

    $$(".pay-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        paymentMode = btn.dataset.pay;
        $$(".pay-btn").forEach((b) => b.classList.toggle("active", b.dataset.pay === paymentMode));
        updateCashBalance(computeTotals().grandTotal);
        if (paymentMode === "Cash" && $("#cash-given")) $("#cash-given").focus();
      });
    });

    $("#cash-given").addEventListener("input", () => {
      updateCashBalance(computeTotals().grandTotal);
    });

    $("#btn-clear-cart").addEventListener("click", clearCart);
    $("#btn-save-only").addEventListener("click", () => saveBill(false));
    $("#btn-save-print").addEventListener("click", () => saveBill(true));

    // Customer phone autofill from saved customers or past bills
    $("#cust-name").addEventListener("change", (e) => {
      const name = e.target.value.trim();
      const saved = customers.find((c) => c.name === name && c.phone);
      const match = saved ? { customerPhone: saved.phone } : bills.find((b) => b.customerName === name && b.customerPhone);
      if (match && !$("#cust-phone").value) $("#cust-phone").value = match.customerPhone;
    });

    // Mobile cart drawer
    $("#btn-open-cart-mobile").addEventListener("click", () => {
      $("#cart-pane").classList.add("mobile-open");
    });
    $("#btn-close-cart-mobile").addEventListener("click", () => {
      $("#cart-pane").classList.remove("mobile-open");
    });

    // Custom item
    $("#btn-custom-item").addEventListener("click", () => {
      openModal(
        "Add Custom Item / Product",
        `
        <form id="custom-item-form" class="form-stack">
          <label>Item / Service Name
            <input id="ci-name" type="text" required placeholder="e.g. Hair Serum / Special Package" />
          </label>
          <label>Price (₹)
            <input id="ci-price" type="number" min="1" required placeholder="500" />
          </label>
          <button type="submit" class="btn btn-primary">Add to Bill</button>
        </form>
        `
      );
      $("#ci-name").focus();
      $("#custom-item-form").onsubmit = (e) => {
        e.preventDefault();
        addCustomItemToCart($("#ci-name").value.trim(), $("#ci-price").value);
        closeModal();
      };
    });

    // Bills History actions
    ["#bills-search", "#bills-filter-date", "#bills-filter-pay"].forEach((sel) => {
      $(sel).addEventListener("input", renderBills);
      $(sel).addEventListener("change", renderBills);
    });

    $("#bills-list").addEventListener("click", (e) => {
      const eBtn = e.target.closest("[data-bill-edit]");
      if (eBtn) {
        loadBillForEdit(eBtn.dataset.billEdit);
        return;
      }
      const imgBtn = e.target.closest("[data-bill-img]");
      if (imgBtn) {
        const b = bills.find((x) => x.id === imgBtn.dataset.billImg);
        if (b) shareReceiptImage(b);
        return;
      }
      const pBtn = e.target.closest("[data-bill-print]");
      if (pBtn) {
        const b = bills.find((x) => x.id === pBtn.dataset.billPrint);
        if (b) printBill(b);
        return;
      }
      const dBtn = e.target.closest("[data-bill-del]");
      if (dBtn) {
        if (!confirm("Delete this bill permanently?")) return;
        const targetBill = bills.find((x) => x.id === dBtn.dataset.billDel);
        bills = bills.filter((x) => x.id !== dBtn.dataset.billDel);
        saveJSON(STORAGE_KEYS.BILLS, bills);
        if (targetBill) syncBillToSheet(targetBill, "delete");
        refreshHeaderStats();
        renderBills();
        showToast("Bill deleted");
      }
    });

    // Customers actions
    $("#customers-search").addEventListener("input", renderCustomers);
    $("#btn-add-customer").addEventListener("click", () => {
      openModal(
        "Add Customer",
        `
        <form id="cust-form" class="form-stack">
          <label>Customer Name<input id="new-cust-name" type="text" required placeholder="e.g. Priya Sharma" /></label>
          <label>Mobile Number<input id="new-cust-phone" type="tel" maxlength="15" placeholder="10-digit mobile (optional)" /></label>
          <label>Notes<input id="new-cust-notes" type="text" placeholder="Optional preferences or notes" /></label>
          <button type="submit" class="btn btn-primary">Save Customer</button>
        </form>`
      );
      $("#new-cust-name").focus();
      $("#cust-form").onsubmit = (ev) => {
        ev.preventDefault();
        const name = $("#new-cust-name").value.trim();
        const phone = $("#new-cust-phone").value.trim();
        const notes = $("#new-cust-notes").value.trim();
        if (!name) return;

        const duplicate = customers.some(
          (c) => c.name.toLowerCase() === name.toLowerCase() && (c.phone || "") === phone
        );
        if (duplicate) {
          showToast("Customer already exists");
          return;
        }

        customers.unshift({
          id: "cust_" + Date.now(),
          name,
          phone,
          notes,
          createdAt: new Date().toISOString()
        });
        saveJSON(STORAGE_KEYS.CUSTOMERS, customers);
        refreshCustomerSuggestions();
        closeModal();
        renderCustomers();
        showToast("Customer added");
      };
    });

    $("#customers-list").addEventListener("click", (e) => {
      const del = e.target.closest("[data-cust-del]");
      if (del) {
        customers = customers.filter((c) => c.id !== del.dataset.custDel);
        saveJSON(STORAGE_KEYS.CUSTOMERS, customers);
        refreshCustomerSuggestions();
        renderCustomers();
        showToast("Customer deleted");
        return;
      }
      const btn = e.target.closest("[data-cust-bill-name]");
      if (!btn) return;
      clearCart();
      $("#cust-name").value = btn.dataset.custBillName;
      $("#cust-phone").value = btn.dataset.custBillPhone || "";
      switchTab("pos");
      $("#cart-pane").classList.add("mobile-open");
    });

    // Expenses actions
    $("#btn-add-expense").addEventListener("click", () => {
      openModal(
        "Add Expense",
        `
        <form id="exp-form" class="form-stack">
          <label>Date<input id="ex-date" type="date" required value="${todayKey()}" /></label>
          <label>Category
            <select id="ex-cat">
              <option value="Salon Products">Salon Products</option>
              <option value="Staff / Advance">Staff / Advance</option>
              <option value="Rent / Electricity">Rent / Electricity</option>
              <option value="Tea / Snacks">Tea / Snacks</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label>Amount (₹)<input id="ex-amt" type="number" min="1" required placeholder="500" /></label>
          <label>Note<input id="ex-note" type="text" placeholder="Optional details" /></label>
          <button type="submit" class="btn btn-primary">Save Expense</button>
        </form>`
      );
      $("#exp-form").onsubmit = (ev) => {
        ev.preventDefault();
        expenses.unshift({
          id: "ex_" + Date.now(),
          dateKey: $("#ex-date").value || todayKey(),
          category: $("#ex-cat").value,
          amount: Number($("#ex-amt").value || 0),
          note: $("#ex-note").value.trim()
        });
        saveJSON(STORAGE_KEYS.EXPENSES, expenses);
        closeModal();
        renderExpenses();
        showToast("Expense saved");
      };
    });

    $("#expenses-list").addEventListener("click", (e) => {
      const del = e.target.closest("[data-exp-del]");
      if (!del) return;
      expenses = expenses.filter((x) => x.id !== del.dataset.expDel);
      saveJSON(STORAGE_KEYS.EXPENSES, expenses);
      renderExpenses();
      showToast("Expense deleted");
    });

    // Catalog manager actions
    $("#catalog-manage-search").addEventListener("input", renderCatalogManager);
    $("#btn-add-service").addEventListener("click", () => openServiceModal(null));
    $("#btn-reset-catalog").addEventListener("click", () => {
      if (!confirm("Reset service catalog to default Purple Haze menu?")) return;
      catalog = structuredClone(window.DEFAULT_CATALOG || []);
      saveJSON(STORAGE_KEYS.CATALOG, catalog);
      renderCategoryPills();
      renderServiceGrid();
      renderCatalogManager();
      showToast("Catalog reset to default");
    });

    $("#catalog-table-wrap").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-svc]");
      if (editBtn) {
        const svc = catalog.find((x) => x.id === editBtn.dataset.editSvc);
        if (svc) openServiceModal(svc);
        return;
      }
      const delBtn = e.target.closest("[data-del-svc]");
      if (delBtn) {
        if (!confirm("Delete this service?")) return;
        catalog = catalog.filter((x) => x.id !== delBtn.dataset.delSvc);
        saveJSON(STORAGE_KEYS.CATALOG, catalog);
        renderCategoryPills();
        renderServiceGrid();
        renderCatalogManager();
        showToast("Service deleted");
      }
    });

    // Attendance actions
    $$(".att-type-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        attType = btn.dataset.attType;
        $$(".att-type-btn").forEach((b) => b.classList.toggle("active", b.dataset.attType === attType));
      });
    });

    $("#btn-start-cam").addEventListener("click", startCamera);

    $("#btn-snap-save").addEventListener("click", () => {
      const vid = $("#att-video");
      if (!vid.videoWidth) return;
      const canvas = $("#att-canvas");
      const w = 320;
      const h = Math.round((vid.videoHeight / vid.videoWidth) * w) || 240;
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(vid, 0, 0, w, h);
      saveAttendanceRecord(canvas.toDataURL("image/jpeg", 0.65));
    });

    $("#att-file-input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      const reader = new FileReader();
      reader.onload = () => {
        img.onload = () => {
          const canvas = $("#att-canvas");
          const w = 320;
          const h = Math.round((img.height / img.width) * w) || 240;
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          saveAttendanceRecord(canvas.toDataURL("image/jpeg", 0.65));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    });

    $("#att-filter-date").addEventListener("change", renderAttendance);

    $("#att-log-list").addEventListener("click", (e) => {
      const view = e.target.closest("[data-att-view]");
      if (view) {
        const rec = attendance.find((a) => a.id === view.dataset.attView);
        if (rec) {
          openModal(
            `${rec.staffName} — ${rec.type}`,
            `<img src="${rec.photo}" alt="Selfie" style="width:100%;border-radius:10px;margin-bottom:8px;" />
             <p><strong>Date:</strong> ${escapeHtml(rec.dateKey)} &nbsp; <strong>Time:</strong> ${escapeHtml(rec.timeStr)}</p>`
          );
        }
        return;
      }
      const del = e.target.closest("[data-att-del]");
      if (del) {
        if (!confirm("Delete this attendance entry?")) return;
        attendance = attendance.filter((a) => a.id !== del.dataset.attDel);
        saveJSON(STORAGE_KEYS.ATTENDANCE, attendance);
        renderAttendance();
      }
    });

    $("#btn-export-att-csv").addEventListener("click", () => {
      const rows = [["StaffName", "Type", "Date", "Time", "Timestamp"]];
      attendance.forEach((a) => rows.push([a.staffName, a.type, a.dateKey, a.timeStr, a.createdAt]));
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
      downloadFile(`purple-haze-attendance-${todayKey()}.csv`, csv, "text/csv");
    });

    // Reports & Backup
    $("#btn-export-csv").addEventListener("click", () => {
      const rows = [
        ["InvoiceNo", "Date", "Customer", "Phone", "Staff", "PaymentMode", "Subtotal", "Discount", "GST", "GrandTotal", "Items"]
      ];
      bills.forEach((b) => {
        const itemsStr = b.items.map((i) => `${i.name}(${i.variant})x${i.qty}`).join("; ");
        rows.push([
          b.invoiceNo,
          b.createdAt,
          b.customerName,
          b.customerPhone,
          b.staffName,
          b.paymentMode,
          b.subtotal,
          b.discount,
          b.gstAmt,
          b.grandTotal,
          itemsStr
        ]);
      });
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
      downloadFile(`purple-haze-bills-${todayKey()}.csv`, csv, "text/csv");
    });

    $("#btn-export-json").addEventListener("click", () => {
      const payload = JSON.stringify({ catalog, bills, customers, expenses, settings }, null, 2);
      downloadFile(`purple-haze-backup-${todayKey()}.json`, payload, "application/json");
    });

    $("#input-import-json").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (Array.isArray(data.catalog)) {
            catalog = data.catalog;
            saveJSON(STORAGE_KEYS.CATALOG, catalog);
          }
          if (Array.isArray(data.bills)) {
            bills = data.bills;
            saveJSON(STORAGE_KEYS.BILLS, bills);
          }
          if (Array.isArray(data.customers)) {
            customers = data.customers;
            saveJSON(STORAGE_KEYS.CUSTOMERS, customers);
          }
          if (Array.isArray(data.expenses)) {
            expenses = data.expenses;
            saveJSON(STORAGE_KEYS.EXPENSES, expenses);
          }
          if (data.settings) {
            settings = { ...DEFAULT_SETTINGS, ...data.settings };
            saveJSON(STORAGE_KEYS.SETTINGS, settings);
          }
          refreshHeaderStats();
          refreshCustomerSuggestions();
          renderCategoryPills();
          renderServiceGrid();
          renderCustomers();
          renderReports();
          showToast("Backup restored successfully");
        } catch {
          showToast("Invalid backup JSON file");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    // Settings
    $("#settings-form").addEventListener("submit", (e) => {
      e.preventDefault();
      settings = {
        bizName: $("#set-biz-name").value.trim() || "Purple Haze",
        bizSub: $("#set-biz-sub").value.trim(),
        bizAddr: $("#set-biz-addr").value.trim(),
        bizPhone: $("#set-biz-phone").value.trim(),
        bizGstin: $("#set-biz-gstin").value.trim(),
        invPrefix: $("#set-inv-prefix").value.trim() || "PH",
        printMode: $("#set-print-mode").value,
        defaultGst: Number($("#set-default-gst").value || 0),
        footerMsg: $("#set-footer-msg").value.trim(),
        sheetUrl: $("#set-sheet-url").value.trim()
      };
      saveJSON(STORAGE_KEYS.SETTINGS, settings);
      $("#gst-rate").value = String(settings.defaultGst);
      renderCart();
      showToast("Settings saved");
    });

    $("#btn-sync-all-sheet").addEventListener("click", async () => {
      const url = ($("#set-sheet-url").value || settings.sheetUrl || "").trim();
      if (!url) {
        showToast("Paste your Google Sheet Web App URL first.");
        return;
      }
      settings.sheetUrl = url;
      saveJSON(STORAGE_KEYS.SETTINGS, settings);
      if (!bills.length) {
        showToast("No bills to sync.");
        return;
      }
      showToast(`Syncing ${bills.length} bills to Google Sheet...`);
      for (const b of bills) {
        await syncBillToSheet(b, "upsert");
      }
      showToast("All bills synced to Google Sheet!");
    });

    // Modal close & Keyboard shortcuts
    $("#modal-close").addEventListener("click", closeModal);
    $("#modal-backdrop").addEventListener("click", (e) => {
      if (e.target === $("#modal-backdrop")) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "/" && document.activeElement.tagName !== "INPUT" && activeTab === "pos") {
        e.preventDefault();
        $("#service-search").focus();
      }
    });
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Init
  function init() {
    $("#gst-rate").value = String(settings.defaultGst || 0);
    refreshHeaderStats();
    refreshCustomerSuggestions();
    renderCategoryPills();
    renderServiceGrid();
    renderCart();
    bindEvents();
    switchTab("pos");

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }

  init();
})();
