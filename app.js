// Interactive frontend controller for VietCraft & OCOP Cooperative Portal.
// Renders the 4 Vietnamese heritage & 5-Star OCOP products with photography, Direct FOB vs
// Middleman comparison, Interactive Flat World Map + Global Landed-Cost Calculator across
// 5 continents & 12 countries, 4 cooperative capacity cards, Quick View, and AES-256-GCM Buyer Vault.
import {
  COOPERATIVES,
  EXPORT_PROGRAMS,
  PORTAL_INFO,
  PRODUCTS,
  getArtisanCapacity,
  getCooperativeCatalog,
} from "./catalog.js";
import {
  CONTINENTS,
  ORIGIN_HUB,
  SAMPLE_SHIPMENTS,
  SHIPMENT_STAGES,
  SHIPPING_COUNTRIES,
  calculateLandedCost,
} from "./shipping.js";
import { BuyerVault } from "./vault.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function formatUsd(amount) {
  return `$${Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getTariffTierClass(rate) {
  if (rate <= 0) return "fta0";
  if (rate <= 0.05) return "mid";
  return "high";
}

export class PortalApp {
  constructor() {
    this.activeCategory = "all";
    this.activeContinent = "all";
    this.selectedProductId = null;

    // World Map & Landed-Cost Estimator state
    this.calcSku = "BT-CELADON-01";
    this.calcCountry = "DE";
    this.calcQty = 50;
    this.calcMode = "sea";

    // Encrypted Buyer Profile Vault (local Web Crypto AES-256-GCM)
    this.vault = new BuyerVault();

    // Live Shipment Tracker & Session Appointment Scheduler state
    this.activeTrackingCode = "VO-2026-DE88";
    this.appointments = [];
  }

  init() {
    this.bindFilters();
    this.bindModal();
    this.initCalculator();
    this.initVaultUi();
    this.initTrackerUi();
    this.initSchedulerUi();
    this.renderMetrics();
    this.renderProducts();
    this.renderCooperatives();
    this.renderPrograms();
    this.renderWorldMap();
    this.renderLandedCost();
    this.renderTracker();
    this.renderAppointments();
  }

  bindFilters() {
    const buttons = document.querySelectorAll("[data-category]");
    for (const button of buttons) {
      button.addEventListener("click", () => {
        this.activeCategory = button.dataset.category || "all";
        for (const item of buttons) {
          item.classList.toggle("active", item === button);
        }
        this.renderProducts();
      });
    }
  }

  bindModal() {
    const closeBtn = document.querySelector("#quick-view-close");
    const backdrop = document.querySelector("#quick-view-backdrop");
    const qvCalcBtn = document.querySelector("#qv-calc-btn");

    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeQuickView());
    }
    if (backdrop) {
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
          this.closeQuickView();
        }
      });
    }
    if (qvCalcBtn) {
      qvCalcBtn.addEventListener("click", () => {
        const sku = this.selectedProductId || this.calcSku;
        this.closeQuickView();
        this.focusCalculatorForSku(sku);
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.closeQuickView();
        this.closeVaultModal();
      }
    });
  }

  focusCalculatorForSku(sku) {
    this.calcSku = sku;
    const skuSelect = document.querySelector("#calc-sku");
    if (skuSelect) skuSelect.value = sku;
    this.renderLandedCost();
    this.renderWorldMap();
    const mapSection = document.querySelector("#world-export-section");
    if (mapSection) {
      mapSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  initCalculator() {
    const continentBar = document.querySelector("#continent-filter-bar");
    if (continentBar) {
      continentBar.innerHTML = CONTINENTS.map((c) => `
        <button type="button" class="filter-btn ${c.id === this.activeContinent ? "active" : ""}" data-continent="${c.id}">
          ${c.label}
        </button>
      `).join("");

      const continentBtns = continentBar.querySelectorAll("[data-continent]");
      for (const btn of continentBtns) {
        btn.addEventListener("click", () => {
          this.activeContinent = btn.dataset.continent || "all";
          for (const b of continentBtns) {
            b.classList.toggle("active", b === btn);
          }
          // If current country is not in the chosen continent, select the first country in that continent
          if (this.activeContinent !== "all") {
            const firstInContinent = SHIPPING_COUNTRIES.find((c) => c.continent === this.activeContinent);
            if (firstInContinent && SHIPPING_COUNTRIES.find((c) => c.code === this.calcCountry)?.continent !== this.activeContinent) {
              this.setDestinationCountry(firstInContinent.code);
              return;
            }
          }
          this.renderWorldMap();
        });
      }
    }

    const skuSelect = document.querySelector("#calc-sku");
    if (skuSelect) {
      skuSelect.innerHTML = PRODUCTS.map((p) => (
        `<option value="${p.id}">${p.name} (${p.fobPriceLabel} · ${p.unitWeightKg} kg/${p.fobUnit})</option>`
      )).join("");
      skuSelect.value = this.calcSku;
      skuSelect.addEventListener("change", () => {
        this.calcSku = skuSelect.value;
        this.renderLandedCost();
        this.renderWorldMap();
      });
    }

    const countrySelect = document.querySelector("#calc-country");
    if (countrySelect) {
      const grouped = CONTINENTS.filter((c) => c.id !== "all").map((cont) => {
        const items = SHIPPING_COUNTRIES.filter((c) => c.continent === cont.id);
        return `
          <optgroup label="${cont.id}">
            ${items.map((c) => `<option value="${c.code}">${c.flag} ${c.name} (${c.code}) · ${Math.round(c.tariffRate * 1000) / 10}% duty</option>`).join("")}
          </optgroup>
        `;
      }).join("");
      countrySelect.innerHTML = grouped;
      countrySelect.value = this.calcCountry;
      countrySelect.addEventListener("change", () => {
        this.setDestinationCountry(countrySelect.value);
      });
    }

    const qtyInput = document.querySelector("#calc-qty");
    if (qtyInput) {
      qtyInput.value = String(this.calcQty);
      qtyInput.addEventListener("input", () => {
        const parsed = parseInt(qtyInput.value, 10);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100000) {
          this.calcQty = parsed;
          this.renderLandedCost();
        }
      });
    }

    const modeBtns = document.querySelectorAll("[data-mode]");
    for (const btn of modeBtns) {
      btn.addEventListener("click", () => {
        this.calcMode = btn.dataset.mode === "air" ? "air" : "sea";
        for (const b of modeBtns) {
          b.classList.toggle("active", b === btn);
        }
        this.renderWorldMap();
        this.renderLandedCost();
      });
    }
  }

  setDestinationCountry(countryCode) {
    const found = SHIPPING_COUNTRIES.find((c) => c.code === countryCode);
    if (!found) return;
    this.calcCountry = found.code;
    const countrySelect = document.querySelector("#calc-country");
    if (countrySelect) countrySelect.value = found.code;
    this.renderWorldMap();
    this.renderLandedCost();
  }

  renderWorldMap() {
    const nodesLayer = document.querySelector("#map-nodes-layer");
    const routeLayer = document.querySelector("#map-route-layer");
    if (!nodesLayer || !routeLayer) return;

    const selected = SHIPPING_COUNTRIES.find((c) => c.code === this.calcCountry) || SHIPPING_COUNTRIES[0];

    // 1. Draw glowing curved Bezier route from Vietnam to selected country
    const ox = ORIGIN_HUB.mapX;
    const oy = ORIGIN_HUB.mapY;
    const dx = selected.mapX;
    const dy = selected.mapY;
    const midX = (ox + dx) / 2;
    const dist = Math.hypot(dx - ox, dy - oy);
    const arcLift = Math.min(135, Math.max(42, dist * 0.28));
    const ctrlY = Math.min(oy, dy) - arcLift;
    const pathD = `M ${ox} ${oy} Q ${midX} ${ctrlY} ${dx} ${dy}`;

    const modeTag = this.calcMode === "air"
      ? `✈ Air Express · ${selected.airDays}`
      : `🚢 Sea LCL · ${selected.seaDays}`;

    // Quadratic Bezier midpoint at t=0.5
    const labelX = 0.25 * ox + 0.5 * midX + 0.25 * dx;
    const labelY = 0.25 * oy + 0.5 * ctrlY + 0.25 * dy;
    const badgeWidth = Math.max(122, modeTag.length * 6.4 + 18);

    routeLayer.innerHTML = `
      <path d="${pathD}" class="map-route-halo" fill="none" stroke="url(#routeGlowGrad)" stroke-width="6" stroke-linecap="round" opacity="0.22"/>
      <path d="${pathD}" class="map-route-line ${this.calcMode}" fill="none" stroke="url(#routeGlowGrad)" stroke-width="2.8" stroke-linecap="round" filter="url(#routeShadow)"/>
      <g transform="translate(${labelX - badgeWidth / 2}, ${Math.max(12, labelY - 12)})">
        <rect width="${badgeWidth}" height="22" rx="11" fill="rgba(255, 255, 255, 0.96)" stroke="rgba(15, 118, 110, 0.32)" stroke-width="1"/>
        <text x="${badgeWidth / 2}" y="14.5" text-anchor="middle" fill="#0F766E" font-size="10" font-weight="700">${modeTag}</text>
      </g>
    `;

    // 2. Render 12 interactive clickable country nodes
    nodesLayer.innerHTML = "";
    for (const country of SHIPPING_COUNTRIES) {
      const isSelected = country.code === selected.code;
      const isDimmed = this.activeContinent !== "all" && country.continent !== this.activeContinent;
      const tier = getTariffTierClass(country.tariffRate);

      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", `map-country-node tier-${tier} ${isSelected ? "selected" : ""} ${isDimmed ? "dimmed" : ""}`);
      g.setAttribute("transform", `translate(${country.mapX}, ${country.mapY})`);
      g.setAttribute("role", "button");
      g.setAttribute("tabindex", "0");
      g.setAttribute("aria-label", `${country.name} (${country.code}), ${country.tradeAgreement}`);
      g.dataset.countryCode = country.code;

      if (isSelected) {
        const ring = document.createElementNS(SVG_NS, "circle");
        ring.setAttribute("r", "15");
        ring.setAttribute("class", "node-active-ring");
        g.appendChild(ring);
      }

      const halo = document.createElementNS(SVG_NS, "circle");
      halo.setAttribute("r", isSelected ? "9" : "7");
      halo.setAttribute("class", "node-halo");
      g.appendChild(halo);

      const dot = document.createElementNS(SVG_NS, "circle");
      dot.setAttribute("r", isSelected ? "5.5" : "4.2");
      dot.setAttribute("class", "node-core");
      g.appendChild(dot);

      const labelBg = document.createElementNS(SVG_NS, "rect");
      const textStr = isSelected ? `${country.code} · ${Math.round(country.tariffRate * 1000) / 10}%` : country.code;
      const w = isSelected ? 64 : 26;
      const offsetY = country.code === "NL" ? -22 : (country.code === "FR" ? 10 : -20);
      labelBg.setAttribute("x", String(-w / 2));
      labelBg.setAttribute("y", String(offsetY));
      labelBg.setAttribute("width", String(w));
      labelBg.setAttribute("height", "16");
      labelBg.setAttribute("rx", "8");
      labelBg.setAttribute("class", "node-pill-bg");
      g.appendChild(labelBg);

      const txt = document.createElementNS(SVG_NS, "text");
      txt.setAttribute("x", "0");
      txt.setAttribute("y", String(offsetY + 11.2));
      txt.setAttribute("text-anchor", "middle");
      txt.setAttribute("class", "node-pill-text");
      txt.textContent = textStr;
      g.appendChild(txt);

      const activate = () => this.setDestinationCountry(country.code);
      g.addEventListener("click", activate);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });

      nodesLayer.appendChild(g);
    }
  }

  renderLandedCost() {
    const panel = document.querySelector("#landed-cost-panel");
    const badge = document.querySelector("#active-corridor-badge");
    if (!panel) return;

    const res = calculateLandedCost({
      sku: this.calcSku,
      countryCode: this.calcCountry,
      quantity: this.calcQty,
      shippingMode: this.calcMode,
    });

    if (!res.ok) {
      panel.innerHTML = `<div class="calc-error">${res.reason}</div>`;
      return;
    }

    if (badge) {
      badge.textContent = `Vietnam → ${res.countryFlag} ${res.countryName} · ${res.tariffRatePct === 0 ? "0% Duty FTA" : `${res.tariffRatePct}% Tariff`}`;
    }

    panel.innerHTML = `
      <div class="ledger-header">
        <div class="ledger-route">
          <span class="ledger-route-title">${res.countryFlag} ${res.countryName} (${res.continent}) · ${res.shippingModeLabel} (${res.transitDays})</span>
          <span class="ledger-route-sub">${res.departurePort} → ${res.destinationHub} · Total Weight: <strong>${res.totalWeightKg.toLocaleString("en-US")} kg</strong></span>
          <span class="ledger-carriers">${res.shippingMode === "air" ? "✈ Partner Airlines:" : "🚢 Ocean Carriers:"} <strong>${res.carriers}</strong></span>
        </div>
        <span class="agreement-pill ${res.tariffRatePct === 0 ? "zero-duty" : ""}">${res.tradeAgreement}</span>
      </div>

      <div class="ledger-grid">
        <div class="ledger-breakdown">
          <div class="ledger-row">
            <span>Direct Cooperative FOB (${res.quantity.toLocaleString("en-US")} × ${formatUsd(res.unitFobUsd)}/${res.fobUnit})</span>
            <strong>${formatUsd(res.fobSubtotalUsd)}</strong>
          </div>
          <div class="ledger-row">
            <span>${res.shippingModeLabel} Freight &amp; Port/Airport Handling (${res.totalWeightKg} kg)</span>
            <strong>${formatUsd(res.freightUsd)}</strong>
          </div>
          <div class="ledger-row">
            <span>Export Cargo Insurance (1.5% CIF)</span>
            <strong>${formatUsd(res.insuranceUsd)}</strong>
          </div>
          <div class="ledger-row ${res.tariffRatePct === 0 ? "highlight-zero" : ""}">
            <span>Import Customs Tariff (${res.tariffRatePct}% · ${res.tradeAgreement})</span>
            <strong>${res.tariffRatePct === 0 ? "$0.00 (0% FTA)" : formatUsd(res.customsTariffUsd)}</strong>
          </div>
          <div class="ledger-row">
            <span>Export Compliance &amp; Clearance (${res.complianceLabel})</span>
            <strong>${formatUsd(res.complianceFeeUsd)}</strong>
          </div>
          <div class="ledger-total-row">
            <div>
              <span class="total-label">Total Landed Cost (${res.countryCode})</span>
              <span class="unit-sub">Unit Landed: <strong>${formatUsd(res.unitLandedUsd)} / ${res.fobUnit}</strong></span>
            </div>
            <strong class="total-figure">${formatUsd(res.totalLandedUsd)}</strong>
          </div>
        </div>

        <div class="ledger-impact-col">
          <div class="impact-stat-card savings">
            <span class="stat-k">vs. Traditional Middleman Channel</span>
            <div class="stat-compare-line">
              <span class="strike-price">${formatUsd(res.middlemanTotalUsd)}</span>
              <span class="savings-pill">-${res.buyerSavingsPct}%</span>
            </div>
            <div class="stat-v celadon">Save ${formatUsd(res.buyerSavingsUsd)}</div>
            <span class="stat-note">Transparent direct-to-cooperative export pricing</span>
          </div>

          <div class="impact-stat-card artisan">
            <span class="stat-k">Direct to Vietnamese Artisans / Farmers</span>
            <div class="stat-v gold">${formatUsd(res.directToArtisanUsd)}</div>
            <span class="stat-note">Verified farmgate &amp; kiln payout retained in Vietnam</span>
          </div>
        </div>
      </div>
    `;
  }

  /* =========================================================
     ENCRYPTED BUYER PROFILE VAULT (WEB CRYPTO AES-256-GCM)
     ========================================================= */
  initVaultUi() {
    const authBtn = document.querySelector("#buyer-auth-btn");
    const backdrop = document.querySelector("#vault-modal-backdrop");
    const closeBtn = document.querySelector("#vault-modal-close");
    const unlockForm = document.querySelector("#vault-unlock-form");
    const profileForm = document.querySelector("#vault-profile-form");
    const switchCreateBtn = document.querySelector("#vault-switch-create");
    const lockBtn = document.querySelector("#vault-lock-btn");
    const wipeBtn = document.querySelector("#vault-wipe-btn");
    const vaultCountry = document.querySelector("#vault-country");

    if (vaultCountry) {
      vaultCountry.innerHTML = SHIPPING_COUNTRIES.map((c) => (
        `<option value="${c.code}">${c.flag} ${c.name} (${c.continent})</option>`
      )).join("");
      vaultCountry.value = this.calcCountry;
    }

    if (authBtn) {
      authBtn.addEventListener("click", () => this.openVaultModal());
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeVaultModal());
    }
    if (backdrop) {
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) this.closeVaultModal();
      });
    }

    if (switchCreateBtn) {
      switchCreateBtn.addEventListener("click", () => {
        this.showVaultCreateMode(true);
      });
    }

    if (unlockForm) {
      unlockForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = document.querySelector("#vault-unlock-email")?.value || "";
        const pass = document.querySelector("#vault-unlock-pass")?.value || "";
        try {
          const result = await this.vault.unlock({ email, passphrase: pass });
          this.setVaultFeedback("Vault decrypted locally via AES-256-GCM. Destination synced to World Map.", "success");
          this.syncVaultStateToUi();
          if (result.profile && result.profile.countryCode) {
            this.setDestinationCountry(result.profile.countryCode);
          }
        } catch (err) {
          this.setVaultFeedback(err.message || "Could not unlock vault.", "error");
        }
      });
    }

    if (profileForm) {
      profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = document.querySelector("#vault-email")?.value || "";
        const pass = document.querySelector("#vault-pass")?.value || "";
        const fullName = document.querySelector("#vault-fullname")?.value || "";
        const phone = document.querySelector("#vault-phone")?.value || "";
        const countryCode = document.querySelector("#vault-country")?.value || "DE";
        const address = document.querySelector("#vault-address")?.value || "";

        try {
          await this.vault.saveEncryptedProfile({
            email,
            passphrase: pass,
            fullName,
            phone,
            countryCode,
            address,
          });
          this.setVaultFeedback("Profile encrypted with AES-256-GCM and stored locally (Zero plaintext PII in localStorage, Zero PII to AI).", "success");
          this.syncVaultStateToUi();
          this.setDestinationCountry(countryCode);
        } catch (err) {
          this.setVaultFeedback(err.message || "Encryption failed.", "error");
        }
      });
    }

    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        this.vault.lock();
        this.setVaultFeedback("Vault locked. Decrypted phone & address cleared from memory.", "info");
        this.syncVaultStateToUi();
      });
    }

    if (wipeBtn) {
      wipeBtn.addEventListener("click", () => {
        this.vault.wipe();
        this.setVaultFeedback("All encrypted vault data wiped from this browser.", "info");
        this.syncVaultStateToUi();
      });
    }

    this.updateTopBarAuthButton();
  }

  setVaultFeedback(message, type = "info") {
    const el = document.querySelector("#vault-feedback");
    if (!el) return;
    if (!message) {
      el.textContent = "";
      el.className = "vault-feedback";
      return;
    }
    el.textContent = message;
    el.className = `vault-feedback visible ${type}`;
  }

  openVaultModal() {
    const backdrop = document.querySelector("#vault-modal-backdrop");
    if (!backdrop) return;
    this.setVaultFeedback("");
    this.syncVaultStateToUi();
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  closeVaultModal() {
    const backdrop = document.querySelector("#vault-modal-backdrop");
    if (!backdrop) return;
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
  }

  showVaultCreateMode(resetFields = false) {
    const unlockForm = document.querySelector("#vault-unlock-form");
    const profileForm = document.querySelector("#vault-profile-form");
    const unlockedBanner = document.querySelector("#vault-unlocked-banner");
    const lockBtn = document.querySelector("#vault-lock-btn");
    const wipeBtn = document.querySelector("#vault-wipe-btn");

    if (unlockForm) unlockForm.hidden = true;
    if (profileForm) profileForm.hidden = false;
    if (unlockedBanner) unlockedBanner.hidden = true;
    if (lockBtn) lockBtn.hidden = true;
    if (wipeBtn) wipeBtn.hidden = !this.vault.hasStoredVault();

    if (resetFields) {
      const fields = ["#vault-email", "#vault-pass", "#vault-fullname", "#vault-phone", "#vault-address"];
      for (const sel of fields) {
        const el = document.querySelector(sel);
        if (el) el.value = "";
      }
      const countryEl = document.querySelector("#vault-country");
      if (countryEl) countryEl.value = this.calcCountry;
    }
  }

  syncVaultStateToUi() {
    this.updateTopBarAuthButton();
    const unlockForm = document.querySelector("#vault-unlock-form");
    const profileForm = document.querySelector("#vault-profile-form");
    const unlockedBanner = document.querySelector("#vault-unlocked-banner");
    const lockBtn = document.querySelector("#vault-lock-btn");
    const wipeBtn = document.querySelector("#vault-wipe-btn");
    const saveBtn = document.querySelector("#vault-save-btn");

    if (this.vault.isUnlocked()) {
      if (unlockForm) unlockForm.hidden = true;
      if (profileForm) profileForm.hidden = false;
      if (unlockedBanner) unlockedBanner.hidden = false;
      if (lockBtn) lockBtn.hidden = false;
      if (wipeBtn) wipeBtn.hidden = false;
      if (saveBtn) saveBtn.textContent = "Update & Re-Encrypt (AES-256-GCM)";

      const cipherEl = document.querySelector("#vault-live-cipher");
      if (cipherEl) cipherEl.textContent = `Ciphertext: ${this.vault.getCiphertextPreview()}`;

      document.querySelector("#vault-email").value = this.vault.sessionEmail || "";
      document.querySelector("#vault-pass").value = this.vault.sessionPassphrase || "";
      document.querySelector("#vault-fullname").value = this.vault.profile.fullName || "";
      document.querySelector("#vault-phone").value = this.vault.profile.phone || "";
      document.querySelector("#vault-country").value = this.vault.profile.countryCode || "DE";
      document.querySelector("#vault-address").value = this.vault.profile.address || "";
      return;
    }

    const stored = this.vault.getStoredEnvelope();
    if (stored) {
      if (unlockForm) unlockForm.hidden = false;
      if (profileForm) profileForm.hidden = true;
      const existingEmailEl = document.querySelector("#vault-existing-email");
      const previewEl = document.querySelector("#vault-cipher-preview");
      const unlockEmailInput = document.querySelector("#vault-unlock-email");
      const unlockPassInput = document.querySelector("#vault-unlock-pass");
      if (existingEmailEl) existingEmailEl.textContent = stored.email;
      if (previewEl) previewEl.textContent = this.vault.getCiphertextPreview();
      if (unlockEmailInput) unlockEmailInput.value = stored.email;
      if (unlockPassInput) unlockPassInput.value = "";
    } else {
      this.showVaultCreateMode(true);
      if (saveBtn) saveBtn.textContent = "Encrypt & Save Profile (AES-256-GCM)";
    }
  }

  updateTopBarAuthButton() {
    const authBtn = document.querySelector("#buyer-auth-btn");
    const labelEl = document.querySelector("#buyer-auth-label");
    if (!authBtn || !labelEl) return;

    if (this.vault.isUnlocked()) {
      authBtn.classList.add("signed-in");
      labelEl.innerHTML = `<span class="auth-email">${this.vault.sessionEmail}</span><span class="auth-aes-badge">AES-256 Encrypted · Zero PII to AI</span>`;
    } else if (this.vault.hasStoredVault()) {
      const env = this.vault.getStoredEnvelope();
      authBtn.classList.remove("signed-in");
      labelEl.textContent = `Unlock Vault (${env.email})`;
    } else {
      authBtn.classList.remove("signed-in");
      labelEl.textContent = "Buyer Sign In (Email)";
    }
  }

  renderMetrics() {
    const capacity = getArtisanCapacity("all");
    const productsEl = document.querySelector("#hud-products");
    const lotsEl = document.querySelector("#hud-ready-lots");
    const costEl = document.querySelector("#hud-server-cost");
    const householdsEl = document.querySelector("#coop-households-pill");

    if (productsEl) {
      productsEl.textContent = `${PRODUCTS.length} heritage SKUs`;
    }
    if (lotsEl) {
      lotsEl.textContent = `${capacity.total_ready_export_lots} lots ready`;
    }
    if (costEl) {
      costEl.textContent = `$${PORTAL_INFO.serverCostUsd}/mo static`;
    }
    if (householdsEl) {
      householdsEl.textContent = `${capacity.total_member_households} artisan & farmer households`;
    }
  }

  renderProducts() {
    const grid = document.querySelector("#products-grid");
    if (!grid) return;

    const result = getCooperativeCatalog(this.activeCategory);
    const items = result.ok ? result.products : [];

    grid.innerHTML = items.map((product) => `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-media">
          <img src="${product.imageUrl}" alt="${product.name}" loading="lazy" />
          <div class="product-media-badges">
            <span class="product-code">${product.id}</span>
            <span class="product-badge ${product.accentTone}">${product.badge}</span>
          </div>
          <span class="weight-pill">${product.unitWeightKg} kg/${product.fobUnit}</span>
        </div>

        <div class="product-body">
          <h3 class="product-name">${product.name}</h3>
          <div class="product-origin">${product.origin}</div>

          <div class="price-compare-box">
            <div class="fob-col">
              <span class="price-caption">Direct FOB Price</span>
              <span class="price-fob">${product.fobPriceLabel}</span>
            </div>
            <div class="mid-col">
              <span class="price-caption">Middleman</span>
              <span class="strike-price">${product.middlemanPriceLabel}</span>
              <span class="savings-pill">-${product.buyerSavingsPct}% buyer cost</span>
            </div>
          </div>

          <div class="product-meta-row">
            <span class="meta-chip">${product.inventoryLabel}</span>
            <span class="meta-chip">${product.keySpec}</span>
          </div>

          <div class="product-impact">
            <span class="impact-label">Impact</span>
            <span>${product.artisanIncomeUplift}</span>
          </div>

          <div class="product-actions">
            <button type="button" class="btn-quick-view" data-inspect="${product.id}">Quick View</button>
            <button type="button" class="btn-estimate-ship" data-ship-sku="${product.id}">Landed Cost →</button>
          </div>
        </div>
      </article>
    `).join("");

    const inspectButtons = grid.querySelectorAll("[data-inspect]");
    for (const btn of inspectButtons) {
      btn.addEventListener("click", () => {
        this.openQuickView(btn.dataset.inspect);
      });
    }

    const shipButtons = grid.querySelectorAll("[data-ship-sku]");
    for (const btn of shipButtons) {
      btn.addEventListener("click", () => {
        this.focusCalculatorForSku(btn.dataset.shipSku);
      });
    }
  }

  renderCooperatives() {
    const container = document.querySelector("#cooperatives-grid");
    if (!container) return;

    container.innerHTML = COOPERATIVES.map((coop) => `
      <article class="coop-card">
        <div class="coop-header">
          <div>
            <h3 class="coop-title">${coop.name}</h3>
            <p class="coop-location">${coop.location} · ${coop.craftSpecialty}</p>
          </div>
          <span class="lot-pill">${coop.readyExportLots} lots ready</span>
        </div>
        <div class="coop-stock">${coop.readyStockSummary}</div>
        <div class="cert-list">
          ${coop.certifications.map((cert) => `<span class="cert-chip">${cert}</span>`).join("")}
        </div>
        <div class="coop-footer">
          <span>Lead time: ${coop.leadTime}</span>
          <span>${coop.memberHouseholds} households</span>
        </div>
      </article>
    `).join("");
  }

  renderPrograms() {
    const container = document.querySelector("#programs-list");
    if (!container) return;

    container.innerHTML = EXPORT_PROGRAMS.map((prog) => `
      <div class="program-row">
        <div class="program-main">
          <div class="program-top">
            <span class="program-id">${prog.id}</span>
            <span class="program-status">${prog.status === "export_ready" ? "Export Ready" : "Live Bridge"}</span>
          </div>
          <div class="program-title">${prog.title}</div>
          <div class="program-desc">${prog.summary}</div>
        </div>
        <div class="program-impact">${prog.impactNote}</div>
      </div>
    `).join("");
  }

  openQuickView(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    const backdrop = document.querySelector("#quick-view-backdrop");
    if (!product || !backdrop) return;

    this.selectedProductId = productId;
    document.querySelector("#qv-code").textContent = product.id;

    const imgEl = document.querySelector("#qv-image");
    if (imgEl) {
      imgEl.src = product.imageUrl;
      imgEl.alt = product.name;
    }

    const badgeEl = document.querySelector("#qv-badge");
    badgeEl.textContent = product.badge;
    badgeEl.className = `product-badge ${product.accentTone}`;

    document.querySelector("#qv-title").textContent = product.name;
    document.querySelector("#qv-origin").textContent = `${product.origin} · ${product.cooperativeName}`;
    document.querySelector("#qv-fob").textContent = product.fobPriceLabel;
    document.querySelector("#qv-middleman").textContent = product.middlemanPriceLabel;
    document.querySelector("#qv-savings").textContent = `-${product.buyerSavingsPct}% buyer cost`;
    document.querySelector("#qv-inventory").textContent = `${product.inventoryLabel} · ${product.unitWeightKg} kg/${product.fobUnit}`;
    document.querySelector("#qv-leadtime").textContent = `${product.leadTime} · MOQ ${product.moq}`;
    document.querySelector("#qv-impact").textContent = product.artisanIncomeUplift;
    document.querySelector("#qv-certs").innerHTML = product.certifications
      .map((cert) => `<span class="cert-chip">${cert}</span>`)
      .join("");
    document.querySelector("#qv-highlights").innerHTML = product.highlights
      .map((item) => `<li>${item}</li>`)
      .join("");
    const pkgEl = document.querySelector("#qv-packaging");
    const presEl = document.querySelector("#qv-preservation");
    if (pkgEl) pkgEl.textContent = product.packagingSpec || "";
    if (presEl) presEl.textContent = product.preservationGuide || "";

    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  /* =========================================================
     LIVE SHIPMENT & PROCESS TRACKER (6 STEPS)
     ========================================================= */
  initTrackerUi() {
    const form = document.querySelector("#tracker-form");
    const input = document.querySelector("#tracker-input");
    const sampleBtns = document.querySelectorAll("[data-track-sample]");

    for (const btn of sampleBtns) {
      btn.addEventListener("click", () => {
        const code = btn.dataset.trackSample;
        this.activeTrackingCode = code;
        if (input) input.value = code;
        for (const b of sampleBtns) {
          b.classList.toggle("active", b === btn);
        }
        this.renderTracker();
      });
    }

    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const code = String(input?.value || "").trim().toUpperCase();
        this.activeTrackingCode = code;
        for (const b of sampleBtns) {
          b.classList.toggle("active", b.dataset.trackSample === code);
        }
        this.renderTracker();
      });
    }
  }

  renderTracker() {
    const container = document.querySelector("#tracker-result");
    if (!container) return;

    const shipment = SAMPLE_SHIPMENTS[this.activeTrackingCode];
    if (!shipment) {
      container.innerHTML = `
        <div class="tracker-empty">
          No active export lot found for <code>${this.activeTrackingCode || "(empty)"}</code>. Try sample AWB <strong>VO-2026-DE88</strong> (Bát Tràng → Germany) or <strong>VO-2026-JP15</strong> (Cầu Đất Coffee → Japan).
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="tracker-meta-head">
        <div>
          <div class="tracker-code-row">
            <span class="product-code">${shipment.trackingCode}</span>
            <span class="agreement-pill zero-duty">${shipment.tradeDoc}</span>
          </div>
          <div class="tracker-title">${shipment.productName}</div>
          <div class="tracker-sub">${shipment.origin} → <strong>${shipment.destination}</strong> · Carrier: <strong>${shipment.carrier}</strong></div>
        </div>
        <div class="tracker-eta-box">
          <strong>${shipment.eta}</strong>
          <span>${shipment.visualProofCount}</span>
        </div>
      </div>

      <div class="tracker-stepper" role="list" aria-label="6-stage shipment progress">
        ${SHIPMENT_STAGES.map((label, idx) => {
          const stepNum = idx + 1;
          const state = stepNum < shipment.currentStep
            ? "done"
            : (stepNum === shipment.currentStep ? "active" : "pending");
          return `
            <div class="track-step ${state}" role="listitem">
              <div class="track-dot">${state === "done" ? "✓" : stepNum}</div>
              <span class="track-label">${label}</span>
            </div>
          `;
        }).join("")}
      </div>

      <div class="tracker-status-line">
        <strong>Latest telemetry:</strong> ${shipment.lastUpdate}
      </div>
    `;
  }

  /* =========================================================
     INSPECTION APPOINTMENT SCHEDULER (SESSION-SCOPED)
     ========================================================= */
  initSchedulerUi() {
    const dateInput = document.querySelector("#sched-date");
    if (dateInput && !dateInput.value) {
      const tomorrow = new Date(Date.now() + 86400000);
      dateInput.value = tomorrow.toISOString().slice(0, 10);
    }

    try {
      const saved = globalThis.sessionStorage?.getItem("vietcraft_session_appointments");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) this.appointments = parsed;
      }
    } catch {
      this.appointments = [];
    }

    const form = document.querySelector("#scheduler-form");
    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const date = document.querySelector("#sched-date")?.value || "";
        const time = document.querySelector("#sched-time")?.value || "";
        const purpose = document.querySelector("#sched-purpose")?.value || "";
        const channel = document.querySelector("#sched-channel")?.value || "";
        if (!date || !time) return;

        this.appointments.unshift({
          id: `APT-${String(Date.now()).slice(-4)}`,
          date,
          time,
          purpose,
          channel,
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        });
        try {
          globalThis.sessionStorage?.setItem("vietcraft_session_appointments", JSON.stringify(this.appointments));
        } catch {
          // ignore storage quota
        }
        this.renderAppointments();
      });
    }
  }

  renderAppointments() {
    const list = document.querySelector("#scheduler-list");
    if (!list) return;
    if (!this.appointments.length) {
      list.innerHTML = `<div class="sched-empty">No inspection appointments scheduled in this session yet.</div>`;
      return;
    }
    list.innerHTML = this.appointments.map((apt) => `
      <div class="sched-item">
        <div class="sched-item-top">
          <span class="product-code">${apt.id}</span>
          <span class="agreement-pill zero-duty">${apt.channel}</span>
        </div>
        <div class="sched-item-title">${apt.purpose}</div>
        <div class="sched-item-meta">${apt.date} · ${apt.time} (Booked at ${apt.createdAt})</div>
      </div>
    `).join("");
  }

  closeQuickView() {
    const backdrop = document.querySelector("#quick-view-backdrop");
    if (!backdrop) return;
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    this.selectedProductId = null;
  }
}

export const App = {
  portal: new PortalApp(),
  getCooperativeCatalog,
  getArtisanCapacity,
  calculateLandedCost,
};

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.portal.init());
  } else {
    App.portal.init();
  }
}
